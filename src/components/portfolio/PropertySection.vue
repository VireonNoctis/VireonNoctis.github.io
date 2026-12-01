<script setup lang="ts">
const focus = [
  { title: "Feasibility", description: "Site · demand · viability" },
  { title: "Development", description: "Brief · design · delivery" },
  { title: "Stewardship", description: "Quality · long-term value" }
];
</script>

<template>
  <section class="chapter-section property-section section-shell section-space" id="property" aria-labelledby="property-title" v-reveal>
    <h2 id="property-title" class="chapter-title">Property.</h2>
    <div class="chapter-grid">
      <article v-for="item in focus" :key="item.title" class="chapter-card">
        <h3>{{ item.title }}</h3>
        <p>{{ item.description }}</p>
      </article>
    </div>
  </section>
</template>
