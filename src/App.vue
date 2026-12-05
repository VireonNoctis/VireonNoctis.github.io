<script setup lang="ts">
import { proxyRefs } from "vue";
import ParticleStory from "./components/portfolio/ParticleStory.vue";
import FilmGrain from "./components/portfolio/FilmGrain.vue";
import ShowcaseSection from "./components/portfolio/ShowcaseSection.vue";
import ArchiveSection from "./components/portfolio/ArchiveSection.vue";
import OceanTheme from "./components/portfolio/OceanTheme.vue";
import ThemeSwitcher from "./components/portfolio/ThemeSwitcher.vue";
import { usePortfolioPage } from "./composables/usePortfolioPage";

const page = proxyRefs(usePortfolioPage());
</script>

<template>
  <div id="main-content">
    <a class="skip-link" href="#work">Skip to content</a>
    <ThemeSwitcher />
    <OceanTheme />
    <ParticleStory>
      <ShowcaseSection :context="page" />
      <ArchiveSection :context="page" />
    </ParticleStory>
    <FilmGrain />
  </div>
</template>
