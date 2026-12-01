import * as THREE from "three";
import { SCENE_CONFIG } from "./SceneConfig";

export function StructuralGeometry(): THREE.Group {
  const structure = new THREE.Group();
  const { width, height, depth, inset, barWidth } = SCENE_CONFIG.structure;

  const bodyMaterial = new THREE.MeshPhysicalMaterial({
    color: "#171717",
    roughness: 0.34,
    metalness: 0.16,
    clearcoat: 0.55,
    clearcoatRoughness: 0.28
  });
  const insetMaterial = new THREE.MeshPhysicalMaterial({
    color: "#090909",
    roughness: 0.46,
    metalness: 0.08
  });
  const edgeMaterial = new THREE.LineBasicMaterial({
    color: "#bdbdbd",
    transparent: true,
    opacity: 0.42
  });
  const lightMaterial = new THREE.MeshBasicMaterial({
    color: "#777777",
    transparent: true,
    opacity: 0.72
  });

  const bodyGeometry = new THREE.BoxGeometry(width, height, depth);
  const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
  const bodyEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(bodyGeometry),
    edgeMaterial
  );

  const insetGeometry = new THREE.BoxGeometry(
    width - inset * 2,
    height - inset * 2,
    depth * 0.28
  );
  const insetPanel = new THREE.Mesh(insetGeometry, insetMaterial);
  insetPanel.position.set(0, 0, depth * 0.62);

  const leftRail = new THREE.Mesh(
    new THREE.BoxGeometry(barWidth, height - inset * 2, depth * 0.2),
    lightMaterial
  );
  leftRail.position.set(-width * 0.31, 0, depth * 0.82);

  const topRail = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.42, barWidth * 0.12, depth * 0.18),
    lightMaterial
  );
  topRail.position.set(width * 0.22, height * 0.27, depth * 0.83);

  const lowerBlock = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.3, height * 0.15, depth * 0.42),
    bodyMaterial
  );
  lowerBlock.position.set(width * 0.22, -height * 0.25, depth * 0.84);

  structure.add(body, bodyEdges, insetPanel, leftRail, topRail, lowerBlock);
  structure.rotation.set(-0.13, 0.15, -0.1);
  structure.position.set(0.35, -0.05, 0);

  return structure;
}
