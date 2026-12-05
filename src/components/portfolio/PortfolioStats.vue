<script setup lang="ts">
import { computed } from "vue";
import AnimatedNumber from "../AnimatedNumber.vue";
import type { PortfolioPageContext } from "../../types/PortfolioPageContext";

const props = defineProps<{ context: PortfolioPageContext }>();
const context = props.context;

const metrics = computed(() => [
  { label: "LINES", value: context.portfolioTotals.lines, note: "GITHUB + ESTIMATES" },
  { label: "FILES", value: context.portfolioTotals.files, note: "GITHUB + ESTIMATES" },
  { label: "WORDS", value: context.portfolioTotals.words, note: "GITHUB + ESTIMATES" },
  { label: "CHARACTERS", value: context.portfolioTotals.characters, note: "GITHUB + ESTIMATES" },
  { label: "REPOSITORIES", value: context.portfolioTotals.repositories, note: "TRACKED PROJECTS" },
  { label: "COMMITS", value: context.portfolioTotals.commits, note: "GITHUB ACTIVITY" },
  { label: "STARS", value: context.portfolioTotals.stars, note: "GITHUB" },
  { label: "FORKS", value: context.portfolioTotals.forks, note: "GITHUB" }
]);
</script>

<template>
  <section class="portfolio-stats section-shell" aria-labelledby="portfolio-stats-title">
    <div class="portfolio-stats-heading">
      <span class="eyebrow-label"><i></i> PROJECT FOOTPRINT</span>
      <h2 id="portfolio-stats-title">My stats.</h2>
      <p>GitHub source totals combined with supplied LunarX project estimates. These are project-footprint figures, not individual-authorship attribution.</p>
    </div>

    <div class="portfolio-stats-grid" :aria-busy="context.codeStatsStatus === 'loading'">
      <article v-for="metric in metrics" :key="metric.label" class="portfolio-stat">
        <span class="portfolio-stat-label">{{ metric.label }}</span>
        <strong v-if="context.codeStatsStatus === 'ready'">
          <AnimatedNumber :value="metric.value" immediate />
        </strong>
        <strong v-else class="portfolio-stat-pending">—</strong>
        <small>{{ metric.note }}</small>
      </article>
    </div>
    <p v-if="context.codeStatsStatus === 'unavailable'" class="portfolio-stats-status">GitHub snapshot unavailable.</p>
  </section>
</template>

<style scoped>
.portfolio-stats {
  position: relative;
  padding-block: clamp(72px, 9vw, 124px);
  border-top: 1px solid rgba(255,255,255,.10);
}
.portfolio-stats-heading {
  display: grid;
  gap: 14px;
  max-width: 760px;
  margin-bottom: clamp(28px, 4vw, 48px);
}
.portfolio-stats-heading h2 {
  margin: 0;
  color: var(--paper);
  font: 650 clamp(42px, 7vw, 92px)/.92 var(--sans);
  letter-spacing: -.075em;
}
.portfolio-stats-heading p {
  max-width: 64ch;
  margin: 0;
  color: var(--muted);
  font: 11px/1.8 var(--mono);
  letter-spacing: .025em;
}
.portfolio-stats-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0,1fr));
  gap: 10px;
}
.portfolio-stat {
  display: grid;
  align-content: space-between;
  gap: 18px;
  min-width: 0;
  min-height: 148px;
  padding: clamp(15px, 2vw, 24px);
  border: 1px solid rgba(255,255,255,.14);
  border-radius: 18px;
  background: linear-gradient(145deg,rgba(255,255,255,.075),rgba(255,255,255,.018));
  box-shadow: inset 0 1px 0 rgba(255,255,255,.12);
  -webkit-backdrop-filter: blur(18px) saturate(140%);
  backdrop-filter: blur(18px) saturate(140%);
}
.portfolio-stat-label,.portfolio-stat small {
  color: var(--quiet);
  font: 8px/1.4 var(--mono);
  letter-spacing: .11em;
}
.portfolio-stat strong {
  display: block;
  overflow-wrap: anywhere;
  color: var(--paper);
  font: 600 clamp(22px, 3vw, 39px)/1 var(--sans);
  letter-spacing: -.065em;
  font-variant-numeric: tabular-nums;
}
.portfolio-stat small {
  color: rgba(235,241,249,.4);
  font-size: 7px;
}
.portfolio-stat-pending {
  color: var(--quiet)!important;
}
.portfolio-stats-status {
  margin: 14px 0 0;
  color: var(--quiet);
  font: 8px var(--mono);
  letter-spacing: .1em;
}
@media(max-width:850px) {
  .portfolio-stats-grid { grid-template-columns: repeat(2,minmax(0,1fr)); }
}
@media(max-width:420px) {
  .portfolio-stats-grid { gap: 7px; }
  .portfolio-stat { min-height: 124px; padding: 13px; }
  .portfolio-stat strong { font-size: clamp(20px,7vw,28px); }
}
</style>
