<script setup lang="ts">
import AnimatedNumber from "../AnimatedNumber.vue";
import type { PortfolioPageContext } from "../../types/PortfolioPageContext";

const props = defineProps<{ context: PortfolioPageContext }>();
const context = props.context;
</script>

<template>
  <section class="showcase-section section-shell section-space" id="work" aria-labelledby="showcase-title">
    <div class="section-bar"><span>01 / SELECTED WORK</span><span>PROJECTS & TECHNOLOGY</span></div>
    <div class="showcase-heading">
      <h2 id="showcase-title">BUILT WITH<br /><em>INTENT.</em></h2>
      <p>Products, tools and systems shaped by curiosity, technical depth and an eye for considered design.</p>
    </div>

    <div class="showcase-layout">
      <aside class="showcase-stack-column" aria-labelledby="stack-title">
        <div class="showcase-column-heading">
          <span>THE TOOLKIT</span>
          <h3 id="stack-title">Language stack</h3>
          <p>Languages and technologies across the work.</p>
        </div>
        <div class="showcase-stack-list">
          <div v-for="tech in context.languageCards" :key="tech.name" class="stack-language-row">
            <span class="stack-language-mark">
              <img v-if="tech.logo" :src="'/brands/tech-' + tech.logo + '.svg'" alt="" width="25" height="25" loading="lazy" />
              <span v-else aria-hidden="true">&lt;/&gt;</span>
            </span>
            <span class="stack-language-name">{{ tech.name }}</span>
            <span class="stack-language-count"><AnimatedNumber :value="tech.lines" immediate notation="compact" :decimals="1" /></span>
          </div>
          <p v-if="!context.languageCards.length" class="stack-empty">Language data is loading.</p>
        </div>
        <div class="stack-column-foot"><span>LANGUAGES / FRAMEWORKS</span><span>{{ String(context.languageCards.length).padStart(2, "0") }} ITEMS</span></div>
      </aside>

      <div class="showcase-project-column" aria-labelledby="projects-title">
        <div class="showcase-column-heading project-column-heading">
          <span>SELECTED PROJECTS</span>
          <h3 id="projects-title">The projects</h3>
          <p>Independent products, open-source work and long-running experiments.</p>
        </div>
        <div class="showcase-project-list">
          <details v-for="project in context.projects" :key="project.name" class="showcase-project-card">
            <summary class="showcase-project-summary">
              <span class="showcase-project-number">{{ project.index }} / {{ project.type }}</span>
              <span class="showcase-project-identity">
                <span class="showcase-project-name">{{ project.name }}</span>
                <span class="showcase-project-subtitle">{{ project.subtitle }}</span>
              </span>
              <span class="showcase-project-mark">
                <img v-if="project.logo" :src="'/brands/' + project.logo + '.svg'" :alt="project.name + ' mark'" width="48" height="48" loading="lazy" />
                <span v-else>{{ project.mark }}</span>
              </span>
              <span class="showcase-project-toggle" aria-hidden="true">＋</span>
            </summary>
            <div class="showcase-project-detail">
              <p>{{ project.description }}</p>
              <p>{{ project.detail }}</p>
              <div class="showcase-project-tags"><span v-for="tag in project.tags" :key="tag">{{ tag }}</span></div>
              <a :href="project.url" target="_blank" rel="noreferrer">Explore {{ project.name }} <span aria-hidden="true">↗</span></a>
            </div>
          </details>
        </div>
        <a class="showcase-all-projects" href="https://github.com/VireonNoctis?tab=repositories" target="_blank" rel="noreferrer">Browse all repositories <span aria-hidden="true">↗</span></a>
      </div>
    </div>
  </section>
</template>
