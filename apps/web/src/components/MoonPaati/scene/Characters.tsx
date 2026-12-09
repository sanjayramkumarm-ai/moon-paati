"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getLunarGroundHeight, interaction, interactionAge } from "./world";

// 14.2/14.3: Paati and the robot companion.
// model: null shows the built-in stand-in. Set it to a path like "/models/paati.glb" to use a real model.
type Character = {
  id: "paati" | "robot";
  x: number;
  z: number;
  height: number;
  faceX: number;
  faceZ: number;
  model: string | null;
};

const CHARACTERS: Character[] = [
  { id: "paati", x: -2.8, z: -13.2, height: 3.5, faceX: 0, faceZ: 12, model: null },
  { id: "robot", x: 3, z: 3, height: 1.7, faceX: 0, faceZ: 12, model: null },
];

function enableShadows(root: THREE.Object3D) {
  root.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });
}

// Loads a real model and fits it to the wanted height with its feet on the ground.
function ModelFigure({ url, height }: { url: string; height: number }) {
  const { scene } = useGLTF(url);
  const model = useMemo(() => scene.clone(true), [scene]);

  useLayoutEffect(() => {
    model.scale.setScalar(1);
    model.position.set(0, 0, 0);
    model.updateMatrixWorld(true);

    const bounds = new THREE.Box3().setFromObject(model);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());

    if (Number.isFinite(size.y) && size.y > 0.0001) {
      const scale = height / size.y;
      model.scale.setScalar(scale);
      model.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
    }
    enableShadows(model);
  }, [model, height]);

  return <primitive object={model} />;
}

