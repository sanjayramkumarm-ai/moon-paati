"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { CRATER_DATA, HABITAT_COLLIDERS, getLunarGroundHeight } from "./world";

// 13.5: stars sit on a big dome that follows the camera, so they never shift when you walk.
export function Stars() {
  const dome = useRef<THREE.Group>(null);

  const geometry = useMemo(() => {
    const count = 2600;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const radius = 190;
    let seed = 42;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const tint = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const angle = random() * Math.PI * 2;
      const up = random() * 0.97 - 0.04;
      const flat = Math.sqrt(1 - up * up);
      positions[i * 3] = Math.cos(angle) * flat * radius;
      positions[i * 3 + 1] = up * radius;
      positions[i * 3 + 2] = Math.sin(angle) * flat * radius;

      const kind = random();
      tint.set(kind < 0.2 ? "#ffd7ab" : kind < 0.45 ? "#b5ceff" : "#ffffff");
      tint.multiplyScalar(0.45 + random() * 0.55);
      colors[i * 3] = tint.r;
      colors[i * 3 + 1] = tint.g;
      colors[i * 3 + 2] = tint.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return geo;
  }, []);

  useFrame((state) => {
    dome.current?.position.copy(state.camera.position);
  });

  return (
    <group ref={dome}>
      <points geometry={geometry} frustumCulled={false}>
        <pointsMaterial size={1.9} sizeAttenuation={false} vertexColors fog={false} depthWrite={false} />
      </points>
    </group>
  );
}

// 13.5: Earth picture with oceans, continents, ice caps and clouds, drawn once in code.
type RGB = [number, number, number];
const mixRGB = (p: RGB, q: RGB, t: number): RGB => [
  p[0] + (q[0] - p[0]) * t,
  p[1] + (q[1] - p[1]) * t,
  p[2] + (q[2] - p[2]) * t,
];

function makeEarthTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const w = 512;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const layer = (cx: number, cy: number) => {
    const grid = Array.from({ length: cx * cy }, () => random());
    const smooth = (t: number) => t * t * (3 - 2 * t);
    return (px: number, py: number) => {
      const gx = (px / w) * cx;
      const gy = (py / h) * cy;
      const x0 = Math.floor(gx);
      const y0 = Math.floor(gy);
      const tx = smooth(gx - x0);
      const ty = smooth(gy - y0);
      const at = (x: number, y: number) => grid[(y % cy) * cx + (x % cx)] ?? 0;
      const top = at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx;
      const bottom = at(x0, y0 + 1) * (1 - tx) + at(x0 + 1, y0 + 1) * tx;
      return top * (1 - ty) + bottom * ty;
    };
  };

  const shapeA = layer(4, 2);
  const shapeB = layer(8, 4);
  const shapeC = layer(16, 8);
  const tone = layer(10, 5);
  const cloudA = layer(6, 3);
  const cloudB = layer(14, 7);
  const image = ctx.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const land = shapeA(x, y) * 0.5 + shapeB(x, y) * 0.32 + shapeC(x, y) * 0.18;
      const lat = Math.abs(y / h - 0.5) * 2;
      let rgb: RGB;

      if (land > 0.53) {
        rgb = mixRGB([62, 125, 62], [150, 128, 80], Math.min(1, tone(x, y) * 1.3));
        if (land > 0.66) rgb = mixRGB(rgb, [120, 105, 85], 0.5);
      } else {
        rgb = mixRGB([12, 52, 110], [26, 96, 160], Math.min(1, Math.max(0, (land - 0.35) * 4)));
      }

      if (lat > 0.86) rgb = mixRGB(rgb, [240, 245, 250], Math.min(1, (lat - 0.86) * 14));

      const cloud = cloudA(x, y) * 0.6 + cloudB(x, y) * 0.4;
      if (cloud > 0.58) rgb = mixRGB(rgb, [255, 255, 255], Math.min(0.9, (cloud - 0.58) * 3));

      const i = (y * w + x) * 4;
      image.data[i] = Math.round(rgb[0]);
      image.data[i + 1] = Math.round(rgb[1]);
      image.data[i + 2] = Math.round(rgb[2]);
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function Earth() {
  const spin = useRef<THREE.Group>(null);
  const texture = useMemo(() => makeEarthTexture(), []);

  useFrame((_, delta) => {
    if (spin.current) spin.current.rotation.y += delta * 0.02;
  });

  return (
    <group position={[0, 43, -112]}>
      <group ref={spin}>
        <mesh>
          <sphereGeometry args={[13, 64, 64]} />
          <meshStandardMaterial
            map={texture}
            emissiveMap={texture}
            emissive="#ffffff"
            emissiveIntensity={0.35}
            roughness={0.9}
            metalness={0}
            fog={false}
          />
        </mesh>
      </group>

      {/* Atmospheric blue halo */}
      <mesh scale={1.055}>
        <sphereGeometry args={[13, 64, 64]} />
        <meshBasicMaterial
          color="#79caff"
          transparent
          opacity={0.16}
          side={THREE.BackSide}
          depthWrite={false}
          fog={false}
        />
      </mesh>
    </group>
  );
}

