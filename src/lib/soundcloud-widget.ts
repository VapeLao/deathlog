"use client";

export interface SCWidgetPlayProgressEvent {
  soundId?: number;
  loadedProgress?: number;
  currentPosition: number; // milliseconds
  relativePosition?: number;
}

export interface SCWidgetInstance {
  bind: (event: string, listener: (e?: SCWidgetPlayProgressEvent) => void) => void;
  unbind: (event: string) => void;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  seekTo: (milliseconds: number) => void;
  setVolume: (volume: number) => void; // 0..100
  getDuration: (cb: (milliseconds: number) => void) => void;
  getPosition: (cb: (milliseconds: number) => void) => void;
  isPaused: (cb: (paused: boolean) => void) => void;
  load: (url: string, options?: Record<string, unknown>) => void;
}

export const SC_WIDGET_EVENTS = {
  LOAD_PROGRESS: "loadProgress",
  PLAY_PROGRESS: "playProgress",
  PLAY: "play",
  PAUSE: "pause",
  FINISH: "finish",
  SEEK: "seek",
  READY: "ready",
  ERROR: "error",
} as const;

export interface SCWidgetNamespace {
  (iframe: HTMLIFrameElement): SCWidgetInstance;
  Events: typeof SC_WIDGET_EVENTS;
}

interface WidgetEntry {
  iframe: HTMLIFrameElement;
  instance: SCWidgetInstance;
  isReady: boolean;
  callbacks: Record<string, Array<(val?: unknown) => void>>;
}

const SC_ORIGIN = "https://w.soundcloud.com";
const GETTER_METHODS = new Set(["getDuration", "getPosition", "isPaused"]);

const entries: WidgetEntry[] = [];
const earlyReadySources = new Set<MessageEventSource>();
let listenerAttached = false;

function postToIframe(iframe: HTMLIFrameElement, method: string, value: unknown = null) {
  const win = iframe.contentWindow;
  if (!win) return;
  try {
    win.postMessage(JSON.stringify({ method, value }), SC_ORIGIN);
  } catch {
    // ignore cross-origin postMessage errors if iframe is detaching
  }
}

function ensureGlobalMessageListener() {
  if (listenerAttached || typeof window === "undefined") return;
  listenerAttached = true;

  window.addEventListener("message", (event: MessageEvent) => {
    if (event.origin !== SC_ORIGIN || typeof event.data !== "string") return;
    let payload: { method?: string; value?: unknown };
    try {
      payload = JSON.parse(event.data) as { method?: string; value?: unknown };
    } catch {
      return;
    }
    const method = payload?.method;
    if (!method) return;

    const entry = entries.find((e) => e.iframe.contentWindow === event.source);
    if (!entry) {
      if (method === SC_WIDGET_EVENTS.READY && event.source) {
        earlyReadySources.add(event.source);
      }
      return;
    }

    if (method === SC_WIDGET_EVENTS.READY) {
      entry.isReady = true;
      const late = entry.callbacks.__LATE_BINDING__ ?? [];
      entry.callbacks.__LATE_BINDING__ = [];
      for (const fn of late) fn();
      // Re-register persistent listeners when READY fires again after widget.load()
      for (const evName of Object.keys(entry.callbacks)) {
        if (
          evName !== SC_WIDGET_EVENTS.READY &&
          evName !== "__LATE_BINDING__" &&
          !GETTER_METHODS.has(evName) &&
          (entry.callbacks[evName]?.length ?? 0) > 0
        ) {
          postToIframe(entry.iframe, "addEventListener", evName);
        }
      }
    }

    const list = entry.callbacks[method] ?? [];
    if (GETTER_METHODS.has(method) || method === SC_WIDGET_EVENTS.READY) {
      entry.callbacks[method] = [];
    }
    for (const fn of list) {
      fn(payload.value);
    }
  });
}

