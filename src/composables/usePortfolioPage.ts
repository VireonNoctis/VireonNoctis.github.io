import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useCinematicMotion } from "./useCinematicMotion";
import { usePortfolioData } from "./usePortfolioData";
import type { AniListFavoriteCategory, GenreItem } from "../types";

export function usePortfolioPage() {
  const { repos, codeStats, codeStatsStatus, githubStatus, live, spotify, lastFmAlbum } = usePortfolioData();
  const { scrollTo } = useCinematicMotion();
  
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
  
  const scrollProgress = ref(0);
  const year = new Date().getFullYear();
  let scrollFrame = 0;
  const playbackClock = ref(Date.now());
  let playbackClockTimer = 0;
  const playbackWaveBars = Array.from({ length: 64 }, (_, index) => {
    const envelope = Math.abs(
      Math.sin(index * 0.61) * 0.34 +
      Math.sin(index * 0.19 + 1.1) * 0.31 +
      Math.cos(index * 1.73) * 0.17
    );
    return Math.round(16 + envelope * 82);
  });

  
  
  const socials = [
    { name: "GitHub", logo: "github", handle: "@VireonNoctis", href: "https://github.com/VireonNoctis" },
    { name: "AniList", logo: "anilist", handle: "Vireon", href: "https://anilist.co/user/Vireon" },
    { name: "Last.fm", logo: "lastfm", handle: "reasfeetadmirer", href: "https://last.fm/user/reasfeetadmirer" },
    { name: "Spotify", logo: "spotify", handle: "Vireon", href: "https://open.spotify.com/user/313455ps4aa6ouotajxcn34mwh4a" },
    { name: "Telegram", logo: "telegram", handle: "@Imperialism12", href: "https://t.me/Imperialism12" },
    { name: "Discord", logo: "discord", handle: "Find me there", href: "https://discord.com/users/1419744000977403994" }
  ];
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
  const charactersPerLine: Record<string, number> = {
    Rust: 60, "Next.js": 90, React: 90, Python: 48, WebGL: 60, "Three.js": 60
  };
  const portfolioTotals = computed(() => ({
    lines: codeStats.value?.totals.lines ?? 0,
    characters: codeStats.value?.totals.characters ?? 0,
    files: codeStats.value?.totals.files ?? 0,
    words: codeStats.value?.totals.words ?? 0,
    repositories: codeStats.value?.totals.repositories ?? 0,
    ownedRepositories: codeStats.value?.totals.ownedRepositories ?? 0,
    contributorRepositories: codeStats.value?.totals.contributorRepositories ?? 0,
    stars: codeStats.value?.totals.stars ?? 0,
    forks: codeStats.value?.totals.forks ?? 0
  }));
  const languageCards = computed(() => (codeStats.value?.languages ?? [])
    .filter((language) => !isFormatLanguage(language.language) && language.lines > 0)
    .map((language) => ({
      name: language.language,
      logo: technologyLogo(language.language),
      lines: language.lines,
      files: language.files,
      characters: language.characters,
      words: language.words
    }))
    .sort((left, right) => right.lines - left.lines));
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
  const lastFmArtistPlaycount = computed(() => {
    const artistName = (live.value.artist ?? "").trim().toLocaleLowerCase();
    const profileCount = live.value.topArtists?.find((item) =>
      item.name.trim().toLocaleLowerCase() === artistName
    )?.playcount;
    return live.value.artistPlaycount ?? profileCount;
  });
  const listeningAlbum = computed(() => spotify.value.album || lastFmAlbum.value || "Album unavailable");
  const listeningStatsMatch = computed(() => {
    if (!spotify.value.configured || !spotify.value.track) return true;
    const sameTrack = spotify.value.track.trim().toLocaleLowerCase() === (live.value.track ?? "").trim().toLocaleLowerCase();
    const sameArtist = !spotify.value.artist ||
      spotify.value.artist.trim().toLocaleLowerCase() === (live.value.artist ?? "").trim().toLocaleLowerCase();
    return sameTrack && sameArtist;
  });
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
  const spotifyProgressMs = computed(() => {
    const base = Math.max(0, spotify.value.progressMs ?? 0);
    if (!spotify.value.isPlaying || !spotify.value.updatedAtMs) return base;
    const elapsed = Math.max(0, playbackClock.value - spotify.value.updatedAtMs);
    const progress = base + elapsed;
    return spotify.value.durationMs ? Math.min(progress, spotify.value.durationMs) : progress;
  });
  const spotifyProgressPercent = computed(() => {
    const duration = spotify.value.durationMs ?? 0;
    return duration > 0 ? Math.min(100, Math.max(0, (spotifyProgressMs.value / duration) * 100)) : 0;
  });
  function handleArtworkError(event: Event) {
    const image = event.target;
    if (!(image instanceof HTMLImageElement) || image.dataset.fallback === "true") return;
    image.dataset.fallback = "true";
    image.src = "/brands/lastfm.svg";
  }
  function formatPlaybackTime(milliseconds: number | null | undefined): string {
    if (typeof milliseconds !== "number" || !Number.isFinite(milliseconds) || milliseconds <= 0) return "0:00";
    const seconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainder = String(seconds % 60).padStart(2, "0");
    const hours = Math.floor(minutes / 60);
    return hours > 0
      ? hours + ":" + String(minutes % 60).padStart(2, "0") + ":" + remainder
      : minutes + ":" + remainder;
  }
  function genreWidth(items: GenreItem[] | undefined, count: number): number {
    const max = Math.max(1, ...(items ?? []).map((item) => item.count));
    return Math.max(3, Math.round((count / max) * 100));
  }
  function updateProgress() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    scrollProgress.value = max > 0 ? window.scrollY / max : 0;
  }
  function onScroll() {
    if (!scrollFrame) scrollFrame = window.requestAnimationFrame(() => {
      updateProgress();
      scrollFrame = 0;
    });
  }
  function handleInternalNavigation(event: MouseEvent) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const source = event.target;
    if (!(source instanceof Element)) return;
    const anchor = source.closest<HTMLAnchorElement>('a[href^="#"]');
    const href = anchor?.getAttribute("href");
    if (!href || href === "#") return;
    const destination = document.getElementById(href.slice(1));
    if (!destination) return;
  
    event.preventDefault();
    if (window.location.hash !== href) window.history.pushState(null, "", href);
    const moved = scrollTo(destination, -24);
    if (!moved) {
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      destination.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
    }
  }
  
  onMounted(() => {
    updateProgress();
    playbackClockTimer = window.setInterval(() => { playbackClock.value = Date.now(); }, 1000);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", updateProgress, { passive: true });
  });
  onBeforeUnmount(() => {
    if (scrollFrame) window.cancelAnimationFrame(scrollFrame);
    if (playbackClockTimer) window.clearInterval(playbackClockTimer);
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", updateProgress);
    genreObserver?.disconnect();
    genreObserver = null;
  });
  

  function setGenreListElement(node: unknown) {
    genreListElement.value = node instanceof HTMLElement ? node : null;
  }
  function selectFavoriteCategory(category: FavoriteCollectionCategory) {
    selectedFavoriteCategory.value = category;
  }
  return {
    portfolioTotals, languageCards, frameworkCards, codeStatsStatus, codeStatsGeneratedAt,
    githubStatus, githubActivity, githubRepositories, live, spotify, socials, projects,
    selectedFavoriteCategory, favoriteCategories, favoriteItems,
    hasFavoriteCollection, genreListElement, genreBarsVisible, scrollProgress, year,
    playbackWaveBars, listeningTrack, listeningArtist, lastFmArtistPlaycount,
    listeningAlbum, listeningStatsMatch, listeningStatus, listeningArtwork,
    listeningTrackUrl, spotifyProgressMs, spotifyProgressPercent,
    handleArtworkError, formatPlaybackTime, genreWidth, handleInternalNavigation,
    setGenreListElement, selectFavoriteCategory
  };
}