// 13.3/13.4: professional detail layer for the habitats.
type DetailProps = {
  accent: string;
  ringRadius: number;
  ringY: number;
  solarZ: number;
  dish: [number, number, number];
  wallRadius?: number;
  wallY?: number;
  wallHeight?: number;
};

function ModuleDetails({ accent, ringRadius, ringY, solarZ, dish, wallRadius, wallY, wallHeight }: DetailProps) {
  const seams = useMemo(() => {
    const list: { x: number; z: number; a: number }[] = [];
    if (wallRadius === undefined) return list;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const fromFront = Math.min(a, Math.PI * 2 - a);
      if (fromFront < 1.0) continue; // keep windows and doors clear
      list.push({ x: Math.sin(a) * wallRadius, z: Math.cos(a) * wallRadius, a });
    }
    return list;
  }, [wallRadius]);

  return (
    <group>
      {/* Glowing ring around the foundation */}
      <mesh position={[0, ringY, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[ringRadius, 0.05, 8, 64]} />
        <meshBasicMaterial color={accent} />
      </mesh>

      {/* Wall panel seams */}
      {seams.map((s) => (
        <mesh key={s.a} position={[s.x, wallY ?? 2, s.z]} rotation={[0, s.a, 0]}>
          <boxGeometry args={[0.07, wallHeight ?? 2, 0.14]} />
          <meshStandardMaterial color="#2c333c" metalness={0.7} roughness={0.5} />
        </mesh>
      ))}

      {/* Solar panels behind the building */}
      <group position={[0, 0, solarZ]}>
        {[-2.4, 2.4].map((x) => (
          <group key={x} position={[x, 0, 0]}>
            <mesh position={[0, 0.2, 0]} castShadow>
              <cylinderGeometry args={[0.07, 0.09, 2.4, 8]} />
              <meshStandardMaterial color="#7d8791" metalness={0.7} roughness={0.4} />
            </mesh>
            <group position={[0, 1.5, 0]} rotation={[-0.55, 0, 0]}>
              <mesh castShadow>
                <boxGeometry args={[3, 0.07, 1.7]} />
                <meshStandardMaterial color="#1a2c52" metalness={0.8} roughness={0.25} emissive="#0d1a38" emissiveIntensity={0.4} />
              </mesh>
              {[-1, 0, 1].map((gx) => (
                <mesh key={gx} position={[gx, 0.01, 0]}>
                  <boxGeometry args={[0.03, 0.085, 1.7]} />
                  <meshStandardMaterial color="#8fa3c7" metalness={0.6} roughness={0.4} />
                </mesh>
              ))}
              <mesh position={[0, 0.01, 0]}>
                <boxGeometry args={[3, 0.085, 0.03]} />
                <meshStandardMaterial color="#8fa3c7" metalness={0.6} roughness={0.4} />
              </mesh>
            </group>
          </group>
        ))}
      </group>

      {/* Satellite dish */}
      <group position={dish} rotation={[0, 0.6, 0]}>
        <mesh position={[0, 0.5, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.09, 1.6, 8]} />
          <meshStandardMaterial color="#aeb8c4" metalness={0.8} roughness={0.35} />
        </mesh>
        <mesh position={[0, 1.4, 0]} rotation={[Math.PI - 0.5, 0, 0]} castShadow>
          <sphereGeometry args={[0.75, 24, 12, 0, Math.PI * 2, 0, Math.PI / 3]} />
          <meshStandardMaterial color="#d9dee3" metalness={0.6} roughness={0.35} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 1.75, 0.2]}>
          <sphereGeometry args={[0.08, 8, 8]} />
          <meshBasicMaterial color={accent} />
        </mesh>
      </group>
    </group>
  );
}

// Tomatoes sit outside the leaves so they can be seen through the glass.
const TOMATO_BED_X = [-2.1, 0, 2.1];
const TOMATO_PLANT_Z = [-1.1, 0, 1.1];
const TOMATOES_PER_PLANT = 6;

function GreenhouseTomatoes() {
  const mesh = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const instances = mesh.current;
    if (!instances) return;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const shades = ["#d6341f", "#e8541e", "#d6341f", "#e8851e", "#d6341f", "#8fbf4a"];
    let n = 0;

    TOMATO_BED_X.forEach((bx, i) => {
      TOMATO_PLANT_Z.forEach((pz, j) => {
        for (let k = 0; k < TOMATOES_PER_PLANT; k++) {
          const angle = (k / TOMATOES_PER_PLANT) * Math.PI * 2 + i * 0.7 + j * 1.1;
          const reach = 0.5 + (k % 2) * 0.06;
          dummy.position.set(
            bx + Math.cos(angle) * reach,
            1.95 + (k % 3) * 0.1,
            0.5 + pz + Math.sin(angle) * reach
          );
          const size = 0.15 + ((i + j + k) % 3) * 0.015;
          dummy.scale.set(size, size, size);
          dummy.updateMatrix();
          instances.setMatrixAt(n, dummy.matrix);
          color.set(shades[k % shades.length] ?? "#d6341f");
          instances.setColorAt(n, color);
          n++;
        }
      });
    });

    instances.count = n;
    instances.instanceMatrix.needsUpdate = true;
    if (instances.instanceColor) instances.instanceColor.needsUpdate = true;
  }, []);

  return (
    <instancedMesh
      ref={mesh}
      args={[undefined, undefined, TOMATO_BED_X.length * TOMATO_PLANT_Z.length * TOMATOES_PER_PLANT]}
      frustumCulled={false}
    >
      <sphereGeometry args={[1, 12, 10]} />
      <meshStandardMaterial roughness={0.35} emissive="#5a1208" emissiveIntensity={0.6} />
    </instancedMesh>
  );
}

