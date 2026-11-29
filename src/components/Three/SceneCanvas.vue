<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import * as THREE from "three";
import SceneLoader from "./SceneLoader.vue";
import WebGLFallback from "./WebGLFallback.vue";
import { createMonochromeScene, type MonochromeScene } from "./MonochromeScene";
import { SCENE_CONFIG } from "./SceneConfig";

const host = ref<HTMLDivElement | null>(null);
const canvas = ref<HTMLCanvasElement | null>(null);
const ready = ref(false);
const supported = ref(true);

let renderer: THREE.WebGLRenderer | null = null;
let composition: MonochromeScene | null = null;
let frame = 0;
let observer: IntersectionObserver | null = null;
let resizeObserver: ResizeObserver | null = null;
let running = false;
let visible = true;
let startedAt = 0;
let lastFrameAt = 0;
let pointer = new THREE.Vector2();
let pointerTarget = new THREE.Vector2();
let reducedMotion = false;

function render(now: number): void {
  if (!renderer || !composition) return;
  const elapsed = startedAt ? (now - startedAt) / 1000 : 0;
  pointer.lerp(pointerTarget, 0.045);
  composition.update(0, elapsed, pointer);
  renderer.render(composition.scene, composition.camera);
  ready.value = true;
}

function resize(): void {
  const element = host.value;
  if (!element || !renderer || !composition) return;
  const bounds = element.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, SCENE_CONFIG.pixelRatio));
  renderer.setSize(bounds.width, bounds.height, false);
  composition.camera.aspect = bounds.width / bounds.height;
  composition.camera.updateProjectionMatrix();
  render(performance.now());
}

function tick(now: number): void {
  if (!running) return;
  if (now - lastFrameAt >= 33) {
    render(now);
    lastFrameAt = now;
  }
  frame = window.requestAnimationFrame(tick);
}

function start(): void {
  if (running || reducedMotion || document.hidden || !visible || !renderer) return;
  if (!startedAt) startedAt = performance.now();
  running = true;
  lastFrameAt = 0;
  frame = window.requestAnimationFrame(tick);
}

function stop(): void {
  running = false;
  window.cancelAnimationFrame(frame);
}

function onPointerMove(event: PointerEvent): void {
  const bounds = host.value?.getBoundingClientRect();
  if (!bounds?.width || !bounds.height) return;
  pointerTarget.set(
    ((event.clientX - bounds.left) / bounds.width - 0.5) * 2,
    -((event.clientY - bounds.top) / bounds.height - 0.5) * 2
  );
}

function onPointerLeave(): void {
  pointerTarget.set(0, 0);
}

function onVisibilityChange(): void {
  if (document.hidden) stop();
  else if (reducedMotion) render(performance.now());
  else start();
}

onMounted(() => {
  const element = host.value;
  const surface = canvas.value;
  if (!element || !surface) return;

  reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  try {
    renderer = new THREE.WebGLRenderer({
      canvas: surface,
      alpha: true,
      antialias: true,
      powerPreference: "low-power",
      depth: true,
      stencil: false
    });
    renderer.setClearColor(SCENE_CONFIG.clearColor, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    composition = createMonochromeScene();
    resize();

    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(element);
    observer = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      if (visible && !reducedMotion) start();
      else if (!visible) stop();
      else render(performance.now());
    }, { threshold: 0.01 });
    observer.observe(element);

    element.addEventListener("pointermove", onPointerMove, { passive: true });
    element.addEventListener("pointerleave", onPointerLeave, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);

    if (reducedMotion) render(performance.now());
    else start();
  } catch (error) {
    console.warn("Three.js scene unavailable; using the static fallback.", error);
    stop();
    composition?.dispose();
    composition = null;
    renderer?.dispose();
    renderer = null;
    supported.value = false;
  }
});

onBeforeUnmount(() => {
  stop();
  observer?.disconnect();
  resizeObserver?.disconnect();
  observer = null;
  resizeObserver = null;
  host.value?.removeEventListener("pointermove", onPointerMove);
  host.value?.removeEventListener("pointerleave", onPointerLeave);
  document.removeEventListener("visibilitychange", onVisibilityChange);
  composition?.dispose();
  composition = null;
  renderer?.dispose();
  renderer = null;
});
</script>

<template>
  <div ref="host" class="three-scene" aria-hidden="true">
    <canvas ref="canvas" class="three-scene-canvas"></canvas>
    <SceneLoader v-if="!ready && supported" />
    <WebGLFallback v-if="!supported" />
  </div>
</template>
