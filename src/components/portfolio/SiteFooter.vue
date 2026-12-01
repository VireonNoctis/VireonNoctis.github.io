<script setup lang="ts">
import type { PortfolioPageContext } from "../../types/PortfolioPageContext";

const props = defineProps<{ context: PortfolioPageContext }>();
const context = props.context;
</script>

<template>
  <footer class="site-footer section-shell">
    <a class="footer-mark" href="#top">VIREON</a>
    <span>© {{ context.year }}</span>
    <a class="footer-top" href="#top">Back to top ↑</a>
  </footer>
</template>