export function Crater({
  x,
  z,
  radius,
}: {
  x: number;
  z: number;
  radius: number;
}) {
  return (
    <group position={[x, 0.035, z]} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh>
        <circleGeometry args={[radius, 48]} />
        <meshStandardMaterial color="#555a62" roughness={1} />
      </mesh>
      <mesh position={[0, 0, 0.025]}>
        <ringGeometry args={[radius * 0.78, radius, 48]} />
        <meshStandardMaterial color="#8b8b89" roughness={1} />
      </mesh>
    </group>
  );
}

// 13.1: rocks sit on the real ground height and are drawn as one batch (cheap).
const ROCK_COUNT = 220;
const RIM_ROCKS = 8;
const ROCK_CAPACITY = ROCK_COUNT + CRATER_DATA.length * RIM_ROCKS;

export function Rocks() {
  const mesh = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const instances = mesh.current;
    if (!instances) return;

    let seed = 17;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    let placed = 0;

    for (let attempt = 0; attempt < ROCK_COUNT * 20 && placed < ROCK_COUNT; attempt++) {
      const x = (random() - 0.5) * 150;
      const z = (random() - 0.5) * 150;

      // Keep rocks out of the buildings and away from the start position.
      if (HABITAT_COLLIDERS.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r + 3)) continue;
      if (Math.hypot(x, z - 12) < 5) continue;

      // Many small pebbles, a few big boulders.
      const scale = 0.12 + Math.pow(random(), 3) * 1.3;

      dummy.position.set(x, getLunarGroundHeight(x, z) + scale * 0.15, z);
      dummy.rotation.set(random() * Math.PI, random() * Math.PI * 0.7, 0);
      dummy.scale.set(scale * 1.3, scale * 0.7, scale);
      dummy.updateMatrix();
      instances.setMatrixAt(placed, dummy.matrix);

      color.set("#73747a").multiplyScalar(0.75 + random() * 0.5);
      instances.setColorAt(placed, color);
      placed++;
    }

    // 13.2: boulders around each crater rim.
    for (const [cx, cz, craterRadius] of CRATER_DATA) {
      for (let k = 0; k < RIM_ROCKS; k++) {
        const angle = random() * Math.PI * 2;
        const distance = craterRadius * (0.88 + random() * 0.4);
        const x = cx + Math.cos(angle) * distance;
        const z = cz + Math.sin(angle) * distance;
        if (Math.hypot(x, z - 12) < 5) continue;
        if (HABITAT_COLLIDERS.some(([hx, hz, r]) => Math.hypot(x - hx, z - hz) < r + 3)) continue;

        const scale = 0.15 + Math.pow(random(), 2) * 0.6;
        dummy.position.set(x, getLunarGroundHeight(x, z) + scale * 0.15, z);
        dummy.rotation.set(random() * Math.PI, random() * Math.PI * 0.7, 0);
        dummy.scale.set(scale * 1.3, scale * 0.7, scale);
        dummy.updateMatrix();
        instances.setMatrixAt(placed, dummy.matrix);

        color.set("#73747a").multiplyScalar(0.75 + random() * 0.5);
        instances.setColorAt(placed, color);
        placed++;
      }
    }

    instances.count = placed;
    instances.instanceMatrix.needsUpdate = true;
    if (instances.instanceColor) instances.instanceColor.needsUpdate = true;
  }, []);

  return (
    <instancedMesh
      ref={mesh}
      args={[undefined, undefined, ROCK_CAPACITY]}
      castShadow
      receiveShadow
      frustumCulled={false}
    >
      <dodecahedronGeometry args={[1, 0]} />
      <meshStandardMaterial roughness={1} flatShading />
    </instancedMesh>
  );
}

// PHASE 8.3 — INDIVIDUAL LUNAR HABITAT ARCHITECTURE

