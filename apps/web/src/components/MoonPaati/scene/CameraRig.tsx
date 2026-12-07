"use client";

import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { cameraLook, FOV_BACK, FOV_EYE, getLunarGroundHeight, pushOutOfHabitats, smoothLook } from "./world";

type PlayerPosition = { current: THREE.Vector3 };

// The follow camera. It reads the player position, then moves, aims and zooms the camera.
// Put it after <Astronaut /> in the scene, so it sees the position of the current frame.
export default function CameraRig({
  playerPosition,
  viewMode,
}: {
  playerPosition: PlayerPosition;
  viewMode: "back" | "eye";
}) {
  const desiredCamera = useMemo(() => new THREE.Vector3(), []);
  const lookTarget = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    const position = playerPosition.current;
    // Mouse-controlled camera: drag to look, wheel to zoom.
    const yaw = cameraLook.yaw;
    const lookDirX = Math.sin(yaw);
    const lookDirZ = Math.cos(yaw);

    if (viewMode === "eye") {
      const tilt = THREE.MathUtils.clamp(cameraLook.pitch - 0.28, -1.1, 1.1);

      desiredCamera.set(
        position.x + lookDirX * 0.12,
        position.y + 3.25,
        position.z + lookDirZ * 0.12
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
        position.x - lookDirX * horizontal,
        position.y + 1.8 + height,
        position.z - lookDirZ * horizontal
      );

      lookTarget.set(
        position.x + lookDirX * 1.5,
        position.y + 1.8,
        position.z + lookDirZ * 1.5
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

  return null;
}
