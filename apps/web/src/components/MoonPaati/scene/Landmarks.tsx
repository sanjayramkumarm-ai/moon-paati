"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getLunarGroundHeight } from "./world";

// 13.3: a name sign and a pulsing beacon mast beside each habitat.
type Landmark = {
  name: string;
  x: number;
  z: number;
  color: string;
  mast: number;
  phase: number;
};

const LANDMARKS: Landmark[] = [
  { name: "PAATI'S KITCHEN", x: -4.5, z: -8.5, color: "#ffc66e", mast: 9, phase: 0 },
  { name: "GREENHOUSE", x: -25, z: -3, color: "#6ee1ad", mast: 5.5, phase: 1.3 },
  { name: "RESEARCH STATION", x: 26, z: -1.9, color: "#69c8ff", mast: 5.5, phase: 2.6 },
];

// The sign picture is drawn once in code.
function makeSignTexture(text: string, color: string): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = "#10161f";
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 112);

  let size = 46;
  ctx.font = "bold " + size + "px Arial, sans-serif";
  while (ctx.measureText(text).width > 440 && size > 20) {
    size -= 2;
    ctx.font = "bold " + size + "px Arial, sans-serif";
  }
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 256, 66);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function SettlementSign({ item }: { item: Landmark }) {
  const y = useMemo(() => getLunarGroundHeight(item.x, item.z), [item.x, item.z]);
  const texture = useMemo(() => makeSignTexture(item.name, item.color), [item.name, item.color]);
  const lamp = useRef<THREE.MeshBasicMaterial>(null);

  useEffect(() => {
    return () => texture?.dispose();
  }, [texture]);

  useFrame((state) => {
    const material = lamp.current;
    if (!material) return;
    material.opacity = 0.55 + 0.45 * Math.sin(state.clock.elapsedTime * 2 + item.phase);
  });

  return (
    <group position={[item.x, y, item.z]}>
      {/* Beacon mast */}
      <mesh position={[-2.3, item.mast / 2, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.1, item.mast, 8]} />
        <meshStandardMaterial color="#8a949e" metalness={0.7} roughness={0.4} />
      </mesh>
      <mesh position={[-2.3, item.mast + 0.15, 0]}>
        <sphereGeometry args={[0.25, 12, 12]} />
        <meshBasicMaterial ref={lamp} color={item.color} transparent />
      </mesh>

      {/* Sign posts go below the ground line so they hold on slopes */}
      <mesh position={[-1.7, 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.05, 1.8, 8]} />
        <meshStandardMaterial color="#6d7782" metalness={0.7} roughness={0.5} />
      </mesh>
      <mesh position={[1.7, 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.05, 1.8, 8]} />
        <meshStandardMaterial color="#6d7782" metalness={0.7} roughness={0.5} />
      </mesh>

      {/* Sign board: a dark back plus the picture on the front */}
      <mesh position={[0, 1.75, 0]} castShadow>
        <boxGeometry args={[3.7, 0.95, 0.08]} />
        <meshStandardMaterial color="#1a212b" metalness={0.5} roughness={0.6} />
      </mesh>
      <mesh position={[0, 1.75, 0.05]}>
        <planeGeometry args={[3.6, 0.9]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
    </group>
  );
}

export default function SettlementLandmarks() {
  return (
    <group>
      {LANDMARKS.map((item) => (
        <SettlementSign key={item.name} item={item} />
      ))}
    </group>
  );
}
