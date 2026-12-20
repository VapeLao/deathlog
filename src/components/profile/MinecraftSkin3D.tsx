"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";

/**
 * Maps a Minecraft skin UV rectangle (in skin pixels from top-left) onto
 * one face of a THREE.BoxGeometry (standard 6-face order: +X, -X, +Y, -Y, +Z, -Z).
 */
function applyBoxUVs(
  geometry: THREE.BoxGeometry,
  texW: number,
  texH: number,
  faces: {
    right: [number, number, number, number]; // +X
    left: [number, number, number, number]; // -X
    top: [number, number, number, number]; // +Y
    bottom: [number, number, number, number]; // -Y
    front: [number, number, number, number]; // +Z
    back: [number, number, number, number]; // -Z
  }
) {
  const uvAttr = geometry.attributes.uv;
  const order = [faces.right, faces.left, faces.top, faces.bottom, faces.front, faces.back];

  order.forEach(([x, y, w, h], faceIdx) => {
    const u0 = x / texW;
    const u1 = (x + w) / texW;
    const v1 = 1 - y / texH;
    const v0 = 1 - (y + h) / texH;
    const base = faceIdx * 4;
    // BoxGeometry vertex order per face: TL, TR, BL, BR
    uvAttr.setXY(base + 0, u0, v1);
    uvAttr.setXY(base + 1, u1, v1);
    uvAttr.setXY(base + 2, u0, v0);
    uvAttr.setXY(base + 3, u1, v0);
  });

  uvAttr.needsUpdate = true;
}

function makePartMesh(
  w: number,
  h: number,
  d: number,
  material: THREE.Material,
  texW: number,
  texH: number,
  uv: {
    right: [number, number, number, number];
    left: [number, number, number, number];
    top: [number, number, number, number];
    bottom: [number, number, number, number];
    front: [number, number, number, number];
    back: [number, number, number, number];
  }
) {
  const geo = new THREE.BoxGeometry(w, h, d);
  applyBoxUVs(geo, texW, texH, uv);
  return new THREE.Mesh(geo, material);
}

