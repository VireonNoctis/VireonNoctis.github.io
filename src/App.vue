<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, proxyRefs, ref } from "vue";
import ParticleStory from "./components/portfolio/ParticleStory.vue";
import FilmGrain from "./components/portfolio/FilmGrain.vue";
import ShowcaseSection from "./components/portfolio/ShowcaseSection.vue";
import ArchiveSection from "./components/portfolio/ArchiveSection.vue";
import OceanTheme from "./components/portfolio/OceanTheme.vue";
import ThemeSwitcher from "./components/portfolio/ThemeSwitcher.vue";
import { usePortfolioPage } from "./composables/usePortfolioPage";

const page = proxyRefs(usePortfolioPage());
const spaceThemeTarget = ref<HTMLElement | null>(null);
const oceanThemeTarget = ref<HTMLElement | null>(null);
const activeTheme = ref<"space" | "ocean">("space");
const themeTarget = computed(() => activeTheme.value === "ocean"
  ? oceanThemeTarget.value
  : spaceThemeTarget.value);

function setSpaceThemeTarget(target: HTMLElement) { spaceThemeTarget.value = target; }
function setOceanThemeTarget(target: HTMLElement) { oceanThemeTarget.value = target; }
function syncActiveTheme() {
  activeTheme.value = document.documentElement.dataset.theme === "ocean" ? "ocean" : "space";
}

let themeObserver: MutationObserver | null = null;
onMounted(() => {
  syncActiveTheme();
  themeObserver = new MutationObserver(syncActiveTheme);
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
});
onBeforeUnmount(() => themeObserver?.disconnect());
</script>

<template>
  <div id="main-content">
    <a class="skip-link" href="#work">Skip to content</a>
    <OceanTheme @theme-target="setOceanThemeTarget" />
    <ParticleStory @theme-target="setSpaceThemeTarget">
      <ShowcaseSection :context="page" />
      <ArchiveSection :context="page" />
    </ParticleStory>
    <Teleport v-if="themeTarget" :to="themeTarget">
      <ThemeSwitcher />
    </Teleport>
    <FilmGrain />
  </div>
</template>
