"use client";
import { MISSION_STEPS, resolveInteraction } from "./missions";
import { MISSION_PLANS } from "./missionPlans";
import type { MissionId } from "./missionPlans";
import CookingGame from "./CookingGame";
import MissionComplete from "./MissionComplete";
import type { SaveState } from "./MissionComplete";
import { ApiError, completeMission } from "../../lib/api";

import { Canvas, useFrame } from "@react-three/fiber";
import SceneLighting from "./scene/Lighting";
import SunInSky from "./scene/Sun";
import CameraRig from "./scene/CameraRig";
import SettlementLandmarks from "./scene/Landmarks";
import { interaction, interactionAge, markInteraction } from "./scene/world";
import Characters from "./scene/Characters";
import { getGameState, setGameState, useGameState } from "@/lib/gameState";
import { Stats, useAnimations, useGLTF } from "@react-three/drei";
import { clone as cloneSkeleton } from "three/examples/jsm/utils/SkeletonUtils.js";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import * as THREE from "three";
import { Stars, Earth, Rocks, Habitat, LunarTerrain, LunarCorridor, OxygenUnit, LunarNavigationBeacon, LunarMountains } from "./scene/Scenery";
import { pushOutOfHabitats, cameraLook, getLunarGroundHeight } from "./scene/world";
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
  { name: "Research Guide Robot", position: new THREE.Vector3(3, 0, 4), description: "Robot: Beep! I am your guide. Ask me whenever you forget what to do next." },
];

// 15.1: small bone movements while the astronaut stands still. Values are radians.
type IdleBone = {
  bone: THREE.Object3D;
  base: THREE.Quaternion;
  motion: (t: number) => [number, number, number];
};

const IDLE_MOTION: Record<string, (t: number) => [number, number, number]> = {
  Spine01: (t) => [Math.sin(t * 1.6) * 0.015, 0, 0],
  Spine02: (t) => [Math.sin(t * 1.6) * 0.02, 0, Math.sin(t * 0.7) * 0.015],
  neck: (t) => [Math.sin(t * 0.9) * 0.02, Math.sin(t * 0.5) * 0.05, 0],
  Head: (t) => [Math.sin(t * 1.1 + 1) * 0.03, Math.sin(t * 0.6) * 0.08, 0],
  LeftArm: (t) => [0, 0, Math.sin(t * 1.6) * 0.02],
  RightArm: (t) => [0, 0, -Math.sin(t * 1.6) * 0.02],
  LeftUpLeg: () => [0, 0, 0],
  LeftLeg: () => [0, 0, 0],
  RightUpLeg: () => [0, 0, 0],
  RightLeg: () => [0, 0, 0],
};

// 15.2: tuning. Clip speed 1 plays the clip as made. If the feet slide forward over the ground, raise
// the number. If they slide backward, lower it. Lean is how far the body tips forward, in radians.
const WALK_CLIP_SPEED = 1;
const RUN_CLIP_SPEED = 1;
const WALK_LEAN = 0.05;
const RUN_LEAN = 0.14;

// 15.4: jump pose. If a limb moves the wrong way, change its flip from 1 to -1.
const JUMP_FLIP_LEGS = 1;
const JUMP_FLIP_ARMS = 1;
const JUMP_BONES = ["LeftUpLeg", "LeftLeg", "RightUpLeg", "RightLeg", "LeftArm", "RightArm", "RightForeArm"];

// Each jump bone gets its own bend axes, worked out from the model so nothing is guessed.
type JumpBone = {
  name: string;
  bone: THREE.Object3D;
  base: THREE.Quaternion;
  side: THREE.Vector3;
  forward: THREE.Vector3;
};

// Leg angles: negative swings the thigh forward, positive bends the knee. Arm angles lift the arm outward.
function jumpPose(name: string, tuck: number, armsUp: number, crouch: number): { useForward: boolean; angle: number } {
  const L = JUMP_FLIP_LEGS;
  const A = JUMP_FLIP_ARMS;
  switch (name) {
    case "LeftUpLeg": return { useForward: false, angle: -L * (1.1 * tuck + 0.5 * crouch) };
    case "LeftLeg": return { useForward: false, angle: L * (1.5 * tuck + 0.95 * crouch) };
    case "RightUpLeg": return { useForward: false, angle: -L * (0.45 * tuck + 0.5 * crouch) };
    case "RightLeg": return { useForward: false, angle: L * (0.95 * tuck + 0.95 * crouch) };
    case "LeftArm": return { useForward: true, angle: A * 0.55 * armsUp };
    case "RightArm": return { useForward: true, angle: -A * 0.55 * armsUp };
    default: return { useForward: false, angle: 0 };
  }
}

const jumpQuat = new THREE.Quaternion();
const jumpTarget = new THREE.Quaternion();
const waveQuat = new THREE.Quaternion();

// 16.9: one shared vector for the walk direction, so no new object is created every frame.
const moveDirection = new THREE.Vector3();