// 15.5: PaatiStirArm
function PaatiStandIn() {
  const sway = useRef<THREE.Group>(null);
  const arm = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;

    // 15.5: slow breathing sway.
    if (sway.current) {
      sway.current.rotation.z = Math.sin(t * 0.8) * 0.012;
      sway.current.position.y = Math.sin(t * 1.5) * 0.01;
    }

    // 15.5: the stirring arm moves in a small circle over the pot.
    if (arm.current) {
      // 15.6: when you press E at the kitchen she raises the arm and waves.
      const age = interactionAge();
      const waving = interaction.name.includes("kitchen") && age < 2.2;
      const env = waving ? Math.min(1, age * 5, (2.2 - age) * 5) : 0;
      arm.current.rotation.x = (-0.9 + Math.sin(t * 3.4) * 0.1) * (1 - env) + -2.6 * env;
      arm.current.rotation.z = Math.cos(t * 3.4) * 0.12 * (1 - env) + Math.sin(t * 9) * 0.4 * env;
    }
  });

  return (
    <group>
      <group ref={sway}>
      {/* Skirt */}
      <mesh position={[0, 0.65, 0]}>
        <cylinderGeometry args={[0.36, 0.56, 1.3, 20]} />
        <meshStandardMaterial color="#8a5a2b" roughness={0.9} />
      </mesh>
      {/* Green blouse */}
      <mesh position={[0, 1.7, 0]}>
        <cylinderGeometry args={[0.34, 0.4, 0.95, 20]} />
        <meshStandardMaterial color="#6f9a4a" roughness={0.85} />
      </mesh>
      {/* Arms */}
      {[0.46].map((x) => (
        <mesh key={x} position={[x, 1.6, 0]} rotation={[0, 0, x < 0 ? 0.12 : -0.12]}>
          <cylinderGeometry args={[0.08, 0.07, 0.9, 10]} />
          <meshStandardMaterial color="#6f9a4a" roughness={0.85} />
        </mesh>
      ))}
      {/* Hands */}
      {[0.52].map((x) => (
        <mesh key={x} position={[x, 1.1, 0.02]}>
          <sphereGeometry args={[0.085, 10, 10]} />
          <meshStandardMaterial color="#d9a77a" roughness={0.8} />
        </mesh>
      ))}
      {/* Head */}
      <mesh position={[0, 2.45, 0]}>
        <sphereGeometry args={[0.3, 20, 16]} />
        <meshStandardMaterial color="#d9a77a" roughness={0.8} />
      </mesh>
      {/* Grey hair and bun */}
      <mesh position={[0, 2.54, -0.05]} scale={[1, 0.85, 1]}>
        <sphereGeometry args={[0.32, 20, 16]} />
        <meshStandardMaterial color="#c9c9cc" roughness={0.9} />
      </mesh>
      <mesh position={[0, 2.88, -0.12]}>
        <sphereGeometry args={[0.14, 14, 12]} />
        <meshStandardMaterial color="#c9c9cc" roughness={0.9} />
      </mesh>
      {/* Eyes */}
      {[-0.1, 0.1].map((x) => (
        <mesh key={x} position={[x, 2.48, 0.27]}>
          <sphereGeometry args={[0.03, 8, 8]} />
          <meshBasicMaterial color="#2a1c14" />
        </mesh>
      ))}
      {/* Gold hem and waist bands */}
      <mesh position={[0, 0.06, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.56, 0.04, 8, 32]} />
        <meshStandardMaterial color="#d9a441" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.24, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.4, 0.035, 8, 32]} />
        <meshStandardMaterial color="#d9a441" metalness={0.5} roughness={0.4} />
      </mesh>
      {/* Sari sash across the chest */}
      <mesh position={[0.1, 1.75, 0.38]} rotation={[0, 0, -0.55]}>
        <boxGeometry args={[0.14, 1.05, 0.04]} />
        <meshStandardMaterial color="#3f7a3a" roughness={0.85} />
      </mesh>
      {/* Gold bangles */}
      {[0.52].map((x) => (
        <mesh key={x} position={[x, 1.16, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.09, 0.015, 8, 20]} />
          <meshStandardMaterial color="#d9a441" metalness={0.6} roughness={0.35} />
        </mesh>
      ))}
      {/* Face details */}
      <mesh position={[0, 2.43, 0.31]}>
        <sphereGeometry args={[0.035, 8, 8]} />
        <meshStandardMaterial color="#c8926a" roughness={0.8} />
      </mesh>
      {[-0.1, 0.1].map((x) => (
        <mesh key={x} position={[x, 2.56, 0.28]}>
          <boxGeometry args={[0.09, 0.015, 0.02]} />
          <meshBasicMaterial color="#8d8d92" />
        </mesh>
      ))}
      <mesh position={[0, 2.34, 0.285]}>
        <boxGeometry args={[0.07, 0.012, 0.02]} />
        <meshBasicMaterial color="#8a4a3a" />
      </mesh>
      <mesh position={[0, 2.56, 0.29]}>
        <sphereGeometry args={[0.015, 8, 8]} />
        <meshBasicMaterial color="#c0392b" />
      </mesh>
      {/* 15.5: stirring arm, hanging from a shoulder pivot */}
      <group ref={arm} position={[-0.42, 2.1, 0]} rotation={[-0.9, 0, 0]}>
        <mesh position={[0, -0.5, 0]}>
          <cylinderGeometry args={[0.08, 0.07, 0.9, 10]} />
          <meshStandardMaterial color="#6f9a4a" roughness={0.85} />
        </mesh>
        <mesh position={[0, -1.0, 0]}>
          <sphereGeometry args={[0.085, 10, 10]} />
          <meshStandardMaterial color="#d9a77a" roughness={0.8} />
        </mesh>
        <mesh position={[0, -0.93, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.09, 0.015, 8, 20]} />
          <meshStandardMaterial color="#d9a441" metalness={0.6} roughness={0.35} />
        </mesh>
        {/* Wooden spoon, turned back so it stays upright */}
        <group position={[0, -1.0, 0]} rotation={[0.9, 0, 0]}>
          <mesh position={[0, -0.2, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 0.5, 8]} />
            <meshStandardMaterial color="#8a5a2b" roughness={0.8} />
          </mesh>
          <mesh position={[0, -0.47, 0]} scale={[1, 0.6, 0.5]}>
            <sphereGeometry args={[0.07, 10, 8]} />
            <meshStandardMaterial color="#8a5a2b" roughness={0.8} />
          </mesh>
        </group>
      </group>

      {/* Walking stick in her right hand */}
      <mesh position={[0.56, 1.05, 0.05]}>
        <cylinderGeometry args={[0.03, 0.03, 2.1, 8]} />
        <meshStandardMaterial color="#7a5230" roughness={0.8} />
      </mesh>
      </group>

      {/* 15.5: small stove with the cooking pot */}
      <group position={[-0.42, 0, 0.78]}>
        <mesh position={[0, 0.3, 0]}>
          <cylinderGeometry args={[0.3, 0.34, 1.2, 20]} />
          <meshStandardMaterial color="#4b525c" metalness={0.6} roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.91, 0]}>
          <cylinderGeometry args={[0.31, 0.31, 0.04, 20]} />
          <meshStandardMaterial color="#2a2f36" metalness={0.5} roughness={0.5} />
        </mesh>
        <mesh position={[0, 1.07, 0]}>
          <cylinderGeometry args={[0.27, 0.22, 0.32, 20, 1, true]} />
          <meshStandardMaterial color="#b8c0c8" metalness={0.7} roughness={0.35} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 1.15, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.25, 20]} />
          <meshStandardMaterial color="#c8641e" emissive="#6b2a08" emissiveIntensity={0.5} roughness={0.5} />
        </mesh>
        <mesh position={[0, 1.23, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.27, 0.02, 8, 24]} />
          <meshStandardMaterial color="#d3d9df" metalness={0.7} roughness={0.3} />
        </mesh>
        {[-0.3, 0.3].map((x) => (
          <mesh key={x} position={[x, 1.15, 0]}>
            <boxGeometry args={[0.1, 0.04, 0.06]} />
            <meshStandardMaterial color="#2a2f36" metalness={0.5} roughness={0.5} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function RobotStandIn() {
  const body = useRef<THREE.Group>(null);

  useFrame((state) => {
    const group = body.current;
    if (!group) return;

    // Gentle hover all the time. When talked to, it hops and spins once.
    const hover = Math.sin(state.clock.elapsedTime * 2) * 0.03 + 0.03;
    const age = interactionAge();
    if (interaction.name.includes("robot") && age < 1.2) {
      const p = age / 1.2;
      const ease = p * p * (3 - 2 * p);
      group.position.y = hover + Math.sin(Math.PI * p) * 0.25;
      group.rotation.y = ease * Math.PI * 2;
    } else {
      group.position.y = hover;
      group.rotation.y = 0;
    }
  });

  return (
    <group ref={body}>
      {/* Body */}
      <mesh position={[0, 0.6, 0]} scale={[1, 1.1, 0.9]}>
        <sphereGeometry args={[0.36, 24, 18]} />
        <meshStandardMaterial color="#e9eef3" metalness={0.3} roughness={0.4} />
      </mesh>
      {/* Blue chest light */}
      <mesh position={[0, 0.62, 0.3]}>
        <sphereGeometry args={[0.07, 12, 12]} />
        <meshBasicMaterial color="#4fc3ff" />
      </mesh>
      {/* Head */}
      <mesh position={[0, 1.28, 0]}>
        <sphereGeometry args={[0.4, 24, 18]} />
        <meshStandardMaterial color="#f2f5f8" metalness={0.3} roughness={0.35} />
      </mesh>
      {/* Dark face plate */}
      <mesh position={[0, 1.28, 0.27]} scale={[1, 0.78, 0.55]}>
        <sphereGeometry args={[0.32, 20, 16]} />
        <meshStandardMaterial color="#0c1626" metalness={0.5} roughness={0.2} />
      </mesh>
      {/* Cyan eyes */}
      {[-0.13, 0.13].map((x) => (
        <mesh key={x} position={[x, 1.32, 0.39]}>
          <sphereGeometry args={[0.065, 12, 12]} />
          <meshBasicMaterial color="#38e8ff" />
        </mesh>
      ))}
      {/* Side pods */}
      {[-0.42, 0.42].map((x) => (
        <mesh key={x} position={[x, 1.28, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.11, 0.11, 0.1, 14]} />
          <meshStandardMaterial color="#3a8fd9" metalness={0.5} roughness={0.35} />
        </mesh>
      ))}
      {/* Antenna */}
      <mesh position={[0, 1.78, 0]}>
        <cylinderGeometry args={[0.015, 0.015, 0.2, 6]} />
        <meshStandardMaterial color="#8a949e" metalness={0.7} roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.9, 0]}>
        <sphereGeometry args={[0.05, 10, 10]} />
        <meshBasicMaterial color="#4fc3ff" />
      </mesh>
      {/* Neck ring */}
      <mesh position={[0, 0.98, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.2, 0.03, 8, 24]} />
        <meshStandardMaterial color="#3a8fd9" metalness={0.5} roughness={0.35} />
      </mesh>
      {/* Eye highlights and smile */}
      {[-0.15, 0.11].map((x) => (
        <mesh key={x} position={[x, 1.35, 0.44]}>
          <sphereGeometry args={[0.02, 8, 8]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      ))}
      <mesh position={[0, 1.2, 0.44]} rotation={[0, 0, Math.PI]}>
        <torusGeometry args={[0.07, 0.012, 6, 16, Math.PI]} />
        <meshBasicMaterial color="#38e8ff" />
      </mesh>
      {/* Ring around the chest light */}
      <mesh position={[0, 0.62, 0.31]}>
        <torusGeometry args={[0.1, 0.012, 8, 24]} />
        <meshStandardMaterial color="#3a8fd9" metalness={0.5} roughness={0.35} />
      </mesh>
      {/* Blue hand tips */}
      {[-0.46, 0.46].map((x) => (
        <mesh key={x} position={[x, 0.5, 0]}>
          <sphereGeometry args={[0.06, 10, 10]} />
          <meshStandardMaterial color="#3a8fd9" metalness={0.5} roughness={0.35} />
        </mesh>
      ))}
      {/* Arms and feet */}
      {[-0.46, 0.46].map((x) => (
        <mesh key={x} position={[x, 0.65, 0]} scale={[0.7, 1.5, 0.7]}>
          <sphereGeometry args={[0.11, 12, 10]} />
          <meshStandardMaterial color="#e9eef3" metalness={0.3} roughness={0.4} />
        </mesh>
      ))}
      {[-0.2, 0.2].map((x) => (
        <mesh key={x} position={[x, 0.12, 0.04]} scale={[1, 0.6, 1.3]}>
          <sphereGeometry args={[0.14, 12, 10]} />
          <meshStandardMaterial color="#3a8fd9" metalness={0.5} roughness={0.35} />
        </mesh>
      ))}
    </group>
  );
}

// A bobbing gold diamond over a character the player can talk to.
function TalkMarker({ y }: { y: number }) {
  const diamond = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const mesh = diamond.current;
    if (!mesh) return;
    mesh.position.y = y + Math.sin(state.clock.elapsedTime * 2) * 0.15;
    mesh.rotation.y = state.clock.elapsedTime * 1.5;
  });

  return (
    <mesh ref={diamond} position={[0, y, 0]}>
      <octahedronGeometry args={[0.28, 0]} />
      <meshBasicMaterial color="#ffc66e" />
    </mesh>
  );
}

