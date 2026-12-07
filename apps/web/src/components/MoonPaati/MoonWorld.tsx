"use client";
import { MISSION_STEPS, resolveInteraction } from "./missions";
import { MISSION_PLANS } from "./missionPlans";
import type { MissionId } from "./missionPlans";
import CookingGame from "./CookingGame";
import MissionComplete from "./MissionComplete";
import type { SaveState } from "./MissionComplete";
import { ApiError, completeMission } from "../../lib/api";

import { Canvas, useFrame } from "@react-three/fiber";
import { getGameState, setGameState, useGameState } from "@/lib/gameState";
import { Stats, useAnimations, useGLTF } from "@react-three/drei";
import { clone as cloneSkeleton } from "three/examples/jsm/utils/SkeletonUtils.js";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import * as THREE from "three";
import "./moon-world.css";

type Controls = {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
  jump: boolean;
};

type GameInput = MutableRefObject<Controls>;

type WorldProps = {
  viewMode: "back" | "eye";
  input: GameInput;
  playerPosition: MutableRefObject<THREE.Vector3>;
  collected?: string[];
};

function readMissionId(): MissionId {
  if (typeof window === "undefined") return "vegetable-hunt";
  const id = new URLSearchParams(window.location.search).get("mission");
  return id === "kitchen-setup" || id === "special-recipe" ? id : "vegetable-hunt";
}

const LANDMARKS = [
  { name: "Paati's Kitchen", position: new THREE.Vector3(0, 0, -17), description: "A warm kitchen waiting to welcome you." },
  { name: "Lunar Greenhouse", position: new THREE.Vector3(-19, 0, -10), description: "A place to grow fresh ingredients." },
  { name: "Research Station", position: new THREE.Vector3(19, 0, -8), description: "Explore the lunar research facility." },
];

const CRATER_DATA: [number, number, number][] = [
  [13, 5, 7],
  [-14, 3, 6],
  [3, -12, 5],
  [-17, -5, 5],
  [20, 12, 7],
  [-35, 23, 8],
  [37, -30, 6],
  [-45, -34, 5],
  [10, 42, 9],
  [48, 25, 4],
  [-17, -5, 5],
  [20, 12, 7],
  [-35, 23, 8],
  [37, -30, 6],
  [-45, -34, 5],
  [10, 42, 9],
  [48, 25, 4],
];
function Stars() {
  const positions = useMemo(() => {
    const values: number[] = [];
    let seed = 42;

    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 1200; i++) {
      values.push(
        (random() - 0.5) * 250,
        random() * 100 + 10,
        (random() - 0.5) * 250
      );
    }

    return new Float32Array(values);
  }, []);

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
      </bufferGeometry>
      <pointsMaterial color="#e7e8ed" size={0.22} sizeAttenuation />
    </points>
  );
}

