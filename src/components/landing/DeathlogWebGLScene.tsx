"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";

export interface ScrollMotionBus {
  scrollProgress: number;
  scrollVelocity: number;
  pointerX: number;
  pointerY: number;
}

interface Props {
  motionBus: React.MutableRefObject<ScrollMotionBus>;
}

// Pre-bake a crisp 6-pointed crystal snowflake sprite once on CPU (zero per-pixel trig on GPU!)
function createSnowflakeTexture(): THREE.CanvasTexture {
  const size = 96;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  const half = size / 2;

  // Soft icy glow center
  const glow = ctx.createRadialGradient(half, half, 0, half, half, half * 0.85);
  glow.addColorStop(0, "rgba(255,255,255,0.85)");
  glow.addColorStop(0.25, "rgba(245,248,255,0.35)");
  glow.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.translate(half, half);
  ctx.strokeStyle = "rgba(255,255,255,0.95)";
  ctx.lineCap = "round";

  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 3);

    // Main crystal spoke
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -34);
    ctx.stroke();

    // Inner V-branches
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(-8, -22);
    ctx.moveTo(0, -14);
    ctx.lineTo(8, -22);

    // Outer V-branches
    ctx.moveTo(0, -24);
    ctx.lineTo(-6, -30);
    ctx.moveTo(0, -24);
    ctx.lineTo(6, -30);
    ctx.stroke();

    ctx.restore();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

// Pre-bake a soft circular bokeh snow dot once on CPU
function createBokehTexture(): THREE.CanvasTexture {
  const size = 64;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  const half = size / 2;

  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.38, "rgba(255,255,255,0.72)");
  grad.addColorStop(0.75, "rgba(255,255,255,0.18)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

const SPRITE_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aSpeed;
  attribute float aPhase;
  attribute float aSpin;
  attribute vec3 aColor;

  uniform float uTime;
  uniform float uScroll;
  uniform float uPixelRatio;
  uniform vec2 uMouse;

  varying float vAlpha;
  varying float vAngle;
  varying vec3 vColor;

  void main() {
    vec3 pos = position;
    float spanY = 20.0;
    float fall = pos.y - uTime * aSpeed + uScroll * (2.0 + aSpeed * 1.1);
    pos.y = mod(fall + spanY * 0.5, spanY) - spanY * 0.5;

    float sway = sin(uTime * (0.4 + aSpeed * 0.2) + aPhase) * 0.38;
    pos.x = mod(pos.x + sway + uMouse.x * 0.45 + 11.0, 22.0) - 11.0;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float invZ = 1.0 / max(-mvPos.z, 1.4);
    gl_PointSize = clamp(aSize * 46.0 * uPixelRatio * invZ, 2.5, 36.0);

    vAngle = aPhase + uTime * aSpin;
    vColor = aColor;
    float depthFade = smoothstep(-15.0, -2.5, mvPos.z) * smoothstep(-0.5, -2.2, mvPos.z);
    float edgeFade = smoothstep(10.0, 7.8, abs(pos.y));
    vAlpha = depthFade * edgeFade * (0.72 + 0.28 * sin(uTime * 1.2 + aPhase * 2.0));
  }
`;

const SPRITE_FRAG = /* glsl */ `
  precision mediump float;
  uniform sampler2D uTex;
  uniform float uOpacity;
  varying float vAlpha;
  varying float vAngle;
  varying vec3 vColor;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float c = cos(vAngle);
    float s = sin(vAngle);
    vec2 ruv = mat2(c, -s, s, c) * uv + 0.5;
    vec4 tex = texture2D(uTex, ruv);
    if (tex.a < 0.02) discard;
    gl_FragColor = vec4(vColor * tex.rgb, tex.a * vAlpha * uOpacity);
  }
