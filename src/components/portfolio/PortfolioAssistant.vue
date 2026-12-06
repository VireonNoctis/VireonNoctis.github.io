<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from "vue";
import AnimatedNumber from "../AnimatedNumber.vue";
import ThinkingOrb from "./ThinkingOrb.vue";
import type { PortfolioPageContext } from "../../types/PortfolioPageContext";

type Topic = "languages" | "frameworks" | "graphics" | "fullstack";
type StackItem = { name: string; logo: string; lines: number; group: string; repositories: number };

const props = defineProps<{ context: PortfolioPageContext }>();
const context = props.context;
const questions = [
  { id: "overview", label: "What are you building?", prompt: "What are you building?" },
  { id: "stack", label: "What is my primary stack?", prompt: "What is my primary stack?" },
  { id: "metrics", label: "How much have I built?", prompt: "How much have I built?" },
  { id: "approach", label: "How do you approach a system?", prompt: "How do you approach a system?" },
  { id: "contact", label: "How do I contact you?", prompt: "How do I contact you?", featured: true }
] as const;
const topics: { id: Topic; label: string }[] = [
  { id: "languages", label: "Languages" },
  { id: "frameworks", label: "Frameworks" },
  { id: "graphics", label: "Graphics & rendering" },
  { id: "fullstack", label: "Full stack" }
];

const selectedQuestion = ref<string>("overview");
const selectedTopic = ref<Topic | null>(null);
const expanded = ref(false);
const stackExpanded = ref(false);
const thinking = ref(false);
const isTyping = ref(false);
const typedAnswer = ref("");
const thoughtText = ref("READY");
const responseRevision = ref(0);
const numberFormat = new Intl.NumberFormat("en-US");
const formatCount = (value: number) => numberFormat.format(value);
const responseVariant = (variants: string[]) =>
  variants[responseRevision.value % variants.length] ?? variants[0] ?? "";
let thinkingTimer = 0;
let thoughtInterval = 0;
let typingFrame = 0;
const thoughtMessages = [
  "READING THE QUESTION", "CHECKING THE PROJECTS", "MAPPING THE STACK",
  "FOLLOWING THE SYSTEM", "CROSS-CHECKING DETAILS", "FORMING A RESPONSE"
];

const currentQuestion = computed(() => questions.find((item) => item.id === selectedQuestion.value) ?? questions[0]);
const currentPrompt = computed(() => {
  if (!selectedTopic.value) return currentQuestion.value.prompt;
  return topics.find((topic) => topic.id === selectedTopic.value)?.label + " — show me the breakdown.";
});
const status = computed(() => thinking.value ? thoughtText.value : "READY");

