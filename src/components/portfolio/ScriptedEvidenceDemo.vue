<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";

type Source = { id: string; title: string; detail: string; href: string };
type DemoQuestion = { label: string; question: string; answer: string; markers: { at: number; source: number; quote: string }[]; sources: Source[] };

const questions: DemoQuestion[] = [
  {
    label: "How do the projects connect?",
    question: "What connects the work across these projects?",
    answer: "The work centres on systems that make complex experiences feel coherent. Lunar X connects media and community, Lemegeton brings discovery into Discord, and LOOP turns shared interests into collaborative spaces.",
    markers: [
      { at: 14, source: 0, quote: "media and community" },
      { at: 19, source: 1, quote: "discovery into Discord" },
      { at: 28, source: 2, quote: "collaborative spaces" }
    ],
    sources: [
      { id: "lunar", title: "Lunar X", detail: "Media, profiles and community systems", href: "https://lunarx.to" },
      { id: "lemegeton", title: "Lemegeton v3", detail: "Discord discovery and archive platform", href: "https://github.com/Kyerstorm/Lemegeton/tree/lemegeton-v3" },
      { id: "loop", title: "LOOP", detail: "Collaborative social platform", href: "https://github.com/VireonNoctis/loop-app" }
    ]
  },
  {
    label: "How is the stack chosen?",
    question: "How are technologies chosen for a project?",
    answer: "The architecture follows the problem rather than a fixed stack. Rust is used where predictable performance matters, web frameworks shape the interface, and native tools stay close to the platform they serve.",
    markers: [
      { at: 14, source: 0, quote: "predictable performance matters" },
      { at: 17, source: 1, quote: "web frameworks shape the interface" },
      { at: 23, source: 2, quote: "native tools stay close to the platform" }
    ],
    sources: [
      { id: "moonbyte", title: "Moonbyte", detail: "Rust game runtime and service layer", href: "https://github.com/VireonNoctis/Moonbyte" },
      { id: "vvd", title: "VVD Reimagined", detail: "Next.js interface with Rust services", href: "https://github.com/VireonNoctis/vvd-reimagined" },
      { id: "privacy", title: "PrivaCage", detail: "Local-first Android and Windows tooling", href: "https://github.com/VireonNoctis/PrivaCage" }
    ]
  },
  {
    label: "What is being built?",
    question: "What kind of systems are in development?",
    answer: "Current work spans media platforms, collaborative products, privacy tooling and developer infrastructure. Each project is treated as a complete system, from the underlying architecture to the details people interact with.",
    markers: [
      { at: 3, source: 0, quote: "media platforms" },
      { at: 5, source: 1, quote: "collaborative products" },
      { at: 7, source: 2, quote: "privacy tooling and developer infrastructure" }
    ],
    sources: [
      { id: "lunar", title: "Lunar X", detail: "Media and community platform", href: "https://lunarx.to" },
      { id: "loop", title: "LOOP", detail: "Collaborative product ecosystem", href: "https://github.com/VireonNoctis/loop-app" },
      { id: "skilltether", title: "SkillTether", detail: "Agent skill validation and localization", href: "https://github.com/VireonNoctis/SkillTether" }
    ]
  }
];

const selected = ref(0);
const visibleWords = ref(0);
const loadedSources = ref(0);
const activeSources = ref<number[]>([]);
const hoveredSource = ref<number | null>(null);
const status = ref("Choose a question to inspect the work.");
const isRunning = ref(false);
const completed = ref(false);
const words = computed(() => questions[selected.value].answer.split(/\s+/));
const current = computed(() => questions[selected.value]);
const timerIds: number[] = [];
let observer: IntersectionObserver | null = null;
let started = false;

function sourceQuote(index: number) {
  return current.value.markers.find((marker) => marker.source === index)?.quote ?? current.value.sources[index]?.detail ?? "";
}

function clearTimers() {
  while (timerIds.length) window.clearTimeout(timerIds.pop());
}

function schedule(callback: () => void, delay: number) {
  timerIds.push(window.setTimeout(callback, delay));
}

function runQuestion(index: number, automatic = false) {
  clearTimers();
  selected.value = index;
  visibleWords.value = 0;
  loadedSources.value = 0;
  activeSources.value = [];
  hoveredSource.value = null;
  completed.value = false;
  isRunning.value = true;
  status.value = "Reading " + questions[index].sources.length + " sources";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    loadedSources.value = questions[index].sources.length;
    visibleWords.value = words.value.length;
    activeSources.value = questions[index].markers.map((marker) => marker.source);
    isRunning.value = false;
    completed.value = true;
    status.value = "Answered from " + questions[index].sources.length + " sources";
    return;
  }

  const sourceDelay = 170;
  questions[index].sources.forEach((_, sourceIndex) => {
    schedule(() => {
      loadedSources.value = sourceIndex + 1;
    }, 350 + sourceIndex * sourceDelay);
  });

  schedule(() => {
    status.value = "Composing an answer";
    const nextWord = () => {
      visibleWords.value += 1;
      const wordIndex = visibleWords.value - 1;
      const markers = current.value.markers.filter((marker) => marker.at === wordIndex);
      if (markers.length) {
        activeSources.value = [...new Set([...activeSources.value, ...markers.map((marker) => marker.source)])];
      }
      if (visibleWords.value < words.value.length) {
        schedule(nextWord, 42 + Math.round((wordIndex % 4) * 5));
      } else {
        completed.value = true;
        isRunning.value = false;
        status.value = "Answered in 1.5 s from " + current.value.sources.length + " sources";
      }
    };
    nextWord();
  }, 350 + questions[index].sources.length * sourceDelay + (automatic ? 180 : 120));
}

