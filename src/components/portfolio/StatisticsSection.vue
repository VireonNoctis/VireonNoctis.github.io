<script setup lang="ts">
import { computed } from "vue";
import AnimatedNumber from "../AnimatedNumber.vue";
import GlowButton from "../ui/GlowButton.vue";
import type { PortfolioPageContext } from "../../types/PortfolioPageContext";

const props = defineProps<{ context: PortfolioPageContext }>();
const context = props.context;
const metrics = computed(() => [
  { label: "Lines tracked", value: context.portfolioTotals.lines },
  { label: "Files tracked", value: context.portfolioTotals.files },
  { label: "Repositories", value: context.portfolioTotals.repositories },
  { label: "Commits", value: context.githubActivity?.totalCommits },
  { label: "Followers", value: context.live.followers },
  { label: "Stars", value: context.portfolioTotals.stars }
]);
const snapshotReady = computed(() => context.codeStatsStatus === "ready");
</script>

<template>
  <section class="statistics-section github-section section-shell section-space" id="github" aria-labelledby="github-title" v-reveal>
    <div class="github-heading">
      <h2 id="github-title">Open <em>source.</em></h2>
      <GlowButton href="https://github.com/VireonNoctis" external variant="quiet">GitHub profile</GlowButton>
    </div>

    <div class="github-metrics-grid" role="group" aria-label="GitHub and codebase statistics">
      <article v-for="metric in metrics" :key="metric.label" class="github-metric-card">
        <span>{{ metric.label }}</span>
        <strong v-if="snapshotReady || metric.label === 'Followers'">
          <AnimatedNumber v-if="metric.value !== undefined && metric.value !== null" :value="metric.value" immediate />
          <template v-else>—</template>
        </strong>
        <strong v-else>—</strong>
      </article>
    </div>

    <div v-if="context.githubRepositories.length" class="github-repository-grid">
      <a
        v-for="repository in context.githubRepositories"
        :key="repository.fullName"
        class="github-repository-card"
        :href="repository.url"
        target="_blank"
        rel="noopener noreferrer"
      >
        <span><strong>{{ repository.name }}</strong><small>{{ repository.language || "Source" }}</small></span>
        <span aria-hidden="true">↗</span>
      </a>
    </div>
    <p v-else class="github-repositories-empty">
      {{ context.githubStatus === "loading" || context.codeStatsStatus === "loading" ? "Loading repositories" : "Repository data unavailable" }}
    </p>

    <p class="github-source-note">
      Includes 21 public repository scans and the private Lunar codebase: 54 files / 49,323 lines.
      Totals measure tracked repository content, not individual authorship.
    </p>
  </section>
</template>