export function PaatiKitchenHabitat() {
  return (
    <group>
      <ModuleDetails accent="#ffc66e" ringRadius={5.3} ringY={0.78} solarZ={-7.6} dish={[-1.8, 7.9, -1.5]} wallRadius={4.27} wallY={2.65} wallHeight={4.0} />
      {/* Reinforced circular foundation */}
      <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[5.2, 5.5, 0.75, 32]} />
        <meshStandardMaterial color="#505866" metalness={0.55} roughness={0.7} />
      </mesh>

      {/* Main rounded kitchen pressure module */}
      <mesh position={[0, 2.65, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[4.15, 4.35, 4.2, 32]} />
        <meshStandardMaterial color="#c8b99e" metalness={0.3} roughness={0.65} />
      </mesh>

      {/* Rounded upper roof */}
      <mesh position={[0, 4.72, 0]} castShadow>
        <sphereGeometry args={[4.12, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#ddd0b8" metalness={0.35} roughness={0.55} />
      </mesh>

      {/* Reinforced roof ring */}
      <mesh position={[0, 4.65, 0]}>
        <torusGeometry args={[4.08, 0.13, 10, 48]} />
        <meshStandardMaterial color="#727985" metalness={0.75} roughness={0.35} />
      </mesh>

      {/* Warm kitchen windows */}
      {[-2.55, 2.55].map((x) => (
        <group key={x} position={[x, 2.8, 3.82]}>
          <mesh castShadow>
            <boxGeometry args={[1.55, 1.55, 0.22]} />
            <meshStandardMaterial color="#5a5145" metalness={0.65} />
          </mesh>
          <mesh position={[0, 0, 0.13]}>
            <boxGeometry args={[1.32, 1.32, 0.06]} />
            <meshStandardMaterial
              color="#ffc979"
              emissive="#ff9c32"
              emissiveIntensity={1.5}
              roughness={0.2}
            />
          </mesh>
        </group>
      ))}

      {/* Main airlock frame */}
      <mesh position={[0, 1.75, 4.15]} castShadow>
        <boxGeometry args={[2.15, 3.1, 0.38]} />
        <meshStandardMaterial color="#8c7961" metalness={0.7} roughness={0.4} />
      </mesh>

      {/* Airlock door */}
      <mesh position={[0, 1.72, 4.37]}>
        <boxGeometry args={[1.55, 2.65, 0.12]} />
        <meshStandardMaterial color="#252d38" metalness={0.7} roughness={0.35} />
      </mesh>

      {/* Airlock door glass */}
      <mesh position={[0, 2.35, 4.45]}>
        <boxGeometry args={[0.85, 0.65, 0.035]} />
        <meshStandardMaterial
          color="#f2c878"
          emissive="#e7a64d"
          emissiveIntensity={0.8}
        />
      </mesh>

      {/* Entrance steps */}
      {[0, 1, 2].map((step) => (
        <mesh key={step} position={[0, 0.22 + step * 0.17, 4.75 + step * 0.48]}>
          <boxGeometry args={[2.7 - step * 0.25, 0.28, 0.75]} />
          <meshStandardMaterial color="#858b94" metalness={0.6} roughness={0.7} />
        </mesh>
      ))}

      {/* Golden illuminated sign panel */}
      <mesh position={[0, 4.05, 4.12]}>
        <boxGeometry args={[2.9, 0.7, 0.14]} />
        <meshStandardMaterial
          color="#4a3020"
          emissive="#b56b27"
          emissiveIntensity={0.8}
          metalness={0.4}
        />
      </mesh>

      {/* Roof communication equipment */}
      <mesh position={[0, 5.7, 0]}>
        <cylinderGeometry args={[0.12, 0.12, 1.8, 12]} />
        <meshStandardMaterial color="#aeb8c4" metalness={0.8} />
      </mesh>

      <mesh position={[0, 6.65, 0]}>
        <sphereGeometry args={[0.15, 12, 12]} />
        <meshBasicMaterial color="#ffc66e" />
      </mesh>

      {/* Exterior warm lamps */}
      {[-3.5, 3.5].map((x) => (
        <mesh key={x} position={[x, 1.2, 3.95]}>
          <boxGeometry args={[0.18, 0.85, 0.16]} />
          <meshStandardMaterial
            color="#ffca7c"
            emissive="#ffad45"
            emissiveIntensity={2}
          />
        </mesh>
      ))}
    </group>
  );
}

export function LunarGreenhouse() {
  return (
    <group>
      <ModuleDetails accent="#6ee1ad" ringRadius={4.95} ringY={0.72} solarZ={-7.4} dish={[-4.6, 0.7, -1]} wallRadius={4.12} wallY={1.15} wallHeight={1.1} />
      <GreenhouseTomatoes />
      {/* Circular greenhouse foundation */}
      <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[4.8, 5.1, 0.7, 32]} />
        <meshStandardMaterial color="#46575a" metalness={0.55} roughness={0.65} />
      </mesh>

      {/* Lower pressure wall */}
      <mesh position={[0, 1.15, 0]}>
        <cylinderGeometry args={[4.0, 4.2, 1.2, 32]} />
        <meshStandardMaterial color="#728e83" metalness={0.3} roughness={0.6} />
      </mesh>

      {/* Transparent glass dome */}
      <mesh position={[0, 1.75, 0]} castShadow>
        <sphereGeometry args={[4.05, 32, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshPhysicalMaterial
          color="#83d9c9"
          metalness={0.12}
          roughness={0.08}
          transparent
          opacity={0.38}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Geodesic-style structural dome grid */}
      <mesh position={[0, 1.75, 0]}>
        <sphereGeometry args={[4.09, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshBasicMaterial
          color="#a7e7d8"
          wireframe
          transparent
          opacity={0.48}
        />
      </mesh>

      {/* Greenhouse growing beds */}
      {[-2.1, 0, 2.1].map((x) => (
        <group key={x} position={[x, 0.95, 0.5]}>
          <mesh>
            <boxGeometry args={[1.15, 0.38, 3.6]} />
            <meshStandardMaterial color="#554b3d" roughness={0.95} />
          </mesh>

          {[-1.1, 0, 1.1].map((z) => (
            <group key={z} position={[0, 0.45, z]}>
              <mesh position={[0, 0.42, 0]}>
                <cylinderGeometry args={[0.06, 0.11, 0.85, 7]} />
                <meshStandardMaterial color="#57926a" roughness={0.9} />
              </mesh>
              {[-0.18, 0.18].map((side) => (
                <mesh key={side} position={[side, 0.65, 0]}>
                  <sphereGeometry args={[0.22, 8, 6]} />
                  <meshStandardMaterial
                    color="#74bd75"
                    emissive="#183e22"
                    emissiveIntensity={0.3}
                  />
                </mesh>
              ))}
            </group>
          ))}
        </group>
      ))}

      {/* Greenhouse grow lights */}
      {[ -2, 0, 2 ].map((x) => (
        <mesh key={x} position={[x, 3.7, 0]}>
          <boxGeometry args={[0.65, 0.08, 1.8]} />
          <meshStandardMaterial
            color="#76dfc4"
            emissive="#39d9ac"
            emissiveIntensity={1.5}
          />
        </mesh>
      ))}

      {/* Airlock */}
      <mesh position={[0, 1.35, 4.05]}>
        <boxGeometry args={[1.5, 2.1, 0.3]} />
        <meshStandardMaterial color="#617b75" metalness={0.6} />
      </mesh>

      <mesh position={[0, 1.35, 4.23]}>
        <boxGeometry args={[0.9, 1.6, 0.06]} />
        <meshStandardMaterial color="#183d3b" emissive="#1a6960" emissiveIntensity={0.5} />
      </mesh>

      {/* Side environmental control unit */}
      <mesh position={[4.15, 1.2, 0]}>
        <boxGeometry args={[0.8, 1.3, 1.4]} />
        <meshStandardMaterial color="#899b91" metalness={0.65} roughness={0.55} />
      </mesh>
    </group>
  );
}

export function ResearchStation() {
  return (
    <group>
      <ModuleDetails accent="#69c8ff" ringRadius={5.3} ringY={0.72} solarZ={-7.6} dish={[6.4, 0, -1]} />
      {/* Reinforced landing foundation */}
      <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[5.0, 5.3, 0.7, 32]} />
        <meshStandardMaterial color="#535d69" metalness={0.65} roughness={0.65} />
      </mesh>

      {/* Main laboratory module */}
      <mesh position={[0, 2.15, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[3.85, 4.05, 3.5, 32]} />
        <meshStandardMaterial color="#aeb8c2" metalness={0.48} roughness={0.5} />
      </mesh>

      {/* Rounded module roof */}
      <mesh position={[0, 3.9, 0]}>
        <sphereGeometry args={[3.82, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#d0d6dc" metalness={0.5} roughness={0.45} />
      </mesh>

      {/* Blue laboratory windows */}
      {[-2.1, 0, 2.1].map((x) => (
        <group key={x} position={[x, 2.35, 3.7]}>
          <mesh>
            <boxGeometry args={[1.35, 1.05, 0.18]} />
            <meshStandardMaterial color="#3e596b" metalness={0.7} />
          </mesh>
          <mesh position={[0, 0, 0.12]}>
            <boxGeometry args={[1.12, 0.82, 0.04]} />
            <meshStandardMaterial
              color="#65b9ec"
              emissive="#168bd2"
              emissiveIntensity={1.2}
            />
          </mesh>
        </group>
      ))}

      {/* Laboratory airlock */}
      <mesh position={[0, 1.4, 4.0]}>
        <boxGeometry args={[1.7, 2.4, 0.3]} />
        <meshStandardMaterial color="#647383" metalness={0.75} roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.4, 4.18]}>
        <boxGeometry args={[1.0, 1.8, 0.06]} />
        <meshStandardMaterial color="#1c3144" metalness={0.6} />
      </mesh>

      {/* Solar panel supports and panels */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 5.1, 1.5, -0.4]}>
          <mesh position={[0, 0.85, 0]}>
            <cylinderGeometry args={[0.09, 0.12, 1.7, 8]} />
            <meshStandardMaterial color="#aab4bd" metalness={0.8} />
          </mesh>
          <mesh position={[0, 1.75, 0]} rotation={[-0.18, 0, side * -0.15]}>
            <boxGeometry args={[3.1, 0.08, 2.0]} />
            <meshStandardMaterial color="#596d86" metalness={0.65} roughness={0.3} />
          </mesh>
          <mesh position={[0, 1.81, 0]} rotation={[-0.18, 0, side * -0.15]}>
            <boxGeometry args={[2.95, 0.035, 1.85]} />
            <meshStandardMaterial
              color="#174c80"
              metalness={0.5}
              roughness={0.25}
            />
          </mesh>

          {/* Solar panel grid lines */}
          {[-0.9, 0, 0.9].map((x) => (
            <mesh key={x} position={[x, 1.84, 0]}>
              <boxGeometry args={[0.035, 0.025, 1.82]} />
              <meshBasicMaterial color="#a4c9e8" />
            </mesh>
          ))}
        </group>
      ))}

      {/* Communication mast */}
      <mesh position={[0, 5.0, -0.5]}>
        <cylinderGeometry args={[0.09, 0.13, 2.8, 10]} />
        <meshStandardMaterial color="#c1cbd3" metalness={0.85} />
      </mesh>

      {/* Antenna dish */}
      <mesh position={[0, 5.85, -0.5]} rotation={[0.55, 0, 0]}>
        <sphereGeometry args={[0.85, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#d9dce0" metalness={0.75} roughness={0.3} side={THREE.DoubleSide} />
      </mesh>

      {/* Warning lights */}
      {[-3.3, 3.3].map((x) => (
        <mesh key={x} position={[x, 4.1, 0]}>
          <sphereGeometry args={[0.13, 12, 12]} />
          <meshBasicMaterial color="#69c8ff" />
        </mesh>
      ))}
    </group>
  );
}

export function Habitat({
  position,
  name,
  color,
}: {
  position: [number, number, number];
  name: string;
  color: string;
}) {
  return (
    <group position={position}>
      {name === "Paati's Kitchen" ? (
        <PaatiKitchenHabitat />
      ) : name === "Greenhouse" ? (
        <LunarGreenhouse />
      ) : name === "Research Station" ? (
        <ResearchStation />
      ) : (
        <mesh position={[0, 2, 0]}>
          <cylinderGeometry args={[4, 4, 4, 24]} />
          <meshStandardMaterial color={color} roughness={0.7} />
        </mesh>
      )}
    </group>
  );
}

// PERFORMANCE: fewer segments means fewer triangles. 320 was the original.
// 13.1: dust grain. Soft patches plus fine grain, drawn once in code. Change DUST_REPEAT for bigger or smaller grain.
const DUST_REPEAT = 40;

function makeDustTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  let seed = 4242;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Value noise that repeats at the edges, so tiles join without seams.
  const layer = (cells: number) => {
    const grid = Array.from({ length: cells * cells }, () => random());
    const smooth = (t: number) => t * t * (3 - 2 * t);
    return (px: number, py: number) => {
      const gx = (px / size) * cells;
      const gy = (py / size) * cells;
      const x0 = Math.floor(gx);
      const y0 = Math.floor(gy);
      const tx = smooth(gx - x0);
      const ty = smooth(gy - y0);
      const at = (x: number, y: number) => grid[(y % cells) * cells + (x % cells)] ?? 0;
      const top = at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx;
      const bottom = at(x0, y0 + 1) * (1 - tx) + at(x0 + 1, y0 + 1) * tx;
      return top * (1 - ty) + bottom * ty;
    };
  };

  const soft = layer(8);
  const medium = layer(32);
  const grain = layer(128);
  const image = ctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const v = soft(x, y) * 0.45 + medium(x, y) * 0.3 + grain(x, y) * 0.25;
      const shade = Math.round(255 * (0.74 + v * 0.26));
      const i = (y * size + x) * 4;
      image.data[i] = shade;
      image.data[i + 1] = shade;
      image.data[i + 2] = shade;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(DUST_REPEAT, DUST_REPEAT);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

const TERRAIN_SEGMENTS = 240;

export function LunarTerrain() {
  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(220, 220, TERRAIN_SEGMENTS, TERRAIN_SEGMENTS);
    geo.rotateX(-Math.PI / 2);

    const positions = geo.getAttribute("position");
    if (!(positions instanceof THREE.BufferAttribute)) {
      throw new Error("Lunar terrain position attribute is missing.");
    }
    const colors: number[] = [];

    const lowColor = new THREE.Color("#55565b");
    const midColor = new THREE.Color("#85817c");
    const highColor = new THREE.Color("#aaa49a");

    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const z = positions.getZ(i);

      const broad =
        Math.sin(x * 0.075) * Math.cos(z * 0.065) * 0.85;

      const medium =
        Math.sin(x * 0.21 + z * 0.13) * 0.24 +
        Math.cos(z * 0.24 - x * 0.11) * 0.20;

      const fine =
        Math.sin(x * 0.83 + z * 0.71) * 0.035 +
        Math.cos(x * 1.13 - z * 0.92) * 0.025;

      const height = broad + medium + fine;

      // Sculpt real impact craters into the lunar terrain.
      let craterHeight = 0;
      let craterShade = 0;

      for (const [cx, cz, radius] of CRATER_DATA) {
        const dx = x - cx;
        const dz = z - cz;
        const radial = Math.sqrt(dx * dx + dz * dz) / radius;

        if (radial < 1.35) {
          // Deep central bowl.
          const bowl =
            -Math.pow(Math.max(0, 1 - radial * radial), 1.4)
            * radius * 0.48;

          // Raised rocky crater rim.
          const rim =
            Math.exp(-Math.pow((radial - 0.94) / 0.10, 2))
            * radius * 0.20;

          // Low ejecta ridge beyond the rim.
          const ejecta =
            Math.exp(-Math.pow((radial - 1.13) / 0.16, 2))
            * radius * 0.055;

          craterHeight += bowl + rim + ejecta;

          // 13.2: dark crater floor, bright rim.
          craterShade +=
            -Math.max(0, 1 - radial * radial) * 0.22 +
            Math.exp(-Math.pow((radial - 0.94) / 0.14, 2)) * 0.12;
        }
      }

      const finalHeight = height + craterHeight;
      positions.setY(i, finalHeight);

      const variation = THREE.MathUtils.clamp(
        0.48 + finalHeight * 0.35 +
        Math.sin(x * 0.17) * Math.cos(z * 0.19) * 0.08,
        0,
        1
      );

      const color = variation < 0.5
        ? lowColor.clone().lerp(midColor, variation * 2)
        : midColor.clone().lerp(highColor, (variation - 0.5) * 2);

      color.multiplyScalar(1 + THREE.MathUtils.clamp(craterShade, -0.4, 0.25));
      colors.push(color.r, color.g, color.b);
    }

    geo.setAttribute(
      "color",
      new THREE.Float32BufferAttribute(colors, 3)
    );

    positions.needsUpdate = true;
    geo.computeVertexNormals();

    return geo;
  }, []);

  const dust = useMemo(() => makeDustTexture(), []);

  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial
        vertexColors
        map={dust}
        roughness={1}
        metalness={0}
      />
    </mesh>
  );
}

