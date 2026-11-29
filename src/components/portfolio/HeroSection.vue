<script setup lang="ts">
import SceneCanvas from "../Three/SceneCanvas.vue";
</script>

<template>
  <section class="hero section-shell" id="top" aria-labelledby="hero-title">
    <div class="hero-art" aria-hidden="true"><SceneCanvas /></div>
    <div class="hero-main">
      <div class="hero-copy">
        <p class="hero-kicker">INDEPENDENT BUILDER · BUSINESS / SOFTWARE / PROPERTY</p>
        <h1 id="hero-title" aria-label="Vireon"><span class="hero-title-line">VIREON</span></h1>
        <div class="hero-intro-row">
          <p>Building thoughtful software, businesses and digital experiences — with a lasting appreciation for monochrome design, precise details and purposeful systems.</p>
          <div class="hero-actions">
            <a v-tactile class="action-link action-link-primary tactile-surface" href="#work">Explore selected work <span aria-hidden="true">↘</span></a>
            <a class="action-link action-link-secondary" href="#connect">Connect with me</a>
          </div>
        </div>
      </div>
    </div>
    <div class="hero-foot"><span>BUSINESS / ENGINEERING / DESIGN</span><span>SCROLL TO EXPLORE <i class="scroll-line"></i></span></div>
  </section>
</template>
