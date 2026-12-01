<script setup lang="ts">
import type { PortfolioPageContext } from "../../types/PortfolioPageContext";

const props = defineProps<{ context: PortfolioPageContext }>();
const context = props.context;
</script>

<template>
  <section class="showcase-section section-shell section-space" id="work" aria-labelledby="showcase-title" v-reveal>
    <div class="section-bar"><span>02 / SELECTED WORK</span><span>PROJECT INDEX</span></div>
    <div class="showcase-heading">
      <h2 id="showcase-title">SELECTED<br /><em>WORK.</em></h2>
      <p>A considered index of products, platforms and tools — each opened in place for the details.</p>
    </div>

    <div class="project-grid">
      <details v-for="project in context.projects" :key="project.name" class="project-card">
        <summary class="project-card-summary">
          <span class="project-card-index">{{ project.index }}</span>
          <span class="project-card-copy">
            <span class="project-card-type">{{ project.type }}</span>
            <strong>{{ project.name }}</strong>
            <small>{{ project.subtitle }}</small>
          </span>
          <span class="project-card-toggle" aria-hidden="true">＋</span>
        </summary>
        <div class="project-card-detail">
          <p>{{ project.detail || project.description }}</p>
          <div v-if="project.role" class="project-card-role">
            <span>CONTRIBUTION</span><strong>{{ project.role }}</strong>
          </div>
          <div class="project-card-tags">
            <span v-for="tag in project.tags" :key="tag">{{ tag }}</span>
          </div>
          <div class="project-card-links">
            <a :href="project.url" target="_blank" rel="noreferrer">Open project <span aria-hidden="true">↗</span></a>
            <a v-if="project.repositoryUrl" :href="project.repositoryUrl" target="_blank" rel="noreferrer">Source code <span aria-hidden="true">↗</span></a>
          </div>
        </div>
      </details>
    </div>
    <a class="showcase-all-projects" href="https://github.com/VireonNoctis?tab=repositories" target="_blank" rel="noreferrer">All repositories <span aria-hidden="true">↗</span></a>
  </section>
</template>
