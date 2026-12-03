<script setup lang="ts">
import { onMounted, ref } from "vue";

const texture = ref("");

onMounted(() => {
  const tile = document.createElement("canvas");
  tile.width = 128;
  tile.height = 128;
  const context = tile.getContext("2d");
  if (!context) return;

  const pixels = context.createImageData(tile.width, tile.height);
  for (let index = 0; index < pixels.data.length; index += 4) {
    const value = Math.floor(Math.random() * 256);
    pixels.data[index] = value;
    pixels.data[index + 1] = value;
    pixels.data[index + 2] = value;
    pixels.data[index + 3] = 255;
  }
  context.putImageData(pixels, 0, 0);
  texture.value = 'url("' + tile.toDataURL("image/png") + '")';
});
</script>

<template>
  <div class="film-grain" :style="texture ? { backgroundImage: texture } : undefined" aria-hidden="true"></div>
</template>
