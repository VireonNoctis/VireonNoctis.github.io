<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from "vue";
import AnimatedNumber from "../AnimatedNumber.vue";
import type { PortfolioPageContext } from "../../types/PortfolioPageContext";

type Topic = "languages" | "frameworks" | "graphics" | "fullstack";
type StackItem = { name: string; lines: number; group: string; repositories: number };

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
const thoughtText = ref("READY");
let thinkingTimer = 0;
let thoughtInterval = 0;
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
  if (selectedQuestion.value === "overview") return "Independent software products, developer tools, privacy-focused utilities and interactive experiences. The focus is on complete systems: how they are structured, how their parts connect, and how the finished experience feels to use.";
  if (selectedQuestion.value === "stack") {
    if (!selectedTopic.value) return "The primary stack is TypeScript, Next.js and Rust. TypeScript drives the application layer, Next.js shapes the web experience, and Rust supports performance-focused systems. Choose a layer to explore the wider stack.";
    if (selectedTopic.value === "languages") return "TypeScript and Rust are the primary languages, with HTML supporting the document and interface layer.";
    if (selectedTopic.value === "frameworks") return "Next.js is the primary web framework, supported by the rendering and application tools used across the portfolio.";
    if (selectedTopic.value === "graphics") return "WebGL and Three.js handle real-time rendering and the particle-based visual experience.";
    return "The core stack is TypeScript, Next.js and Rust, supported by HTML, Vue and the rendering tools used across the portfolio.";
  }
  if (selectedQuestion.value === "metrics") return "The portfolio totals bring together the code, files, characters and words tracked across the projects.";
  if (selectedQuestion.value === "approach") return "Start with the problem and its constraints. Map the domain, architecture and data flow, choose the smallest stack that fits, then build a reliable core before refining the interface. Performance, accessibility and maintainability belong in the design from the beginning.";
  return "The simplest way to reach me is through either of these two profiles.";
});

const expandedAnswer = computed(() => {
  if (selectedQuestion.value === "overview") return "The work moves between product thinking and engineering: systems that are understandable underneath, interfaces that feel deliberate on the surface, and decisions that hold up as the product grows.";
  if (selectedQuestion.value === "approach") return "I prefer explicit boundaries, readable code and measured complexity over abstractions that hide the system. The implementation should be easy to inspect, adapt and operate—not just impressive in a screenshot.";
  return "";
});

const languages = computed<StackItem[]>(() => context.languageCards.map((item) => ({
  name: item.name, lines: item.lines, group: "LANGUAGE", repositories: 0
})).sort((left, right) => {
  const rank = (name: string) => name === "TypeScript" ? 0 : name === "Rust" ? 1 : name === "HTML" ? 2 : 3;
  return rank(left.name) - rank(right.name) || right.lines - left.lines;
}));
const frameworks = computed<StackItem[]>(() => context.frameworkCards
  .map((item) => ({
    name: item.name,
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
  if (selectedTopic.value === "graphics") return frameworks.value.filter((item) => ["WebGL", "Three.js"].includes(item.name));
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
  { label: "Lines of code", value: context.portfolioTotals.lines, note: "combined total" },
  { label: "Files", value: context.portfolioTotals.files, note: "combined total" },
  { label: "Characters", value: context.portfolioTotals.characters, note: "tracked total" },
  { label: "Words", value: context.portfolioTotals.words, note: "tracked total" }
]);

function beginThinking() {
  if (thinkingTimer) window.clearTimeout(thinkingTimer);
  if (thoughtInterval) window.clearInterval(thoughtInterval);
  thinkingTimer = 0;
  thoughtInterval = 0;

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
  thoughtInterval = window.setInterval(updateThought, 340);
  const duration = 1600 + Math.floor(Math.random() * 501);
  thinkingTimer = window.setTimeout(() => {
    if (thoughtInterval) window.clearInterval(thoughtInterval);
    thoughtInterval = 0;
    thinkingTimer = 0;
    thinking.value = false;
    thoughtText.value = "READY";
  }, duration);
}

function answerQuestion(id: string) {
  selectedQuestion.value = id;
  selectedTopic.value = null;
  expanded.value = false;
  stackExpanded.value = false;
  beginThinking();
}

function chooseTopic(topic: Topic) {
  selectedTopic.value = topic;
  stackExpanded.value = false;
  expanded.value = false;
  beginThinking();
}

onBeforeUnmount(() => {
  if (thinkingTimer) window.clearTimeout(thinkingTimer);
  if (thoughtInterval) window.clearInterval(thoughtInterval);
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
        <span><i class="live-dot"></i> VIREON ASSISTANT</span>
        <span>{{ status }}</span>
      </div>
      <div class="assistant-thread">
        <div class="evidence-question-bubble">{{ currentPrompt }}</div>
        <article class="assistant-response" :aria-busy="thinking" aria-live="polite">
          <div class="assistant-response-byline">
            <img class="assistant-avatar" src="/brands/vireon-mark.svg" width="28" height="28" alt="" aria-hidden="true" />
            <span><strong>Vireon</strong><small>ASSISTANT</small></span>
            <span v-if="thinking" class="assistant-thinking" aria-label="Composing response"><i></i><i></i><i></i></span>
          </div>
          <div v-if="thinking" class="assistant-thinking-state" role="status" aria-live="polite">
            <span>{{ thoughtText }}</span>
            <span class="assistant-thinking-progress"><i></i><i></i><i></i></span>
          </div>
          <template v-else>
            <p class="assistant-answer">{{ answer }}</p>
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
                <span>{{ selectedTopic === "frameworks" || selectedTopic === "graphics" ? "GITHUB + LUNARX" : stackItems.length + " ITEMS" }}</span>
              </div>
              <div class="assistant-stack-list">
                <div v-for="item in visibleStackItems" :key="item.group + item.name" class="assistant-stack-row">
                  <span class="assistant-stack-name">
                    <strong>{{ item.name }}</strong>
                    <small>{{ item.group }}</small>
                  </span>
                  <span class="assistant-stack-counts">
                    <span v-if="item.group === 'FRAMEWORK / RUNTIME'" class="assistant-stack-count">
                      <AnimatedNumber :value="item.repositories" immediate />
                      <small>GITHUB REPOS</small>
                    </span>
                    <span v-if="item.lines > 0" class="assistant-stack-count">
                      <AnimatedNumber :value="item.lines" immediate />
                      <small>{{ item.group === "FRAMEWORK / RUNTIME" ? "LUNARX LINES" : "LINES" }}</small>
                    </span>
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
                <strong v-if="context.codeStatsStatus === 'ready'"><AnimatedNumber :value="metric.value" immediate /></strong>
                <strong v-else>—</strong>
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
