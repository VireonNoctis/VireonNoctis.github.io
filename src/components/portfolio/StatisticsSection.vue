<script setup lang="ts">
import AnimatedNumber from "../AnimatedNumber.vue";
import type { PortfolioPageContext } from "../../types/PortfolioPageContext";

const props = defineProps<{ context: PortfolioPageContext }>();
const context = props.context;
const metrics = [
  { key: "lines", label: "LINES OF CODE" },
  { key: "characters", label: "CHARACTERS" },
  { key: "files", label: "FILES" },
  { key: "words", label: "WORDS" },
  { key: "repositories", label: "REPOSITORIES" },
  { key: "stars", label: "STARS" },
  { key: "forks", label: "FORKS" }
] as const;
</script>

<template>
  <section class="statistics-section section-shell section-space" id="statistics" aria-labelledby="statistics-title" v-reveal>
    <div class="section-bar"><span>02 / THE NUMBERS</span><span>PROJECT INDEX</span></div>
    <div class="statistics-heading">
      <div><p class="statistics-kicker">THE WORK, IN CONTEXT</p><h2 id="statistics-title">A BODY OF<br /><em>WORK.</em></h2></div>
      <p>One view across code, repositories and the systems behind them.</p>
    </div>
    <div class="statistics-grid">
      <article v-for="metric in metrics" :key="metric.key" class="statistics-card">
        <span>{{ metric.label }}</span>
        <strong><AnimatedNumber :value="context.portfolioTotals[metric.key]" immediate notation="compact" :decimals="1" /></strong>
      </article>
      <article class="statistics-card statistics-commit-card">
        <span>TOTAL COMMITS</span>
        <strong v-if="context.live.commits !== undefined"><AnimatedNumber :value="context.live.commits" immediate notation="compact" :decimals="1" /></strong>
        <strong v-else>—</strong>
      </article>
    </div>

    <article class="lunar-stat-card">
      <div class="lunar-stat-brand">
        <img src="/brands/lunarx.svg" alt="" width="54" height="54" loading="lazy" />
        <div><span>PROJECT / 05</span><h3>{{ context.lunarStats.name }}</h3><p>Media, community and connected systems.</p></div>
      </div>
      <div class="lunar-stat-number"><strong>PLATFORM</strong><span>PRODUCT AREA</span></div>
      <div class="lunar-stat-stack"><span v-for="technology in context.lunarStats.stack" :key="technology">{{ technology.toUpperCase() }}</span></div>
      <a :href="context.lunarStats.url" target="_blank" rel="noreferrer" aria-label="Explore Lunar X">↗</a>
    </article>
    <p class="statistics-source">PROFILE METRICS · REPOSITORY INDEX · PROJECT FOOTPRINT</p>
  </section>
</template>
