<script setup lang="ts">
import { proxyRefs } from "vue";
import ParticleStory from "./components/portfolio/ParticleStory.vue";
import FilmGrain from "./components/portfolio/FilmGrain.vue";
import ShowcaseSection from "./components/portfolio/ShowcaseSection.vue";
import PortfolioStats from "./components/portfolio/PortfolioStats.vue";
import ArchiveSection from "./components/portfolio/ArchiveSection.vue";
import LiquidGlassScene from "./components/portfolio/LiquidGlassScene.vue";
import { usePortfolioPage } from "./composables/usePortfolioPage";

const page = proxyRefs(usePortfolioPage());
</script>

<template>
  <div id="main-content">
    <a class="skip-link" href="#work">Skip to content</a>
    <ParticleStory>
      <ShowcaseSection :context="page" />
      <PortfolioStats :context="page" />
      <ArchiveSection :context="page" />
    </ParticleStory>
    <LiquidGlassScene />
    <FilmGrain />
  </div>
</template>
