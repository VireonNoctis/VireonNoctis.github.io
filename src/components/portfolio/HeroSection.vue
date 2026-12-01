<script setup lang="ts">
import SceneCanvas from "../Three/SceneCanvas.vue";
</script>

<template>
  <section class="hero" id="top" aria-labelledby="hero-title">
    <div class="hero-scene" aria-hidden="true"><SceneCanvas /></div>
    <div class="hero-shade" aria-hidden="true"></div>
    <div class="hero-content section-shell">
      <span class="hero-kicker">INDEPENDENT PRACTICE / BUSINESS · SOFTWARE · PROPERTY</span>
      <h1 id="hero-title">VIREON</h1>
      <p class="hero-intro">A multidisciplinary builder working across business, software and property. I focus on turning complex ideas into useful products, well-built systems and considered places.</p>
      <div class="hero-disciplines" aria-label="Areas of focus">
        <span>BUSINESS</span><span>SOFTWARE</span><span>PROPERTY</span>
      </div>
      <div class="hero-actions">
        <a v-tactile class="action-link action-link-primary tactile-surface" href="#work">Explore selected work <span aria-hidden="true">↘</span></a>
        <a class="action-link action-link-secondary" href="#technology">View technology</a>
      </div>
    </div>
    <div class="hero-foot section-shell">
      <span>VIREON / NOCTIS</span>
      <span>SCROLL TO EXPLORE <i class="scroll-line"></i></span>
    </div>
  </section>
</template>
