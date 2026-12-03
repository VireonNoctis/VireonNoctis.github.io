<script setup lang="ts">
import { computed, ref } from "vue";
import AnimatedNumber from "../AnimatedNumber.vue";
import type { PortfolioPageContext } from "../../types/PortfolioPageContext";

type Message = {
  id: number;
  role: "user" | "assistant";
  content: string;
  links?: { label: string; href: string }[];
};

const props = defineProps<{ context: PortfolioPageContext }>();
const context = props.context;
const questions = [
  { id: "identity", question: "Who is Vireon?", answer: "A multidisciplinary builder working across business, software and property." },
  { id: "work", question: "What do you build?", answer: "Independent products, developer tools and connected experiences—from architecture through interaction." },
  { id: "approach", question: "How do you approach engineering?", answer: "Understand the problem, map the system, keep boundaries clear and refine for performance, accessibility and reliability." },
  { id: "stack", question: "What is your stack?", answer: "TypeScript, Rust, Python, Vue, React, Three.js and WebGL, alongside the tools each system needs." },
  { id: "stats", question: "How much have you built?", answer: "The open-source totals are shown below." },
  { id: "fields", question: "What areas do you work in?", answer: "Business, software and property, with an emphasis on building useful systems and products." },
  { id: "principles", question: "What guides your work?", answer: "Clarity, maintainability, performance, accessibility and deliberate interface design." }
];

const numberFormat = new Intl.NumberFormat("en-US");
const draft = ref("");
const messages = ref<Message[]>([
  { id: 1, role: "assistant", content: "Ask about the work, approach, stack or open-source totals." }
]);
let nextMessageId = 2;

const metrics = computed(() => [
  { label: "Lines", value: context.portfolioTotals.lines },
  { label: "Files", value: context.portfolioTotals.files },
  { label: "Repositories", value: context.portfolioTotals.repositories },
  { label: "Characters", value: context.portfolioTotals.characters },
  { label: "Words", value: context.portfolioTotals.words },
  { label: "Stars", value: context.portfolioTotals.stars },
  { label: "Forks", value: context.portfolioTotals.forks },
  { label: "Commits", value: context.portfolioTotals.commits }
]);

function answerFor(prompt: string): Pick<Message, "content" | "links"> {
  const query = prompt.toLowerCase();
  if (/\b(who|about you|yourself|vireon)\b/.test(query)) {
    return { content: "Vireon is a multidisciplinary builder working across business, software and property." };
  }
  if (/\b(contact|reach|discord|telegram)\b/.test(query)) {
    return {
      content: "Reach Vireon through either public profile.",
      links: [
        { label: "Discord", href: "https://discord.com/users/1419744000977403994" },
        { label: "Telegram", href: "https://t.me/Imperialism12" }
      ]
    };
  }
  if (/\b(stack|language|typescript|rust|python|vue|react|webgl|three\.?js)\b/.test(query)) {
    const languages = (context.languageCards ?? []).slice(0, 7)
      .map((item: { name: string; lines: number }) => item.name + " · " + numberFormat.format(item.lines))
      .join(", ");
    const frameworks = (context.frameworkCards ?? []).slice(0, 5)
      .map((item: { name: string }) => item.name)
      .join(", ");
    return { content: "Languages: " + (languages || "Loading") + ". Frameworks and rendering: " + (frameworks || "Loading") + "." };
  }
  if (/\b(stat|line|file|repository|repositories|github|metric|built how much)\b/.test(query)) {
    const totals = context.portfolioTotals;
    return {
      content: "The combined footprint is " + numberFormat.format(totals.lines) + " lines across " +
        numberFormat.format(totals.files) + " files and " + numberFormat.format(totals.repositories) +
        " repositories, with " + numberFormat.format(totals.commits) + " commits."
    };
  }
  if (/\b(music|listen|last\.?fm|scrobble|artist)\b/.test(query)) {
    const scrobbles = context.live.scrobbles;
    return {
      content: scrobbles === undefined ? "Listening activity is loading."
        : numberFormat.format(scrobbles) + " scrobbles across " +
          numberFormat.format(context.live.lastFmArtists ?? 0) + " artists. The listening history is below."
    };
  }
  if (/\b(anime|manga|ani.?list|favourit|favorite|novel)\b/.test(query)) {
    return {
      content: numberFormat.format(context.live.anime ?? 0) + " anime entries, " +
        numberFormat.format(context.live.manga ?? 0) + " manga entries, plus curated favourites."
    };
  }
  if (/\b(business|property|real estate)\b/.test(query)) {
    return { content: "The work spans business, software and property development." };
  }
  if (/\b(approach|design|architecture|performance|accessibility|reliability)\b/.test(query)) {
    return {
      content: "Start with the problem and its constraints. Map the architecture and data flow, choose clear boundaries, build the reliable core, then refine performance, accessibility and interaction."
    };
  }
  if (/\b(project|product|work|build|system)\b/.test(query)) {
    const projects = Array.isArray(context.projects)
      ? context.projects.slice(0, 6).map((project: { name: string }) => project.name).join(", ")
      : "";
    return {
      content: "The work spans independent products and developer tools. " +
        (projects ? "Current projects include " + projects + "." : "The project index is available in the selected work section.")
    };
  }
  return {
    content: "I can answer questions about Vireon, projects, engineering approach, the stack, open-source totals, listening history and contact. Try one of the questions beside this chat."
  };
}