// PHASE 8.4 — CONNECTED LUNAR SETTLEMENT

export function LunarCorridor({
  start,
  end,
}: {
  start: [number, number, number];
  end: [number, number, number];
}) {
  const dx = end[0] - start[0];
  const dz = end[2] - start[2];

  const distance = Math.sqrt(dx * dx + dz * dz);
  const length = Math.max(2, distance - 10.5);
  const angle = Math.atan2(dx, dz);

  return (
    <group
      position={[
        (start[0] + end[0]) / 2,
        2.25,
        (start[2] + end[2]) / 2,
      ]}
      rotation={[0, angle, 0]}
    >
      {/* Pressurised tunnel body */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.88, 0.88, length, 24, 1, true]} />
        <meshPhysicalMaterial
          color="#9eabb4"
          metalness={0.62}
          roughness={0.35}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Internal walkway floor */}
      <mesh position={[0, -0.78, 0]}>
        <boxGeometry args={[1.15, 0.12, length]} />
        <meshStandardMaterial color="#444e5b" metalness={0.45} roughness={0.7} />
      </mesh>

      {/* Reinforced tunnel end rings */}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[0, 0, side * length / 2]}
        >
          <torusGeometry args={[0.88, 0.13, 10, 28]} />
          <meshStandardMaterial
            color="#d0b47c"
            metalness={0.75}
            roughness={0.32}
          />
        </mesh>
      ))}

      {/* Illuminated tunnel windows */}
      {Array.from({ length: 5 }, (_, i) => (
        <mesh
          key={i}
          position={[
            0,
            0.77,
            -length / 2 + ((i + 1) * length) / 6,
          ]}
        >
          <boxGeometry args={[0.48, 0.09, 0.65]} />
          <meshStandardMaterial
            color="#a9e2ed"
            emissive="#55c8e5"
            emissiveIntensity={1.1}
          />
        </mesh>
      ))}

      {/* Interior guidance lights */}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * 0.55, -0.55, 0]}
        >
          <boxGeometry args={[0.08, 0.08, length * 0.88]} />
          <meshBasicMaterial color="#e6bd78" />
        </mesh>
      ))}
    </group>
  );
}

