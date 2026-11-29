<script setup lang="ts">
import AnimatedNumber from "../AnimatedNumber.vue";
import type { PortfolioPageContext } from "../../types/PortfolioPageContext";

const props = defineProps<{ context: PortfolioPageContext }>();
const context = props.context;

const metrics = [
  { label: "LINES OF CODE", value: () => context.portfolioTotals.lines },
  { label: "CHARACTERS", value: () => context.portfolioTotals.characters },
  { label: "WORDS", value: () => context.portfolioTotals.words },
  { label: "FILES", value: () => context.portfolioTotals.files },
  { label: "REPOSITORIES", value: () => context.portfolioTotals.repositories },
  { label: "TOTAL COMMITS", value: () => context.live.commits ?? 0 },
  { label: "STARS", value: () => context.portfolioTotals.stars },
  { label: "FORKS", value: () => context.portfolioTotals.forks }
];
</script>

<template>
  <section class="statistics-section section-shell section-space" id="statistics" aria-labelledby="statistics-title" v-reveal>
    <div class="section-bar"><span>02 / STATISTICS</span><span>PROJECT FOOTPRINT</span></div>
    <div class="statistics-heading">
      <h2 id="statistics-title">IN<br /><em>NUMBERS.</em></h2>
    </div>
    <div class="statistics-grid">
      <article v-for="metric in metrics" :key="metric.label" class="statistics-card">
        <span>{{ metric.label }}</span>
        <strong><AnimatedNumber :value="metric.value()" immediate /></strong>
      </article>
    </div>
  </section>
</template>