// 14.5: stand-ins are drawn at their natural size, then scaled to the height set in CHARACTERS.
const PAATI_NATIVE_HEIGHT = 3.02;
const ROBOT_NATIVE_HEIGHT = 1.95;

function Figure({ item }: { item: Character }) {
  const group = useRef<THREE.Group>(null);
  const y = useMemo(() => getLunarGroundHeight(item.x, item.z), [item.x, item.z]);
  const turn = Math.atan2(item.faceX - item.x, item.faceZ - item.z);

  useLayoutEffect(() => {
    if (group.current) enableShadows(group.current);
  }, []);

  return (
    <group ref={group} position={[item.x, y, item.z]} rotation={[0, turn, 0]}>
      {item.model ? (
        <ModelFigure url={item.model} height={item.height} />
      ) : item.id === "paati" ? (
        <group scale={item.height / PAATI_NATIVE_HEIGHT}>
          <PaatiStandIn />
        </group>
      ) : (
        <group scale={item.height / ROBOT_NATIVE_HEIGHT}>
          <RobotStandIn />
        </group>
      )}
      {item.id === "paati" ? <TalkMarker y={item.height + 0.8} /> : null}
    </group>
  );
}

export default function Characters() {
  return (
    <group>
      {CHARACTERS.map((item) => (
        <Figure key={item.id} item={item} />
      ))}
    </group>
  );
}
