import { computed, ref, watch } from "vue";
import { usePortfolioData } from "./usePortfolioData";
import type { AniListFavoriteCategory, GenreItem } from "../types";

export function usePortfolioPage() {
  const { repos, codeStats, codeStatsStatus, githubStatus, live, spotify, lastFmAlbum } = usePortfolioData();
  
  interface WebnovelCard {
    id: string;
    title: string;
    image: string;
    source: string;
    href: string;
  }
  const webnovels: WebnovelCard[] = [
    { id: "orv", title: "Omniscient Reader's Viewpoint", image: "https://cdn.novelupdates.com/images/2020/12/Omniscient-Readers-Viewpoint.png", source: "NOVEL UPDATES", href: "https://www.novelupdates.com/series/omniscient-readers-viewpoint/" },
    { id: "reverend", title: "Reverend Insanity", image: "https://cdn.novelupdates.com/images/2025/06/Reverend-Insanity.jpg", source: "NOVEL UPDATES", href: "https://www.novelupdates.com/series/reverend-insanity/" },
    { id: "lotm", title: "Lord of the Mysteries", image: "https://cdn.novelupdates.com/images/2018/11/Lord-of-the-Mysteries.jpeg", source: "NOVEL UPDATES", href: "https://www.novelupdates.com/series/lord-of-the-mysteries/" },
    { id: "reincarnator", title: "Reincarnator", image: "https://cdn.novelupdates.com/images/2016/10/xxlarge-2.jpg", source: "NOVEL UPDATES", href: "https://www.novelupdates.com/series/reincarnator/" },
    { id: "shadow-slave", title: "Shadow Slave", image: "https://book-pic.webnovel.com/bookcover/22196546206090805?imageMogr2/thumbnail/600x&imageId=1705256017438", source: "WEBNOVEL · OFFICIAL", href: "https://www.webnovel.com/book/22196546206090805" },
    { id: "rezero", title: "Re:Zero − Starting Life in Another World", image: "https://image1.gamme.com.tw/news2/2016/00/73/qJeXoZ2claGeqqg.jpg", source: "NOVEL UPDATES", href: "https://www.novelupdates.com/series/rezero-kara-hajimeru-isekai-seikatsu-wn/" },
    { id: "jian-ke", title: "The Outcast (Jian Ke)", image: "https://cdn.wuxiaworld.eu/original/outcast.jpg", source: "NOVEL UPDATES", href: "https://www.novelupdates.com/series/the-outcast/" },
    { id: "ever-night", title: "Nightfall (Ever Night)", image: "https://k.sinaimg.cn/n/sinacn12/714/w640h874/20180522/b51c-hawmaua6767113.jpg/w700d1q75cms.jpg", source: "NOVEL UPDATES", href: "https://www.novelupdates.com/series/nightfall/" },
    { id: "worm", title: "Worm", image: "https://i.gr-assets.com/images/S/compressed.photo.goodreads.com/books/1519662877i/18713259._UY630_SR1200%2C630_.jpg", source: "AUTHOR SITE", href: "https://parahumans.wordpress.com/" },
    { id: "death-sutra", title: "Death Sutra", image: "https://cdn.novelupdates.com/images/2017/01/t7_487824.jpg", source: "NOVEL UPDATES", href: "https://www.novelupdates.com/series/death-sutra/" },
    { id: "battle-through-heavens", title: "Battle Through the Heavens", image: "https://ccstatic-1252317822.file.myqcloud.com/audio/coverimg/8101/0d1a2d2fb83d67811731b49d0896ab30-n4cphpsi7ul.jpg", source: "NOVEL UPDATES", href: "https://www.novelupdates.com/series/battle-through-the-heavens/" },
    { id: "practical-guide-to-evil", title: "A Practical Guide to Evil", image: "https://fanfiaddict.com/wp-content/uploads/2022/10/APGTE.jpg", source: "AUTHOR SITE", href: "https://practicalguidetoevil.wordpress.com/" },
    { id: "mother-of-learning", title: "Mother of Learning", image: "https://images.squarespace-cdn.com/content/v1/645598259f30912ce12dd0d4/49eb818c-ac32-48a9-b613-6e681bdae359/mother%2Bof%2Blearning.png", source: "ROYAL ROAD", href: "https://www.royalroad.com/fiction/21220/mother-of-learning" },
    { id: "joy-of-life", title: "Joy of Life", image: "https://bkimg.cdn.bcebos.com/pic/aa64034f78f0f736afc34385ae0da419ebc4b645b5a5", source: "NOVEL UPDATES", href: "https://www.novelupdates.com/series/joy-of-life/" },
    { id: "renegade-immortal", title: "Renegade Immortal", image: "https://static.wikia.nocookie.net/xian-ni/images/8/88/Raws_1.jpg/revision/latest?cb=20180815140126", source: "NOVEL UPDATES", href: "https://www.novelupdates.com/series/renegade-immortal/" }
  ];
  type FavoriteCollectionCategory = AniListFavoriteCategory | "webnovels";
  const selectedFavoriteCategory = ref<FavoriteCollectionCategory>("anime");
  const favoriteCategories: { key: FavoriteCollectionCategory; label: string }[] = [
    { key: "anime", label: "ANIME" },
    { key: "manga", label: "MANGA" },
    { key: "characters", label: "CHARACTERS" },
    { key: "staff", label: "STAFF" },
    { key: "studios", label: "STUDIOS" },
    { key: "webnovels", label: "WEBNOVELS" }
  ];
  const favoriteItems = computed(() => selectedFavoriteCategory.value === "webnovels"
    ? webnovels.map((novel) => ({ id: novel.id, title: novel.title, image: novel.image, url: novel.href }))
    : live.value.anilistFavorites?.[selectedFavoriteCategory.value] ?? []);
  const hasFavoriteCollection = computed(() =>
    webnovels.length > 0 || Object.values(live.value.anilistFavorites ?? {}).some((items) => items.length > 0)
  );
  const genreListElement = ref<HTMLElement | null>(null);
  const genreBarsVisible = ref(false);
  let genreObserver: IntersectionObserver | null = null;
  
  watch(genreListElement, (node) => {
    genreObserver?.disconnect();
    genreObserver = null;
    genreBarsVisible.value = false;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      genreBarsVisible.value = true;
      return;
    }
    genreObserver = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) {
        genreBarsVisible.value = true;
        genreObserver?.disconnect();
        genreObserver = null;
      }
    }, { threshold: 0.3, rootMargin: "0px 0px -8% 0px" });
    genreObserver.observe(node);
  }, { flush: "post" });
  
  const year = new Date().getFullYear();

  
  
  const projects = [
    {
      name: "Lunar X", index: "02", logo: "lunarx", mark: "", type: "PLATFORM / COMMUNITY",
      subtitle: "Anime, manga, profiles, and connected game systems.",
      description: "A live community platform spanning media, profiles, and interactive systems.",
      detail: "A media and community platform for anime, manga and connected game systems.",
      tags: ["RUST", "NEXT.JS", "REACT", "COMMUNITY"],
      url: "https://lunarx.to", role: "PLATFORM DEVELOPMENT"
    },
    {
      name: "Lemegeton", index: "03", logo: "lemegeton", mark: "", type: "MEDIA / COMMUNITY",
      subtitle: "One Discord bot. Many media worlds.",
      description: "A multi-guild media-discovery and community archive platform.",
      detail: "A Discord platform for media discovery and community tools.",
      tags: ["DISCORD", "MULTI-GUILD", "POSTGRESQL", "V3 MIGRATION"],
      card: "/brands/projects/lemegeton.svg",
      url: "https://github.com/Kyerstorm/Lemegeton/tree/lemegeton-v3", role: "CO-OWNER / MAJOR CONTRIBUTOR"
    },
    {
      name: "LOOP", index: "04", logo: "loop", mark: "LOOP", type: "SOCIAL PLATFORM",
      subtitle: "Create together. Discover everything.",
      description: "A collaborative social platform built around Circles, Loop Trees, and Co-Loop.",
      detail: "A collaborative platform built around Circles, Loop Trees and Co-Loop.",
      tags: ["NEXT.JS 15", "REACT 19", "TYPESCRIPT", "SUPABASE"],
      card: "/brands/projects/loop.svg",
      url: "https://loopapp.me", repositoryUrl: "https://github.com/VireonNoctis/loop-app",
      role: "PRODUCT / PLATFORM DEVELOPMENT"
    },
    {
      name: "PrivaCage", index: "05", logo: "privacage", mark: "", type: "PRIVACY / SYSTEMS",
      subtitle: "Understand what your device exposes.",
      description: "Local-first privacy auditing across Android and Windows.",
      detail: "Local-first privacy auditing for Android and Windows.",
      tags: ["ANDROID", "WINDOWS", "KOTLIN", "RUST"],
      card: "/brands/projects/privacage.svg",
      url: "https://github.com/VireonNoctis/PrivaCage", role: "PROJECT DEVELOPMENT"
    },
    {
      name: "Moonbyte", index: "04", logo: "moonbyte", mark: "MOONBYTE", type: "DISCORD GAME SYSTEM",
      subtitle: "A little world of games, right inside Discord.",
      description: "A Rust game runtime for quick games, puzzles, and multiplayer sessions.",
      detail: "A Rust-powered Discord game runtime for multiplayer sessions.",
      tags: ["RUST", "TOKIO", "SERENITY", "POSTGRESQL"],
      card: "/brands/projects/moonbyte.svg",
      url: "https://github.com/VireonNoctis/Moonbyte", role: "PROJECT DEVELOPMENT"
    },
    {
      name: "Driftglass", index: "06", logo: "driftglass", mark: "DRIFTGLASS", type: "PRIVACY / AUDITING",
      subtitle: "Every update leaves a trace.",
      description: "A privacy-first application update auditor with evidence-linked reports.",
      detail: "A privacy-first application update auditor with evidence-linked reports.",
      tags: ["C++20", "RUST", "SWIFT", "SQLITE"],
      card: "/brands/projects/driftglass.svg",
      url: "https://github.com/VireonNoctis/Driftglass", role: "EARLY PROTOTYPE"
    },
    {
      name: "SkillTether", index: "07", logo: "skilltether", mark: "SKILLTETHER", type: "DEVELOPER TOOLING",
      subtitle: "Translate the words. Preserve the intent.",
      description: "A local-first CLI for validating and localizing Agent Skills.",
      detail: "A local-first CLI for validating and localizing Agent Skills.",
      tags: ["PYTHON", "CLI", "LOCAL-FIRST", "AGENT SKILLS"],
      card: "/brands/projects/skilltether.svg",
      url: "https://github.com/VireonNoctis/SkillTether", role: "TOOLING DEVELOPMENT"
    },
    {
      name: "SwarmForge", index: "08", logo: "swarmforge", mark: "SWARMFORGE", type: "AGENT WORKFLOWS",
      subtitle: "Coordinate the work. Verify the result.",
      description: "A portable Agent Skill for coding-assistant orchestration.",
      detail: "A portable orchestration skill for coding assistants.",
      tags: ["AGENT SKILL", "PYTHON", "VALIDATION", "WORKFLOWS"],
      url: "https://github.com/VireonNoctis/SwarmForge", role: "OPEN-SOURCE DEVELOPER TOOLING"
    },
    {
      name: "Astra", index: "09", logo: "astra", mark: "ASTRA", type: "INTERACTIVE / SCIENCE",
      subtitle: "Explore the universe from one interactive map.",
      description: "A 3D astronomy explorer connected to public science archives.",
      detail: "A Three.js astronomy explorer connected to public science archives.",
      tags: ["REACT", "THREE.JS", "RUBY", "NASA / JPL DATA"],
      card: "/brands/projects/astra.svg",
      url: "https://github.com/VireonNoctis/Universe-Explorer", role: "INTERACTIVE APPLICATION"
    },
    {
      name: "Lunar Dungeons", index: "10", logo: "lunar-dungeons", mark: "LUNAR / DUNGEONS", type: "GAME / EXPLORATION",
      subtitle: "A pixel-style world with 800 standard chambers.",
      description: "A dungeon explorer with a Three.js world and Rust service layer.",
      detail: "An interactive dungeon explorer with a Three.js world and Rust service layer.",
      tags: ["RUST", "NEXT.JS", "THREE.JS", "AXUM"],
      url: "https://github.com/VireonNoctis/waste-hub/tree/main/lunar-dungeons", role: "FEATURE DEVELOPMENT"
    },
    {
      name: "Torrent Core", index: "11", logo: "torrent-core", mark: "TORRENT CORE", type: "EXPERIMENTAL / BACKEND",
      subtitle: "Keep long-running transfers out of the request cycle.",
      description: "An experimental server-side torrent management subsystem.",
      detail: "An experimental server-side torrent management subsystem.",
      tags: ["TYPESCRIPT", "NEXT.JS API", "NODE RUNTIME", "EXPERIMENTAL"],
      url: "https://github.com/VireonNoctis/Wasting-Time-on./tree/main/Torrent", role: "EXPERIMENTAL BACKEND"
    },
    {
      name: "ASCII Magic Art", index: "12", logo: "ascii-magic-art", mark: "ASCII MAGIC", type: "OPEN-SOURCE / CREATIVE TOOLING",
      subtitle: "Motion and structure, built from characters.",
      description: "A terminal-ready library of more than 730 animated ASCII pieces.",
      detail: "A terminal-ready library of animated ASCII scenes, diagrams and interface elements.",
      tags: ["NODE.JS", "CLI", "WEB COMPONENT", "734+ PIECES"],
      url: "https://github.com/VireonNoctis/ascii-magic-art", role: "OPEN-SOURCE PACKAGE"
    },
    {
      name: "AniList CSS", index: "13", logo: "anilist-css", mark: "ANILIST", type: "INTERFACE / THEMING",
      subtitle: "A multi-accent dark theme for AniList.",
      description: "A customizable profile skin with animated, translucent surfaces.",
      detail: "A customizable AniList profile theme with separate anime, manga and favourites palettes.",
      tags: ["CSS", "ANILIST", "MULTI-ACCENT", "THEME DESIGN"],
      url: "https://github.com/VireonNoctis/Anilist-Css", role: "INTERFACE DESIGN"
    },
    {
      name: "Lunar CSS", index: "14", logo: "lunar-css", mark: "LUNAR CSS", type: "INTERFACE / THEMING",
      subtitle: "A collection of visual themes for Lunar.",
      description: "Custom CSS themes created for the Lunar Marketplace.",
      detail: "A collection of visual themes for the Lunar marketplace.",
      tags: ["CSS", "THEME COLLECTION", "LUNAR MARKETPLACE"],
      url: "https://github.com/VireonNoctis/Lunar-Css", role: "INTERFACE DESIGN"
    },
    {
      name: "Vireon Signature", index: "15", logo: "", mark: "V / S", type: "IDENTITY / PRODUCTIVITY",
      subtitle: "One signature. Your whole team.",
      description: "An email-signature studio with live preview and email-safe HTML export.",
      detail: "An email-signature studio with live preview and email-safe HTML export.",
      tags: ["REACT 19", "THREE.JS", "VITE", "EMAIL HTML"],
      url: "https://vireonnoctis.github.io/Vireon-Signature/", role: "PRODUCT DESIGN / DEVELOPMENT"
    },
    {
      name: "VVD Reimagined", index: "16", logo: "", mark: "VVD", type: "WORLD BUILDING / WORKSPACE",
      card: "/brands/projects/vvd.svg",
      subtitle: "A connected workspace for worldbuilding and publishing.",
      description: "An independent worldbuilding, writing and collaboration workspace.",
      detail: "A Next.js and Rust workspace with a PostgreSQL-backed world and card model, document library, graph tools and revision-aware editing.",
      tags: ["NEXT.JS", "RUST", "AXUM", "POSTGRESQL"],
      url: "https://github.com/VireonNoctis/vvd-reimagined", role: "PROJECT DEVELOPMENT"
    }
  ].map((project, index) => ({
    ...project,
    index: String(index + 1).padStart(2, "0")
  }));
  
  const logoByName: Record<string, string> = {
    Python: "python", Batch: "windowsterminal", Kotlin: "kotlin", CSS: "css3",
    TypeScript: "typescript", Rust: "rust", R: "r", Go: "go", JavaScript: "javascript",
    Ruby: "ruby", YAML: "yaml", Svelte: "svelte", HTML: "html5", Shell: "terminal",
    "Environment config": "terminal", "Git config": "git", Config: "terminal",
    Dockerfile: "docker", "Docker config": "docker", "Go module": "go",
    "Next.js": "nextdotjs", React: "react", WebGL: "webgl", "Three.js": "threejs",
    "Vue.js": "vuedotjs", Vue: "vuedotjs", Lua: "lua",
    Markdown: "markdown", JSON: "json", SQL: "postgresql", "C++": "cplusplus",
    "Plain text": "plaintext", SVG: "svg", XML: "xml", Swift: "swift",
    "Terraform (HCL)": "terraform", TOML: "terminal", Gradle: "terminal",
    EditorConfig: "git", Java: "openjdk", Properties: "terminal",
    "NPM config": "javascript"
  };
  const formatLanguages = new Set([
    "markdown", "json", "plain text", "plaintext", "yaml", "toml", "environment config",
    "shell", "svg", "git config", "config", "xml", "dockerfile", "docker config",
    "go module", "properties"
  ]);
  const logoAliases: Record<string, string> = {
    "plain text": "plaintext",
    plaintext: "plaintext",
    terraform: "terraform",
    "terraform (hcl)": "terraform"
  };
  function technologyLogo(name: string): string {
    const normalized = name.trim().toLowerCase();
    return logoAliases[normalized] ?? logoByName[name.trim()] ?? logoByName[name.trim().replace(/^./, (letter) => letter.toUpperCase())] ?? "";
  }
  const languageColors: Record<string, string> = {
    python: "#3776AB", batch: "#6A9955", kotlin: "#7F52FF", css: "#663399",
    typescript: "#3178C6", rust: "#DEA584", r: "#276DC3", go: "#00ADD8",
    javascript: "#F7DF1E", ruby: "#CC342D", yaml: "#CB171E", svelte: "#FF3E00",
    html: "#E34F26", shell: "#4EAA25", "environment config": "#9CA3AF",
    "git config": "#F05032", config: "#9CA3AF", dockerfile: "#2496ED",
    "docker config": "#2496ED", "go module": "#00ADD8", "next.js": "#EDEDED",
    react: "#61DAFB", webgl: "#990000", "three.js": "#FFFFFF", "vue.js": "#42B883",
    vue: "#42B883", lua: "#000080", markdown: "#5190CB", json: "#F5A623",
    sql: "#4169E1", "c++": "#00599C", "plain text": "#A1A1AA", plaintext: "#A1A1AA",
    svg: "#FFB13B", xml: "#F16529", swift: "#F05138",
    "terraform (hcl)": "#7B42BC", terraform: "#7B42BC", toml: "#9C4121",
    gradle: "#02303A", editorconfig: "#B4B4B4", java: "#ED8B00", properties: "#A1A1AA"
  };
  function languageAccent(name: string): string {
    return languageColors[name.trim().toLowerCase()] ?? "#A1A1AA";
  }
  function isFormatLanguage(name: string): boolean {
    return formatLanguages.has(name.trim().toLowerCase());
  }
  const lunarCodebaseSnapshot = { files: 54, lines: 49323, repositories: 1 };
  const lunarCharactersPerLine: Record<string, number> = {
    Rust: 60,
    "Next.js": 90,
    React: 90,
    Python: 48
  };
  const lunarEstimateAreas = computed(() => (codeStats.value?.manualProjectEstimates ?? [])
    .filter((project) => /lunar\s*x|lunarx/i.test(project.name + " " + project.id))
    .flatMap((project) => project.areas));
  const estimateLunarCharacters = (area: { stack: string; lines: number; characters?: number; estimatedCharactersPerLine?: number }) => {
    if (typeof area.characters === "number" && Number.isFinite(area.characters) && area.characters >= 0) return Math.round(area.characters);
    const rate = area.estimatedCharactersPerLine ?? lunarCharactersPerLine[area.stack.trim()] ?? 60;
    return typeof rate === "number" && Number.isFinite(rate) && rate >= 0 ? Math.round(area.lines * rate) : 0;
  };
  const lunarEstimatedCharacters = computed(() => lunarEstimateAreas.value.length
    ? lunarEstimateAreas.value.reduce((sum, area) => sum + estimateLunarCharacters(area), 0)
    : lunarCodebaseSnapshot.lines * 60);
  const lunarEstimatedWords = computed(() => Math.round(lunarEstimatedCharacters.value / 6));
  const portfolioTotals = computed(() => ({
    lines: (codeStats.value?.totals.lines ?? 0) + lunarCodebaseSnapshot.lines,
    nonblankLines: codeStats.value?.totals.nonblankLines ?? 0,
    blankLines: Math.max(0, (codeStats.value?.totals.lines ?? 0) - (codeStats.value?.totals.nonblankLines ?? 0)),
    failedRepositories: codeStats.value?.totals.failedRepositories ?? 0,
    characters: (codeStats.value?.totals.characters ?? 0) + lunarEstimatedCharacters.value,
    files: (codeStats.value?.totals.files ?? 0) + lunarCodebaseSnapshot.files,
    words: (codeStats.value?.totals.words ?? 0) + lunarEstimatedWords.value,
    repositories: (codeStats.value?.totals.repositories ?? 0) + lunarCodebaseSnapshot.repositories,
    ownedRepositories: (codeStats.value?.totals.ownedRepositories ?? 0) + lunarCodebaseSnapshot.repositories,
    contributorRepositories: codeStats.value?.totals.contributorRepositories ?? 0,
    stars: codeStats.value?.totals.stars ?? 0,
    forks: codeStats.value?.totals.forks ?? 0,
    lunarXEstimatedCharacters: lunarEstimatedCharacters.value,
    lunarXEstimatedWords: lunarEstimatedWords.value
  }));
  const languageCards = computed(() => {
    const combined = new Map<string, {
      name: string; logo: string; color: string; lines: number; files: number;
      nonblankLines?: number; characters: number; words: number; estimated?: boolean;
    }>();
    for (const language of codeStats.value?.languages ?? []) {
      if (isFormatLanguage(language.language) || language.lines <= 0) continue;
      combined.set(language.language, {
        name: language.language,
        logo: technologyLogo(language.language),
        color: languageAccent(language.language),
        lines: language.lines,
        files: language.files,
        nonblankLines: language.nonblankLines,
        characters: language.characters,
        words: language.words
      });
    }
    for (const area of lunarEstimateAreas.value) {
      if (isFormatLanguage(area.stack) || area.lines <= 0) continue;
      const existing = combined.get(area.stack);
      const characters = estimateLunarCharacters(area);
      if (existing) {
        existing.lines += area.lines;
        existing.characters += characters;
        existing.words += Math.round(characters / 6);
        existing.estimated = true;
      } else {
        combined.set(area.stack, {
          name: area.stack,
          logo: technologyLogo(area.stack),
          color: languageAccent(area.stack),
          lines: area.lines,
          files: 0,
          characters,
          words: Math.round(characters / 6),
          estimated: true
        });
      }
    }
    return [...combined.values()].sort((left, right) => right.lines - left.lines);
  });
  const frameworkCards = computed(() => {
    const byFramework = new Map<string, Set<string>>();
    for (const repository of codeStats.value?.repositories ?? []) {
      for (const framework of repository.frameworks ?? []) {
        const name = framework.trim();
        if (!name) continue;
        const repositories = byFramework.get(name) ?? new Set<string>();
        repositories.add(repository.fullName || repository.name);
        byFramework.set(name, repositories);
      }
    }
    return [...byFramework.entries()]
      .map(([name, repositories]) => ({
        name,
        logo: technologyLogo(name),
        color: languageAccent(name),
        repositories: repositories.size
      }))
      .sort((left, right) => right.repositories - left.repositories || left.name.localeCompare(right.name));
  });
  const codeStatsGeneratedAt = computed(() => codeStats.value?.generatedAt
    ? new Date(codeStats.value.generatedAt).toLocaleDateString(undefined, {
      year: "numeric", month: "short", day: "numeric"
    })
    : null);
  const githubActivity = computed(() => codeStats.value?.githubActivity ?? null);
  const githubRepositories = computed(() => {
    const latest = repos.value.slice(0, 6);
    if (latest.length) {
      return latest.map((repository) => ({
        name: repository.name,
        fullName: `VireonNoctis/${repository.name}`,
        url: repository.html_url,
        description: repository.description,
        language: repository.language,
        updatedAt: repository.pushed_at || repository.updated_at,
        stars: repository.stargazers_count,
        forks: repository.forks_count ?? 0,
        source: "LIVE PROFILE"
      }));
    }
    return (codeStats.value?.repositories ?? [])
      .slice()
      .sort((left, right) => right.lines - left.lines)
      .slice(0, 6)
      .map((repository) => ({
        name: repository.name,
        fullName: repository.fullName,
        url: repository.url,
        description: repository.contributionNote || repository.role || null,
        language: repository.languages[0]?.language ?? null,
        updatedAt: null,
        stars: null,
        forks: null,
        source: repository.relationship === "owned" ? "OWNED REPOSITORY" : "CONTRIBUTOR REPOSITORY"
      }));
  });

  const listeningTrack = computed(() => {
    if (spotify.value.track && (spotify.value.configured || spotify.value.isPlaying)) return spotify.value.track;
    return live.value.track || spotify.value.track || "Listening profile";
  });
  const listeningArtist = computed(() => {
    if (spotify.value.artist && (spotify.value.configured || spotify.value.isPlaying)) return spotify.value.artist;
    return live.value.artist || spotify.value.artist || "Spotify and Last.fm";
  });
  const listeningAlbum = computed(() => spotify.value.album || lastFmAlbum.value || "Album unavailable");
  const listeningStatus = computed(() => {
    if (spotify.value.configured && spotify.value.track) return spotify.value.isPlaying ? "SPOTIFY / NOW PLAYING" : "SPOTIFY / PAUSED";
    if (live.value.playing) return "LAST.FM / NOW PLAYING";
    if (live.value.track || spotify.value.track) return "RECENT TRACK";
    return spotify.value.configured ? "SPOTIFY / NO ACTIVE TRACK" : "LAST.FM / LISTENING PROFILE";
  });
  const listeningArtwork = computed(() => {
    if (spotify.value.albumImage) return spotify.value.albumImage;
    return live.value.trackImage || null;
  });
  const listeningTrackUrl = computed(() => {
    if (spotify.value.url) return spotify.value.url;
    return live.value.trackUrl || null;
  });
  function handleArtworkError(event: Event) {
    const image = event.target;
    if (!(image instanceof HTMLImageElement) || image.dataset.fallback === "true") return;
    image.dataset.fallback = "true";
    image.src = "/brands/lastfm.svg";
  }
  function genreWidth(items: GenreItem[] | undefined, count: number): number {
    const max = Math.max(1, ...(items ?? []).map((item) => item.count));
    return Math.max(3, Math.round((count / max) * 100));
  }
  function setGenreListElement(node: unknown) {
    genreListElement.value = node instanceof HTMLElement ? node : null;
  }
  function selectFavoriteCategory(category: FavoriteCollectionCategory) {
    selectedFavoriteCategory.value = category;
  }
  return {
    portfolioTotals, languageCards, frameworkCards, codeStatsStatus, codeStatsGeneratedAt,
    githubStatus, githubActivity, githubRepositories, live, spotify, projects,
    selectedFavoriteCategory, favoriteCategories, favoriteItems,
    hasFavoriteCollection, genreListElement, genreBarsVisible, year,
    listeningTrack, listeningArtist, listeningAlbum, listeningStatus, listeningArtwork,
    listeningTrackUrl, handleArtworkError, genreWidth,
    setGenreListElement, selectFavoriteCategory
  };
}
