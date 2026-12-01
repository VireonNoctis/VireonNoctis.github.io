<script setup lang="ts">
import { computed } from "vue";
import AnimatedNumber from "../AnimatedNumber.vue";
import type { PortfolioPageContext } from "../../types/PortfolioPageContext";

const props = defineProps<{ context: PortfolioPageContext }>();
const context = props.context;
const maximumLines = computed(() => Math.max(1, ...context.languageCards.map((item) => item.lines)));

function share(lines: number): number {
  return Math.max(3, Math.round((lines / maximumLines.value) * 100));
}
</script>

<template>
  <section class="technology-section chapter-section section-shell section-space" id="technology" aria-labelledby="technology-title" v-reveal>
    <div class="section-bar"><span>05 / TECHNOLOGY</span><span>LIVE CODEBASE INVENTORY</span></div>
    <div class="chapter-heading technology-heading">
      <h2 id="technology-title">TOOLS OF<br /><em>THE TRADE.</em></h2>
      <p>Language counts come from tracked repository files. Framework detection is separate, so a Next.js project is shown as Next.js — not mislabelled as TypeScript.</p>
    </div>

    <div class="technology-section-heading">
      <div><span class="technology-overline">01 / LANGUAGES</span><h3>By tracked lines</h3></div>
      <span>{{ context.languageCards.length }} LANGUAGE GROUPS</span>
    </div>

    <div v-if="context.languageCards.length" class="technology-grid">
      <article v-for="language in context.languageCards" :key="language.name" class="technology-card">
        <div class="technology-card-top">
          <span class="technology-card-logo">
            <img v-if="language.logo" :src="'/brands/tech-' + language.logo + '.svg'" alt="" width="25" height="25" loading="lazy" />
            <span v-else aria-hidden="true">{{ language.name.slice(0, 2).toUpperCase() }}</span>
          </span>
          <span class="technology-card-files">{{ language.files.toLocaleString() }} FILES</span>
        </div>
        <h4>{{ language.name }}</h4>
        <div class="technology-card-metric"><strong><AnimatedNumber :value="language.lines" immediate /></strong><span>LINES</span></div>
        <div class="technology-bar" aria-hidden="true"><i :style="{ width: share(language.lines) + '%' }"></i></div>
      </article>
    </div>
    <p v-else class="technology-empty">
      {{ context.codeStatsStatus === "loading" ? "Reading the repository inventory…" : "The live repository inventory is currently unavailable." }}
    </p>

    <div v-if="context.frameworkCards.length" class="technology-frameworks">
      <div class="technology-section-heading">
        <div><span class="technology-overline">02 / FRAMEWORKS</span><h3>Detected separately</h3></div>
        <span>{{ context.frameworkCards.length }} FRAMEWORKS</span>
      </div>
      <div class="framework-grid">
        <article v-for="framework in context.frameworkCards" :key="framework.name" class="framework-card">
          <span class="framework-card-logo">
            <img v-if="framework.logo" :src="'/brands/tech-' + framework.logo + '.svg'" alt="" width="24" height="24" loading="lazy" />
            <span v-else aria-hidden="true">{{ framework.name.slice(0, 2).toUpperCase() }}</span>
          </span>
          <span class="framework-card-copy">
            <strong>{{ framework.name }}</strong>
            <small>{{ framework.repositories }} {{ framework.repositories === 1 ? "REPOSITORY" : "REPOSITORIES" }}</small>
          </span>
        </article>
      </div>
    </div>

    <div class="technology-source">
      <span>Source: public repository snapshots and detected framework metadata</span>
      <span>{{ context.codeStatsGeneratedAt ? "UPDATED " + context.codeStatsGeneratedAt.toUpperCase() : context.codeStatsStatus === "loading" ? "SYNCING" : "SOURCE UNAVAILABLE" }}</span>
    </div>
  </section>
</template>
