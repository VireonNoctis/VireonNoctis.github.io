<script setup lang="ts">
import type { PortfolioPageContext } from "../../types/PortfolioPageContext";
import PortfolioAssistant from "./PortfolioAssistant.vue";

const props = defineProps<{ context: PortfolioPageContext }>();
const context = props.context;
</script>

<template>
  <section
    id="work"
    class="showcase-section redesign-section section-shell section-space"
    aria-label="Portfolio assistant"
  >
    <PortfolioAssistant :context="context" />
  </section>
</template>
