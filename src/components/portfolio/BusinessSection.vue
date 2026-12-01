<script setup lang="ts">
const focus = [
  { title: "Strategy", description: "Positioning · commercial direction" },
  { title: "Operations", description: "Systems · delivery" },
  { title: "Product", description: "Research · execution" }
];
</script>

<template>
  <section class="chapter-section business-section section-shell section-space" id="business" aria-labelledby="business-title" v-reveal>
    <h2 id="business-title" class="chapter-title">Ventures.</h2>
    <div class="chapter-grid">
      <article v-for="item in focus" :key="item.title" class="chapter-card">
        <h3>{{ item.title }}</h3>
        <p>{{ item.description }}</p>
      </article>
    </div>
  </section>
</template>
