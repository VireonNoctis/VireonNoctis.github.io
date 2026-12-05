<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { VGlass } from "@daisigu/vue-liquid-glass";

type Theme = "space" | "liquid";

const currentTheme = ref<Theme>("space");
const currentThemeLabel = computed(() =>
  currentTheme.value === "liquid" ? "OCEAN" : "SPACE"
);
const isOpen = ref(false);
const switcher = ref<HTMLDivElement | null>(null);

function applyTheme(theme: Theme) {
  currentTheme.value = theme;
  document.documentElement.dataset.theme = theme;
  document.body.dataset.theme = theme;

  try {
    localStorage.setItem("vireon-theme", theme);
  } catch {
    // Keep the selected theme for the current page session.
  }
}

function selectTheme(theme: Theme) {
  applyTheme(theme);
  isOpen.value = false;
}

function closeForScroll() {
  if (window.scrollY > 4) isOpen.value = false;
}

function closeOnOutsidePointer(event: PointerEvent) {
  if (event.target instanceof Node && !switcher.value?.contains(event.target)) {
    isOpen.value = false;
  }
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === "Escape" && isOpen.value) {
    isOpen.value = false;
    switcher.value?.querySelector<HTMLButtonElement>(".theme-trigger")?.focus();
  }
}

onMounted(() => {
  const savedTheme = document.documentElement.dataset.theme;
  applyTheme(savedTheme === "liquid" ? "liquid" : "space");

  window.addEventListener("scroll", closeForScroll, { passive: true });
  document.addEventListener("pointerdown", closeOnOutsidePointer);
  document.addEventListener("keydown", handleKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener("scroll", closeForScroll);
  document.removeEventListener("pointerdown", closeOnOutsidePointer);
  document.removeEventListener("keydown", handleKeydown);
});
</script>

<template>
  <div ref="switcher" class="theme-switcher" :class="{ 'is-open': isOpen }">
    <button
      class="theme-trigger"
      type="button"
      :aria-expanded="isOpen"
      aria-controls="theme-menu"
      :aria-label="'Current theme: ' + currentThemeLabel + '. Open theme options'"
      @click="isOpen = !isOpen"
    >
      <VGlass
        as="span"
        class="theme-trigger-glass"
        :blur="3"
        :scale="18"
        :base-frequency="0.008"
        :num-octaves="2"
      />
      <span class="theme-trigger-content">
        <span class="theme-trigger-label">{{ currentThemeLabel }}</span>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="m3.5 6 4.5 4 4.5-4" />
        </svg>
      </span>
    </button>

    <div
      v-if="isOpen"
      id="theme-menu"
      class="theme-menu"
      role="group"
      aria-label="Available themes"
    >
      <button
        class="theme-option theme-option-liquid"
        type="button"
        :aria-pressed="currentTheme === 'liquid'"
        @click="selectTheme('liquid')"
      >
        <VGlass
          as="span"
          class="theme-option-glass"
          :blur="4"
          :scale="22"
          :base-frequency="0.01"
          :num-octaves="2"
        />
        <span class="theme-option-content">
          <span class="theme-option-swatch theme-option-swatch-liquid" aria-hidden="true" />
          <span>Ocean · Liquid Glass</span>
          <svg v-if="currentTheme === 'liquid'" viewBox="0 0 16 16" aria-hidden="true">
            <path d="m3 8 3.2 3.2L13 4.5" />
          </svg>
        </span>
      </button>
      <button
        class="theme-option"
        type="button"
        :aria-pressed="currentTheme === 'space'"
        @click="selectTheme('space')"
      >
        <span class="theme-option-content">
          <span class="theme-option-swatch" aria-hidden="true" />
          <span>Space · Particles</span>
          <svg v-if="currentTheme === 'space'" viewBox="0 0 16 16" aria-hidden="true">
            <path d="m3 8 3.2 3.2L13 4.5" />
          </svg>
        </span>
      </button>
    </div>
  </div>
</template>
