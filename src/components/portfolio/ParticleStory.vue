<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import sourceHtml from "./particle-morph.html?raw";

const emit = defineEmits<{
  ready: [target: HTMLElement];
}>();

const mount = ref<HTMLDivElement | null>(null);
const injected: HTMLElement[] = [];

onMounted(() => {
  const parsed = new DOMParser().parseFromString(sourceHtml, "text/html");
  const host = mount.value;
  if (!host) return;

  for (const style of parsed.head.querySelectorAll('style, link[rel="stylesheet"]')) {
    const copy = document.importNode(style, true) as HTMLElement;
    document.head.append(copy);
    injected.push(copy);
  }

  host.innerHTML = parsed.body.innerHTML;

  for (const original of parsed.body.querySelectorAll("script")) {
    const script = document.createElement("script");
    for (const attribute of original.attributes) {
      script.setAttribute(attribute.name, attribute.value);
    }
    script.textContent = original.textContent ?? "";
    document.body.append(script);
    injected.push(script);
  }

  const header = host.querySelector<HTMLElement>(".bar");
  if (!header) return;

  const themeTarget = document.createElement("div");
  themeTarget.className = "theme-switcher-slot";
  header.append(themeTarget);
  emit("ready", themeTarget);
});

onBeforeUnmount(() => {
  for (const element of injected) element.remove();
  injected.length = 0;
});
</script>

<template>
  <div class="source-html-hero">
    <div ref="mount"></div>
    <slot />
  </div>
</template>
