import * as THREE from "three";
import { SCENE_CONFIG } from "./SceneConfig";
import { createOrbitalGeometry } from "./OrbitalGeometry";
import { disposeScene } from "./DisposeScene";

export interface MonochromeScene {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  update: (delta: number, elapsed: number, pointer: THREE.Vector2) => void;
  dispose: () => void;
}

export function createMonochromeScene(): MonochromeScene {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    SCENE_CONFIG.cameraFov,
    1,
    0.1,
    40
  );
  camera.position.set(0, 0, SCENE_CONFIG.cameraDistance);

  const { root, coreMaterial } = createOrbitalGeometry();
  const ambient = new THREE.AmbientLight(0xffffff, 0.65);
  const keyLight = new THREE.PointLight(0xe4e8ed, 18, 12, 2);
  keyLight.position.set(-3.2, 3.8, 4.2);
  root.add(ambient, keyLight);
  scene.add(root);

  return {
    scene,
    camera,
    update(delta, elapsed, pointer) {
      root.rotation.y = elapsed * 0.035 + pointer.x * 0.045;
      root.rotation.x = -0.12 + pointer.y * 0.028;
      root.scale.setScalar(1 + Math.sin(elapsed * 0.34) * 0.006);
      coreMaterial.uniforms.uTime.value = elapsed;
      coreMaterial.uniforms.uPointer.value.copy(pointer);
      const orbits = root.userData.orbits as THREE.Group | undefined;
      if (orbits) orbits.rotation.z = elapsed * 0.018;
    },
    dispose() {
      disposeScene(scene);
    }
  };
}
