"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { SUN_OFFSET } from "./Lighting";

// 13.6: the sun in the sky, in the same direction as the sunlight, so shadows make sense.
const SKY_DISTANCE = 170;

function makeGlowTexture(stops: [number, string][]): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [at, color] of stops) gradient.addColorStop(at, color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export default function SunInSky() {
  const group = useRef<THREE.Group>(null);
  const direction = useMemo(
    () => new THREE.Vector3(SUN_OFFSET.x, SUN_OFFSET.y, SUN_OFFSET.z).normalize(),
    []
  );

  const disc = useMemo(
    () =>
      makeGlowTexture([
        [0, "rgba(255,252,240,1)"],
        [0.55, "rgba(255,250,235,1)"],
        [0.72, "rgba(255,238,200,0.5)"],
        [1, "rgba(255,230,180,0)"],
      ]),
    []
  );
  const halo = useMemo(
    () =>
      makeGlowTexture([
        [0, "rgba(255,236,190,0.45)"],
        [0.25, "rgba(255,226,170,0.16)"],
        [1, "rgba(255,220,160,0)"],
      ]),
    []
  );

  useEffect(() => {
    return () => {
      disc?.dispose();
      halo?.dispose();
    };
  }, [disc, halo]);

  useFrame((state) => {
    group.current?.position.copy(state.camera.position).addScaledVector(direction, SKY_DISTANCE);
  });

  return (
    <group ref={group}>
      <sprite scale={[40, 40, 1]} renderOrder={1}>
        <spriteMaterial map={halo} blending={THREE.AdditiveBlending} transparent depthWrite={false} fog={false} toneMapped={false} />
      </sprite>
      <sprite scale={[8, 8, 1]} renderOrder={2}>
        <spriteMaterial map={disc} transparent depthWrite={false} fog={false} toneMapped={false} />
      </sprite>
    </group>
  );
}
