<script setup lang="ts">
import { computed } from "vue";
import AnimatedNumber from "../AnimatedNumber.vue";
import type { PortfolioPageContext } from "../../types/PortfolioPageContext";

const props = defineProps<{ context: PortfolioPageContext }>();
const context = props.context;
const metrics = computed(() => [
  { label: "Lines", value: context.portfolioTotals.lines },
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
      <p>One combined view of tracked repositories and the LunarX project snapshot.</p>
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
      GitHub scans and the 54-file / 49,323-line LunarX snapshot are merged into these totals. Character and word totals include labelled LunarX estimates where source-level scans are unavailable; blank and nonblank line counts remain scan-only because the LunarX snapshot records total lines. Repository totals measure tracked content, not individual authorship.
    </p>
  </section>
</template>
