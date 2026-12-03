<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from "vue";
import AnimatedNumber from "../AnimatedNumber.vue";
import type { PortfolioPageContext } from "../../types/PortfolioPageContext";

type Topic = "languages" | "frameworks" | "graphics" | "fullstack";
type StackItem = { name: string; lines: number; group: string; estimated: boolean };

const props = defineProps<{ context: PortfolioPageContext }>();
const context = props.context;
const questions = [
  { id: "overview", label: "What are you building?", prompt: "What are you building?" },
  { id: "stack", label: "What is my language stack?", prompt: "What is my language stack?" },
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
let thinkingTimer = 0;

const currentQuestion = computed(() => questions.find((item) => item.id === selectedQuestion.value) ?? questions[0]);
const currentPrompt = computed(() => {
  if (!selectedTopic.value) return currentQuestion.value.prompt;
  return topics.find((topic) => topic.id === selectedTopic.value)?.label + " — show me the breakdown.";
});
const status = computed(() => thinking.value ? "FORMING A RESPONSE" : "READY");

const answer = computed(() => {
  if (selectedQuestion.value === "overview") return "Independent software products, developer tools, privacy-focused utilities and interactive experiences. The focus is on complete systems: how they are structured, how their parts connect, and how the finished experience feels to use.";
  if (selectedQuestion.value === "stack") {
    if (!selectedTopic.value) return "The stack spans application languages, web frameworks and lower-level rendering tools. Choose a layer to explore the project line counts and see how the pieces fit together.";
    if (selectedTopic.value === "languages") return "The language layer covers application logic, services and tooling. These figures combine the repository scan with the supplied LunarX project breakdown.";
    if (selectedTopic.value === "frameworks") return "Framework and runtime figures show where the major application layers are used. Repository counts are kept separate from project line totals.";
    if (selectedTopic.value === "graphics") return "The graphics layer is built around direct rendering and 3D application work. WebGL and Three.js are shown as separate parts of that stack.";
    return "The full view combines application languages with frameworks and rendering technologies, ordered by their reported project line totals.";
  }
  if (selectedQuestion.value === "metrics") return "The overall footprint combines the GitHub repository snapshot with the LunarX project figures. Character and word totals include approximate LunarX estimates; the line and file totals are shown together.";
  if (selectedQuestion.value === "approach") return "Start with the problem and its constraints. Map the domain, architecture and data flow, choose the smallest stack that fits, then build a reliable core before refining the interface. Performance, accessibility and maintainability belong in the design from the beginning.";
  return "The simplest way to reach me is through either of these two profiles.";
});

const expandedAnswer = computed(() => {
  if (selectedQuestion.value === "overview") return "The work moves between product thinking and engineering: systems that are understandable underneath, interfaces that feel deliberate on the surface, and decisions that hold up as the product grows.";
  if (selectedQuestion.value === "approach") return "I prefer explicit boundaries, readable code and measured complexity over abstractions that hide the system. The implementation should be easy to inspect, adapt and operate—not just impressive in a screenshot.";
  return "";
});

const languages = computed<StackItem[]>(() => context.languageCards.map((item) => ({
  name: item.name, lines: item.lines, group: "LANGUAGE", estimated: item.estimated
})));
const frameworks = computed<StackItem[]>(() => context.frameworkCards.filter((item) => item.lines > 0).map((item) => ({
  name: item.name, lines: item.lines, group: "FRAMEWORK / RUNTIME", estimated: item.estimated
})));
const stackItems = computed<StackItem[]>(() => {
  if (selectedTopic.value === "languages") return languages.value;
  if (selectedTopic.value === "frameworks") return frameworks.value;
  if (selectedTopic.value === "graphics") return frameworks.value.filter((item) => ["WebGL", "Three.js"].includes(item.name));
  if (selectedTopic.value === "fullstack") return [...languages.value, ...frameworks.value].sort((a, b) => b.lines - a.lines);
  return [];
});
const visibleStackItems = computed(() => stackExpanded.value ? stackItems.value : stackItems.value.slice(0, 5));
const canExpandStack = computed(() => stackItems.value.length > 5);
const metrics = computed(() => [
  { label: "Lines of code", value: context.portfolioTotals.lines, note: "combined total" },
  { label: "Files", value: context.portfolioTotals.files, note: "combined total" },
  { label: "Characters", value: context.portfolioTotals.characters, note: "approximate" },
  { label: "Words", value: context.portfolioTotals.words, note: "approximate" }
]);

function answerQuestion(id: string) {
  selectedQuestion.value = id;
  selectedTopic.value = null;
  expanded.value = false;
  stackExpanded.value = false;
  if (thinkingTimer) window.clearTimeout(thinkingTimer);
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    thinking.value = false;
    return;
  }
  thinking.value = true;
  thinkingTimer = window.setTimeout(() => { thinking.value = false; }, 260);
}

function chooseTopic(topic: Topic) {
  selectedTopic.value = topic;
  stackExpanded.value = false;
  expanded.value = false;
  if (thinkingTimer) window.clearTimeout(thinkingTimer);
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    thinking.value = false;
    return;
  }
  thinking.value = true;
  thinkingTimer = window.setTimeout(() => { thinking.value = false; }, 220);
}

onBeforeUnmount(() => {
  if (thinkingTimer) window.clearTimeout(thinkingTimer);
});
</script>

<template>
  <section class="evidence-demo glass-panel" aria-label="Portfolio assistant">
    <div class="evidence-demo-copy">
      <span class="eyebrow-label"><i></i> VIREON / ASSISTANT</span>
      <h3>Ask about<br /><em>the work.</em></h3>
      <p>Choose a question and explore the answer. Follow a topic deeper or return to the beginning.</p>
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
            <span class="assistant-avatar">V</span>
            <span><strong>Vireon</strong><small>ASSISTANT</small></span>
            <span v-if="thinking" class="assistant-thinking" aria-label="Composing response"><i></i><i></i><i></i></span>
          </div>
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
              <span>{{ stackItems.length }} ITEMS</span>
            </div>
            <div class="assistant-stack-list">
              <div v-for="item in visibleStackItems" :key="item.group + item.name" class="assistant-stack-row">
                <span class="assistant-stack-name">
                  <strong>{{ item.name }}</strong>
                  <small>{{ item.group }}<template v-if="item.estimated"> · INCLUDES PROJECT ESTIMATE</template></small>
                </span>
                <span class="assistant-stack-count"><AnimatedNumber :value="item.lines" immediate /><small>LINES</small></span>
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
        </article>
      </div>
      <div class="assistant-composer" aria-hidden="true"><span>Ask another question</span><span>↗</span></div>
    </div>
  </section>
</template>
