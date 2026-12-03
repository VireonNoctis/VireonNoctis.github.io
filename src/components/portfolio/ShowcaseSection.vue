<script setup lang="ts">
import type { PortfolioPageContext } from "../../types/PortfolioPageContext";
import PortfolioAssistant from "./PortfolioAssistant.vue";

const props = defineProps<{ context: PortfolioPageContext }>();
const context = props.context;
</script>

<template>
  <section class="showcase-section redesign-section section-shell section-space" id="work" aria-labelledby="showcase-title" v-reveal>
    <div class="section-intro">
      <span class="section-index">SELECTED WORK</span>
      <h2 id="showcase-title">Selected work.</h2>
    </div>

    <PortfolioAssistant :context="context" />

    <div class="work-grid">
      <details v-for="project in context.projects" :key="project.name" class="work-card glass-panel">
        <summary class="work-card-summary">
          <span class="work-card-visual">
            <img v-if="project.card || project.logo" :src="project.card || '/brands/projects/' + project.logo + '.svg'" alt="" loading="lazy" decoding="async" />
            <strong v-else>{{ project.name.slice(0, 2).toUpperCase() }}</strong>
          </span>
          <span class="work-card-copy">
            <span class="work-card-type">{{ project.type }}</span>
            <span class="work-card-title">{{ project.name }}</span>
            <span class="work-card-description">{{ project.subtitle }}</span>
            <span class="work-card-open"><span class="work-card-open-label">Read the system</span><span aria-hidden="true">＋</span></span>
          </span>
        </summary>
        <div class="work-card-detail">
          <p>{{ project.detail || project.description }}</p>
          <div class="work-card-tags">
            <span v-for="tag in project.tags" :key="tag">{{ tag }}</span>
          </div>
          <div class="work-card-links">
            <a :href="project.url" target="_blank" rel="noopener noreferrer">Open project <span aria-hidden="true">↗</span></a>
            <a v-if="project.repositoryUrl" :href="project.repositoryUrl" target="_blank" rel="noopener noreferrer">Source code <span aria-hidden="true">↗</span></a>
          </div>
        </div>
      </details>
    </div>
    <a class="quiet-text-link" href="https://github.com/VireonNoctis?tab=repositories" target="_blank" rel="noopener noreferrer">Browse repositories <span aria-hidden="true">↗</span></a>
  </section>
</template>