<script setup lang="ts">
import { computed } from "vue";
import AnimatedNumber from "../AnimatedNumber.vue";
import type { PortfolioPageContext } from "../../types/PortfolioPageContext";

const props = defineProps<{ context: PortfolioPageContext }>();
const context = props.context;
const metrics = computed(() => [
  { label: "Total lines", value: context.portfolioTotals.lines },
  { label: "Nonblank lines · scan", value: context.portfolioTotals.nonblankLines },
  { label: "Blank lines · scan", value: context.portfolioTotals.blankLines },
  { label: "Files", value: context.portfolioTotals.files },
  { label: "Characters", value: context.portfolioTotals.characters },
  { label: "Words", value: context.portfolioTotals.words },
  { label: "Repositories", value: context.portfolioTotals.repositories },
  { label: "Failed scans", value: context.portfolioTotals.failedRepositories },
  { label: "Commits", value: context.githubActivity?.totalCommits },
  { label: "Current streak", value: context.githubActivity?.currentStreakDays },
  { label: "Longest streak", value: context.githubActivity?.longestStreakDays },
  { label: "Stars", value: context.portfolioTotals.stars },
  { label: "Forks", value: context.portfolioTotals.forks },
  { label: "Followers", value: context.live.followers },
  { label: "Owned repos", value: context.portfolioTotals.ownedRepositories },
  { label: "Contributor repos", value: context.portfolioTotals.contributorRepositories }
]);
const snapshotReady = computed(() => context.codeStatsStatus === "ready");
</script>

<template>
  <section class="statistics-section redesign-section section-shell section-space" id="github" aria-labelledby="github-title" v-reveal>
    <div class="section-intro stats-intro">
      <span class="section-index">04 / OPEN SOURCE</span>
      <h2 id="github-title">Work in<br /><em>the open.</em></h2>
      <p>GitHub repository scans combined with the supplied LunarX project figures.</p>
    </div>

    <div class="github-metrics-grid" role="group" aria-label="Combined GitHub and LunarX statistics">
      <article v-for="metric in metrics" :key="metric.label" class="github-metric-card glass-panel">
        <span>{{ metric.label }}</span>
        <strong v-if="snapshotReady || metric.label === 'Followers' || metric.label === 'Commits'">
          <AnimatedNumber v-if="metric.value !== undefined && metric.value !== null" :value="metric.value" immediate />
          <template v-else>—</template>
        </strong>
        <strong v-else>—</strong>
      </article>
    </div>

    <div v-if="context.githubRepositories.length" class="github-repository-grid">
      <a v-for="repository in context.githubRepositories" :key="repository.fullName" class="github-repository-card glass-panel" :href="repository.url" target="_blank" rel="noopener noreferrer">
        <span><strong>{{ repository.name }}</strong><small>{{ repository.language || "Source" }}</small></span>
        <span aria-hidden="true">↗</span>
      </a>
    </div>
    <p v-else class="github-repositories-empty">{{ context.githubStatus === "loading" || context.codeStatsStatus === "loading" ? "Loading repositories" : "Repository data unavailable" }}</p>

    <p class="github-source-note">
      GitHub baseline: 832,657 lines / 3,854 files. LunarX adds 864,000 lines / 1,026 files across Next.js (250k), TypeScript (100k), Rust (350k), WebGL (10k), Three.js (30k), React (100k), Python (14k) and PyTorch (10k). The combined character and word totals include your approximate LunarX figures (69M characters / 4M words). Blank and nonblank line counts remain GitHub-scan-only. These are project-footprint figures, not individual authorship attribution.
    </p>
  </section>
</template>
