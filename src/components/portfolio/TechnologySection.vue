<script setup lang="ts">
import { computed, ref } from "vue";
import AnimatedNumber from "../AnimatedNumber.vue";
import type { PortfolioPageContext } from "../../types/PortfolioPageContext";

const props = defineProps<{ context: PortfolioPageContext }>();
const context = props.context;
const selectedLanguage = ref<string | null>(null);
const maxLines = computed(() => Math.max(1, context.languageCards[0]?.lines ?? 1));
</script>

<template>
  <section class="technology-section redesign-section section-shell section-space" id="technology" aria-labelledby="technology-title" v-reveal>
    <div class="section-intro">
      <span class="section-index">02 / TECHNOLOGY</span>
      <h2 id="technology-title">Built with<br /><em>intent.</em></h2>
      <p>Programming languages, frameworks and rendering stacks.</p>
    </div>

    <div v-if="context.languageCards.length" class="technology-grid">
      <button
        v-for="language in context.languageCards"
        :key="language.name"
        type="button"
        class="technology-card glass-panel"
        :class="{ 'is-selected': selectedLanguage === language.name }"
        :style="{ '--language-accent': language.color }"
        :aria-pressed="selectedLanguage === language.name"
        @click="selectedLanguage = selectedLanguage === language.name ? null : language.name"
      >
        <span class="technology-card-top">
          <span class="technology-card-logo">
            <img v-if="language.logo" :src="'/brands/tech-' + language.logo + '.svg'" alt="" width="34" height="34" loading="lazy" />
            <span v-else aria-hidden="true">{{ language.name.slice(0, 2).toUpperCase() }}</span>
          </span>
          <span class="technology-card-files">{{ language.scanned ? language.files.toLocaleString() + " SCANNED FILES" : "LUNAR X ONLY" }}</span>
        </span>
        <span class="technology-card-name">{{ language.name }}</span>
        <span class="technology-card-stat"><strong><AnimatedNumber :value="language.lines" immediate /></strong><small>{{ language.estimated ? "LINES · SCAN + LUNAR X" : "SCANNED LINES" }}</small></span>
        <span class="technology-card-bar" aria-hidden="true"><i :style="{ width: Math.max(2, language.lines / maxLines * 100) + '%' }"></i></span>
        <span v-if="selectedLanguage === language.name" class="technology-card-detail">
          <span><b>{{ language.scanned ? language.files.toLocaleString() : "—" }}</b> SCANNED FILES</span>
          <span><b>{{ language.scanned ? language.characters.toLocaleString() : "—" }}</b> GITHUB CHARACTERS</span>
          <span><b>{{ language.scanned ? language.words.toLocaleString() : "—" }}</b> GITHUB WORDS</span>
          <span><b>{{ language.scanned ? language.nonblankLines?.toLocaleString?.() ?? '—' : "—" }}</b> GITHUB NONBLANK</span>
        </span>
      </button>
    </div>
    <p v-else class="technology-empty">{{ context.codeStatsStatus === "loading" ? "Reading the codebase" : "Language data unavailable" }}</p>

    <p v-if="context.portfolioTotals.lunarXEstimatedCharacters > 0" class="technology-footnote">
      LunarX figures: 864,000 lines / 1,026 files. Stack breakdown includes 14k Python and 10k PyTorch. Characters (69M) and words (4M) are approximate project totals; language detail metrics remain GitHub-scan-only.
    </p>

    <div v-if="context.frameworkCards.length" class="technology-frameworks glass-panel">
      <div class="technology-framework-head"><span>FRAMEWORKS / RUNTIMES</span><span>{{ context.frameworkCards.length.toString().padStart(2, "0") }}</span></div>
      <div class="framework-grid">
        <article v-for="framework in context.frameworkCards" :key="framework.name" class="framework-card" :style="{ '--framework-accent': framework.color || '#FFC08A' }">
          <span class="framework-card-logo">
            <img v-if="framework.logo" :src="'/brands/tech-' + framework.logo + '.svg'" alt="" width="24" height="24" loading="lazy" />
            <span v-else aria-hidden="true">{{ framework.name.slice(0, 2).toUpperCase() }}</span>
          </span>
          <span class="framework-card-copy"><strong>{{ framework.name }}</strong><small v-if="framework.lines"><AnimatedNumber :value="framework.lines" immediate /> PROJECT LINES</small>
            <small>{{ framework.repositories }} {{ framework.repositories === 1 ? "repository" : "repositories" }}</small></span>
        </article>
      </div>
    </div>
  </section>
</template>