const answer = computed(() => {
  if (selectedQuestion.value === "overview") return responseVariant([
    "Independent software products, developer tools, privacy-focused utilities and interactive experiences. The focus is on complete systems: how they are structured, how their parts connect, and how the finished experience feels to use.",
    "The work spans product engineering, developer tooling and interactive software. Each project is built as a connected system, from the underlying architecture to the interface people use.",
    "I build software products and tools with a focus on clear architecture, reliable behaviour and carefully considered interfaces. The projects range from backend systems to real-time visual experiences."
  ]);

  if (selectedQuestion.value === "stack") {
    if (!selectedTopic.value) return responseVariant([
      "The primary stack is TypeScript, Next.js and Rust. TypeScript drives the application layer, Next.js shapes the web experience, and Rust supports performance-focused systems. Choose a layer to explore the wider stack.",
      "TypeScript, Next.js and Rust are the core. The wider stack adds React, Vue, HTML and the rendering tools used where they make sense.",
      "The main stack is split across three roles: TypeScript for application logic, Next.js for web products, and Rust for performance-focused systems."
    ]);

    const leader = [...stackItems.value].sort((a, b) => b.lines - a.lines)[0];
    const totalLines = stackItems.value.reduce((sum, item) => sum + item.lines, 0);
    const githubRepositories = stackItems.value.reduce((sum, item) => sum + item.repositories, 0);
    if (selectedTopic.value === "languages") return responseVariant([
      `The language view combines GitHub's repository scan with LunarX project estimates. It covers ${stackItems.value.length} languages and ${formatCount(totalLines)} tracked lines; ${leader?.name ?? "The leading language"} is currently at the top.`,
      `These language totals merge GitHub's current code scan with LunarX estimates. The rows are ordered by combined lines, with ${leader?.name ?? "the leading language"} first.`
    ]);
    if (selectedTopic.value === "frameworks") return responseVariant([
      `GitHub identifies framework usage across ${formatCount(githubRepositories)} repository matches, while LunarX contributes ${formatCount(totalLines)} estimated lines for this list. Each row keeps the two sources separate.`,
      `This breakdown pairs GitHub repository usage with LunarX line estimates. ${leader?.name ?? "The leading framework"} currently has the largest LunarX footprint in the list.`
    ]);
    if (selectedTopic.value === "graphics") return responseVariant([
      `The graphics view combines GitHub repository detection with LunarX estimates for WebGL and Three.js: ${formatCount(githubRepositories)} repository matches and ${formatCount(totalLines)} tracked lines.`,
      `These rendering tools are measured from two angles: GitHub repository usage and LunarX's project line estimates. The source for each number is labelled beside it.`
    ]);
    return responseVariant([
      `The full-stack view combines ${stackItems.value.length} language and framework entries, with ${formatCount(totalLines)} tracked lines and GitHub framework usage shown separately.`,
      "This view brings the application languages, web frameworks and rendering layer together without counting repository usage as lines of code."
    ]);
  }

  if (selectedQuestion.value === "metrics") {
    const totals = context.portfolioTotals;
    return responseVariant([
      `The combined footprint is ${formatCount(totals.lines)} lines across ${formatCount(totals.files)} files, with ${formatCount(totals.characters)} characters and ${formatCount(totals.words)} words tracked by GitHub and LunarX.`,
      `GitHub's repository scan and LunarX estimates currently add up to ${formatCount(totals.lines)} lines, ${formatCount(totals.files)} files and ${formatCount(totals.words)} words.`,
      `The overall count is ${formatCount(totals.lines)} lines. That total combines the current GitHub scan with LunarX's project estimates; the four metrics below show the breakdown.`
    ]);
  }

  if (selectedQuestion.value === "approach") return responseVariant([
    "Start with the problem and its constraints. Map the domain, architecture and data flow, choose the smallest stack that fits, then build a reliable core before refining the interface. Performance, accessibility and maintainability belong in the design from the beginning.",
    "I begin by identifying the system boundaries and the data that needs to move between them. Once the architecture is clear, I build the reliable path first and refine the interface around it.",
    "The approach is deliberate: understand the problem, define clean boundaries, keep the data flow explicit, then optimize the user experience without hiding complexity behind unnecessary abstractions."
  ]);

  return responseVariant([
    "The simplest way to reach me is through either of the two profiles below.",
    "For a direct conversation, Discord and Telegram are the two contact links available here.",
    "The contact options are listed below. Both open the corresponding public profile."
  ]);
});

const expandedAnswer = computed(() => {
  if (selectedQuestion.value === "overview") return responseVariant([
    "The work moves between product thinking and engineering: systems that are understandable underneath, interfaces that feel deliberate on the surface, and decisions that hold up as the product grows.",
    "I care about the whole lifecycle: the architecture should stay understandable, the UI should feel intentional, and the product should remain maintainable as it grows."
  ]);
  if (selectedQuestion.value === "approach") return responseVariant([
    "I prefer explicit boundaries, readable code and measured complexity over abstractions that hide the system. The implementation should be easy to inspect, adapt and operate—not just impressive in a screenshot.",
    "The goal is not to add layers for their own sake. Each abstraction should reduce complexity, and each visual effect should support the experience rather than obscure it."
  ]);
  return "";
});

const languages = computed<StackItem[]>(() => context.languageCards.map((item) => ({
  name: item.name, logo: item.logo, lines: item.lines, group: "LANGUAGE", repositories: 0
})).sort((left, right) => {
  const rank = (name: string) => name === "TypeScript" ? 0 : name === "Rust" ? 1 : name === "HTML" ? 2 : 3;
  return rank(left.name) - rank(right.name) || right.lines - left.lines;
}));
const frameworks = computed<StackItem[]>(() => context.frameworkCards
  .map((item) => ({
    name: item.name,
    logo: item.logo,
    lines: item.lines,
    group: "FRAMEWORK / RUNTIME",
    repositories: item.repositories
  }))
  .sort((left, right) => {
    const rank = (name: string) => name === "Next.js" || name === "Nextjs" ? 0 : 1;
    return rank(left.name) - rank(right.name) ||
      right.repositories - left.repositories ||
      right.lines - left.lines ||
      left.name.localeCompare(right.name);
  }));
