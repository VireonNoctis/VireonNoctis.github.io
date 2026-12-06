<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import oceanDocument from "./ocean-theme.html?raw";

const emit = defineEmits<{
  "theme-target": [target: HTMLElement];
}>();

const frame = ref<HTMLIFrameElement | null>(null);
const themeTarget = ref<HTMLDivElement | null>(null);
const isActive = ref(document.documentElement.dataset.theme === "ocean");
let themeObserver: MutationObserver | null = null;

let activationFrame = 0;
function resizeFrame() {
  if (!isActive.value) return;
  if (activationFrame) cancelAnimationFrame(activationFrame);
  activationFrame = requestAnimationFrame(() => {
    activationFrame = requestAnimationFrame(() => {
      activationFrame = 0;
      if (!isActive.value) return;
      const frameWindow = frame.value?.contentWindow;
      frameWindow?.dispatchEvent(new Event("resize"));
      frameWindow?.dispatchEvent(new Event("vireon:ocean-activate"));
    });
  });
}

function syncTheme() {
  isActive.value = document.documentElement.dataset.theme === "ocean";
  if (isActive.value) resizeFrame();
  else {
    if (activationFrame) cancelAnimationFrame(activationFrame);
    activationFrame = 0;
    frame.value?.contentWindow?.dispatchEvent(new Event("vireon:ocean-deactivate"));
  }
}

onMounted(() => {
  if (themeTarget.value) emit("theme-target", themeTarget.value);
  themeObserver = new MutationObserver(syncTheme);
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"]
  });
  syncTheme();
});

onBeforeUnmount(() => {
  themeObserver?.disconnect();
  if (activationFrame) cancelAnimationFrame(activationFrame);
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