function Earth() {
  return (
    <group position={[0, 43, -112]}>
      {/* Deep blue Earth */}
      <mesh>
        <sphereGeometry args={[13, 64, 64]} />
        <meshStandardMaterial
          color="#1769a6"
          roughness={0.88}
          metalness={0}
          emissive="#092b50"
          emissiveIntensity={0.28}
        />
      </mesh>

      {/* Atmospheric blue halo */}
      <mesh scale={1.055}>
        <sphereGeometry args={[13, 64, 64]} />
        <meshBasicMaterial
          color="#79caff"
          transparent
          opacity={0.13}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* Soft cloud layer */}
      <mesh scale={1.012}>
        <sphereGeometry args={[13, 48, 48]} />
        <meshStandardMaterial
          color="#dceeff"
          transparent
          opacity={0.12}
          roughness={1}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
function Crater({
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

function Rocks() {
  const rocks = useMemo(() => {
    let seed = 17;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    return Array.from({ length: 100 }, (_, i) => ({
      x: (random() - 0.5) * 150,
      z: (random() - 0.5) * 150,
      scale: 0.3 + random() * 1.2,
      rotation: random() * Math.PI,
      key: i,
    }));
  }, []);

  return (
    <group>
      {rocks.map((rock) => (
        <mesh
          key={rock.key}
          position={[rock.x, rock.scale * 0.35, rock.z]}
          rotation={[rock.rotation, rock.rotation * 0.7, 0]}
          scale={[rock.scale * 1.3, rock.scale * 0.7, rock.scale]}
          castShadow
        >
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color="#73747a" roughness={1} flatShading />
        </mesh>
      ))}
    </group>
  );
}

// PHASE 8.3 — INDIVIDUAL LUNAR HABITAT ARCHITECTURE

function PaatiKitchenHabitat() {
  return (
    <group>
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

function LunarGreenhouse() {
  return (
    <group>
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
          transmission={0.72}
          thickness={0.35}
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

function ResearchStation() {
  return (
    <group>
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

function Habitat({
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
// Circular blockers matching the three habitat footprints.
const HABITAT_COLLIDERS: [number, number, number][] = [
  [0, -19, 5.8],
  [-21, -11, 5.4],
  [22, -9, 5.6],
];

function pushOutOfHabitats(position: THREE.Vector3, margin: number) {
  for (const [cx, cz, radius] of HABITAT_COLLIDERS) {
    const dx = position.x - cx;
    const dz = position.z - cz;
    const distance = Math.sqrt(dx * dx + dz * dz);
    const limit = radius + margin;

    if (distance < limit) {
      if (distance < 0.0001) {
        position.x = cx + limit;
      } else {
        position.x = cx + (dx / distance) * limit;
        position.z = cz + (dz / distance) * limit;
      }
    }
  }
}

// Mouse-controlled camera. yaw turns the view, pitch tilts it, distance zooms it.
const cameraLook = { yaw: Math.PI, pitch: 0.28, distance: 7.3 };

// 12.4: the aim point eases to its target, and the field of view eases per view.
const smoothLook = new THREE.Vector3();
const FOV_BACK = 55;
const FOV_EYE = 68;

function getLunarGroundHeight(x: number, z: number) {
  const broad =
    Math.sin(x * 0.075) * Math.cos(z * 0.065) * 0.85;

  const medium =
    Math.sin(x * 0.21 + z * 0.13) * 0.24 +
    Math.cos(z * 0.24 - x * 0.11) * 0.20;

  const fine =
    Math.sin(x * 0.83 + z * 0.71) * 0.035 +
    Math.cos(x * 1.13 - z * 0.92) * 0.025;

  let craterHeight = 0;

  for (const [cx, cz, radius] of CRATER_DATA) {
    const dx = x - cx;
    const dz = z - cz;
    const radial = Math.sqrt(dx * dx + dz * dz) / radius;

    if (radial < 1.35) {
      const bowl =
        -Math.pow(Math.max(0, 1 - radial * radial), 1.4)
        * radius * 0.48;

      const rim =
        Math.exp(-Math.pow((radial - 0.94) / 0.10, 2))
        * radius * 0.20;

      const ejecta =
        Math.exp(-Math.pow((radial - 1.13) / 0.16, 2))
        * radius * 0.055;

      craterHeight += bowl + rim + ejecta;
    }
  }

  return broad + medium + fine + craterHeight;
}

function Astronaut({ input, playerPosition, viewMode }: WorldProps) {
  const player = useRef<THREE.Group>(null);
  const modelRoot = useRef<THREE.Group>(null);
  const activeAction = useRef<THREE.AnimationAction | null>(null);
  const verticalVelocity = useRef(0);

  const desiredCamera = useMemo(() => new THREE.Vector3(), []);
  const lookTarget = useMemo(() => new THREE.Vector3(), []);

  const { scene, animations } = useGLTF("/models/astronaut.glb");
  const astronautModel = useMemo(() => cloneSkeleton(scene), [scene]);
  const { actions } = useAnimations(animations, modelRoot);

  // Correct the model's actual size and place its feet on the ground.
  useLayoutEffect(() => {
    const model = astronautModel;

    // Always measure the model at its original size. In development this effect runs twice,
    // and measuring an already-scaled model would reset it to the wrong size.
    model.scale.setScalar(1);
    model.position.set(0, 0, 0);

    model.updateMatrixWorld(true);

    model.traverse((object) => {
      if (object instanceof THREE.SkinnedMesh) {
        object.computeBoundingBox();
        object.computeBoundingSphere();
        object.frustumCulled = false;
        object.castShadow = true;
        object.receiveShadow = true;
      } else if (object instanceof THREE.Mesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });

    model.updateMatrixWorld(true);

    const bounds = new THREE.Box3().setFromObject(model);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());

    if (Number.isFinite(size.y) && size.y > 0.0001) {
      const scale = 3.8 / size.y;

      model.scale.setScalar(scale);

      model.position.set(
        -center.x * scale,
        -bounds.min.y * scale,
        -center.z * scale
      );

      model.updateMatrixWorld(true);

      console.log("Astronaut ready. Original height:", size.y, "scaled by", scale, "to 3.8");
    } else {
      console.error("Invalid astronaut dimensions:", size);
    }
  }, [astronautModel]);

  useFrame((state, delta) => {
    if (!player.current) return;
    player.current.visible = viewMode === "back";

    // PHASE 8.6 — low-gravity lunar movement.
    const groundY =
      getLunarGroundHeight(
        player.current.position.x,
        player.current.position.z
      ) + 0.08;

    const grounded =
      player.current.position.y <= groundY + 0.025 &&
      verticalVelocity.current <= 0;

    if (input.current.jump && grounded) {
      verticalVelocity.current = 4.2;
      input.current.jump = false;
    }

    verticalVelocity.current -= 2.4 * Math.min(delta, 0.05);
    player.current.position.y +=
      verticalVelocity.current * Math.min(delta, 0.05);

    if (player.current.position.y <= groundY) {
      player.current.position.y = groundY;
      verticalVelocity.current = 0;
    }

    const x =
      Number(input.current.right) - Number(input.current.left);

    const z =
      Number(input.current.backward) - Number(input.current.forward);

    const moving = Math.abs(x) + Math.abs(z) > 0;
    const sprinting = moving && input.current.sprint;

    const speed = (sprinting ? 9 : 5.5) * Math.min(delta, 0.05);

    // Move in the selected world direction.
    if (moving) {
      const lookX = Math.sin(cameraLook.yaw);
      const lookZ = Math.cos(cameraLook.yaw);
      const direction = new THREE.Vector3(
        lookX * -z - lookZ * x,
        0,
        lookZ * -z + lookX * x
      ).normalize();

      player.current.position.x += direction.x * speed;
      player.current.position.z += direction.z * speed;

      player.current.position.x = THREE.MathUtils.clamp(
        player.current.position.x, -85, 85
      );

      player.current.position.z = THREE.MathUtils.clamp(
        player.current.position.z, -85, 85
      );

      pushOutOfHabitats(player.current.position, 0.6);

      // Rotate smoothly towards the direction of travel.
      const targetRotation = Math.atan2(direction.x, direction.z);

      const angleDifference = Math.atan2(
        Math.sin(targetRotation - player.current.rotation.y),
        Math.cos(targetRotation - player.current.rotation.y)
      );

      player.current.rotation.y +=
        angleDifference * (1 - Math.exp(-10 * delta));
    }

    // Select walk or run animation.
    const nextAction = moving
      ? (actions[sprinting ? "run" : "walk"] ?? actions["walk"] ?? null)
      : null;

    if (nextAction !== activeAction.current) {
      activeAction.current?.fadeOut(0.2);

      if (nextAction) {
        nextAction.reset();
        nextAction.setEffectiveTimeScale(1);
        nextAction.fadeIn(0.2).play();
      }

      activeAction.current = nextAction;
    }

    // Keep the shared player position updated for interactions.
    playerPosition.current.copy(player.current.position);

    // Mouse-controlled camera: drag to look, wheel to zoom.
    const yaw = cameraLook.yaw;
    const lookDirX = Math.sin(yaw);
    const lookDirZ = Math.cos(yaw);

    if (viewMode === "eye") {
      const tilt = THREE.MathUtils.clamp(cameraLook.pitch - 0.28, -1.1, 1.1);

      desiredCamera.set(
        player.current.position.x + lookDirX * 0.12,
        player.current.position.y + 3.25,
        player.current.position.z + lookDirZ * 0.12
      );

      lookTarget.set(
        desiredCamera.x + lookDirX * Math.cos(tilt) * 12,
        desiredCamera.y - Math.sin(tilt) * 12,
        desiredCamera.z + lookDirZ * Math.cos(tilt) * 12
      );
    } else {
      const backPitch = Math.max(0.05, cameraLook.pitch);
      const horizontal = Math.cos(backPitch) * cameraLook.distance;
      const height = Math.sin(backPitch) * cameraLook.distance;

      desiredCamera.set(
        player.current.position.x - lookDirX * horizontal,
        player.current.position.y + 1.8 + height,
        player.current.position.z - lookDirZ * horizontal
      );

      lookTarget.set(
        player.current.position.x + lookDirX * 1.5,
        player.current.position.y + 1.8,
        player.current.position.z + lookDirZ * 1.5
      );
    }
    pushOutOfHabitats(desiredCamera, 1.2);
    desiredCamera.y = Math.max(desiredCamera.y, getLunarGroundHeight(desiredCamera.x, desiredCamera.z) + 0.7);
    state.camera.position.lerp(
      desiredCamera,
      1 - Math.exp(-7 * delta)
    );

    const cameraFloor = getLunarGroundHeight(state.camera.position.x, state.camera.position.z) + 0.7;
    if (state.camera.position.y < cameraFloor) state.camera.position.y = cameraFloor;
    // Ease the aim point so switching views and turning feel smooth, not snapped.
    if (smoothLook.distanceTo(lookTarget) > 30) {
      smoothLook.copy(lookTarget);
    } else {
      const aimRate = viewMode === "eye" ? 30 : 16;
      smoothLook.lerp(lookTarget, 1 - Math.exp(-aimRate * delta));
    }

    const perspective = state.camera as THREE.PerspectiveCamera;
    const wantedFov = viewMode === "eye" ? FOV_EYE : FOV_BACK;
    if (Math.abs(perspective.fov - wantedFov) > 0.02) {
      perspective.fov = THREE.MathUtils.damp(perspective.fov, wantedFov, 6, delta);
      perspective.updateProjectionMatrix();
    }

    state.camera.lookAt(smoothLook);
  });

  return (
    <group
      ref={player}
      position={[0, 0.08, 12]}
      rotation={[0, Math.PI, 0]}
    >
      <group ref={modelRoot}>
        <primitive object={astronautModel} />
      </group>
    </group>
  );
}

// PERFORMANCE: fewer segments means fewer triangles. 320 was the original.
const TERRAIN_SEGMENTS = 240;
const SHADOW_MAP = 1536;

function LunarTerrain() {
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

  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial
        vertexColors
        roughness={1}
        metalness={0}
      />
    </mesh>
  );
}
// PHASE 8.4 — CONNECTED LUNAR SETTLEMENT

function LunarCorridor({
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

function OxygenUnit({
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

function LunarNavigationBeacon({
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
function LunarMountains() {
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
type Pickup = { id: string; name: string; x: number; z: number; color: string; glow: string };

const VEGETABLE_PICKUPS: Pickup[] = [
  { id: "tomato", name: "Tomato", x: -25.5, z: -6, color: "#d83b2f", glow: "#ff6a4d" },
  { id: "carrot", name: "Carrot", x: -21, z: -4, color: "#ee7d22", glow: "#ffa24a" },
  { id: "onion", name: "Onion", x: -16.5, z: -6, color: "#b784c4", glow: "#d9aef0" },
];

// Glowing items for the other missions. Change x and z to move them.
const POWER_CELL_PICKUPS: Pickup[] = [
  { id: "power-cell", name: "Power cell", x: 7, z: -4, color: "#3b9cff", glow: "#7cc4ff" },
];

const SPICE_PICKUPS: Pickup[] = [
  { id: "saffron", name: "Saffron", x: -9, z: 3, color: "#e6a817", glow: "#ffd25a" },
  { id: "cardamom", name: "Cardamom", x: 10, z: 3, color: "#5fae5a", glow: "#9be39a" },
  { id: "star-anise", name: "Star anise", x: -4, z: -7, color: "#8a4b2a", glow: "#d08a5a" },
];

const PICKUPS_BY_MISSION: Record<MissionId, Pickup[]> = {
  "vegetable-hunt": VEGETABLE_PICKUPS,
  "kitchen-setup": POWER_CELL_PICKUPS,
  "special-recipe": SPICE_PICKUPS,
};

// The pickups of the mission being played. Set once when the game opens.
let INGREDIENT_PICKUPS: Pickup[] = VEGETABLE_PICKUPS;

function findNearbyPickup(position: THREE.Vector3, collected: string[]): Pickup | null {
  let best: Pickup | null = null;
  let bestDistance = 3.5;

  for (const pickup of INGREDIENT_PICKUPS) {
    if (collected.includes(pickup.id)) continue;
    const dx = position.x - pickup.x;
    const dz = position.z - pickup.z;
    const distance = Math.sqrt(dx * dx + dz * dz);
    if (distance < bestDistance) {
      best = pickup;
      bestDistance = distance;
    }
  }

  return best;
}

function PickupItem({ pickup }: { pickup: Pickup }) {
  const group = useRef<THREE.Group>(null);
  const baseY = useMemo(
    () => getLunarGroundHeight(pickup.x, pickup.z) + 1.1,
    [pickup.x, pickup.z]
  );
  const squash: [number, number, number] =
    pickup.id === "onion" ? [1, 0.85, 1] : [1, 1, 1];

  useFrame((state) => {
    if (!group.current) return;
    group.current.position.y =
      baseY + Math.sin(state.clock.elapsedTime * 2 + pickup.x) * 0.15;
    group.current.rotation.y = state.clock.elapsedTime * 0.8;
  });

  return (
    <group ref={group} position={[pickup.x, baseY, pickup.z]}>
      {pickup.id === "carrot" ? (
        <mesh rotation={[Math.PI, 0, 0]} castShadow>
          <coneGeometry args={[0.32, 1.1, 14]} />
          <meshStandardMaterial color={pickup.color} emissive={pickup.glow} emissiveIntensity={0.6} roughness={0.5} />
        </mesh>
      ) : (
        <mesh castShadow scale={squash}>
          <sphereGeometry args={[0.45, 20, 16]} />
          <meshStandardMaterial color={pickup.color} emissive={pickup.glow} emissiveIntensity={0.6} roughness={0.5} />
        </mesh>
      )}

      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.8, 0.04, 8, 32]} />
        <meshBasicMaterial color={pickup.glow} />
      </mesh>

      <mesh position={[0, 1.5, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 3, 8]} />
        <meshBasicMaterial color={pickup.glow} transparent opacity={0.35} depthWrite={false} />
      </mesh>

      <pointLight color={pickup.glow} intensity={1.2} distance={6} />
    </group>
  );
}

function IngredientPickups({ collected }: { collected: string[] }) {
  return (
    <>
      {INGREDIENT_PICKUPS.filter((pickup) => !collected.includes(pickup.id)).map((pickup) => (
        <PickupItem key={pickup.id} pickup={pickup} />
      ))}
    </>
  );
}

// The sun follows the player, so the shadow map covers a small area around them.
// Before, it covered the whole 220-unit moon, which made shadows blurry.
const SUN_OFFSET = { x: -35, y: 45, z: 25 };
const SUN_SNAP = 0.5;

function SunLight({ playerPosition }: { playerPosition: WorldProps["playerPosition"] }) {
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

function WorldScene({ input, playerPosition, viewMode, collected = [] }: WorldProps) {

  return (
    <>
      <color attach="background" args={["#080d18"]} />
      <fog attach="fog" args={["#111b2a", 65, 165]} />

      <ambientLight intensity={AMBIENT} />
      <SunLight playerPosition={playerPosition} />
      <hemisphereLight args={["#8ba8cc", "#34343b", HEMISPHERE]} />
      <directionalLight position={[30, 18, -25]} intensity={EARTHSHINE} color="#6f8fc4" />

      <Stars />
      <Earth />
      <LunarTerrain />
      <LunarMountains />

      <Rocks />

      {/* Lunar settlement buildings */}
      <Habitat position={[0, 0, -19]} name="Paati's Kitchen" color="#c6b9a2" />
      <Habitat position={[-21, 0, -11]} name="Greenhouse" color="#788d83" />
      <Habitat position={[22, 0, -9]} name="Research Station" color="#929eac" />

      {/* PHASE 8.4 — PRESSURISED SETTLEMENT CONNECTIONS */}

      <LunarCorridor
        start={[-21, 0, -11]}
        end={[0, 0, -19]}
      />

      <LunarCorridor
        start={[0, 0, -19]}
        end={[22, 0, -9]}
      />

      {/* Oxygen storage and life-support equipment */}
      <OxygenUnit position={[5.8, 0, -20]} />
      <OxygenUnit position={[-26.8, 0, -11]} />
      <OxygenUnit position={[27.8, 0, -9]} />

      {/* Settlement navigation beacons */}
      <LunarNavigationBeacon position={[-11, 0, -15]} />
      <LunarNavigationBeacon position={[11, 0, -14]} />
      <LunarNavigationBeacon position={[0, 0, -29]} />
      {/* Path lights */}
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={i} position={[-12 + i * 2.2, 0.3, -7]}>
          <sphereGeometry args={[0.12, 10, 10]} />
          <meshBasicMaterial color="#eac17a" />
        </mesh>
      ))}

      <IngredientPickups collected={collected} />
      <Astronaut input={input} playerPosition={playerPosition} viewMode={viewMode} />
    </>
  );
}

export default function MoonWorld() {
  const input = useRef<Controls>({
    forward: false,
    backward: false,
    left: false,
    right: false,
    sprint: false,
    jump: false,
  });

  const playerPosition = useRef(new THREE.Vector3(0, 0, 12));
  const [message, setMessage] = useState("Welcome to the lunar settlement, astronaut.");
  const [missionId] = useState<MissionId>(readMissionId);
  INGREDIENT_PICKUPS = PICKUPS_BY_MISSION[missionId];
  const plan = MISSION_PLANS[missionId];
  const cookingExtras =
    missionId === "vegetable-hunt"
      ? {}
      : {
          dish: plan.dish,
          ...(plan.stages ? { stages: plan.stages } : {}),
          ...(plan.starScores ? { starScores: plan.starScores } : {}),
        };
  const completeExtras =
    missionId === "vegetable-hunt" ? {} : { unlockText: plan.unlockText, lines: plan.checklist ?? [] };
  const [mission, setMission] = useState(plan.steps[0]?.title ?? "");
  const [mobileControls, setMobileControls] = useState(false);
  const [viewMode, setViewMode] = useState<"back" | "eye">("back");


  const stepRef = useRef(0);
  const collectedRef = useRef<string[]>([]);
  const [collectedIds, setCollectedIds] = useState<string[]>([]);
  const [missionHint, setMissionHint] = useState(plan.steps[0]?.hint ?? "");
  const [inventory, setInventory] = useState<string[]>([]);
  const [cooking, setCooking] = useState(false);
  const [completeStars, setCompleteStars] = useState<number | null>(null);
  const [saveState, setSaveState] = useState<SaveState>({ status: "saving", xp: null });
  const gameState = useGameState();

  // One shared state: cooking and the Mission Complete card are states of the game, not loose flags.
  useEffect(() => {
    const current = getGameState();
    if (completeStars !== null) setGameState("complete");
    else if (cooking) setGameState("cooking");
    else if (current === "cooking" || current === "complete") setGameState("playing");
  }, [cooking, completeStars]);

  const nearPickup = () =>
    missionId !== "vegetable-hunt" && findNearbyPickup(playerPosition.current, collectedRef.current) !== null;

  const runInteraction = (placeName: string, description: string) => {
    if (missionId !== "vegetable-hunt") {
      const isKitchenSetup = missionId === "kitchen-setup";
      const kitchen = LANDMARKS.find((place) => place.name.toLowerCase().includes("kitchen"));
      const atKitchen = !!kitchen && playerPosition.current.distanceTo(kitchen.position) < 9;
      const goTo = (index: number) => {
        stepRef.current = index;
        setMission(plan.steps[index]?.title ?? "");
        setMissionHint(plan.steps[index]?.hint ?? "");
      };

      if (stepRef.current === 0) {
        const pickup = findNearbyPickup(playerPosition.current, collectedRef.current);
        if (!pickup) {
          setMessage(
            isKitchenSetup
              ? "Find the glowing power cell and press E next to it."
              : "Find the glowing rare spices and press E next to each one."
          );
          return;
        }

        collectedRef.current = [...collectedRef.current, pickup.id];
        setCollectedIds(collectedRef.current);
        setInventory((items) => (items.includes(pickup.name) ? items : [...items, pickup.name]));

        const remaining = INGREDIENT_PICKUPS.length - collectedRef.current.length;
        if (remaining === 0) {
          goTo(1);
          setMessage(
            isKitchenSetup
              ? "Power cell found. Take it to Paati's Kitchen."
              : "That is every spice. Take them to Paati's Kitchen."
          );
        } else {
          setMissionHint("Collected " + collectedRef.current.length + " of " + INGREDIENT_PICKUPS.length + ".");
          setMessage("Collected " + pickup.name + ". " + remaining + " more to find.");
        }
        return;
      }

      if (stepRef.current === 1) {
        if (!atKitchen) {
          setMessage("Take it to Paati's Kitchen and press E.");
          return;
        }
        goTo(2);
        setMessage(
          isKitchenSetup
            ? "The stove hums back to life. Press E again to test the cooking pot."
            : "The base is ready. Press E again and cook without burning it."
        );
        return;
      }

      if (!atKitchen) {
        setMessage("Go to Paati's Kitchen and press E.");
        return;
      }
      setCooking(true);
      setMessage(isKitchenSetup ? "Paati: Let us see if the pot works." : "Paati: Careful now. This dish must not burn.");
      return;
    }

    if (stepRef.current === 1) {
      const pickup = findNearbyPickup(playerPosition.current, collectedRef.current);

      if (!pickup) {
        const remaining = INGREDIENT_PICKUPS.length - collectedRef.current.length;
        setMessage("Find the glowing ingredients around the Greenhouse and press E next to them (" + remaining + " left).");
        return;
      }

      collectedRef.current = [...collectedRef.current, pickup.id];
      setCollectedIds(collectedRef.current);
      setInventory((items) => (items.includes(pickup.name) ? items : [...items, pickup.name]));

      const remaining = INGREDIENT_PICKUPS.length - collectedRef.current.length;

      if (remaining === 0) {
        stepRef.current = 2;
        setMission(MISSION_STEPS[2]?.title ?? "");
        setMissionHint(MISSION_STEPS[2]?.hint ?? "");
        setMessage("That is everything. Take the vegetables to Paati's Kitchen.");
      } else {
        setMissionHint("Collected " + collectedRef.current.length + " of " + INGREDIENT_PICKUPS.length + ". Look around the Greenhouse.");
        setMessage("Collected " + pickup.name + ". " + remaining + " more to find.");
      }

      return;
    }

    if (
      stepRef.current >= MISSION_STEPS.length &&
      placeName.toLowerCase().includes("kitchen")
    ) {
      setCooking(true);
      setMessage("Paati: Wash your hands, dear. Tonight we cook lunar tomato curry.");
      return;
    }
    const result = resolveInteraction(stepRef.current, placeName, description);
    stepRef.current = result.nextStep;
    setMessage(result.message);
    setMission(result.mission);
    setMissionHint(result.hint);
    if (result.rewards.length > 0) {
      setInventory((items) => [
        ...items,
        ...result.rewards.filter((reward) => !items.includes(reward)),
      ]);
    }
  };

  useEffect(() => {
    const keyMap: Record<string, keyof Controls> = {
      w: "forward",
      arrowup: "forward",
      s: "backward",
      arrowdown: "backward",
      a: "left",
      arrowleft: "left",
      d: "right",
      arrowright: "right",
    };

    const down = (event: KeyboardEvent) => {
      if (getGameState() === "paused") return;
      const key = event.key.toLowerCase();
      if (key === "shift") input.current.sprint = true;

      if (key === " " || key === "spacebar") {
        event.preventDefault();
        if (!event.repeat) input.current.jump = true;
      }

      if (keyMap[key]) {
        event.preventDefault();
        input.current[keyMap[key]] = true;
      }

      if (key === "e") interact();
    };

    const up = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (key === "shift") input.current.sprint = false;
      if (key === " " || key === "spacebar") input.current.jump = false;
      if (keyMap[key]) input.current[keyMap[key]] = false;
    };

    function interact() {
      const current = playerPosition.current;

      const nearest = LANDMARKS
        .map((place) => ({
          ...place,
          distance: current.distanceTo(place.position),
        }))
        .sort((a, b) => a.distance - b.distance)[0];

      if (nearest && (nearest.distance < 9 || nearPickup())) {
        runInteraction(nearest.name, nearest.description);
      } else {
        setMessage("Explore the settlement and approach a marked location.");
      }
    }

    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);

    const blur = () => {
      Object.keys(input.current).forEach((key) => {
        input.current[key as keyof Controls] = false;
      });
    };

    window.addEventListener("blur", blur);

    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, []);

  useEffect(() => {
    let dragging = false;
    let rightHeld = false;
    let lastX = 0;
    let lastY = 0;

    const insideGame = (target: EventTarget | null) =>
      target instanceof Element && target.closest(".moon-game") !== null;

    const onUiElement = (target: EventTarget | null) =>
      target instanceof Element &&
      target.closest("button, a, input, select, textarea, [role='dialog'], .game-touch-controls") !== null;

    const onPointerDown = (event: PointerEvent) => {
      if (!insideGame(event.target) || onUiElement(event.target)) return;
      if (event.button !== 0 && event.button !== 2) return;

      event.preventDefault();
      dragging = true;
      lastX = event.clientX;
      lastY = event.clientY;

      if (event.button === 2) {
        rightHeld = true;
        input.current.forward = true;
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!dragging) return;
      if (getGameState() !== "playing") return;

      cameraLook.yaw -= (event.clientX - lastX) * 0.005;
      cameraLook.pitch = THREE.MathUtils.clamp(
        cameraLook.pitch + (event.clientY - lastY) * 0.004,
        -0.9,
        1.25
      );

      lastX = event.clientX;
      lastY = event.clientY;
    };

    const stopDragging = () => {
      dragging = false;

      if (rightHeld) {
        rightHeld = false;
        input.current.forward = false;
      }
    };

    const onWheel = (event: WheelEvent) => {
      if (!insideGame(event.target) || onUiElement(event.target)) return;

      event.preventDefault();
      if (getGameState() !== "playing") return;
      cameraLook.distance = THREE.MathUtils.clamp(
        cameraLook.distance + event.deltaY * 0.01,
        3.5,
        14
      );
    };

    const onContextMenu = (event: MouseEvent) => {
      if (insideGame(event.target)) event.preventDefault();
    };

    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", stopDragging);
    window.addEventListener("pointercancel", stopDragging);
    window.addEventListener("blur", stopDragging);
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("contextmenu", onContextMenu);

    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", stopDragging);
      window.removeEventListener("pointercancel", stopDragging);
      window.removeEventListener("blur", stopDragging);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("contextmenu", onContextMenu);
    };
  }, []);


  // A new visit starts with the default camera, not the angle left from the last one.
  useEffect(() => {
    cameraLook.yaw = Math.PI;
    cameraLook.pitch = 0.28;
    cameraLook.distance = 7.3;
  }, []);

  const setDirection = (direction: keyof Controls, pressed: boolean) => {
    input.current[direction] = pressed;
  };

  return (
    <div className="moon-game">
      <div className="moon-game-canvas">
        <Canvas frameloop={gameState === "paused" ? "never" : "always"}
          shadows
          dpr={[1, 1.5]}
          camera={{ position: [0, 7, 23], fov: 55, near: 0.1, far: 250 }}
          gl={{ antialias: true, powerPreference: "high-performance", stencil: false }}
        >
          {typeof window !== "undefined" && new URLSearchParams(window.location.search).has("debug") && <Stats />}
          <WorldScene input={input} playerPosition={playerPosition} viewMode={viewMode} collected={collectedIds} />
        </Canvas>
      </div>

      <div className="game-topbar">
        <div>
          <span className="game-brand">☾ MOON PAATI</span>
          <span className="game-location">LUNAR SETTLEMENT · SECTOR 01</span>
        </div>
        <div className="game-status">
          <span className="status-dot" /> SYSTEM ONLINE
        </div>
      </div>

      <div className="game-mission">
        <span>ACTIVE MISSION</span>
        <strong>{mission}</strong>
        <p>{missionHint}</p>
        {inventory.length > 0 && <p>Collected: {inventory.join(", ")}</p>}
      </div>

      <div className="game-message">
        <span>MISSION CONTROL</span>
        <p>{message}</p>
      </div>

              <div
        className="game-view-toggle"
        style={{
          position: "absolute",
          top: "90px",
          right: "28px",
          zIndex: 100,
          display: "flex",
          gap: "10px"
        }}
      >
        <button
          type="button"
          onClick={() => setViewMode("back")}
          style={{
            padding: "14px 20px",
            border: "1px solid #c9a66b",
            borderRadius: "8px",
            background: viewMode === "back" ? "#c9a66b" : "#111925",
            color: viewMode === "back" ? "#111925" : "#f0d39b",
            fontWeight: 700,
            cursor: "pointer"
          }}
        >
          ◉ BACK VIEW
        </button>

        <button
          type="button"
          onClick={() => setViewMode("eye")}
          style={{
            padding: "14px 20px",
            border: "1px solid #c9a66b",
            borderRadius: "8px",
            background: viewMode === "eye" ? "#c9a66b" : "#111925",
            color: viewMode === "eye" ? "#111925" : "#f0d39b",
            fontWeight: 700,
            cursor: "pointer"
          }}
        >
          ◎ EYE VIEW
        </button>
      </div>
    <button
        className="game-interact"
        onClick={() => {
          const current = playerPosition.current;
          const nearest = LANDMARKS
            .map((place) => ({
              ...place,
              distance: current.distanceTo(place.position),
            }))
            .sort((a, b) => a.distance - b.distance)[0];

          if (nearest && (nearest.distance < 9 || nearPickup())) {
            runInteraction(nearest.name, nearest.description);
          } else {
            setMessage("Move closer to a settlement building to interact.");
          }
        }}
      >
        INTERACT <span>E</span>
      </button>

      <button
        className="game-mobile-toggle"
        onClick={() => setMobileControls((value) => !value)}
      >
        {mobileControls ? "HIDE CONTROLS" : "TOUCH CONTROLS"}
      </button>

      <div className={`game-touch-controls ${mobileControls ? "visible" : ""}`}>
        <div className="game-dpad">
          <button
            className="touch-up"
            onPointerDown={() => setDirection("forward", true)}
            onPointerUp={() => setDirection("forward", false)}
            onPointerLeave={() => setDirection("forward", false)}
            onPointerCancel={() => setDirection("forward", false)}
          >▲</button>
          <button
            className="touch-left"
            onPointerDown={() => setDirection("left", true)}
            onPointerUp={() => setDirection("left", false)}
            onPointerLeave={() => setDirection("left", false)}
            onPointerCancel={() => setDirection("left", false)}
          >◀</button>
          <button
            className="touch-down"
            onPointerDown={() => setDirection("backward", true)}
            onPointerUp={() => setDirection("backward", false)}
            onPointerLeave={() => setDirection("backward", false)}
            onPointerCancel={() => setDirection("backward", false)}
          >▼</button>
          <button
            className="touch-right"
            onPointerDown={() => setDirection("right", true)}
            onPointerUp={() => setDirection("right", false)}
            onPointerLeave={() => setDirection("right", false)}
            onPointerCancel={() => setDirection("right", false)}
          >▶</button>
        </div>
      </div>

      {completeStars !== null && (
        <MissionComplete {...completeExtras}
          stars={completeStars}
          save={saveState}
          ingredients={inventory}
          onClose={() => setCompleteStars(null)}
        />
      )}

      {cooking && (
        <CookingGame {...cookingExtras}
          ingredients={inventory}
          onFinish={(stars) => {
            setCooking(false);
            if (stars === null) return;
            setMission(missionId === "vegetable-hunt" ? "Dish served: Lunar Tomato Curry" : "Completed: " + plan.title);
      if (stars >= 1) {
        setCompleteStars(stars);
        setSaveState({ status: "saving", xp: null });
        completeMission(missionId, stars)
          .then((result) => setSaveState({ status: "saved", xp: result.xpGained }))
          .catch((error) =>
            setSaveState({
              status: error instanceof ApiError && error.status === 401 ? "login" : "error",
              xp: null,
            })
          );
      }
            setMissionHint("You earned " + stars + " of 3 stars. Press E in the kitchen to cook again.");
            setMessage(
              stars === 3
                ? "Paati: Perfect! It tastes just like home."
                : "Paati: Not bad, dear. Next time, listen to the sizzle."
            );
          }}
        />
      )}

      {mission === (MISSION_STEPS[1]?.title ?? "") && (
        <div
          style={{
            position: "absolute",
            top: "160px",
            right: "28px",
            zIndex: 100,
            width: 230,
            padding: "14px 16px",
            borderRadius: 10,
            border: "1px solid rgba(201, 166, 107, 0.4)",
            background: "rgba(14, 21, 32, 0.88)",
            color: "#f4f0e8",
            fontSize: 13,
          }}
        >
          <div style={{ fontSize: 11, letterSpacing: "0.18em", color: "#c9a66b", marginBottom: 8 }}>
            OBJECTIVES
          </div>
          {INGREDIENT_PICKUPS.map((pickup) => {
            const done = collectedIds.includes(pickup.id);
            return (
              <div
                key={pickup.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "3px 0",
                  color: done ? "#6ee1ad" : "#f4f0e8",
                }}
              >
                <span>Collect {pickup.name}</span>
                <span>{done ? "1/1" : "0/1"}</span>
              </div>
            );
          })}
        </div>
      )}

      {inventory.length > 0 && (
        <div
          style={{
            position: "absolute",
            bottom: "28px",
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 100,
            display: "flex",
            gap: 10,
          }}
        >
          {inventory.map((item) => (
            <div
              key={item}
              style={{
                padding: "10px 14px",
                borderRadius: 8,
                border: "1px solid #c9a66b",
                background: "rgba(14, 21, 32, 0.9)",
                color: "#f0d39b",
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              {item}
            </div>
          ))}
        </div>
      )}

      <div className="game-controls-hint">
        WASD / ARROWS · MOVE <span>•</span> SHIFT · SPRINT <span>•</span> SPACE · JUMP <span>•</span> E · INTERACT
      </div>
    </div>
  );
}









