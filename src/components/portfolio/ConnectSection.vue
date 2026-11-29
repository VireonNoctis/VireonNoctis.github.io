<script setup lang="ts">
import type { PortfolioPageContext } from "../../types/PortfolioPageContext";

const props = defineProps<{ context: PortfolioPageContext }>();
const context = props.context;
</script>

<template>
  <section class="connect-section section-shell section-space" id="connect" aria-labelledby="connect-title" v-reveal>
    <div class="section-bar"><span>03 / OPEN CHANNELS</span><span>CONNECT</span></div>
    <div class="connect-heading">
      <div><p>ELSEWHERE</p><h2 id="connect-title">LET'S<br /><em>CONNECT.</em></h2></div>
      <p>Find me across the platforms where I build, listen, collect and share.</p>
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