export function OxygenUnit({
  position,
}: {
  position: [number, number, number];
}) {
  return (
    <group position={position}>
      {/* Protective equipment base */}
      <mesh position={[0, 0.16, 0]}>
        <cylinderGeometry args={[1.0, 1.1, 0.32, 20]} />
        <meshStandardMaterial color="#59636d" metalness={0.7} roughness={0.55} />
      </mesh>

      {/* Oxygen pressure tanks */}
      {[-0.42, 0.42].map((x) => (
        <group key={x} position={[x, 1.3, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.32, 0.32, 2.1, 16]} />
            <meshStandardMaterial color="#a9b7c0" metalness={0.7} roughness={0.38} />
          </mesh>

          <mesh position={[0, 1.08, 0]}>
            <sphereGeometry args={[0.32, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#d5dce0" metalness={0.7} />
          </mesh>

          <mesh position={[0, -1.08, 0]}>
            <sphereGeometry args={[0.32, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#7d8a94" metalness={0.7} />
          </mesh>

          <mesh position={[0, 0.1, 0.34]}>
            <boxGeometry args={[0.22, 0.22, 0.06]} />
            <meshBasicMaterial color="#6ee1ad" />
          </mesh>
        </group>
      ))}

      {/* Connecting pressure pipe */}
      <mesh position={[0, 2.55, 0]}>
        <cylinderGeometry args={[0.09, 0.09, 0.3, 10]} />
        <meshStandardMaterial color="#d7b779" metalness={0.8} />
      </mesh>
    </group>
  );
}

export function LunarNavigationBeacon({
  position,
}: {
  position: [number, number, number];
}) {
  return (
    <group position={position}>
      <mesh position={[0, 0.35, 0]}>
        <cylinderGeometry args={[0.22, 0.32, 0.7, 12]} />
        <meshStandardMaterial color="#68717a" metalness={0.7} />
      </mesh>

      <mesh position={[0, 0.82, 0]}>
        <sphereGeometry args={[0.2, 14, 12]} />
        <meshStandardMaterial
          color="#f5c878"
          emissive="#ffb94f"
          emissiveIntensity={2}
        />
      </mesh>

      <pointLight
        position={[0, 0.9, 0]}
        color="#ffc77b"
        intensity={0.8}
        distance={5}
      />
    </group>
  );
}

// 13.5: big boulders on the outer ring of the world. One batch, no shadows.
const FAR_ROCK_COUNT = 70;

function FarRocks() {
  const mesh = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const instances = mesh.current;
    if (!instances) return;

    let seed = 99;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    let placed = 0;

    for (let attempt = 0; attempt < FAR_ROCK_COUNT * 10 && placed < FAR_ROCK_COUNT; attempt++) {
      const angle = random() * Math.PI * 2;
      const distance = 78 + random() * 24;
      const x = Math.cos(angle) * distance;
      const z = Math.sin(angle) * distance;
      if (Math.abs(x) > 104 || Math.abs(z) > 104) continue;

      const scale = 0.9 + Math.pow(random(), 2) * 2.6;
      dummy.position.set(x, getLunarGroundHeight(x, z) + scale * 0.2, z);
      dummy.rotation.set(random() * Math.PI, random() * Math.PI * 0.7, 0);
      dummy.scale.set(scale * 1.3, scale * 0.8, scale);
      dummy.updateMatrix();
      instances.setMatrixAt(placed, dummy.matrix);

      color.set("#6b6c72").multiplyScalar(0.7 + random() * 0.5);
      instances.setColorAt(placed, color);
      placed++;
    }

    instances.count = placed;
    instances.instanceMatrix.needsUpdate = true;
    if (instances.instanceColor) instances.instanceColor.needsUpdate = true;
  }, []);

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, FAR_ROCK_COUNT]} frustumCulled={false}>
      <dodecahedronGeometry args={[1, 0]} />
      <meshStandardMaterial roughness={1} flatShading />
    </instancedMesh>
  );
}

