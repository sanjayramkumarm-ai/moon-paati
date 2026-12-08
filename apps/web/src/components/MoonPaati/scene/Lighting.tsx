"use client";

import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

// Any ref with a position works, so this file does not depend on MoonWorld.tsx.
type PlayerPosition = { current: THREE.Vector3 };

const SHADOW_MAP = 1536;

// The sun follows the player, so the shadow map covers a small area around them.
// Before, it covered the whole 220-unit moon, which made shadows blurry.
export const SUN_OFFSET = { x: -58, y: 32, z: 6 };
const SUN_SNAP = 0.5;

function SunLight({ playerPosition }: { playerPosition: PlayerPosition }) {
  const light = useRef<THREE.DirectionalLight>(null);

  useEffect(() => {
    light.current?.shadow.camera.updateProjectionMatrix();
  }, []);

  useFrame(() => {
    const sun = light.current;
    if (!sun) return;
    // Snapping stops the shadow edges from shimmering while you walk.
    const x = Math.round(playerPosition.current.x / SUN_SNAP) * SUN_SNAP;
    const z = Math.round(playerPosition.current.z / SUN_SNAP) * SUN_SNAP;
    sun.target.position.set(x, 0, z);
    sun.position.set(x + SUN_OFFSET.x, SUN_OFFSET.y, z + SUN_OFFSET.z);
    sun.target.updateMatrixWorld();
  });

  return (
    <directionalLight
      ref={light}
      position={[SUN_OFFSET.x, SUN_OFFSET.y, SUN_OFFSET.z]}
      intensity={SUN}
      color="#fff1d5"
      castShadow
      shadow-mapSize-width={SHADOW_MAP}
      shadow-mapSize-height={SHADOW_MAP}
      shadow-camera-left={-40}
      shadow-camera-right={40}
      shadow-camera-top={40}
      shadow-camera-bottom={-40}
      shadow-camera-near={1}
      shadow-camera-far={140}
      shadow-bias={-0.00015}
      shadow-normalBias={0.035}
    />
  );
}

// LIGHTING: lower AMBIENT/HEMISPHERE for darker shadows, raise them for brighter ones.
const AMBIENT = 0.55;
const HEMISPHERE = 0.35;
const SUN = 3.2;
const EARTHSHINE = 0.3;

// Everything that lights the scene: sky colour, fog, sun, fill light and earthshine.
export default function SceneLighting({ playerPosition }: { playerPosition: PlayerPosition }) {
  return (
    <>
      <color attach="background" args={["#080d18"]} />
      <fog attach="fog" args={["#0a101b", 85, 200]} />

      <ambientLight intensity={AMBIENT} />
      <SunLight playerPosition={playerPosition} />
      <hemisphereLight args={["#8ba8cc", "#34343b", HEMISPHERE]} />
      <directionalLight position={[0, 22, -60]} intensity={EARTHSHINE} color="#6f8fc4" />
    </>
  );
}
