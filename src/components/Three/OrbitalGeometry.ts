import * as THREE from "three";
import { SCENE_CONFIG } from "./SceneConfig";
import { createCoreMaterial } from "./ShaderMaterials";

function createOrbit(radius: number, tilt: THREE.Euler, opacity: number): THREE.Group {
  const group = new THREE.Group();
  group.rotation.copy(tilt);

  const geometry = new THREE.TorusGeometry(radius, 0.0028, 6, 240);
  const material = new THREE.MeshBasicMaterial({
    color: 0xd7dbe0,
    transparent: true,
    opacity,
    depthWrite: false
  });

  const ring = new THREE.Mesh(geometry, material);
  ring.rotation.x = Math.PI / 2;
  group.add(ring);
  return group;
}

function createParticleField(): THREE.Points {
  const positions = new Float32Array(SCENE_CONFIG.particleCount * 3);
  for (let index = 0; index < SCENE_CONFIG.particleCount; index += 1) {
    const radius = 2.0 + Math.random() * 2.7;
    const theta = Math.random() * Math.PI * 2;
    const vertical = (Math.random() * 2 - 1) * 1.8;
    positions[index * 3] = Math.cos(theta) * radius;
    positions[index * 3 + 1] = vertical;
    positions[index * 3 + 2] = Math.sin(theta) * radius * 0.62;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: 0xc8cbd0,
    size: 0.012,
    transparent: true,
    opacity: 0.42,
    sizeAttenuation: true,
    depthWrite: false
  });
  return new THREE.Points(geometry, material);
}

export function createOrbitalGeometry(): {
  root: THREE.Group;
  coreMaterial: THREE.ShaderMaterial;
} {
  const root = new THREE.Group();
  const coreMaterial = createCoreMaterial();
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(1, SCENE_CONFIG.sphereSegments, SCENE_CONFIG.sphereSegments),
    coreMaterial
  );

  const wireGeometry = new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1.018, 2));
  const wire = new THREE.LineSegments(
    wireGeometry,
    new THREE.LineBasicMaterial({
      color: 0xe6e8eb,
      transparent: true,
      opacity: 0.12,
      depthWrite: false
    })
  );

  const orbits = new THREE.Group();
  orbits.add(
    createOrbit(1.42, new THREE.Euler(0.34, 0.18, 0.56), 0.34),
    createOrbit(1.72, new THREE.Euler(1.12, -0.5, -0.28), 0.18),
    createOrbit(1.96, new THREE.Euler(0.9, 0.72, 0.82), 0.12)
  );

  root.add(core, wire, orbits, createParticleField());
  root.userData.orbits = orbits;
  return { root, coreMaterial };
}