const idleEuler = new THREE.Euler();
const idleQuat = new THREE.Quaternion();

function Astronaut({ input, playerPosition, viewMode }: WorldProps) {
  const player = useRef<THREE.Group>(null);
  const modelRoot = useRef<THREE.Group>(null);
  const activeAction = useRef<THREE.AnimationAction | null>(null);
  const verticalVelocity = useRef(0);
  const jumpBuffer = useRef(0);
  const idleBones = useRef<IdleBone[]>([]);
  const idleBlend = useRef(0);
  const stillTime = useRef(0);
  const jumpBones = useRef<JumpBone[]>([]);
  const airBlend = useRef(0);
  const crouch = useRef(0);
  const wasAirborne = useRef(false);
  const lastAirVy = useRef(0);
  const waveCancel = useRef(-1);
  const waveActive = useRef(false);
  const lean = useRef(0);
  const moveSpeed = useRef(5.5);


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

  // 15.4: remember the jump bones' starting pose and work out their bend axes from the model.
  useLayoutEffect(() => {
    if (jumpBones.current.length > 0) return;
    astronautModel.updateWorldMatrix(true, true);

    const worldPos = (name: string) =>
      astronautModel.getObjectByName(name)?.getWorldPosition(new THREE.Vector3());

    // Forward is the way the toes point.
    const forward = new THREE.Vector3();
    for (const side of ["Left", "Right"]) {
      const toe = worldPos(side + "ToeBase");
      const foot = worldPos(side + "Foot");
      if (toe && foot) forward.add(toe.sub(foot));
    }
    forward.y = 0;
    if (forward.lengthSq() < 1e-8) forward.set(0, 0, 1);
    forward.normalize();

    const sideAxis = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), forward);
    const list: JumpBone[] = [];
    const worldQuat = new THREE.Quaternion();

    for (const name of JUMP_BONES) {
      const bone = astronautModel.getObjectByName(name);
      if (!bone) continue;
      bone.getWorldQuaternion(worldQuat);
      worldQuat.invert();
      list.push({
        name,
        bone,
        base: bone.quaternion.clone(),
        side: sideAxis.clone().applyQuaternion(worldQuat),
        forward: forward.clone().applyQuaternion(worldQuat),
      });
    }
    jumpBones.current = list;
  }, [astronautModel]);

  // 15.1: remember each idle bone's starting pose.
  useLayoutEffect(() => {
    const list: IdleBone[] = [];
    for (const [name, motion] of Object.entries(IDLE_MOTION)) {
      const bone = astronautModel.getObjectByName(name);
      if (bone) list.push({ bone, base: bone.quaternion.clone(), motion });
    }
    idleBones.current = list;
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

    // 16.3: a Space press is remembered for 0.12 s only, so a press in mid-air cannot jump later.
    if (input.current.jump) {
      jumpBuffer.current = 0.12;
      input.current.jump = false;
    }
    if (jumpBuffer.current > 0) {
      jumpBuffer.current -= delta;
      if (grounded) {
        verticalVelocity.current = 4.2;
        jumpBuffer.current = 0;
      }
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

    // 15.3: ease between walk speed and run speed so the body follows the animation.
    if (moving) {
      const targetSpeed = sprinting ? 9 : 5.5;
      moveSpeed.current += (targetSpeed - moveSpeed.current) * (1 - Math.exp(-10 * delta));
    } else {
      moveSpeed.current = 5.5;
    }
    const speed = moveSpeed.current * Math.min(delta, 0.05);

    // Move in the selected world direction.
    if (moving) {
      const lookX = Math.sin(cameraLook.yaw);
      const lookZ = Math.cos(cameraLook.yaw);
      const direction = moveDirection.set(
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

      // 16.6/16.7: stay on the ground over slopes. Drops bigger than the limit become a fall.
      if (grounded && verticalVelocity.current <= 0) {
        const nextGround =
          getLunarGroundHeight(player.current.position.x, player.current.position.z) + 0.08;
        const stepLimit = 0.5;
        if (player.current.position.y - nextGround < stepLimit) {
          player.current.position.y = nextGround;
        }
      }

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

        // Keep the stride in step when changing between walk and run.
        const from = activeAction.current;
        if (from && from !== nextAction) {
          const progress = from.time / from.getClip().duration;
          nextAction.time = (progress - Math.floor(progress)) * nextAction.getClip().duration;
        }
        nextAction.setEffectiveTimeScale(sprinting ? RUN_CLIP_SPEED : WALK_CLIP_SPEED);
        nextAction.fadeIn(0.2).play();
      }

      activeAction.current = nextAction;
    }

    // 15.2: lean forward while moving, upright when standing.
    const leanTarget = moving ? (sprinting ? RUN_LEAN : WALK_LEAN) : 0;
    lean.current += (leanTarget - lean.current) * (1 - Math.exp(-8 * delta));
    if (modelRoot.current) modelRoot.current.rotation.x = lean.current;

    // 15.1: idle breathing and head movement, only while standing still on the ground.
    if (moving) stillTime.current = 0;
    else stillTime.current += delta;

    const onGround = player.current.position.y <= groundY + 0.05;
    const idling = !moving && onGround && stillTime.current > 0.25;

    if (idling) {
      const t = state.clock.elapsedTime;
      idleBlend.current += (1 - idleBlend.current) * (1 - Math.exp(-5 * delta));

      for (const item of idleBones.current) {
        const [ax, ay, az] = item.motion(t);
        const w = idleBlend.current;
        idleEuler.set(ax * w, ay * w, az * w);
        idleQuat.setFromEuler(idleEuler);
        item.bone.quaternion.copy(item.base).multiply(idleQuat);
      }

      if (modelRoot.current) {
        modelRoot.current.position.y = Math.sin(t * 1.6) * 0.012 * idleBlend.current;
      }
    } else {
      idleBlend.current = 0;
      if (modelRoot.current) modelRoot.current.position.y = 0;
    }

    // 15.4: tuck in the air, crouch on landing.
    const airborne = player.current.position.y - groundY > 0.35;
    if (airborne) {
      lastAirVy.current = verticalVelocity.current;
      wasAirborne.current = true;
    } else if (wasAirborne.current) {
      wasAirborne.current = false;
      crouch.current =
        THREE.MathUtils.clamp(Math.abs(lastAirVy.current) / 4.2, 0.3, 1) * (moving ? 0.5 : 1);
    }

    airBlend.current += ((airborne ? 1 : 0) - airBlend.current) * (1 - Math.exp(-12 * delta));
    crouch.current = Math.max(0, crouch.current - delta * 3.5);

    const air = airBlend.current;
    const dip = crouch.current;
    const poseWeight = Math.min(1, air + dip);

    if (poseWeight > 0.002) {
      const rise = verticalVelocity.current / 4.2;
      const tuck = air * THREE.MathUtils.clamp(0.55 + rise * 0.45, 0.2, 1);
      const armsUp = air * THREE.MathUtils.clamp(0.6 + rise * 0.4, 0.25, 1);
      // When no walk or run clip is playing, start from the resting pose so nothing builds up.
      const clipPlaying = stillTime.current < 0.3;

      for (const item of jumpBones.current) {
        const pose = jumpPose(item.name, tuck, armsUp, dip);
        jumpQuat.setFromAxisAngle(pose.useForward ? item.forward : item.side, pose.angle);
        jumpTarget.copy(item.base).multiply(jumpQuat);
        if (!clipPlaying) item.bone.quaternion.copy(item.base);
        item.bone.quaternion.slerp(jumpTarget, poseWeight);
      }
    }

    if (modelRoot.current && dip > 0) modelRoot.current.position.y -= 0.14 * dip;

    // 15.6: wave at people, reach for things. Walking away cancels it.
    {
      const since = interactionAge();
      const isWave = /kitchen|robot|research/.test(interaction.name);
      const span = isWave ? 2 : 1;
      if (moving && since < span) waveCancel.current = interaction.time;

      const p = since / span;
      const env =
        p < 1 && waveCancel.current !== interaction.time && !airborne
          ? Math.min(1, p * 6, (1 - p) * 6)
          : 0;
      const arm = jumpBones.current.find((item) => item.name === "RightArm");
      const forearm = jumpBones.current.find((item) => item.name === "RightForeArm");

      if (env > 0 && arm) {
        if (isWave) {
          waveQuat.setFromAxisAngle(arm.forward, -JUMP_FLIP_ARMS * 2.0 * env);
        } else {
          waveQuat.setFromAxisAngle(arm.side, -JUMP_FLIP_LEGS * 1.1 * env);
        }
        arm.bone.quaternion.copy(arm.base).multiply(waveQuat);

        if (forearm && isWave) {
          waveQuat.setFromAxisAngle(forearm.forward, Math.sin(state.clock.elapsedTime * 11) * 0.45 * env);
          forearm.bone.quaternion.copy(forearm.base).multiply(waveQuat);
        }
        waveActive.current = true;
      } else if (waveActive.current) {
        // Put the arm back to its normal pose when the wave ends.
        waveActive.current = false;
        if (arm) arm.bone.quaternion.copy(arm.base);
        if (forearm) forearm.bone.quaternion.copy(forearm.base);
      }
    }

    // Keep the shared player position updated for interactions.
    playerPosition.current.copy(player.current.position);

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

function WorldScene({ input, playerPosition, viewMode, collected = [] }: WorldProps) {

  return (
    <>
      <SceneLighting playerPosition={playerPosition} />
      <SunInSky />

      <Stars />
      <Earth />
      <LunarTerrain />
      <LunarMountains />
      <SettlementLandmarks />
      <Characters />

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
      <CameraRig playerPosition={playerPosition} viewMode={viewMode} />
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
    markInteraction(placeName);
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


