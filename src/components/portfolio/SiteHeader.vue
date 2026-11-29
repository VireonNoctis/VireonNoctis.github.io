<script setup lang="ts">
const links = [
  { label: "Work", href: "#work" },
  { label: "Statistics", href: "#statistics" },
  { label: "Connect", href: "#connect" },
  { label: "Interests", href: "#interests" }
];
</script>

<template>
  <header class="site-header section-shell">
    <a class="site-header-brand" href="#top" aria-label="Vireon — home">
      <img src="/brands/vireon-mark.svg" width="30" height="30" alt="" />
      <span>VIREON</span>
    </a>
    <nav class="site-navigation" aria-label="Main navigation">
      <a v-for="link in links" :key="link.href" :href="link.href">{{ link.label }}</a>
    </nav>
    <span class="site-header-index">INDEPENDENT / PORTFOLIO</span>
  </header>
</template>
