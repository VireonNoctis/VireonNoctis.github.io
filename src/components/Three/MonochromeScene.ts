import * as THREE from "three";
import { SCENE_CONFIG } from "./SceneConfig";
import { StructuralGeometry } from "./StructuralGeometry";
import { disposeScene } from "./DisposeScene";

export interface MonochromeScene {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  update: (elapsed: number) => void;
  enableWebGPUShader: () => Promise<void>;
  dispose: () => void;
}

export function createMonochromeScene(): MonochromeScene {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    SCENE_CONFIG.camera.fov,
    1,
    0.1,
    40
  );
  camera.position.set(...SCENE_CONFIG.camera.position);

  const root = new THREE.Group();
  root.add(StructuralGeometry());
  root.scale.setScalar(1.45);

  const ambient = new THREE.AmbientLight(0xffffff, 1.1);
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
  keyLight.position.set(-2.5, 3.5, 5);
  scene.add(ambient, keyLight, root);

  return {
    scene,
    camera,
    update(elapsed) {
      root.rotation.y = Math.sin(elapsed * SCENE_CONFIG.rotation.speed) * 0.055;
      root.rotation.x = Math.sin(
        elapsed * SCENE_CONFIG.rotation.tiltFrequency
      ) * SCENE_CONFIG.rotation.tilt;
      root.rotation.z = -0.08;
    },
    async enableWebGPUShader() {
      // The neutral physical materials are shared by the WebGL and WebGPU renderers.
    },
    dispose() {
      disposeScene(scene);
    }
  };
}
