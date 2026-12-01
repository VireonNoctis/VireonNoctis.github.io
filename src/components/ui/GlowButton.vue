<script setup lang="ts">
withDefaults(defineProps<{
  href?: string;
  external?: boolean;
  variant?: "solid" | "quiet";
}>(), {
  external: false,
  variant: "solid"
});
</script>

<template>
  <a
    v-if="href"
    v-tactile
    class="glow-button tactile-surface"
    :class="'glow-button-' + variant"
    :href="href"
    :target="external ? '_blank' : undefined"
    :rel="external ? 'noopener noreferrer' : undefined"
  >
    <span class="glow-button-effect" aria-hidden="true"></span>
    <span class="glow-button-content"><slot /><span aria-hidden="true">↗</span></span>
  </a>
  <button
    v-else
    v-tactile
    type="button"
    class="glow-button tactile-surface"
    :class="'glow-button-' + variant"
  >
    <span class="glow-button-effect" aria-hidden="true"></span>
    <span class="glow-button-content"><slot /></span>
  </button>
</template>
