<script setup lang="ts">
const focus = [
  {
    index: "01",
    label: "STRATEGY",
    title: "Clear direction.",
    description: "Turn an opportunity into a focused proposition, with priorities and a practical route from idea to execution."
  },
  {
    index: "02",
    label: "OPERATIONS",
    title: "Systems that scale.",
    description: "Build dependable workflows, tools and operating systems that make good work repeatable."
  },
  {
    index: "03",
    label: "PRODUCT",
    title: "Useful by design.",
    description: "Connect customer needs, product decisions and delivery into a coherent business."
  }
];
</script>

<template>
  <section class="chapter-section business-section section-shell section-space" id="business" aria-labelledby="business-title" v-reveal>
    <div class="section-bar"><span>03 / BUSINESS</span><span>VENTURES / OPERATIONS / PRODUCT</span></div>
    <div class="chapter-heading">
      <h2 id="business-title">BUSINESS<br /><em>BUILT WITH INTENT.</em></h2>
      <p>A deliberate approach to building ventures — from the first decision through to the systems and products that keep them moving.</p>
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
