<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
type Theme = "space" | "ocean";
const currentTheme = ref<Theme>("space");
const currentThemeLabel = computed(() => currentTheme.value === "ocean" ? "OCEAN" : "SPACE");
const isOpen = ref(false);
const isScrolled = ref(false);
const switcher = ref<HTMLDivElement | null>(null);
function applyTheme(theme: Theme) {
  currentTheme.value = theme;
  document.documentElement.dataset.theme = theme;
  document.body.dataset.theme = theme;
  try { localStorage.setItem("vireon-theme", theme); } catch { /* Session-only theme. */ }
}
function resetScrollPosition() {
  const root = document.documentElement;
  const previousBehavior = root.style.scrollBehavior;
  root.style.scrollBehavior = "auto";
  window.scrollTo(0, 0);
  root.scrollTop = 0;
  document.body.scrollTop = 0;
  isScrolled.value = false;
  window.requestAnimationFrame(() => {
    root.style.scrollBehavior = previousBehavior;
  });
}
function selectTheme(theme: Theme) {
  if (theme !== currentTheme.value) {
    resetScrollPosition();
    applyTheme(theme);
    syncScroll();
  }
  isOpen.value = false;
}
function syncScroll() {
  isScrolled.value = window.scrollY > 4;
  if (isScrolled.value) isOpen.value = false;
}
function closeOnOutsidePointer(event: PointerEvent) {
  if (event.target instanceof Node && !switcher.value?.contains(event.target)) isOpen.value = false;
}
function handleKeydown(event: KeyboardEvent) {
  if (event.key === "Escape" && isOpen.value) {
    isOpen.value = false;
    switcher.value?.querySelector<HTMLButtonElement>(".theme-trigger")?.focus();
  }
}
onMounted(() => {
  let saved: string | null = null;
  try { saved = localStorage.getItem("vireon-theme"); } catch { /* Use Space by default. */ }
  resetScrollPosition();
  applyTheme(saved === "ocean" || saved === "liquid" ? "ocean" : "space");
  window.addEventListener("scroll", syncScroll, { passive: true });
  syncScroll();
  document.addEventListener("pointerdown", closeOnOutsidePointer);
  document.addEventListener("keydown", handleKeydown);
});
onBeforeUnmount(() => {
  window.removeEventListener("scroll", syncScroll);
  document.removeEventListener("pointerdown", closeOnOutsidePointer);
  document.removeEventListener("keydown", handleKeydown);
});
</script>

<template>
  <div
    ref="switcher"
    class="theme-switcher"
    :class="{ 'is-open': isOpen, 'is-scrolled': isScrolled }"
    :inert="isScrolled"
    :aria-hidden="isScrolled ? 'true' : 'false'"
  >
    <button class="theme-trigger" type="button" :disabled="isScrolled" :aria-expanded="isOpen" aria-controls="theme-menu"
      :aria-label="'Current theme: ' + currentThemeLabel + '. Open theme options'" @click="isOpen = !isOpen">
      <span class="theme-trigger-glass" aria-hidden="true"></span>
      <span class="theme-trigger-content">
        <span class="theme-trigger-label">{{ currentThemeLabel }}</span>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 6 4.5 4 4.5-4" /></svg>
      </span>
    </button>
    <div v-if="isOpen" id="theme-menu" class="theme-menu glass" role="group" aria-label="Available themes">
      <button class="theme-option" type="button" :aria-pressed="currentTheme === 'ocean'" @click="selectTheme('ocean')">
        <span class="theme-option-glass" aria-hidden="true"></span>
        <span class="theme-option-content">
          <span class="theme-option-swatch theme-option-swatch-ocean" aria-hidden="true" />
          <span>Ocean</span>
          <svg v-if="currentTheme === 'ocean'" viewBox="0 0 16 16" aria-hidden="true"><path d="m3 8 3.2 3.2L13 4.5" /></svg>
        </span>
      </button>
      <button class="theme-option" type="button" :aria-pressed="currentTheme === 'space'" @click="selectTheme('space')">
        <span class="theme-option-glass" aria-hidden="true"></span>
        <span class="theme-option-content">
          <span class="theme-option-swatch theme-option-swatch-space" aria-hidden="true" />
          <span>Space</span>
          <svg v-if="currentTheme === 'space'" viewBox="0 0 16 16" aria-hidden="true"><path d="m3 8 3.2 3.2L13 4.5" /></svg>
        </span>
      </button>
    </div>
  </div>
</template>
