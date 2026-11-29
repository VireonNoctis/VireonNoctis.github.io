import * as THREE from "three";
import { SCENE_CONFIG } from "./SceneConfig";

export function OrbitalGeometry(): THREE.Group {
  const orbits = new THREE.Group();

  const innerOrbit = new THREE.Mesh(
    new THREE.TorusGeometry(SCENE_CONFIG.geometry.orbitRadius, 0.012, 8, 112),
    new THREE.MeshBasicMaterial({
      color: "#f4f4f4",
      transparent: true,
      opacity: 0.72,
      depthWrite: false
    })
  );
  innerOrbit.rotation.set(Math.PI / 2.8, 0, 0);

  const outerOrbit = new THREE.Mesh(
    new THREE.TorusGeometry(SCENE_CONFIG.geometry.outerOrbitRadius, 0.006, 6, 112),
    new THREE.MeshBasicMaterial({
      color: "#777777",
      transparent: true,
      opacity: 0.52,
      depthWrite: false
    })
  );
  outerOrbit.rotation.set(0.3, 0.4, Math.PI / 2);

  orbits.add(innerOrbit, outerOrbit);
  return orbits;
}
