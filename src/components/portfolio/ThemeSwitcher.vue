<script setup lang="ts">
import { onMounted, ref } from "vue";

type Theme = "nothing" | "mono";
const currentTheme = ref<Theme>("nothing");

function applyTheme(theme: Theme) {
  currentTheme.value = theme;
  document.documentElement.dataset.theme = theme;
  document.body.dataset.theme = theme;

  try {
    localStorage.setItem("vireon-theme", theme);
  } catch {
    // The active theme still applies when storage is unavailable.
  }
}

function toggleTheme() {
  applyTheme(currentTheme.value === "mono" ? "nothing" : "mono");
}

onMounted(() => {
  currentTheme.value = document.documentElement.dataset.theme === "mono" ? "mono" : "nothing";
});
</script>

<template>
  <div class="theme-switcher">
    <button
      class="theme-trigger"
      type="button"
      role="switch"
      :aria-checked="currentTheme === 'mono'"
      :aria-label="currentTheme === 'mono' ? 'Switch to warm theme' : 'Switch to monochrome theme'"
      @click="toggleTheme"
    >
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <circle cx="10" cy="10" r="6.8" />
        <path d="M10 3.2a6.8 6.8 0 0 0 0 13.6V3.2Z" />
      </svg>
      <span class="theme-trigger-label">THEME</span>
      <span class="theme-track" aria-hidden="true"><i /></span>
      <span class="theme-value">{{ currentTheme === "mono" ? "MONO" : "WARM" }}</span>
    </button>
  </div>
</template>
