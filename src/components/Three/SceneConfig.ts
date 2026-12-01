export const SCENE_CONFIG = {
  camera: {
    position: [0, 0, 5.3] as [number, number, number],
    fov: 38
  },
  dpr: 1.25,
  structure: {
    width: 2.55,
    height: 1.55,
    depth: 0.12,
    inset: 0.14,
    barWidth: 0.075
  },
  rotation: {
    speed: 0.12,
    tilt: 0.035,
    tiltFrequency: 0.2
  },
  maxFrameRate: 30
} as const;
