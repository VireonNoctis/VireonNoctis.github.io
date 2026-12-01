<script setup lang="ts">
import SceneCanvas from "../Three/SceneCanvas.vue";
import GlowButton from "../ui/GlowButton.vue";
</script>

<template>
  <section class="hero" id="top" aria-labelledby="hero-title">
    <div class="hero-scene" aria-hidden="true"><SceneCanvas /></div>
    <div class="hero-grid" aria-hidden="true"></div>
    <div class="hero-shade" aria-hidden="true"></div>
    <div class="hero-content section-shell">
      <span class="hero-kicker">INDEPENDENT BUILDER</span>
      <h1 id="hero-title">VIREON</h1>
      <div class="hero-bottom">
        <p>SOFTWARE <i>·</i> BUSINESS <i>·</i> PROPERTY</p>
        <div class="hero-actions">
          <GlowButton href="#work">Selected work</GlowButton>
          <GlowButton href="https://github.com/VireonNoctis" external variant="quiet">GitHub</GlowButton>
        </div>
      </div>
    </div>
    <span class="hero-coordinate" aria-hidden="true">53°20′N&nbsp; 6°16′W</span>
  </section>
</template>
