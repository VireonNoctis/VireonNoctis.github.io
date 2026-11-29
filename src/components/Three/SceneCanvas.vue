<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import * as THREE from "three";
import SceneLoader from "./SceneLoader.vue";
import WebGLFallback from "./WebGLFallback.vue";
import { createMonochromeScene, type MonochromeScene } from "./MonochromeScene";
import { SCENE_CONFIG } from "./SceneConfig";

interface RenderDriver {
  setPixelRatio: (value: number) => void;
  setSize: (width: number, height: number, updateStyle?: boolean) => void;
  setClearColor: (color: THREE.ColorRepresentation, alpha?: number) => void;
  render: (scene: THREE.Scene, camera: THREE.Camera) => void;
  dispose: () => void;
  outputColorSpace?: THREE.ColorSpace;
  toneMapping?: THREE.ToneMapping;
  toneMappingExposure?: number;
}

const host = ref<HTMLDivElement | null>(null);
const ready = ref(false);
const supported = ref(true);

let renderer: RenderDriver | null = null;
let composition: MonochromeScene | null = null;
let canvas: HTMLCanvasElement | null = null;
let frame = 0;
let lastFrameAt = 0;
let startedAt = 0;
let visible = true;
let reducedMotion = false;
let disposed = false;
let observer: IntersectionObserver | null = null;
let resizeObserver: ResizeObserver | null = null;

function makeCanvas(): HTMLCanvasElement {
  const surface = document.createElement("canvas");
  surface.className = "three-scene-canvas";
  host.value?.append(surface);
  canvas = surface;
  return surface;
}

function configure(driver: RenderDriver): void {
  driver.setClearColor(0x070707, 0);
  driver.setPixelRatio(Math.min(window.devicePixelRatio || 1, SCENE_CONFIG.dpr));
  driver.outputColorSpace = THREE.SRGBColorSpace;
  driver.toneMapping = THREE.ACESFilmicToneMapping;
  driver.toneMappingExposure = 1.08;
}

function resize(): void {
  const element = host.value;
  if (!element || !renderer || !composition) return;
  const bounds = element.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;

  renderer.setSize(bounds.width, bounds.height, false);
  composition.camera.aspect = bounds.width / bounds.height;
  composition.camera.updateProjectionMatrix();
  render(performance.now());
}

function render(now: number): void {
  if (!renderer || !composition) return;
  if (!startedAt) startedAt = now;
  composition.update(reducedMotion ? 0 : (now - startedAt) / 1000);
  renderer.render(composition.scene, composition.camera);
  ready.value = true;
}

function stop(): void {
  if (frame) window.cancelAnimationFrame(frame);
  frame = 0;
}

function tick(now: number): void {
  if (!visible || document.hidden || reducedMotion || disposed) {
    stop();
    return;
  }

  if (now - lastFrameAt >= 1000 / SCENE_CONFIG.maxFrameRate) {
    render(now);
    lastFrameAt = now;
  }
  frame = window.requestAnimationFrame(tick);
}

function start(): void {
  if (frame || !renderer || !visible || document.hidden || reducedMotion || disposed) return;
  if (!startedAt) startedAt = performance.now();
  frame = window.requestAnimationFrame(tick);
}

function onVisibilityChange(): void {
  if (document.hidden) stop();
  else if (reducedMotion) render(performance.now());
  else start();
}

function initializeWebGL(): void {
  const surface = makeCanvas();
  const webgl = new THREE.WebGLRenderer({
    canvas: surface,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
    depth: true,
    stencil: false
  });
  renderer = webgl;
  configure(webgl);
}

async function initialize(): Promise<void> {
  const element = host.value;
  if (!element) return;

  const scene = createMonochromeScene();
  composition = scene;
  const gpu = (navigator as Navigator & {
    gpu?: { requestAdapter: () => Promise<unknown> };
  }).gpu;
  const adapter = gpu ? await gpu.requestAdapter().catch(() => null) : null;

  if (adapter) {
    const surface = makeCanvas();
    let candidate: RenderDriver | null = null;

    try {
      const { WebGPURenderer } = await import("three/webgpu");
      const webgpu = new WebGPURenderer({
        canvas: surface,
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
        depth: true,
        stencil: false
      });
      candidate = webgpu as unknown as RenderDriver;
      await webgpu.init();
      if (disposed) {
        candidate.dispose();
        return;
      }
      await scene.enableWebGPUShader();
      renderer = candidate;
      configure(candidate);
      resize();
      return;
    } catch (error) {
      candidate?.dispose();
      surface.remove();
      canvas = null;
      if (disposed) return;
      composition?.dispose();
      composition = createMonochromeScene();
      console.warn("WebGPU unavailable. Falling back to WebGL.", error);
    }
  }

  try {
    initializeWebGL();
    resize();
  } catch (error) {
    console.warn("WebGL unavailable. Using the static visual.", error);
    supported.value = false;
    canvas?.remove();
    canvas = null;
    renderer?.dispose();
    renderer = null;
  }

  if (renderer && !disposed) resize();
}

function onPointerMove(event: PointerEvent): void {
  const bounds = host.value?.getBoundingClientRect();
  if (!bounds?.width || !bounds.height || !composition) return;
  const root = composition.scene.children.find((child) => child.type === "Group");
  if (!root) return;

  root.rotation.y += ((event.clientX - bounds.left) / bounds.width - 0.5) * 0.0007;
  root.rotation.x += ((event.clientY - bounds.top) / bounds.height - 0.5) * 0.0004;
}

onMounted(() => {
  reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  void initialize().then(() => {
    if (disposed || !renderer) return;

    resizeObserver = new ResizeObserver(resize);
    if (host.value) resizeObserver.observe(host.value);

    observer = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      if (visible && !reducedMotion) start();
      else if (!visible) stop();
      else render(performance.now());
    }, { threshold: 0.01 });
    if (host.value) observer.observe(host.value);

    host.value?.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);

    if (reducedMotion) render(performance.now());
    else start();
  }).catch((error: unknown) => {
    console.warn("The Three.js scene could not be initialized.", error);
    composition?.dispose();
    composition = null;
    canvas?.remove();
    canvas = null;
    renderer?.dispose();
    renderer = null;
    if (!disposed) supported.value = false;
  });
});

onBeforeUnmount(() => {
  disposed = true;
  stop();
  observer?.disconnect();
  resizeObserver?.disconnect();
  observer = null;
  resizeObserver = null;
  host.value?.removeEventListener("pointermove", onPointerMove);
  document.removeEventListener("visibilitychange", onVisibilityChange);
  composition?.dispose();
  composition = null;
  renderer?.dispose();
  renderer = null;
  canvas?.remove();
  canvas = null;
});
</script>

<template>
  <div ref="host" class="three-scene" aria-hidden="true">
    <SceneLoader v-if="!ready && supported" />
    <WebGLFallback v-if="!supported" />
  </div>
</template>
