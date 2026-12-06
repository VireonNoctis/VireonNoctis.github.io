<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import oceanDocument from "./ocean-theme.html?raw";

const emit = defineEmits<{
  "theme-target": [target: HTMLElement];
}>();

const frame = ref<HTMLIFrameElement | null>(null);
const themeTarget = ref<HTMLDivElement | null>(null);
const isActive = ref(document.documentElement.dataset.theme === "ocean");
const selectedHour = ref((() => {
  const hour = new Date().getHours();
  return hour < 5 ? 3 : hour < 9 ? 0 : hour < 17 ? 1 : hour < 21 ? 2 : 3;
})());
let themeObserver: MutationObserver | null = null;

let activationFrame = 0;
function postHourToFrame() {
  frame.value?.contentWindow?.postMessage({
    type: "vireon:ocean-set-hour",
    hour: selectedHour.value
  }, "*");
}
function selectHour(hour: number) {
  if (!Number.isInteger(hour) || hour < 0 || hour > 3) return;
  selectedHour.value = hour;
  postHourToFrame();
}
function resizeFrame() {
  if (!isActive.value) return;
  if (activationFrame) cancelAnimationFrame(activationFrame);
  activationFrame = requestAnimationFrame(() => {
    activationFrame = requestAnimationFrame(() => {
      activationFrame = 0;
      if (!isActive.value) return;
      const frameWindow = frame.value?.contentWindow;
      if (!frameWindow) return;
      frameWindow.dispatchEvent(new frameWindow.Event("resize"));
      frameWindow.dispatchEvent(new frameWindow.Event("vireon:ocean-activate"));
      postHourToFrame();
    });
  });
}

function syncTheme() {
  isActive.value = document.documentElement.dataset.theme === "ocean";
  if (isActive.value) resizeFrame();
  else {
    if (activationFrame) cancelAnimationFrame(activationFrame);
    activationFrame = 0;
    const frameWindow = frame.value?.contentWindow;
    frameWindow?.dispatchEvent(new frameWindow.Event("vireon:ocean-deactivate"));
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
    <div
      v-if="isActive"
      class="ocean-time-control"
      role="group"
      aria-label="Time of day"
    >
      <button type="button" :aria-pressed="selectedHour === 0" @click="selectHour(0)">Dawn</button>
      <button type="button" :aria-pressed="selectedHour === 1" @click="selectHour(1)">Day</button>
      <button type="button" :aria-pressed="selectedHour === 2" @click="selectHour(2)">Dusk</button>
      <button type="button" :aria-pressed="selectedHour === 3" @click="selectHour(3)">Night</button>
    </div>
    <div ref="themeTarget" class="ocean-theme-switcher-slot" />
  </Teleport>
</template>