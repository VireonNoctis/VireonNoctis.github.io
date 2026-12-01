<script setup lang="ts">
import type { PortfolioPageContext } from "../../types/PortfolioPageContext";
import GlowButton from "../ui/GlowButton.vue";

const props = defineProps<{ context: PortfolioPageContext }>();
const context = props.context;
</script>

<template>
  <section class="showcase-section section-shell section-space" id="work" aria-labelledby="showcase-title" v-reveal>
    <div class="showcase-heading">
      <h2 id="showcase-title">Selected <em>work.</em></h2>
      <span>{{ String(context.projects.length).padStart(2, "0") }}</span>
    </div>
    <div class="project-grid">
      <details v-for="project in context.projects" :key="project.name" class="project-card">
        <summary class="project-card-summary">
          <span class="project-card-visual">
            <img v-if="project.card || project.logo" :src="project.card || '/brands/projects/' + project.logo + '.svg'" alt="" loading="lazy" />
            <strong v-else>{{ project.name.slice(0, 2).toUpperCase() }}</strong>
            <span class="project-card-index">{{ project.index }}</span>
          </span>
          <span class="project-card-body">
            <span class="project-card-heading">
              <strong>{{ project.name }}</strong>
              <span class="project-card-toggle" aria-hidden="true">+</span>
            </span>
            <span class="project-card-subtitle">{{ project.subtitle }}</span>
          </span>
        </summary>
        <div class="project-card-detail">
          <p>{{ project.detail || project.description }}</p>
          <div class="project-card-actions">
            <GlowButton :href="project.url" external>Open project</GlowButton>
            <GlowButton v-if="project.repositoryUrl" :href="project.repositoryUrl" external variant="quiet">Source</GlowButton>
          </div>
        </div>
      </details>
    </div>
    <GlowButton href="https://github.com/VireonNoctis?tab=repositories" external variant="quiet">All repositories</GlowButton>
  </section>
</template>
