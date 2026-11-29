<script setup lang="ts">
import AnimatedNumber from "../AnimatedNumber.vue";
import type { PortfolioPageContext } from "../../types/PortfolioPageContext";

const props = defineProps<{ context: PortfolioPageContext }>();
const context = props.context;
</script>

<template>
  <section class="showcase-section section-shell section-space" id="work" aria-labelledby="showcase-title">
    <div class="section-bar"><span>01 / SELECTED WORK</span><span>PROJECTS AND TECHNOLOGY</span></div>
    <div class="showcase-heading">
      <h2 id="showcase-title">BUILT WITH<br /><em>INTENT.</em></h2>
      <p>Selected products, tools and systems.</p>
    </div>

    <div class="showcase-layout">
      <aside class="showcase-stack-column" aria-labelledby="stack-title">
        <div class="showcase-column-heading">
          <span>THE TOOLKIT</span>
          <h3 id="stack-title">Language stack</h3>
        </div>
        <div class="showcase-stack-list">
          <div v-for="tech in context.languageCards" :key="tech.name" class="stack-language-row">
            <div class="stack-language-identity">
              <span class="stack-language-mark">
                <img v-if="tech.logo" :src="'/brands/tech-' + tech.logo + '.svg'" alt="" width="24" height="24" loading="lazy" />
                <span v-else aria-hidden="true">&lt;/&gt;</span>
              </span>
              <span class="stack-language-name">{{ tech.name }}</span>
            </div>
            <div class="stack-language-metric">
              <strong><AnimatedNumber :value="tech.lines" immediate notation="compact" :decimals="1" /></strong>
              <span>LINES</span>
            </div>
          </div>
          <p v-if="!context.languageCards.length" class="stack-empty">Language statistics are unavailable.</p>
        </div>
      </aside>

      <div class="showcase-project-column" aria-labelledby="projects-title">
        <div class="showcase-column-heading">
          <span>SELECTED PROJECTS</span>
          <h3 id="projects-title">The projects</h3>
        </div>
        <div class="showcase-project-list">
          <details v-for="project in context.projects" :key="project.name" class="showcase-project-card">
            <summary class="showcase-project-summary">
              <img
                v-if="project.card"
                class="showcase-project-art"
                :src="project.card"
                :alt="project.name + ' project card'"
                loading="lazy"
                decoding="async"
              />
              <div v-else class="showcase-project-fallback">
                <img v-if="project.logo" :src="'/brands/' + project.logo + '.svg'" :alt="''" width="38" height="38" loading="lazy" />
                <span class="showcase-project-name">{{ project.name }}</span>
                <span class="showcase-project-subtitle">{{ project.subtitle }}</span>
                <span class="showcase-project-toggle" aria-hidden="true">＋</span>
              </div>
            </summary>
            <div class="showcase-project-detail">
              <p>{{ project.detail || project.description }}</p>
              <div class="showcase-project-tags"><span v-for="tag in project.tags" :key="tag">{{ tag }}</span></div>
              <div class="showcase-project-links">
                <a :href="project.url" target="_blank" rel="noreferrer">Open {{ project.name }} <span aria-hidden="true">↗</span></a>
                <a v-if="project.repositoryUrl" :href="project.repositoryUrl" target="_blank" rel="noreferrer">Source code <span aria-hidden="true">↗</span></a>
              </div>
            </div>
          </details>
        </div>
        <a class="showcase-all-projects" href="https://github.com/VireonNoctis?tab=repositories" target="_blank" rel="noreferrer">All repositories <span aria-hidden="true">↗</span></a>
      </div>
    </div>
  </section>
</template>