export function MinecraftSkin3D({
  username,
  yawDeg = -22,
  interactive = true,
  height = 190,
  className = "",
}: {
  username: string;
  yawDeg?: number;
  interactive?: boolean;
  height?: number;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const sizeRef = useRef<{ width: number; height: number }>({ width: Math.round(height * 0.68), height });
  const [failed, setFailed] = useState(false);
  const yawRef = useRef((yawDeg * Math.PI) / 180);
  const pitchRef = useRef(0.08);
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });

  useEffect(() => {
    yawRef.current = (yawDeg * Math.PI) / 180;
  }, [yawDeg]);

  const clean = username.trim().replace(/^@/, "");
  const width = Math.round(height * 0.68);
  sizeRef.current = { width, height };

  useEffect(() => {
    const renderer = rendererRef.current;
    const camera = cameraRef.current;
    if (!renderer || !camera) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height);
    camera.aspect = width / Math.max(1, height);
    camera.updateProjectionMatrix();
  }, [width, height]);

  useEffect(() => {
    if (!clean) return;
    setFailed(false);
    const mount = containerRef.current;
    if (!mount) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      setFailed(true);
      return;
    }

    const { width: initW, height: initH } = sizeRef.current;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(initW, initH);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    mount.innerHTML = "";
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, initW / Math.max(1, initH), 0.1, 100);
    camera.position.set(0, 1.5, 42);
    camera.lookAt(0, 0.5, 0);
    rendererRef.current = renderer;
    cameraRef.current = camera;

    const ambient = new THREE.AmbientLight(0xffffff, 1.15);
    scene.add(ambient);
    const keyLight = new THREE.DirectionalLight(0xffffff, 0.75);
    keyLight.position.set(14, 22, 24);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xdbeafe, 0.35);
    rimLight.position.set(-16, 12, -18);
    scene.add(rimLight);

    const root = new THREE.Group();
    scene.add(root);

    let rafId = 0;
    let disposed = false;
    let rightArmGroup: THREE.Group | null = null;
    let leftArmGroup: THREE.Group | null = null;
    let headGroup: THREE.Group | null = null;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (disposed) return;
      const texW = img.width || 64;
      const texH = img.height || 64;
      const isModern64 = texH >= 64;

      const texture = new THREE.Texture(img);
      texture.magFilter = THREE.NearestFilter;
      texture.minFilter = THREE.NearestFilter;
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.generateMipmaps = false;
      texture.needsUpdate = true;

      const baseMat = new THREE.MeshLambertMaterial({ map: texture });
      const overlayMat = new THREE.MeshLambertMaterial({
        map: texture,
        transparent: true,
        alphaTest: 0.1,
        side: THREE.DoubleSide,
      });

      // Head (8x8x8)
      headGroup = new THREE.Group();
      headGroup.position.set(0, 10, 0);
      const head = makePartMesh(8, 8, 8, baseMat, texW, texH, {
        right: [0, 8, 8, 8],
        left: [16, 8, 8, 8],
        top: [8, 0, 8, 8],
        bottom: [16, 0, 8, 8],
        front: [8, 8, 8, 8],
        back: [24, 8, 8, 8],
      });
      headGroup.add(head);

      const hat = makePartMesh(8.6, 8.6, 8.6, overlayMat, texW, texH, {
        right: [32, 8, 8, 8],
        left: [48, 8, 8, 8],
        top: [40, 0, 8, 8],
        bottom: [48, 0, 8, 8],
        front: [40, 8, 8, 8],
        back: [56, 8, 8, 8],
      });
      headGroup.add(hat);
      root.add(headGroup);

      // Torso (8x12x4)
      const body = makePartMesh(8, 12, 4, baseMat, texW, texH, {
        right: [16, 20, 4, 12],
        left: [28, 20, 4, 12],
        top: [20, 16, 8, 4],
        bottom: [28, 16, 8, 4],
        front: [20, 20, 8, 12],
        back: [32, 20, 8, 12],
      });
      root.add(body);

      if (isModern64) {
        const jacket = makePartMesh(8.5, 12.5, 4.5, overlayMat, texW, texH, {
          right: [16, 36, 4, 12],
          left: [28, 36, 4, 12],
          top: [20, 32, 8, 4],
          bottom: [28, 32, 8, 4],
          front: [20, 36, 8, 12],
          back: [32, 36, 8, 12],
        });
        root.add(jacket);
      }

      // Right Arm (pivot at shoulder)
      rightArmGroup = new THREE.Group();
      rightArmGroup.position.set(-6, 4, 0);
      const rArm = makePartMesh(4, 12, 4, baseMat, texW, texH, {
        right: [40, 20, 4, 12],
        left: [48, 20, 4, 12],
        top: [44, 16, 4, 4],
        bottom: [48, 16, 4, 4],
        front: [44, 20, 4, 12],
        back: [52, 20, 4, 12],
      });
      rArm.position.set(0, -4, 0);
      rightArmGroup.add(rArm);
      if (isModern64) {
        const rSleeve = makePartMesh(4.45, 12.45, 4.45, overlayMat, texW, texH, {
          right: [40, 36, 4, 12],
          left: [48, 36, 4, 12],
          top: [44, 32, 4, 4],
          bottom: [48, 32, 4, 4],
          front: [44, 36, 4, 12],
          back: [52, 36, 4, 12],
        });
        rSleeve.position.set(0, -4, 0);
        rightArmGroup.add(rSleeve);
      }
      root.add(rightArmGroup);

      // Left Arm (pivot at shoulder)
      leftArmGroup = new THREE.Group();
      leftArmGroup.position.set(6, 4, 0);
      const lArm = makePartMesh(
        4,
        12,
        4,
        baseMat,
        texW,
        texH,
        isModern64
          ? {
              right: [32, 52, 4, 12],
              left: [40, 52, 4, 12],
              top: [36, 48, 4, 4],
              bottom: [40, 48, 4, 4],
              front: [36, 52, 4, 12],
              back: [44, 52, 4, 12],
            }
          : {
              right: [40, 20, 4, 12],
              left: [48, 20, 4, 12],
              top: [44, 16, 4, 4],
              bottom: [48, 16, 4, 4],
              front: [44, 20, 4, 12],
              back: [52, 20, 4, 12],
            }
      );
      lArm.position.set(0, -4, 0);
      leftArmGroup.add(lArm);
      if (isModern64) {
        const lSleeve = makePartMesh(4.45, 12.45, 4.45, overlayMat, texW, texH, {
          right: [48, 52, 4, 12],
          left: [56, 52, 4, 12],
          top: [52, 48, 4, 4],
          bottom: [56, 48, 4, 4],
          front: [52, 52, 4, 12],
          back: [60, 52, 4, 12],
        });
        lSleeve.position.set(0, -4, 0);
        leftArmGroup.add(lSleeve);
      }
      root.add(leftArmGroup);

      // Right Leg
      const rLeg = makePartMesh(4, 12, 4, baseMat, texW, texH, {
        right: [0, 20, 4, 12],
        left: [8, 20, 4, 12],
        top: [4, 16, 4, 4],
        bottom: [8, 16, 4, 4],
        front: [4, 20, 4, 12],
        back: [12, 20, 4, 12],
      });
      rLeg.position.set(-2, -12, 0);
      root.add(rLeg);

      if (isModern64) {
        const rPants = makePartMesh(4.45, 12.45, 4.45, overlayMat, texW, texH, {
          right: [0, 36, 4, 12],
          left: [8, 36, 4, 12],
          top: [4, 32, 4, 4],
          bottom: [8, 32, 4, 4],
          front: [4, 36, 4, 12],
          back: [12, 36, 4, 12],
        });
        rPants.position.set(-2, -12, 0);
        root.add(rPants);
      }

      // Left Leg
      const lLeg = makePartMesh(
        4,
        12,
        4,
        baseMat,
        texW,
        texH,
        isModern64
          ? {
              right: [16, 52, 4, 12],
              left: [24, 52, 4, 12],
              top: [20, 48, 4, 4],
              bottom: [24, 48, 4, 4],
              front: [20, 52, 4, 12],
              back: [28, 52, 4, 12],
            }
          : {
              right: [0, 20, 4, 12],
              left: [8, 20, 4, 12],
              top: [4, 16, 4, 4],
              bottom: [8, 16, 4, 4],
              front: [4, 20, 4, 12],
              back: [12, 20, 4, 12],
            }
      );
      lLeg.position.set(2, -12, 0);
      root.add(lLeg);

      if (isModern64) {
        const lPants = makePartMesh(4.45, 12.45, 4.45, overlayMat, texW, texH, {
          right: [0, 52, 4, 12],
          left: [8, 52, 4, 12],
          top: [4, 48, 4, 4],
          bottom: [8, 48, 4, 4],
          front: [4, 52, 4, 12],
          back: [12, 52, 4, 12],
        });
        lPants.position.set(2, -12, 0);
        root.add(lPants);
      }

      root.scale.setScalar(0.55);
      root.position.set(0, 1.4, 0);
    };

    img.onerror = () => {
      if (!disposed) setFailed(true);
    };
    img.src = `/api/public/mc-skin?username=${encodeURIComponent(clean)}`;

    const startTime = performance.now();
    const animate = (now: number) => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);
      const t = (now - startTime) * 0.001;
      root.rotation.y = yawRef.current;
      root.rotation.x = pitchRef.current;
      if (rightArmGroup && leftArmGroup) {
        rightArmGroup.rotation.x = Math.sin(t * 1.4) * 0.06;
        leftArmGroup.rotation.x = -Math.sin(t * 1.4) * 0.06;
        rightArmGroup.rotation.z = -0.04 - Math.sin(t * 1.4) * 0.02;
        leftArmGroup.rotation.z = 0.04 + Math.sin(t * 1.4) * 0.02;
      }
      if (headGroup) {
        headGroup.rotation.y = Math.sin(t * 0.9) * 0.06;
      }
      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      if (rendererRef.current === renderer) rendererRef.current = null;
      if (cameraRef.current === camera) cameraRef.current = null;
      renderer.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
    };
  }, [clean]);

  if (!clean) return null;

  if (failed) {
    return (
      <img
        src={`https://mc-heads.net/body/${encodeURIComponent(clean)}/140`}
        alt={`${clean} Minecraft skin`}
        draggable={false}
        style={{ height }}
        className={`w-auto object-contain select-none drop-shadow-[0_18px_28px_rgba(0,0,0,0.85)] ${className}`}
      />
    );
  }

  return (
    <div
      ref={containerRef}
      style={{ width, height }}
      title={interactive ? `${clean} · Drag to rotate 3D` : `${clean} · NameMC`}
      onPointerDown={
        interactive
          ? (e) => {
              e.stopPropagation();
              dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            }
          : undefined
      }
      onPointerMove={
        interactive
          ? (e) => {
              if (!dragRef.current.active) return;
              const dx = e.clientX - dragRef.current.lastX;
              const dy = e.clientY - dragRef.current.lastY;
              dragRef.current.lastX = e.clientX;
              dragRef.current.lastY = e.clientY;
              yawRef.current += dx * 0.012;
              pitchRef.current = Math.max(-0.45, Math.min(0.45, pitchRef.current + dy * 0.008));
            }
          : undefined
      }
      onPointerUp={
        interactive
          ? (e) => {
              dragRef.current.active = false;
              try {
                (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
              } catch {
                // ignore
              }
            }
          : undefined
      }
      className={`select-none touch-none ${
        interactive ? "cursor-grab active:cursor-grabbing pointer-events-auto" : "pointer-events-none"
      } ${className}`}
    />
  );
}