const stackItems = computed<StackItem[]>(() => {
  if (selectedTopic.value === "languages") return languages.value;
  if (selectedTopic.value === "frameworks") return frameworks.value;
  if (selectedTopic.value === "graphics") return frameworks.value
    .filter((item) => ["WebGL", "Three.js"].includes(item.name))
    .map((item) => ({ ...item, group: "GRAPHICS / RENDERING" }));
  if (selectedTopic.value === "fullstack") return [...languages.value, ...frameworks.value].sort((a, b) => {
    const rank = (name: string) => {
      const normalized = name.toLowerCase();
      return normalized === "typescript" ? 0 : normalized === "next.js" || normalized === "nextjs" ? 1 : normalized === "rust" ? 2 : normalized === "html" ? 3 : 4;
    };
    return rank(a.name) - rank(b.name) ||
      b.repositories - a.repositories ||
      b.lines - a.lines;
  });
  return [];
});
const visibleStackItems = computed(() => stackExpanded.value ? stackItems.value : stackItems.value.slice(0, 5));
const canExpandStack = computed(() => stackItems.value.length > 5);
const metrics = computed(() => [
  { label: "Lines of code", value: context.portfolioTotals.lines, note: "GitHub + LunarX" },
  { label: "Files", value: context.portfolioTotals.files, note: "GitHub + LunarX" },
  { label: "Characters", value: context.portfolioTotals.characters, note: "GitHub + LunarX" },
  { label: "Words", value: context.portfolioTotals.words, note: "GitHub + LunarX" }
]);

function beginTyping() {
  if (typingFrame) window.cancelAnimationFrame(typingFrame);
  typingFrame = 0;
  const source = answer.value;

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !source.length) {
    typedAnswer.value = source;
    isTyping.value = false;
    thinking.value = false;
    thoughtText.value = "READY";
    return;
  }

  isTyping.value = true;
  thoughtText.value = "WRITING RESPONSE";
  const start = performance.now();
  const duration = Math.min(4200, Math.max(900, source.length * 17));

  const write = (now: number) => {
    const progress = Math.min(1, (now - start) / duration);
    const characterCount = Math.min(source.length, Math.ceil(source.length * progress));
    typedAnswer.value = source.slice(0, characterCount);

    if (progress < 1) {
      typingFrame = window.requestAnimationFrame(write);
      return;
    }

    typedAnswer.value = source;
    typingFrame = 0;
    isTyping.value = false;
    thinking.value = false;
    thoughtText.value = "READY";
  };

  typingFrame = window.requestAnimationFrame(write);
}

function beginThinking() {
  if (thinkingTimer) window.clearTimeout(thinkingTimer);
  if (thoughtInterval) window.clearInterval(thoughtInterval);
  if (typingFrame) window.cancelAnimationFrame(typingFrame);
  thinkingTimer = 0;
  thoughtInterval = 0;
  typingFrame = 0;
  isTyping.value = false;
  typedAnswer.value = "";

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    thinking.value = false;
    thoughtText.value = "READY";
    return;
  }

  thinking.value = true;
  let previous = "";
  const updateThought = () => {
    const choices = thoughtMessages.filter((message) => message !== previous);
    const next = choices[Math.floor(Math.random() * choices.length)] ?? "FORMING A RESPONSE";
    thoughtText.value = next;
    previous = next;
  };

  updateThought();
  thoughtInterval = window.setInterval(updateThought, 430);
  const duration = 1000 + Math.floor(Math.random() * 4001);
  thinkingTimer = window.setTimeout(() => {
    if (thoughtInterval) window.clearInterval(thoughtInterval);
    thoughtInterval = 0;
    thinkingTimer = 0;
    beginTyping();
  }, duration);
}

function answerQuestion(id: string) {
  responseRevision.value += 1;
  selectedQuestion.value = id;
  selectedTopic.value = null;
  expanded.value = false;
  stackExpanded.value = false;
  beginThinking();
}

function chooseTopic(topic: Topic) {
  responseRevision.value += 1;
  selectedTopic.value = topic;
  stackExpanded.value = false;
  expanded.value = false;
  beginThinking();
}

onBeforeUnmount(() => {
  if (thinkingTimer) window.clearTimeout(thinkingTimer);
  if (thoughtInterval) window.clearInterval(thoughtInterval);
  if (typingFrame) window.cancelAnimationFrame(typingFrame);
});
</script>

