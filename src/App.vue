<script setup lang="ts">
import { proxyRefs, ref } from "vue";
import ParticleStory from "./components/portfolio/ParticleStory.vue";
import ThemeSwitcher from "./components/portfolio/ThemeSwitcher.vue";
import FilmGrain from "./components/portfolio/FilmGrain.vue";
import ShowcaseSection from "./components/portfolio/ShowcaseSection.vue";
import ArchiveSection from "./components/portfolio/ArchiveSection.vue";
import LiquidGlassScene from "./components/portfolio/LiquidGlassScene.vue";
import { usePortfolioPage } from "./composables/usePortfolioPage";

const page = proxyRefs(usePortfolioPage());
const themeTarget = ref<HTMLElement | null>(null);

function setThemeTarget(target: HTMLElement) {
  themeTarget.value = target;
}
</script>

<template>
  <div id="main-content">
    <a class="skip-link" href="#work">Skip to content</a>
    <ParticleStory @ready="setThemeTarget">
      <ShowcaseSection :context="page" />
      <ArchiveSection :context="page" />
    </ParticleStory>
    <LiquidGlassScene />
    <Teleport v-if="themeTarget" :to="themeTarget">
      <ThemeSwitcher />
    </Teleport>
    <FilmGrain />
  </div>
</template>
