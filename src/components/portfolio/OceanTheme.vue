<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, type CSSProperties } from "vue";
import OceanScene from "./OceanScene.vue";

const isScrolled = ref(false);
const brandFragments: Array<{ letter: string; style: CSSProperties }> = [
  { letter: "V", style: { "--piece-index": 0, "--scatter-x": "-14px", "--scatter-y": "-18px", "--scatter-rotate": "-28deg" } },
  { letter: "I", style: { "--piece-index": 1, "--scatter-x": "9px", "--scatter-y": "-20px", "--scatter-rotate": "22deg" } },
  { letter: "R", style: { "--piece-index": 2, "--scatter-x": "-16px", "--scatter-y": "12px", "--scatter-rotate": "-34deg" } },
  { letter: "E", style: { "--piece-index": 3, "--scatter-x": "13px", "--scatter-y": "16px", "--scatter-rotate": "28deg" } },
  { letter: "O", style: { "--piece-index": 4, "--scatter-x": "-8px", "--scatter-y": "22px", "--scatter-rotate": "-18deg" } },
  { letter: "N", style: { "--piece-index": 5, "--scatter-x": "19px", "--scatter-y": "-10px", "--scatter-rotate": "35deg" } }
];

function syncScroll() {
  isScrolled.value = window.scrollY > 4;
}

onMounted(() => {
  syncScroll();
  window.addEventListener("scroll", syncScroll, { passive: true });
});

onBeforeUnmount(() => {
  window.removeEventListener("scroll", syncScroll);
});
</script>

<template>
  <section class="ocean-theme" aria-label="Ocean theme">
    <a
      class="ocean-brand"
      :class="{ 'is-scrolled': isScrolled }"
      :inert="isScrolled"
      :aria-hidden="isScrolled ? 'true' : 'false'"
      href="#main-content"
      aria-label="Vireon home"
    >
      <span
        v-for="(fragment, index) in brandFragments"
        :key="index"
        class="ocean-brand-piece"
        :style="fragment.style"
        aria-hidden="true"
      >{{ fragment.letter }}</span>
    </a>
    <main class="ocean-theme-page" id="ocean-page">
      <OceanScene />

      <div class="ocean-copy">
        <h1>Vireon</h1>
        <p>What I build: software, developer tools and connected experiences, from the first interaction to the underlying system.</p>
      </div>

      <div class="ocean-docks">
        <div class="dock glass swell" aria-label="Swell fixed at maximum">
          <span>Swell</span>
          <output>2.5 m</output>
        </div>

        <div class="dock glass light-dock">
          <span id="ocean-hour-label">Light</span>
          <fieldset class="seg ocean-time" style="--n:4" aria-labelledby="ocean-hour-label">
            <input type="radio" name="hour" id="ocean-t0" value="0">
            <label for="ocean-t0">Dawn</label>
            <input type="radio" name="hour" id="ocean-t1" value="1">
            <label for="ocean-t1">Day</label>
            <input type="radio" name="hour" id="ocean-t2" value="2">
            <label for="ocean-t2">Dusk</label>
            <input type="radio" name="hour" id="ocean-t3" value="3">
            <label for="ocean-t3">Night</label>
          </fieldset>
        </div>
      </div>
    </main>
  </section>
</template>