function sendMessage() {
  const content = draft.value.trim();
  if (!content) return;
  messages.value.push({ id: nextMessageId++, role: "user", content });
  const reply = answerFor(content);
  messages.value.push({ id: nextMessageId++, role: "assistant", ...reply });
  if (messages.value.length > 30) messages.value.splice(0, messages.value.length - 30);
  draft.value = "";
}
</script>

<template>
  <section class="evidence-demo" aria-label="Ask Vireon">
    <div class="assistant-heading">
      <span class="assistant-section-label">VIREON / ABOUT</span>
      <h2>Ask about me.</h2>
    </div>

    <div class="assistant-layout">
      <aside class="assistant-question-index" aria-label="Common questions">
        <span class="assistant-section-label">QUESTIONS</span>
        <details v-for="item in questions" :key="item.id" class="assistant-question">
          <summary>{{ item.question }}</summary>
          <p>{{ item.answer }}</p>
        </details>
      </aside>

      <div class="assistant-console">
        <div class="assistant-console-head">
          <span>VIREON</span>
          <span>{{ messages.length }} MESSAGES</span>
        </div>
        <div class="assistant-thread" aria-live="polite">
          <article
            v-for="message in messages"
            :key="message.id"
            class="assistant-message"
            :class="'is-' + message.role"
          >
            <p>{{ message.content }}</p>
            <div v-if="message.links?.length" class="assistant-message-links">
              <a
                v-for="link in message.links"
                :key="link.href"
                :href="link.href"
                target="_blank"
                rel="noopener noreferrer"
              >{{ link.label }} <span aria-hidden="true">↗</span></a>
            </div>
          </article>
        </div>
        <form class="assistant-composer" @submit.prevent="sendMessage">
          <input v-model="draft" type="text" maxlength="240" placeholder="Ask a question…" aria-label="Ask Vireon a question" />
          <button type="submit" :disabled="!draft.trim()" aria-label="Send question">↗</button>
        </form>
      </div>
    </div>

    <section class="assistant-stats" aria-label="Open-source totals">
      <div class="assistant-stats-heading">
        <span class="assistant-section-label">OPEN SOURCE</span>
      </div>
      <div class="assistant-stat-grid">
        <article v-for="metric in metrics" :key="metric.label" class="assistant-stat">
          <span>{{ metric.label }}</span>
          <strong v-if="context.codeStatsStatus === 'ready'"><AnimatedNumber :value="metric.value" immediate /></strong>
          <strong v-else>—</strong>
        </article>
      </div>
      <div class="assistant-data-heading"><span class="assistant-section-label">LANGUAGES</span></div>
      <div class="assistant-language-grid">
        <article v-for="language in context.languageCards" :key="language.name" class="assistant-language" :style="{ '--language-accent': language.color }">
          <span class="assistant-language-brand">
            <img v-if="language.logo" :src="'/brands/tech-' + language.logo + '.svg'" alt="" loading="lazy" />
          </span>
          <span class="assistant-language-name">{{ language.name }}</span>
          <strong><AnimatedNumber :value="language.lines" immediate /></strong>
          <small>{{ language.files.toLocaleString() }} FILES</small>
        </article>
      </div>
      <div class="assistant-data-heading"><span class="assistant-section-label">FRAMEWORKS / RENDERING</span></div>
      <div class="assistant-framework-grid">
        <article v-for="framework in context.frameworkCards" :key="framework.name" class="assistant-framework">
          <span>{{ framework.name }}</span>
          <strong><AnimatedNumber :value="framework.lines" immediate /></strong>
          <small>{{ framework.repositories }} REPOSITORIES</small>
        </article>
      </div>
    </section>
  </section>
</template>