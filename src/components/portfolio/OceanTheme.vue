<script setup lang="ts">
import OceanScene from "./OceanScene.vue";
</script>

<template>
  <section class="ocean-theme" aria-label="Ocean theme">
    <main class="ocean-theme-page" id="ocean-page">
      <OceanScene />

      <div class="ocean-copy" data-rise style="--i:10">
        <h1 data-split>Vireon</h1>
        <p>What I build: software, developer tools and connected experiences, from the first interaction to the underlying system.</p>
      </div>

      <div class="ocean-docks" data-rise style="--i:12">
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
