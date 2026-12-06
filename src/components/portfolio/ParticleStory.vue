<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import sourceHtml from "./particle-morph.html?raw";

const emit = defineEmits<{
  "theme-target": [target: HTMLElement];
}>();

const mount = ref<HTMLDivElement | null>(null);
const injected: HTMLElement[] = [];
let header: HTMLElement | null = null;
let onWindowScroll: (() => void) | null = null;
let themeObserver: MutationObserver | null = null;
let scrollFrame = 0;
let spaceActivationFrame = 0;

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

  let spaceExperienceStarted = false;
  const activateSpaceExperience = () => {
    if (spaceExperienceStarted || document.documentElement.dataset.theme === "ocean") return;
    spaceExperienceStarted = true;
    for (const original of parsed.body.querySelectorAll("script")) {
      const script = document.createElement("script");
      for (const attribute of original.attributes) {
        script.setAttribute(attribute.name, attribute.value);
      }
      script.textContent = original.textContent ?? "";
      document.body.append(script);
      injected.push(script);
    }
  };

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

  const story = host.parentElement;
  const oceanSections = story
    ? Array.from(story.querySelectorAll<HTMLElement>(".showcase-section, .archive-section"))
    : [];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const syncScroll = () => {
    header?.classList.toggle("is-scrolled", window.scrollY > 4);
    if (scrollFrame) return;

    scrollFrame = window.requestAnimationFrame(() => {
      scrollFrame = 0;
      const oceanActive = document.documentElement.dataset.theme === "ocean";
      oceanSections.forEach((section, index) => {
        if (!oceanActive) {
          for (const property of [
            "--ocean-roll-opacity",
            "--ocean-roll-blur",
            "--ocean-roll-y",
            "--ocean-roll-rotation",
            "--ocean-roll-scale",
            "--ocean-roll-clip"
          ]) section.style.removeProperty(property);
          section.style.removeProperty("pointer-events");
          section.style.removeProperty("visibility");
          return;
        }

        const delay = index === 0 ? 0 : 0.14;
        const viewportHeight = Math.max(1, window.innerHeight);
        const fadeRange = Math.max(520, viewportHeight * 0.88);
        let documentTop = section.offsetTop;
        let offsetParent = section.offsetParent as HTMLElement | null;
        while (offsetParent) {
          documentTop += offsetParent.offsetTop;
          offsetParent = offsetParent.offsetParent as HTMLElement | null;
        }
        const sectionBottom = documentTop + section.offsetHeight - window.scrollY;
        const sectionProgress = Math.min(1, Math.max(0, (viewportHeight * 0.88 - sectionBottom) / fadeRange));
        const progress = Math.min(1, Math.max(0, (sectionProgress - delay) / (1 - delay)));
        const edge = (1 - progress) * 100;
        const roughness = progress * 12;
        const y = Math.max(0, edge - roughness * 0.35);
        const points = [
          `100% ${y}%`,
          `91% ${Math.min(100, edge + roughness)}%`,
          `81% ${Math.max(0, edge - roughness * 0.25)}%`,
          `70% ${Math.min(100, edge + roughness * 0.8)}%`,
          `59% ${Math.max(0, edge - roughness * 0.3)}%`,
          `48% ${Math.min(100, edge + roughness)}%`,
          `36% ${Math.max(0, edge - roughness * 0.2)}%`,
          `24% ${Math.min(100, edge + roughness * 0.75)}%`,
          `12% ${Math.max(0, edge - roughness * 0.35)}%`,
          `0% ${Math.min(100, edge + roughness * 0.5)}%`
        ];

        section.style.setProperty("--ocean-roll-opacity", String(1 - progress));
        section.style.setProperty("--ocean-roll-blur", `${reducedMotion ? 0 : progress * 18}px`);
        section.style.setProperty("--ocean-roll-y", `${reducedMotion ? 0 : -progress * window.innerHeight * 0.52}px`);
        section.style.setProperty("--ocean-roll-rotation", `${reducedMotion ? 0 : progress * 24}deg`);
        section.style.setProperty("--ocean-roll-scale", String(reducedMotion ? 1 : 1 - progress * 0.05));
        section.style.setProperty("--ocean-roll-clip", `polygon(0 0, 100% 0, ${points.join(", ")})`);
        section.style.pointerEvents = progress > 0.08 ? "none" : "auto";
        section.style.visibility = progress > 0.998 ? "hidden" : "visible";
      });
    });
  };

  onWindowScroll = syncScroll;
  window.addEventListener("scroll", syncScroll, { passive: true });
  window.addEventListener("resize", syncScroll, { passive: true });
  const syncThemeRuntime = () => {
    syncScroll();
    if (spaceActivationFrame) {
      window.cancelAnimationFrame(spaceActivationFrame);
      spaceActivationFrame = 0;
    }

    if (document.documentElement.dataset.theme === "ocean") {
      window.dispatchEvent(new Event("vireon:space-deactivate"));
      return;
    }

    spaceActivationFrame = window.requestAnimationFrame(() => {
      spaceActivationFrame = window.requestAnimationFrame(() => {
        spaceActivationFrame = 0;
        if (document.documentElement.dataset.theme === "ocean") return;
        activateSpaceExperience();
        window.dispatchEvent(new Event("vireon:space-activate"));
      });
    });
  };
  themeObserver = new MutationObserver(syncThemeRuntime);
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"]
  });
  syncScroll();
  if (document.documentElement.dataset.theme !== "ocean") {
    activateSpaceExperience();
    window.requestAnimationFrame(() => {
      if (document.documentElement.dataset.theme !== "ocean") {
        window.dispatchEvent(new Event("vireon:space-activate"));
      }
    });
  } else {
    window.dispatchEvent(new Event("vireon:space-deactivate"));
  }

  const themeTarget = document.createElement("div");
  themeTarget.className = "theme-switcher-slot";
  header.append(themeTarget);
  emit("theme-target", themeTarget);
});

onBeforeUnmount(() => {
  if (onWindowScroll) {
    window.removeEventListener("scroll", onWindowScroll);
    window.removeEventListener("resize", onWindowScroll);
  }
  themeObserver?.disconnect();
  themeObserver = null;
  if (scrollFrame) window.cancelAnimationFrame(scrollFrame);
  if (spaceActivationFrame) window.cancelAnimationFrame(spaceActivationFrame);
  scrollFrame = 0;
  spaceActivationFrame = 0;
  header = null;
  onWindowScroll = null;
  for (const element of injected) element.remove();
  injected.length = 0;
});
</script>

<template>
  <div class="source-html-hero">
    <div ref="mount" class="space-scene"></div>
    <slot />
  </div>
</template>
