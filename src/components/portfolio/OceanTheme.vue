<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import oceanDocument from "./ocean-theme.html?raw";

const emit = defineEmits<{
  "theme-target": [target: HTMLElement];
}>();

const frame = ref<HTMLIFrameElement | null>(null);
const themeTarget = ref<HTMLDivElement | null>(null);
let themeObserver: MutationObserver | null = null;

function resizeFrame() {
  if (document.documentElement.dataset.theme !== "ocean") return;
  requestAnimationFrame(() => {
    frame.value?.contentWindow?.dispatchEvent(new Event("resize"));
  });
}

onMounted(() => {
  if (themeTarget.value) emit("theme-target", themeTarget.value);
  themeObserver = new MutationObserver(resizeFrame);
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"]
  });
});

onBeforeUnmount(() => {
  themeObserver?.disconnect();
});
</script>

<template>
  <Teleport to="body">
    <section class="ocean-theme" aria-label="Ocean theme">
      <iframe
        ref="frame"
        class="ocean-theme-frame"
        :srcdoc="oceanDocument"
        title="Vireon ocean theme"
        loading="eager"
        @load="resizeFrame"
      />
    </section>
    <div ref="themeTarget" class="ocean-theme-switcher-slot" />
  </Teleport>
</template>