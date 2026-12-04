<script setup lang="ts">
import { proxyRefs } from "vue";
import ParticleStory from "./components/portfolio/ParticleStory.vue";
import ThemeSwitcher from "./components/portfolio/ThemeSwitcher.vue";
import FilmGrain from "./components/portfolio/FilmGrain.vue";
import ShowcaseSection from "./components/portfolio/ShowcaseSection.vue";
import ArchiveSection from "./components/portfolio/ArchiveSection.vue";
import SiteFooter from "./components/portfolio/SiteFooter.vue";
import { usePortfolioPage } from "./composables/usePortfolioPage";

const page = proxyRefs(usePortfolioPage());
</script>

<template>
  <div id="main-content">
    <ThemeSwitcher />
    <a class="skip-link" href="#work">Skip to content</a>
    <ParticleStory>
      <ShowcaseSection :context="page" />
      <ArchiveSection :context="page" />
      <SiteFooter :context="page" />
    </ParticleStory>
    <FilmGrain />
  </div>
</template>
