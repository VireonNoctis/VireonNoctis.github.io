<script setup lang="ts">
import { createApp, onBeforeUnmount, onMounted, ref } from "vue";
import sourceHtml from "./particle-morph.html?raw";
import ThemeSwitcher from "./ThemeSwitcher.vue";

const mount = ref<HTMLDivElement | null>(null);
const injected: HTMLElement[] = [];
let header: HTMLElement | null = null;
let themeApplication: ReturnType<typeof createApp> | null = null;
let onWindowScroll: (() => void) | null = null;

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

  header = host.querySelector<HTMLElement>(".bar");
  if (!header) return;

  const mark = header.querySelector<HTMLAnchorElement>(".mark");
  if (mark && !mark.dataset.disintegrated) {
    const label = mark.textContent?.trim() || "VIREON";
    const scatter = [
      [-13, -22, -42],
      [10, -28, 38],
      [-18, 12, -30],
      [15, 20, 45],
      [-8, 29, -24],
      [21, -11, 34],
    ];
    mark.setAttribute("aria-label", label);
    mark.replaceChildren(...Array.from(label).map((letter, index) => {
      const piece = document.createElement("i");
      const [x, y, rotate] = scatter[index % scatter.length]!;
      piece.className = "mark-piece";
      piece.textContent = letter;
      piece.setAttribute("aria-hidden", "true");
      piece.style.setProperty("--piece-index", String(index));
      piece.style.setProperty("--scatter-x", `${x}px`);
      piece.style.setProperty("--scatter-y", `${y}px`);
      piece.style.setProperty("--scatter-rotate", `${rotate}deg`);
      return piece;
    }));
    mark.dataset.disintegrated = "true";
  }

  onWindowScroll = () => {
    header?.classList.toggle("is-scrolled", window.scrollY > 4);
  };
  window.addEventListener("scroll", onWindowScroll, { passive: true });
  onWindowScroll();

  const themeTarget = document.createElement("div");
  themeTarget.className = "theme-switcher-slot";
  header.append(themeTarget);
  themeApplication = createApp(ThemeSwitcher);
  themeApplication.mount(themeTarget);
});

onBeforeUnmount(() => {
  themeApplication?.unmount();
  themeApplication = null;
  if (onWindowScroll) window.removeEventListener("scroll", onWindowScroll);
  header = null;
  onWindowScroll = null;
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
