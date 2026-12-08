import * as THREE from "three";

// World data shared by the scene and the camera: terrain shape, buildings and camera state.

export const CRATER_DATA: [number, number, number][] = [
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
  // 13.2: new craters. The first one is the big landmark crater.
  [-52, -8, 12],
  [30, -50, 6],
  [-8, -48, 5],
];

// Circular blockers matching the three habitat footprints.
export const HABITAT_COLLIDERS: [number, number, number][] = [
  [0, -19, 5.8],
  [-21, -11, 5.4],
  [22, -9, 5.6],
];

export function pushOutOfHabitats(position: THREE.Vector3, margin: number) {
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
export const cameraLook = { yaw: Math.PI, pitch: 0.28, distance: 7.3 };

// 12.4: the aim point eases to its target, and the field of view eases per view.
export const smoothLook = new THREE.Vector3();

export const FOV_BACK = 55;

export const FOV_EYE = 68;

export function getLunarGroundHeight(x: number, z: number) {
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

// 15.6: the last E press, shared so the characters can react to it.
export const interaction = { time: -100, name: "" };

export function markInteraction(name: string) {
  interaction.time = performance.now() / 1000;
  interaction.name = name.toLowerCase();
}

export function interactionAge() {
  return performance.now() / 1000 - interaction.time;
}
