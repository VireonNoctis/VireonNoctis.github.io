<script setup lang="ts">
const links = [
  { label: "Work", href: "#work" },
  { label: "Business", href: "#business" },
  { label: "Property", href: "#property" },
  { label: "Technology", href: "#technology" },
  { label: "GitHub", href: "#github" },
  { label: "Interests", href: "#interests" },
  { label: "Profiles", href: "#connect" }
];
</script>

<template>
  <header class="site-header">
    <div class="site-header-inner section-shell">
      <a class="site-header-brand" href="#top" aria-label="Vireon home">
        <img src="/brands/vireon-mark.svg" width="30" height="30" alt="" />
        <span>VIREON</span>
      </a>
      <nav class="site-navigation" aria-label="Main navigation">
        <a v-for="link in links" :key="link.href" :href="link.href">{{ link.label }}</a>
      </nav>
    </div>
  </header>
</template>
