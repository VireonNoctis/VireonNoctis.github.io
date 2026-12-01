<script setup lang="ts">
import type { PortfolioPageContext } from "../../types/PortfolioPageContext";

const props = defineProps<{ context: PortfolioPageContext }>();
const context = props.context;
</script>

<template>
  <section class="connect-section section-shell section-space" id="connect" aria-labelledby="connect-title" v-reveal>
    <h2 id="connect-title" class="chapter-title">Profiles.</h2>
    <div class="connect-list">
      <a
        v-for="social in context.socials"
        :key="social.name"
        v-tactile
        class="connect-card tactile-surface"
        :href="social.href"
        :aria-label="'Open ' + social.name + ' profile in a new tab'"
        target="_blank"
        rel="noopener noreferrer"
      >
        <img :src="'/brands/' + social.logo + '.svg'" alt="" width="26" height="26" loading="lazy" />
        <span><strong>{{ social.name }}</strong><small>{{ social.handle }}</small></span>
        <span class="connect-arrow" aria-hidden="true">↗</span>
      </a>
    </div>
  </section>
</template>
