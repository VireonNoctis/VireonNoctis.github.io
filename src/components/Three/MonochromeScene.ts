import * as THREE from "three";
import { SCENE_CONFIG } from "./SceneConfig";
import { OrbitalGeometry } from "./OrbitalGeometry";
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
  const core: THREE.Mesh<THREE.IcosahedronGeometry, THREE.Material> = new THREE.Mesh(
    new THREE.IcosahedronGeometry(
      SCENE_CONFIG.geometry.radius,
      SCENE_CONFIG.geometry.detail
    ),
    new THREE.MeshPhysicalMaterial({
      color: "#777777",
      roughness: 0.38,
      metalness: 0.2,
      clearcoat: 0.45
    })
  );

  const ambient = new THREE.AmbientLight(0xffffff, 0.55);
  const keyLight = new THREE.PointLight(0xffffff, 3);
  keyLight.position.set(3, 3, 4);

  root.add(core, OrbitalGeometry());
  scene.add(ambient, keyLight, root);

  return {
    scene,
    camera,
    update(elapsed) {
      root.rotation.y = elapsed * SCENE_CONFIG.rotation.speed;
      root.rotation.x = Math.sin(
        elapsed * SCENE_CONFIG.rotation.tiltFrequency
      ) * SCENE_CONFIG.rotation.tilt;
    },
    async enableWebGPUShader() {
      const { createWebGPUMonochromeMaterial } = await import("./ShaderMaterialsWebGPU");
      const material = createWebGPUMonochromeMaterial();
      const previous = core.material;
      core.material = material;
      previous.dispose();
    },
    dispose() {
      disposeScene(scene);
    }
  };
}