function isLit(index: number) {
  return hoveredSource.value === index || activeSources.value.includes(index);
}

function markerSource(wordIndex: number) {
  return current.value.markers.filter((marker) => marker.at === wordIndex);
}

function focusSource(index: number | null) {
  hoveredSource.value = index;
}

function moveLight(event: PointerEvent) {
  const panel = event.currentTarget;
  if (!(panel instanceof HTMLElement)) return;
  const bounds = panel.getBoundingClientRect();
  panel.style.setProperty("--light-x", ((event.clientX - bounds.left) / Math.max(1, bounds.width) * 100) + "%");
  panel.style.setProperty("--light-y", ((event.clientY - bounds.top) / Math.max(1, bounds.height) * 100) + "%");
}

onMounted(() => {
  const panel = document.querySelector<HTMLElement>(".evidence-demo");
  if (!panel) return;
  if (typeof IntersectionObserver === "undefined") {
    runQuestion(0, true);
    return;
  }
  observer = new IntersectionObserver(([entry]) => {
    if (entry?.isIntersecting && entry.intersectionRatio >= .35 && !started) {
      started = true;
      runQuestion(0, true);
      observer?.disconnect();
      observer = null;
    }
  }, { threshold: [.35] });
  observer.observe(panel);
});

onBeforeUnmount(() => {
  clearTimers();
  observer?.disconnect();
});
</script>

<template>
  <section class="evidence-demo glass-panel" aria-label="Interactive project research demo">
    <div class="evidence-demo-copy">
      <span class="eyebrow-label"><i></i> A SMALL WINDOW INTO THE WORK</span>
      <h3>It shows<br />its <em>work.</em></h3>
      <p>Ask a question. Follow the answer back to the systems behind it.</p>
      <div class="evidence-question-list" role="group" aria-label="Example questions">
        <button
          v-for="(item, index) in questions"
          :key="item.label"
          type="button"
          class="evidence-question"
          :class="{ 'is-selected': selected === index }"
          :aria-pressed="selected === index"
          @click="runQuestion(index)"
        >
          <span>{{ item.label }}</span><span aria-hidden="true">↗</span>
        </button>
      </div>
    </div>

    <div class="evidence-console lit-panel" @pointermove="moveLight">
      <div class="evidence-console-head">
        <span><i class="live-dot"></i> LOCAL DEMO</span>
        <span>NO NETWORK / SCRIPTED</span>
      </div>
      <div class="evidence-question-bubble">{{ current.question }}</div>
      <div class="evidence-status" :class="{ 'is-active': isRunning }" role="status" aria-live="polite">
        <span v-if="isRunning" class="status-pulse"></span>{{ status }}
      </div>
      <div class="evidence-workspace">
        <div class="evidence-sources" aria-label="Sources">
          <a
            v-for="(source, index) in current.sources"
            :key="source.id"
            :href="source.href"
            target="_blank"
            rel="noopener noreferrer"
            class="evidence-source"
            :class="{ 'is-loaded': index < loadedSources, 'is-lit': isLit(index) }"
            :style="{ '--source-order': index }"
            @mouseenter="focusSource(index)"
            @mouseleave="focusSource(null)"
            @focus="focusSource(index)"
            @blur="focusSource(null)"
          >
            <span class="evidence-source-index">{{ String(index + 1).padStart(2, "0") }}</span>
            <span class="evidence-source-copy"><strong>{{ source.title }}</strong><small>{{ source.detail }}</small><span class="evidence-source-quote">{{ sourceQuote(index) }}</span></span>
            <span class="evidence-source-mark" aria-hidden="true">↗</span>
          </a>
        </div>
        <div class="evidence-answer">
          <span class="evidence-answer-label">ANSWER</span>
          <p aria-live="off">
            <template v-for="(word, index) in words" :key="index">
              <span v-if="index < visibleWords" class="evidence-word">{{ word }}</span><span v-if="index < visibleWords" class="evidence-space"> </span>
              <template v-for="marker in markerSource(index)" :key="marker.source">
                <button
                  v-if="index < visibleWords"
                  type="button"
                  class="evidence-citation"
                  :class="{ 'is-lit': isLit(marker.source) }"
                  :aria-label="'Source ' + (marker.source + 1) + ': ' + current.sources[marker.source].title"
                  @mouseenter="focusSource(marker.source)"
                  @mouseleave="focusSource(null)"
                  @focus="focusSource(marker.source)"
                  @blur="focusSource(null)"
                  @click="focusSource(hoveredSource === marker.source ? null : marker.source)"
                >{{ marker.source + 1 }}</button>
              </template>
            </template>
            <span v-if="isRunning" class="evidence-caret" aria-hidden="true"></span>
          </p>
          <span v-if="completed" class="evidence-complete">✓ {{ status }}</span>
        </div>
      </div>
      <div class="evidence-console-foot">
        <span>PROJECT KNOWLEDGE / 03 SOURCES</span>
        <span>01 — 03</span>
      </div>
    </div>
  </section>
</template>