<template>
  <section class="evidence-demo glass-panel" aria-label="Portfolio assistant">
    <div class="evidence-demo-copy">
      <span class="eyebrow-label"><i></i> VIREON / ASSISTANT</span>
      <h3>Ask about<br /><em>the work.</em></h3>
      
      <div class="evidence-question-list" role="group" aria-label="Questions">
        <button
          v-for="item in questions"
          :key="item.id"
          type="button"
          class="evidence-question"
          :class="{ 'is-selected': selectedQuestion === item.id, 'is-contact': 'featured' in item && item.featured }"
          :aria-pressed="selectedQuestion === item.id"
          @click="answerQuestion(item.id)"
        >
          <span>{{ item.label }}</span>
          <span v-if="'featured' in item && item.featured" class="evidence-question-tag">DIRECT</span>
          <span v-else class="evidence-question-arrow" aria-hidden="true">↗</span>
        </button>
      </div>
    </div>

    <div class="evidence-console">
      <div class="evidence-console-head">
        <span class="assistant-console-brand"><i class="live-dot"></i> VIREON ASSISTANT
          <ThinkingOrb v-if="thinking" label="Composing response" state="composing" :size="32" />
        </span>
        <span>{{ status }}</span>
      </div>
      <div class="assistant-thread">
        <div class="evidence-question-bubble">{{ currentPrompt }}</div>
        <article class="assistant-response" :aria-busy="thinking" aria-live="polite">
          <div class="assistant-response-byline">
            <img class="assistant-avatar" src="/brands/vireon-mark.svg" width="28" height="28" alt="" aria-hidden="true" />
            <span><strong>Vireon</strong><small>ASSISTANT</small></span>
          </div>
          <div v-if="thinking && !isTyping" class="assistant-thinking-state" role="status" aria-live="polite">
            <span>{{ thoughtText }}</span>
          </div>
          <template v-else>
            <p class="assistant-answer" :class="{ 'is-writing': isTyping }" :aria-label="isTyping ? answer : undefined">{{ isTyping ? typedAnswer : answer }}</p>
            <div v-if="expanded && expandedAnswer && !selectedTopic" class="assistant-expanded">{{ expandedAnswer }}</div>
            <button v-if="expandedAnswer && !selectedTopic && !['metrics', 'contact', 'stack'].includes(selectedQuestion)" class="assistant-more" type="button" @click="expanded = !expanded">
              {{ expanded ? "Show less" : "Read more" }} <span aria-hidden="true">{{ expanded ? "−" : "+" }}</span>
            </button>
  
            <div v-if="selectedQuestion === 'stack' && !selectedTopic" class="assistant-followups" aria-label="Stack breakdown">
              <button v-for="topic in topics" :key="topic.id" type="button" class="assistant-followup" @click="chooseTopic(topic.id)">
                {{ topic.label }} <span aria-hidden="true">↗</span>
              </button>
            </div>
  
            <div v-if="selectedQuestion === 'stack' && selectedTopic" class="assistant-stack">
              <div class="assistant-stack-heading">
                <strong>{{ topics.find((topic) => topic.id === selectedTopic)?.label }}</strong>
                <span>GITHUB + LUNARX</span>
              </div>
              <div class="assistant-stack-list">
                <div v-for="item in visibleStackItems" :key="item.group + item.name" class="assistant-stack-row">
                  <span class="assistant-stack-name">
                    <strong>{{ item.name }}</strong>
                    <small>{{ item.group }}</small>
                  </span>
                  <span class="assistant-stack-counts">
                    <span v-if="item.group !== 'LANGUAGE'" class="assistant-stack-count">
                      <AnimatedNumber :value="item.repositories" />
                      <small>GITHUB REPOS</small>
                    </span>
                    <span v-if="item.lines > 0" class="assistant-stack-count">
                      <AnimatedNumber :value="item.lines" />
                      <small>{{ item.group === "LANGUAGE" ? "GITHUB + LUNARX LINES" : "LUNARX LINES" }}</small>
                    </span>
                    <img
                      v-if="item.logo"
                      class="assistant-stack-icon"
                      :src="'/brands/tech-' + item.logo + '.svg'"
                      alt=""
                      aria-hidden="true"
                      width="24"
                      height="24"
                      loading="lazy"
                      decoding="async"
                    />
                  </span>
                </div>
              </div>
              <button v-if="canExpandStack" class="assistant-more" type="button" @click="stackExpanded = !stackExpanded">
                {{ stackExpanded ? "Show less" : "Show all " + stackItems.length }} <span aria-hidden="true">{{ stackExpanded ? "−" : "+" }}</span>
              </button>
              <button class="assistant-back" type="button" @click="selectedTopic = null; stackExpanded = false">← All stack layers</button>
            </div>
  
            <div v-if="selectedQuestion === 'metrics'" class="assistant-metrics">
              <div v-for="metric in metrics" :key="metric.label" class="assistant-metric">
                <span>{{ metric.label }}</span>
                <strong><AnimatedNumber :value="metric.value" /></strong>
                <small>{{ metric.note }}</small>
              </div>
            </div>
  
            <div v-if="selectedQuestion === 'contact'" class="assistant-contact">
              <a href="https://discord.com/users/1419744000977403994" target="_blank" rel="noopener noreferrer" class="assistant-contact-link">
                <img src="/brands/discord.svg" width="25" height="25" alt="" />
                <span><strong>Discord</strong><small>Open profile</small></span>
                <span aria-hidden="true">↗</span>
              </a>
              <a href="https://t.me/Imperialism12" target="_blank" rel="noopener noreferrer" class="assistant-contact-link">
                <img src="/brands/telegram.svg" width="25" height="25" alt="" />
                <span><strong>Telegram</strong><small>Open profile</small></span>
                <span aria-hidden="true">↗</span>
              </a>
            </div>
          </template>
        </article>
      </div>
      
    </div>
  </section>
</template>
