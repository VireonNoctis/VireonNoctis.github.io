<script setup lang="ts">
import type { PortfolioPageContext } from "../../types/PortfolioPageContext";

const props = defineProps<{ context: PortfolioPageContext }>();
const context = props.context;
</script>

<template>
  <section class="connect-section section-shell section-space" id="connect" aria-labelledby="connect-title" v-reveal>
    <div class="section-bar"><span>07 / CONNECT</span><span>ELSEWHERE</span></div>
    <div class="connect-heading">
      <h2 id="connect-title">FIND ME<br /><em>ELSEWHERE.</em></h2>
      <p>Professional and personal profiles.</p>
    </div>
    <div class="connect-list">
      <a v-for="social in context.socials" :key="social.name" v-tactile class="connect-card tactile-surface" :href="social.href" target="_blank" rel="noreferrer">
        <img :src="'/brands/' + social.logo + '.svg'" :alt="social.name" width="27" height="27" loading="lazy" />
        <span><strong>{{ social.name }}</strong><small>{{ social.handle }}</small></span>
        <span class="connect-arrow" aria-hidden="true">↗</span>
      </a>
    </div>
  </section>
</template>
