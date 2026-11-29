import { MeshPhysicalNodeMaterial } from "three/webgpu";
import { normalLocal, time, wgslFn } from "three/tsl";
import monochromeShader from "./monochrome.wgsl?raw";

const monochromeColor = wgslFn(monochromeShader);

export function createWebGPUMonochromeMaterial(): MeshPhysicalNodeMaterial {
  const material = new MeshPhysicalNodeMaterial();
  material.colorNode = monochromeColor({
    normal: normalLocal,
    timeSeconds: time
  }) as unknown as NonNullable<MeshPhysicalNodeMaterial["colorNode"]>;
  material.roughness = 0.38;
  material.metalness = 0.2;
  material.clearcoat = 0.45;
  return material;
}
