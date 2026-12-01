<script setup lang="ts">
const focus = [
  {
    index: "01",
    label: "FEASIBILITY",
    title: "Understand the site.",
    description: "Assess location, constraints, demand and viability before committing to a development direction."
  },
  {
    index: "02",
    label: "DEVELOPMENT",
    title: "Plan the whole.",
    description: "Connect the brief, design intent, delivery decisions and practical constraints into one considered plan."
  },
  {
    index: "03",
    label: "STEWARDSHIP",
    title: "Think long term.",
    description: "Prioritise durable quality, disciplined maintenance and the long-term performance of an asset."
  }
];
</script>

<template>
  <section class="chapter-section property-section section-shell section-space" id="property" aria-labelledby="property-title" v-reveal>
    <div class="section-bar"><span>04 / PROPERTY</span><span>FEASIBILITY / DEVELOPMENT / ASSETS</span></div>
    <div class="chapter-heading">
      <h2 id="property-title">PROPERTY<br /><em>THE LONG VIEW.</em></h2>
      <p>A considered approach to property development — balancing the character of a place with feasibility, delivery and long-term value.</p>
    </div>
    <div class="chapter-grid">
      <article v-for="item in focus" :key="item.index" class="chapter-card">
        <div class="chapter-card-top"><span>{{ item.index }}</span><span>{{ item.label }}</span></div>
        <h3>{{ item.title }}</h3>
        <p>{{ item.description }}</p>
        <span class="chapter-card-mark" aria-hidden="true">↗</span>
      </article>
    </div>
  </section>
</template>
