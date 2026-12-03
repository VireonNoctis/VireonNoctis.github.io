<script setup lang="ts">
import { proxyRefs } from "vue";
import ParticleStory from "./components/portfolio/ParticleStory.vue";
import FilmGrain from "./components/portfolio/FilmGrain.vue";
import ShowcaseSection from "./components/portfolio/ShowcaseSection.vue";
import TechnologySection from "./components/portfolio/TechnologySection.vue";
import StatisticsSection from "./components/portfolio/StatisticsSection.vue";
import ArchiveSection from "./components/portfolio/ArchiveSection.vue";
import SiteFooter from "./components/portfolio/SiteFooter.vue";
import { usePortfolioPage } from "./composables/usePortfolioPage";

const page = proxyRefs(usePortfolioPage());
</script>

<template>
  <main id="main-content">
    <a class="skip-link" href="#work">Skip to content</a>
    <ParticleStory />
    <ShowcaseSection :context="page" />
    <TechnologySection :context="page" />
    <ArchiveSection :context="page" />
    <StatisticsSection :context="page" />
    <SiteFooter :context="page" />
    <FilmGrain />
  </main>
</template>
