<script setup lang="ts">
import { proxyRefs } from "vue";
import HeroSection from "./components/portfolio/HeroSection.vue";
import ShowcaseSection from "./components/portfolio/ShowcaseSection.vue";
import BusinessSection from "./components/portfolio/BusinessSection.vue";
import PropertySection from "./components/portfolio/PropertySection.vue";
import TechnologySection from "./components/portfolio/TechnologySection.vue";
import StatisticsSection from "./components/portfolio/StatisticsSection.vue";
import ConnectSection from "./components/portfolio/ConnectSection.vue";
import ArchiveSection from "./components/portfolio/ArchiveSection.vue";
import SiteFooter from "./components/portfolio/SiteFooter.vue";
import { usePortfolioPage } from "./composables/usePortfolioPage";

const page = proxyRefs(usePortfolioPage());
</script>

<template>
  <main id="main-content">
    <a class="skip-link" href="#work">Skip to content</a>
    <HeroSection />
    <ShowcaseSection :context="page" />
    <BusinessSection />
    <PropertySection />
    <TechnologySection :context="page" />
    <StatisticsSection :context="page" />
    <ArchiveSection :context="page" />
    <ConnectSection :context="page" />
    <SiteFooter :context="page" />
  </main>
</template>
