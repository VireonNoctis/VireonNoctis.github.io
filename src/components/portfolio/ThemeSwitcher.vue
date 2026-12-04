<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
const root = ref<HTMLElement | null>(null);
const open = ref(false);
const currentTheme = ref("nothing");
function selectTheme(theme: string) {
  currentTheme.value = theme;
  document.documentElement.dataset.theme = theme;
  document.body.dataset.theme = theme;
  open.value = false;
}
function closeOnOutside(event: PointerEvent) {
  if (root.value && event.target instanceof Node && !root.value.contains(event.target)) open.value = false;
}
function closeOnEscape(event: KeyboardEvent) {
  if (event.key === "Escape") open.value = false;
}
onMounted(() => {
  currentTheme.value = document.documentElement.dataset.theme || "nothing";
  window.addEventListener("pointerdown", closeOnOutside);
  window.addEventListener("keydown", closeOnEscape);
});
onBeforeUnmount(() => {
  window.removeEventListener("pointerdown", closeOnOutside);
  window.removeEventListener("keydown", closeOnEscape);
});
</script>

<template>
  <div ref="root" class="theme-switcher">
    <button class="theme-trigger" type="button" aria-haspopup="dialog" aria-controls="theme-options" :aria-expanded="open" @click="open = !open">
      <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="6.8" /><path d="M10 3.2a6.8 6.8 0 0 0 0 13.6V3.2Z" /></svg>
      <span>Theme</span>
      <svg class="theme-chevron" viewBox="0 0 12 12" aria-hidden="true"><path d="m3 4.5 3 3 3-3" /></svg>
    </button>
    <Transition name="theme-pop">
      <div v-if="open" id="theme-options" class="theme-menu" role="dialog" aria-label="Theme options">
        <div class="theme-menu-heading"><span>THEME</span><button type="button" aria-label="Close theme menu" @click="open = false">×</button></div>
        <button class="theme-option" :class="{ 'is-active': currentTheme === 'nothing' }" type="button" :aria-pressed="currentTheme === 'nothing'" @click="selectTheme('nothing')">
          <span class="theme-option-swatch" aria-hidden="true"><i></i></span>
          <span class="theme-option-copy"><strong>01</strong><small>Current theme</small></span>
          <svg class="theme-option-check" viewBox="0 0 16 16" aria-hidden="true"><path d="m3 8 3.1 3.1L13 4.5" /></svg>
        </button>
        <div class="theme-option-next" aria-disabled="true">
          <span class="theme-option-index">02</span><span class="theme-option-copy"><strong>Second theme</strong><small>Awaiting design</small></span><span class="theme-option-status">—</span>
        </div>
      </div>
    </Transition>
  </div>
</template>
