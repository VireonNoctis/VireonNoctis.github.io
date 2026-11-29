<script setup lang="ts">
import AnimatedNumber from "../AnimatedNumber.vue";
import type { PortfolioPageContext } from "../../types/PortfolioPageContext";

const props = defineProps<{ context: PortfolioPageContext }>();
const context = props.context;

const metrics = [
  { label: "LINES OF CODE", value: () => context.portfolioTotals.lines },
  { label: "CHARACTERS", value: () => context.portfolioTotals.characters },
  { label: "FILES", value: () => context.portfolioTotals.files },
  { label: "WORDS", value: () => context.portfolioTotals.words },
  { label: "REPOSITORIES", value: () => context.portfolioTotals.repositories },
  { label: "NON-BLANK LINES", value: () => context.portfolioTotals.nonblankLines },
  { label: "STARS", value: () => context.portfolioTotals.stars },
  { label: "FORKS", value: () => context.portfolioTotals.forks },
  { label: "LUNAR X / PYTHON LINES", value: () => context.lunarStats.lines },
  { label: "LUNAR X / PYTHON CHARACTERS", value: () => context.lunarStats.characters },
  { label: "LUNAR X / PYTHON FILES", value: () => context.lunarStats.files }
];
</script>

<template>
  <section class="statistics-section section-shell section-space" id="statistics" aria-labelledby="statistics-title" v-reveal>
    <div class="section-bar"><span>02 / STATISTICS</span><span>CODE AND ACTIVITY</span></div>
    <div class="statistics-heading">
      <h2 id="statistics-title">THE WORK<br /><em>IN NUMBERS.</em></h2>
      <p>Code, projects and activity across the portfolio.</p>
    </div>
    <div class="statistics-grid">
      <article v-for="metric in metrics" :key="metric.label" class="statistics-card">
        <span>{{ metric.label }}</span>
        <strong><AnimatedNumber :value="metric.value()" immediate notation="compact" :decimals="1" /></strong>
      </article>
      <article class="statistics-card">
        <span>TOTAL COMMITS</span>
        <strong v-if="context.live.commits !== undefined"><AnimatedNumber :value="context.live.commits" immediate notation="compact" :decimals="1" /></strong>
        <strong v-else>—</strong>
      </article>
    </div>
  </section>
</template>
