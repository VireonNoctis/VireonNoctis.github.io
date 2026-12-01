<script setup lang="ts">
import AnimatedNumber from "../AnimatedNumber.vue";
import type { PortfolioPageContext } from "../../types/PortfolioPageContext";

const props = defineProps<{ context: PortfolioPageContext }>();
const context = props.context;
</script>

<template>
  <section class="technology-section chapter-section section-shell section-space" id="technology" aria-labelledby="technology-title" v-reveal>
    <h2 id="technology-title" class="chapter-title">Technology.</h2>
    <div v-if="context.languageCards.length" class="technology-grid">
      <article
        v-for="language in context.languageCards"
        :key="language.name"
        class="technology-card"
        :style="{ '--language-accent': language.color }"
      >
        <div class="technology-card-top">
          <span class="technology-card-logo">
            <img v-if="language.logo" :src="'/brands/tech-' + language.logo + '.svg'" alt="" width="34" height="34" loading="lazy" />
            <span v-else aria-hidden="true">{{ language.name.slice(0, 2).toUpperCase() }}</span>
          </span>
          <span class="technology-card-files">{{ language.files.toLocaleString() }} {{ language.files === 1 ? "file" : "files" }}</span>
        </div>
        <h3>{{ language.name }}</h3>
        <div class="technology-card-metric">
          <strong><AnimatedNumber :value="language.lines" immediate /></strong>
          <span>{{ language.lines === 1 ? "line" : "lines" }}</span>
        </div>
        <div class="technology-bar" aria-hidden="true"><i :style="{ width: Math.max(3, language.lines / Math.max(1, context.languageCards[0]?.lines || 1) * 100) + '%' }"></i></div>
      </article>
    </div>
    <p v-else class="technology-empty">{{ context.codeStatsStatus === "loading" ? "Loading" : "Unavailable" }}</p>

    <div v-if="context.frameworkCards.length" class="technology-frameworks">
      <h3>Frameworks</h3>
      <div class="framework-grid">
        <article v-for="framework in context.frameworkCards" :key="framework.name" class="framework-card">
          <span class="framework-card-logo">
            <img v-if="framework.logo" :src="'/brands/tech-' + framework.logo + '.svg'" alt="" width="25" height="25" loading="lazy" />
            <span v-else aria-hidden="true">{{ framework.name.slice(0, 2).toUpperCase() }}</span>
          </span>
          <span class="framework-card-copy">
            <strong>{{ framework.name }}</strong>
            <small>{{ framework.repositories }} {{ framework.repositories === 1 ? "repo" : "repos" }}</small>
          </span>
        </article>
      </div>
    </div>
  </section>
</template>
