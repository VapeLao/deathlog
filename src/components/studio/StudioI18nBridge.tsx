"use client";

import { useEffect } from "react";
import { translateStudioText, type StudioLang } from "@/lib/studio-i18n";

const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "SVG", "TEXTAREA", "CODE", "PRE"]);
const TRANSLATABLE_ATTRS = ["placeholder", "title", "aria-label"] as const;

type TranslatableAttr = (typeof TRANSLATABLE_ATTRS)[number];

const originalTextMap = new WeakMap<Text, string>();
const lastAppliedTextMap = new WeakMap<Text, string>();

const originalAttrMap = new WeakMap<Element, Partial<Record<TranslatableAttr, string>>>();
const lastAppliedAttrMap = new WeakMap<Element, Partial<Record<TranslatableAttr, string>>>();

function isExcludedElement(el: Element | null): boolean {
  let cur: Element | null = el;
  while (cur) {
    if (SKIP_TAGS.has(cur.tagName)) return true;
    if (cur.hasAttribute("data-no-i18n") || cur.hasAttribute("data-preset-preview-root")) {
      return true;
    }
    cur = cur.parentElement;
  }
  return false;
}

function processTextNode(node: Text, lang: StudioLang): void {
  const parent = node.parentElement;
  if (!parent || isExcludedElement(parent)) return;

  const current = node.nodeValue;
  if (!current || !current.trim()) return;

  const lastApplied = lastAppliedTextMap.get(node);
  let original = originalTextMap.get(node);

  // If React updated the node with a new string (or first visit), refresh the source original
  if (original === undefined || (lastApplied !== undefined && current !== lastApplied)) {
    original = current;
    originalTextMap.set(node, original);
  }

  const target = lang === "en" ? original : translateStudioText(lang, original);
  if (target !== current) {
    node.nodeValue = target;
  }
  lastAppliedTextMap.set(node, target);
}

function processElementAttrs(el: Element, lang: StudioLang): void {
  if (isExcludedElement(el)) return;

  let origBag = originalAttrMap.get(el);
  let lastBag = lastAppliedAttrMap.get(el);

  for (const attr of TRANSLATABLE_ATTRS) {
    const current = el.getAttribute(attr);
    if (!current || !current.trim()) continue;

    if (!origBag) {
      origBag = {};
      originalAttrMap.set(el, origBag);
    }
    if (!lastBag) {
      lastBag = {};
      lastAppliedAttrMap.set(el, lastBag);
    }

    let original = origBag[attr];
    const lastApplied = lastBag[attr];

    if (original === undefined || (lastApplied !== undefined && current !== lastApplied)) {
      original = current;
      origBag[attr] = original;
    }

    const target = lang === "en" ? original : translateStudioText(lang, original);
    if (target !== current) {
      el.setAttribute(attr, target);
    }
    lastBag[attr] = target;
  }
}

function translateSubtree(root: Node, lang: StudioLang): void {
  if (root.nodeType === Node.TEXT_NODE) {
    processTextNode(root as Text, lang);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE) return;

  const rootEl = root as Element;
  if (isExcludedElement(rootEl)) return;

  processElementAttrs(rootEl, lang);

  const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (node.nodeType === Node.ELEMENT_NODE) {
        const el = node as Element;
        if (
          SKIP_TAGS.has(el.tagName) ||
          el.hasAttribute("data-no-i18n") ||
          el.hasAttribute("data-preset-preview-root")
        ) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  let current: Node | null = walker.nextNode();
  while (current) {
    if (current.nodeType === Node.TEXT_NODE) {
      processTextNode(current as Text, lang);
    } else if (current.nodeType === Node.ELEMENT_NODE) {
      processElementAttrs(current as Element, lang);
    }
    current = walker.nextNode();
  }
}

interface StudioI18nBridgeProps {
  lang: StudioLang;
}

/**
 * Lossless studio-wide DOM translator for Spanish ("es") and Brazilian Portuguese ("pt").
 * Preserves original English text nodes & attributes in WeakMaps so switching languages
 * (en <-> es <-> pt) is instant and exact, while strictly skipping user profile previews
 * ([data-no-i18n], [data-preset-preview-root]) and user-typed input values.
 * Observes document.body so portaled StudioSelect menus and StudioColorPicker popovers
 * are also translated seamlessly.
 */
export function StudioI18nBridge({ lang }: StudioI18nBridgeProps) {
  useEffect(() => {
    const root = document.body;
    if (!root) return;

    let rafId: number | null = null;
    const pendingNodes = new Set<Node>();

    const flush = () => {
      rafId = null;
      if (pendingNodes.size === 0) return;
      const batch = Array.from(pendingNodes);
      pendingNodes.clear();
      for (const node of batch) {
        if (node.isConnected) {
          translateSubtree(node, lang);
        }
      }
    };

    const schedule = (node: Node) => {
      pendingNodes.add(node);
      if (rafId === null) {
        rafId = window.requestAnimationFrame(flush);
      }
    };

    // Initial full pass on language change (covers workspace + portaled menus/modals)
    translateSubtree(root, lang);

    // If language is English and we just restored all nodes, no need to keep observing
    if (lang === "en") {
      return () => {
        if (rafId !== null) window.cancelAnimationFrame(rafId);
      };
    }

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === "characterData") {
          schedule(m.target);
        } else if (m.type === "attributes") {
          schedule(m.target);
        } else if (m.type === "childList") {
          for (const added of m.addedNodes) {
            schedule(added);
          }
        }
      }
    });

    observer.observe(root, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["placeholder", "title", "aria-label"],
    });

    return () => {
      observer.disconnect();
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [lang]);

  return null;
}
