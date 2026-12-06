<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import type { Root } from "react-dom/client";

type OrbState =
  | "working"
  | "searching"
  | "solving"
  | "listening"
  | "connecting"
  | "weaving"
  | "composing"
  | "breathing"
  | "shaping";

const props = withDefaults(defineProps<{
  label: string;
  state?: OrbState;
  size?: 20 | 32 | 64;
  speed?: number;
  paused?: boolean;
}>(), {
  state: "composing",
  size: 20,
  speed: 1,
  paused: false
});

const host = ref<HTMLSpanElement | null>(null);
let root: Root | null = null;
let revision = 0;
let disposed = false;

async function renderOrb() {
  const currentRevision = ++revision;
  const [React, reactDom, orbs] = await Promise.all([
    import("react"),
    import("react-dom/client"),
    import("thinking-orbs")
  ]);
  if (disposed || currentRevision !== revision || !host.value) return;

  root ??= reactDom.createRoot(host.value);
  root.render(React.createElement(orbs.ThinkingOrb, {
    state: props.state,
    size: props.size,
    speed: props.speed,
    theme: "dark",
    paused: props.paused,
    "aria-label": props.label
  }));
}

onMounted(() => { void renderOrb(); });
watch(
  () => [props.label, props.state, props.size, props.speed, props.paused] as const,
  () => { void renderOrb(); }
);

onBeforeUnmount(() => {
  disposed = true;
  revision += 1;
  root?.unmount();
  root = null;
});
</script>

<template>
  <span ref="host" class="assistant-thinking-orb" role="status" :aria-label="label" />
</template>