function createSCWidget(iframe: HTMLIFrameElement): SCWidgetInstance {
  ensureGlobalMessageListener();

  // Prune detached iframes so the registry never leaks
  for (let i = entries.length - 1; i >= 0; i -= 1) {
    if (!entries[i].iframe.isConnected) entries.splice(i, 1);
  }

  const existing = entries.find((e) => e.iframe === iframe);
  if (existing) return existing.instance;

  const win = iframe.contentWindow;
  const alreadyReady = Boolean(win && earlyReadySources.has(win));
  if (win && alreadyReady) earlyReadySources.delete(win);

  const entry: WidgetEntry = {
    iframe,
    isReady: alreadyReady,
    callbacks: {},
    instance: null as unknown as SCWidgetInstance,
  };

  const addCb = (name: string, cb: (val?: unknown) => void) => {
    if (!entry.callbacks[name]) entry.callbacks[name] = [];
    entry.callbacks[name].push(cb);
  };

  const instance: SCWidgetInstance = {
    bind(event, listener) {
      const fn = listener as (val?: unknown) => void;
      if (event === SC_WIDGET_EVENTS.READY && entry.isReady) {
        setTimeout(() => fn(), 0);
        return;
      }
      if (entry.isReady) {
        addCb(event, fn);
        if (event !== SC_WIDGET_EVENTS.READY) {
          postToIframe(iframe, "addEventListener", event);
        }
      } else if (event === SC_WIDGET_EVENTS.READY) {
        addCb(SC_WIDGET_EVENTS.READY, fn);
      } else {
        addCb("__LATE_BINDING__", () => {
          addCb(event, fn);
          postToIframe(iframe, "addEventListener", event);
        });
      }
    },
    unbind(event) {
      entry.callbacks[event] = [];
      if (event !== SC_WIDGET_EVENTS.READY && entry.isReady) {
        postToIframe(iframe, "removeEventListener", event);
      }
    },
    play() {
      postToIframe(iframe, "play", null);
    },
    pause() {
      postToIframe(iframe, "pause", null);
    },
    toggle() {
      postToIframe(iframe, "toggle", null);
    },
    seekTo(milliseconds) {
      postToIframe(iframe, "seekTo", milliseconds);
    },
    setVolume(volume) {
      postToIframe(iframe, "setVolume", Math.max(0, Math.min(100, volume)));
    },
    getDuration(cb) {
      addCb("getDuration", (v) => cb(typeof v === "number" ? v : 0));
      postToIframe(iframe, "getDuration", null);
    },
    getPosition(cb) {
      addCb("getPosition", (v) => cb(typeof v === "number" ? v : 0));
      postToIframe(iframe, "getPosition", null);
    },
    isPaused(cb) {
      addCb("isPaused", (v) => cb(Boolean(v)));
      postToIframe(iframe, "isPaused", null);
    },
    load(url, options = {}) {
      entry.isReady = false;
      const { callback, ...rest } = options as Record<string, unknown> & { callback?: () => void };
      if (typeof callback === "function") {
        addCb(SC_WIDGET_EVENTS.READY, () => callback());
      }
      postToIframe(iframe, "load", {
        url: normalizeSoundCloudUrl(url),
        hide_related: true,
        show_artwork: false,
        show_comments: false,
        show_user: false,
        show_reposts: false,
        show_teaser: false,
        buying: false,
        sharing: false,
        download: false,
        visual: false,
        single_active: false,
        ...rest,
      });
    },
  };

  entry.instance = instance;
  entries.push(entry);
  return instance;
}

const localWidgetNamespace: SCWidgetNamespace = Object.assign(createSCWidget, {
  Events: SC_WIDGET_EVENTS,
});

/**
 * Returns a pure postMessage SoundCloud Widget controller — no external script tag,
 * so strict Content-Security-Policy (script-src) never blocks SoundCloud playback.
 */
export function loadSoundCloudWidgetApi(): Promise<SCWidgetNamespace | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  ensureGlobalMessageListener();
  return Promise.resolve(localWidgetNamespace);
}

export function buildSoundCloudIframeSrc(rawUrl: string, autoPlay = false): string {
  const clean = normalizeSoundCloudUrl(rawUrl);
  return `https://w.soundcloud.com/player/?url=${encodeURIComponent(
    clean
  )}&auto_play=${autoPlay ? "true" : "false"}&hide_related=true&show_artwork=false&show_comments=false&show_user=false&show_reposts=false&show_teaser=false&buying=false&sharing=false&download=false&visual=false&single_active=false`;
}

export function normalizeSoundCloudUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    if (host === "soundcloud.com" || host === "m.soundcloud.com") {
      const parts = parsed.pathname.split("/").filter(Boolean);
      if (parts.length >= 2) {
        return `https://soundcloud.com/${parts.slice(0, 3).join("/")}`;
      }
    }
  } catch {
    // ignore
  }
  return trimmed;
}