export function LunarMountains() {
  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(240, 38, 160, 24);
    geo.rotateX(-Math.PI / 2);

    const positions = geo.attributes.position as THREE.BufferAttribute;

    const peaks: [number, number][] = [
      [-105, 8], [-82, 15], [-56, 9], [-28, 19],
      [2, 11], [31, 17], [62, 10], [91, 16], [113, 8],
    ];

    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const z = positions.getZ(i);

      let height = 1.2;

      for (const [peakX, peakHeight] of peaks) {
        const distance = (x - peakX) / 12;
        height += peakHeight * Math.exp(-distance * distance);
      }

      const depthFade = THREE.MathUtils.clamp(
        1 - Math.abs(z) / 23,
        0,
        1
      );

      const ruggedness =
        Math.sin(x * 0.34) * 0.9 +
        Math.cos(x * 0.71) * 0.45;

      positions.setY(
        i,
        height * depthFade + ruggedness * depthFade
      );
    }

    positions.needsUpdate = true;
    geo.computeVertexNormals();

    return geo;
  }, []);

  return (
    <>
      {/* Main distant mountain range */}
      <mesh
        geometry={geometry}
        position={[0, -1.1, -91]}
        receiveShadow
      >
        <meshStandardMaterial
          color="#77736e"
          roughness={1}
          flatShading
        />
      </mesh>

      {/* Second range, behind the main ridge */}
      <mesh
        geometry={geometry}
        position={[0, -1.8, -112]}
        scale={[1.1, 0.65, 0.8]}
        receiveShadow
      >
        <meshStandardMaterial
          color="#555761"
          roughness={1}
          flatShading
        />
      </mesh>

      {/* East and south ranges, so every direction has a horizon */}
      <mesh
        geometry={geometry}
        position={[105, -1.5, -3]}
        rotation={[0, -Math.PI / 2, 0]}
        scale={[0.8, 0.8, 0.75]}
        receiveShadow
      >
        <meshStandardMaterial color="#6a676c" roughness={1} flatShading />
      </mesh>

      <mesh
        geometry={geometry}
        position={[0, -1.4, 94]}
        rotation={[0, Math.PI, 0]}
        scale={[0.9, 0.75, 0.8]}
        receiveShadow
      >
        <meshStandardMaterial color="#625f66" roughness={1} flatShading />
      </mesh>

      <FarRocks />

      {/* Side mountain range */}
      <mesh
        geometry={geometry}
        position={[-105, -1.5, -3]}
        rotation={[0, Math.PI / 2, 0]}
        scale={[0.8, 0.8, 0.75]}
        receiveShadow
      >
        <meshStandardMaterial
          color="#68656a"
          roughness={1}
          flatShading
        />
      </mesh>
    </>
  );
}
