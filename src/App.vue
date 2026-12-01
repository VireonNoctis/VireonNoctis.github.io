<script setup lang="ts">
import { proxyRefs } from "vue";
import SiteHeader from "./components/portfolio/SiteHeader.vue";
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
  <SiteHeader />
  <main id="main-content" tabindex="-1" @click.capture="page.handleInternalNavigation">
    <a class="skip-link" href="#work">Skip to content</a>
    <div class="reading-progress" :style="{ transform: 'scaleX(' + page.scrollProgress + ')' }" aria-hidden="true"></div>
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