`;

export function DeathlogWebGLScene({ motionBus }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isMobile = window.innerWidth < 768;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: true,
        depth: false,
        stencil: false,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    // Cap DPR cleanly at 1.25 for locked 60-120fps scrolling with zero GPU stall
    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      46,
      window.innerWidth / Math.max(window.innerHeight, 1),
      0.1,
      30
    );
    camera.position.set(0, 0, 7.2);

    const flakeTex = createSnowflakeTexture();
    const bokehTex = createBokehTexture();

    const makeLayer = (
      count: number,
      tex: THREE.CanvasTexture,
      minSize: number,
      maxSize: number,
      opacity: number,
      allowSpin: boolean,
      crimsonRatio: number
    ) => {
      const positions = new Float32Array(count * 3);
      const sizes = new Float32Array(count);
      const speeds = new Float32Array(count);
      const phases = new Float32Array(count);
      const spins = new Float32Array(count);
      const colors = new Float32Array(count * 3);

      for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 22;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 20;
        positions[i * 3 + 2] = -1.0 - Math.random() * 11.0;

        sizes[i] = minSize + Math.random() * (maxSize - minSize);
        speeds[i] = 0.36 + Math.random() * 0.62;
        phases[i] = Math.random() * Math.PI * 2;
        spins[i] = allowSpin ? (Math.random() - 0.5) * 0.75 : 0;

        const isSilver = Math.random() < crimsonRatio;
        if (isSilver) {
          colors[i * 3] = 0.78;
          colors[i * 3 + 1] = 0.8;
          colors[i * 3 + 2] = 0.85;
        } else {
          colors[i * 3] = 0.96;
          colors[i * 3 + 1] = 0.97;
          colors[i * 3 + 2] = 1.0;
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
      geo.setAttribute("aSpeed", new THREE.BufferAttribute(speeds, 1));
      geo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
      geo.setAttribute("aSpin", new THREE.BufferAttribute(spins, 1));
      geo.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));

      const uniforms = {
        uTime: { value: 0 },
        uScroll: { value: 0 },
        uPixelRatio: { value: dpr },
        uMouse: { value: new THREE.Vector2(0, 0) },
        uTex: { value: tex },
        uOpacity: { value: opacity },
      };

      const mat = new THREE.ShaderMaterial({
        vertexShader: SPRITE_VERT,
        fragmentShader: SPRITE_FRAG,
        uniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });

      const points = new THREE.Points(geo, mat);
      scene.add(points);
      return { geo, mat, uniforms };
    };

    // Layer 1: Crisp 6-pointed crystal snowflakes
    const crystals = makeLayer(isMobile ? 48 : 95, flakeTex, 1.35, 2.35, 0.82, true, 0.0);
    // Layer 2: Soft falling winter snow + subtle crimson holiday bokeh
    const bokeh = makeLayer(isMobile ? 85 : 175, bokehTex, 0.45, 1.25, 0.68, false, 0.14);

    let smoothScroll = 0;
    let smoothMouseX = 0;
    let smoothMouseY = 0;
    let elapsed = 0;
    let lastTs = performance.now();
    let rafId = 0;
    let paused = false;

    const renderFrame = (now: number) => {
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;
      elapsed += dt;

      const target = motionBus.current;
      const damp = 1 - Math.exp(-dt * 6.0);
      smoothScroll += (target.scrollProgress - smoothScroll) * damp;
      smoothMouseX += (target.pointerX - smoothMouseX) * damp;
      smoothMouseY += (target.pointerY - smoothMouseY) * damp;

      crystals.uniforms.uTime.value = elapsed;
      crystals.uniforms.uScroll.value = smoothScroll;
      crystals.uniforms.uMouse.value.set(smoothMouseX, smoothMouseY);

      bokeh.uniforms.uTime.value = elapsed;
      bokeh.uniforms.uScroll.value = smoothScroll;
      bokeh.uniforms.uMouse.value.set(smoothMouseX, smoothMouseY);

      renderer.render(scene, camera);

      if (!prefersReduced && !paused) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const onResize = () => {
      const w = window.innerWidth;
      const h = Math.max(window.innerHeight, 1);
      const nextDpr = Math.min(window.devicePixelRatio || 1, 1.25);
      renderer.setPixelRatio(nextDpr);
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      crystals.uniforms.uPixelRatio.value = nextDpr;
      bokeh.uniforms.uPixelRatio.value = nextDpr;
      if (prefersReduced) renderer.render(scene, camera);
    };

    const onVisibility = () => {
      paused = document.hidden;
      if (!paused && !prefersReduced) {
        lastTs = performance.now();
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibility);

    if (prefersReduced) {
      renderFrame(performance.now());
    } else {
      rafId = requestAnimationFrame(renderFrame);
    }

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
      crystals.geo.dispose();
      crystals.mat.dispose();
      bokeh.geo.dispose();
      bokeh.mat.dispose();
      flakeTex.dispose();
      bokehTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [motionBus]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[5]"
    />
  );
}
