<script setup lang="ts">
import { computed } from "vue";
import AnimatedNumber from "../AnimatedNumber.vue";
import type { PortfolioPageContext } from "../../types/PortfolioPageContext";

const props = defineProps<{ context: PortfolioPageContext }>();
const context = props.context;

const metrics = computed(() => [
  { label: "PUBLIC REPOSITORIES", value: context.live.repos },
  { label: "FOLLOWERS", value: context.live.followers },
  { label: "TOTAL COMMITS", value: context.githubActivity?.totalCommits },
  { label: "STARS", value: context.portfolioTotals.stars },
  { label: "FORKS", value: context.portfolioTotals.forks },
  { label: "TRACKED REPOSITORIES", value: context.portfolioTotals.repositories }
]);

const hasSnapshot = computed(() => context.codeStatsStatus === "ready");
const hasProfile = computed(() => context.githubStatus === "ready");

function formattedDate(value: string | null): string {
  if (!value) return "SNAPSHOT";
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return "SNAPSHOT";
  return new Date(timestamp).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).toUpperCase();
}

function count(value: number | null): string {
  return typeof value === "number" && Number.isFinite(value)
    ? value.toLocaleString()
    : "—";
}
</script>

<template>
  <section class="statistics-section github-section section-shell section-space" id="github" aria-labelledby="github-title" v-reveal>
    <div class="section-bar"><span>06 / GITHUB</span><span>ACCOUNT / REPOSITORIES / ACTIVITY</span></div>
    <div class="statistics-heading github-heading">
      <h2 id="github-title">OPEN<br /><em>SOURCE.</em></h2>
      <a class="github-profile-link" href="https://github.com/VireonNoctis" target="_blank" rel="noopener noreferrer">
        <span>GITHUB.COM / VIREONNOCTIS</span><strong>OPEN PROFILE ↗</strong>
      </a>
    </div>

    <div class="github-metrics-grid" role="group" aria-label="GitHub account statistics">
      <article v-for="metric in metrics" :key="metric.label" class="github-metric-card">
        <span>{{ metric.label }}</span>
        <strong v-if="metric.value !== undefined && metric.value !== null">
          <AnimatedNumber :value="metric.value" immediate />
        </strong>
        <strong v-else>—</strong>
      </article>
    </div>

    <div class="github-activity-strip" role="group" aria-label="GitHub contribution streak">
      <div>
        <span>CONTRIBUTION STREAK</span>
        <strong v-if="context.githubActivity?.available">
          {{ count(context.githubActivity.currentStreakDays) }} <small>DAYS CURRENT</small>
        </strong>
        <strong v-else>—</strong>
      </div>
      <div>
        <span>LONGEST STREAK</span>
        <strong v-if="context.githubActivity?.available">
          {{ count(context.githubActivity.longestStreakDays) }} <small>DAYS</small>
        </strong>
        <strong v-else>—</strong>
      </div>
      <div class="github-snapshot-status">
        <span>DATA STATUS</span>
        <strong>{{ hasSnapshot ? "SNAPSHOT READY" : hasProfile ? "PROFILE LIVE" : context.codeStatsStatus === "loading" ? "SYNCING" : "PARTIAL" }}</strong>
        <small>{{ context.codeStatsGeneratedAt ? "UPDATED " + context.codeStatsGeneratedAt.toUpperCase() : "PUBLIC DATA ONLY" }}</small>
      </div>
    </div>

    <div class="github-repositories">
      <div class="github-repositories-heading">
        <div><span>01 / REPOSITORY ACTIVITY</span><h3>Recently updated</h3></div>
        <span>{{ context.githubRepositories.length }} SHOWN</span>
      </div>
      <div v-if="context.githubRepositories.length" class="github-repository-grid">
        <details v-for="(repository, index) in context.githubRepositories" :key="repository.fullName" class="github-repository-card">
          <summary class="github-repository-summary">
            <span class="github-repository-index">{{ String(index + 1).padStart(2, "0") }}</span>
            <span class="github-repository-name">
              <strong>{{ repository.name }}</strong>
              <small>{{ repository.fullName }}</small>
            </span>
            <span class="github-repository-language">{{ repository.language || "SOURCE" }}</span>
            <span class="github-repository-toggle" aria-hidden="true">＋</span>
          </summary>
          <div class="github-repository-detail">
            <p>{{ repository.description || "No public description has been added." }}</p>
            <div class="github-repository-meta">
              <span>{{ repository.source }}</span>
              <span v-if="repository.stars !== null">{{ count(repository.stars) }} STARS</span>
              <span v-if="repository.forks !== null">{{ count(repository.forks) }} FORKS</span>
              <span>{{ formattedDate(repository.updatedAt) }}</span>
            </div>
            <a :href="repository.url" target="_blank" rel="noopener noreferrer">OPEN REPOSITORY <span aria-hidden="true">↗</span></a>
          </div>
        </details>
      </div>
      <p v-else class="github-repositories-empty">
        {{ context.githubStatus === "loading" || context.codeStatsStatus === "loading" ? "Reading public repositories…" : "Repository data is temporarily unavailable." }}
      </p>
    </div>

    <div class="github-footnote">
      <span>Profile counts are live. Contribution and repository-footprint totals come from the public code snapshot.</span>
      <span>OWNED {{ count(context.portfolioTotals.ownedRepositories) }} / CONTRIBUTOR {{ count(context.portfolioTotals.contributorRepositories) }}</span>
    </div>
  </section>
</template>
