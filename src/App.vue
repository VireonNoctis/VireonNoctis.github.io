<script setup lang="ts">
import { proxyRefs } from "vue";
import IntroLoader from "./components/portfolio/IntroLoader.vue";
import SiteHeader from "./components/portfolio/SiteHeader.vue";
import HeroSection from "./components/portfolio/HeroSection.vue";
import ShowcaseSection from "./components/portfolio/ShowcaseSection.vue";
import StatisticsSection from "./components/portfolio/StatisticsSection.vue";
import ConnectSection from "./components/portfolio/ConnectSection.vue";
import ArchiveSection from "./components/portfolio/ArchiveSection.vue";
import SiteFooter from "./components/portfolio/SiteFooter.vue";
import { usePortfolioPage } from "./composables/usePortfolioPage";

const page = proxyRefs(usePortfolioPage());
</script>

<template>
  <IntroLoader />
  <main id="main-content" tabindex="-1" @click.capture="page.handleInternalNavigation">
    <SiteHeader />
    <a class="skip-link" href="#work">Skip to content</a>
    <div class="reading-progress" :style="{ transform: 'scaleX(' + page.scrollProgress + ')' }" aria-hidden="true"></div>
    <HeroSection />
    <ShowcaseSection :context="page" />
    <StatisticsSection :context="page" />
    <ConnectSection :context="page" />
    <ArchiveSection :context="page" />
    <SiteFooter :context="page" />
  </main>
</template>
