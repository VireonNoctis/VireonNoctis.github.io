import { computed, ref, watch } from "vue";
import { usePortfolioData } from "./usePortfolioData";
import type { AniListFavoriteCategory, GenreItem } from "../types";

export function usePortfolioPage() {
  const { codeStats, codeStatsStatus, live, spotify, lastFmAlbum, spotifyConnectAvailable, connectSpotify, refreshMedia, mediaLoading } = usePortfolioData();
  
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
  

  
  
  const logoByName: Record<string, string> = {
    Python: "python", Batch: "windowsterminal", Kotlin: "kotlin", CSS: "css3",
    TypeScript: "typescript", Rust: "rust", R: "r", Go: "go", JavaScript: "javascript",
    Ruby: "ruby", YAML: "yaml", Svelte: "svelte", HTML: "html5", Shell: "terminal",
    "Environment config": "terminal", "Git config": "git", Config: "terminal",
    Dockerfile: "docker", "Docker config": "docker", "Go module": "go",
    "Next.js": "nextdotjs", React: "react", WebGL: "webgl", "Three.js": "threejs", PyTorch: "pytorch",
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
    react: "#61DAFB", webgl: "#990000", "three.js": "#FFFFFF", pytorch: "#EE4C2C", "vue.js": "#42B883",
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
  const projectFigures = {
    files: 1_026,
    lines: 864_000,
    characters: 69_000_000,
    words: 4_000_000,
    repositories: 1,
    languages: [
      { name: "TypeScript", lines: 100_000 },
      { name: "Rust", lines: 350_000 },
      { name: "Python", lines: 14_000 },
      { name: "PyTorch", lines: 10_000 }
    ],
    frameworks: [
      { name: "Next.js", lines: 250_000 },
      { name: "React", lines: 100_000 },
      { name: "Three.js", lines: 30_000 },
      { name: "WebGL", lines: 10_000 }
    ]
  };
  const portfolioTotals = computed(() => ({
    lines: (codeStats.value?.totals.lines ?? 0) + projectFigures.lines,
    characters: (codeStats.value?.totals.characters ?? 0) + projectFigures.characters,
    files: (codeStats.value?.totals.files ?? 0) + projectFigures.files,
    words: (codeStats.value?.totals.words ?? 0) + projectFigures.words,
    repositories: (codeStats.value?.totals.repositories ?? 0) + projectFigures.repositories,
    stars: codeStats.value?.totals.stars ?? 0,
    forks: codeStats.value?.totals.forks ?? 0,
    commits: codeStats.value?.githubActivity?.totalCommits ?? 0
  }));
  const languageCards = computed(() => {
    const combined = new Map<string, {
      name: string; logo: string; color: string; lines: number; files: number;
      nonblankLines: number; characters: number; words: number;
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
        words: language.words,

      });
    }
    for (const estimate of projectFigures.languages) {
      const current = combined.get(estimate.name);
      if (current) {
        current.lines += estimate.lines;

      } else {
        combined.set(estimate.name, {
          name: estimate.name,
          logo: technologyLogo(estimate.name),
          color: languageAccent(estimate.name),
          lines: estimate.lines,
          files: 0,
          nonblankLines: 0,
          characters: 0,
          words: 0,

        });
      }
    }
    return [...combined.values()].sort((left, right) => right.lines - left.lines || left.name.localeCompare(right.name));
  });
  const frameworkCards = computed(() => {
    const byFramework = new Map<string, {
      repositories: Set<string>; lines: number;
    }>();
    for (const repository of codeStats.value?.repositories ?? []) {
      for (const framework of repository.frameworks ?? []) {
        const name = framework.trim();
        if (!name) continue;
        const entry = byFramework.get(name) ?? { repositories: new Set<string>(), lines: 0 };
        entry.repositories.add(repository.fullName || repository.name);
        byFramework.set(name, entry);
      }
    }
    for (const estimate of projectFigures.frameworks) {
      const entry = byFramework.get(estimate.name) ?? { repositories: new Set<string>(), lines: 0 };
      entry.lines += estimate.lines;

      byFramework.set(estimate.name, entry);
    }
    return [...byFramework.entries()]
      .map(([name, entry]) => ({
        name,
        logo: technologyLogo(name),
        color: languageAccent(name),
        repositories: entry.repositories.size,
        lines: entry.lines,

      }))
      .sort((left, right) => right.lines - left.lines || right.repositories - left.repositories || left.name.localeCompare(right.name));
  });
  const spotifyIsPlaying = computed(() => spotify.value.isPlaying && Boolean(spotify.value.track));
  const listeningTrack = computed(() => spotifyIsPlaying.value
    ? spotify.value.track!
    : live.value.track || spotify.value.track || "Listening profile");
  const listeningArtist = computed(() => spotifyIsPlaying.value
    ? spotify.value.artist || "Spotify"
    : live.value.artist || spotify.value.artist || "Spotify and Last.fm");
  const listeningAlbum = computed(() => spotifyIsPlaying.value
    ? spotify.value.album || lastFmAlbum.value || "Album unavailable"
    : lastFmAlbum.value || spotify.value.album || "Album unavailable");
  const listeningStatus = computed(() => {
    if (spotifyIsPlaying.value) return "SPOTIFY / NOW PLAYING";
    if (live.value.playing) return "LAST.FM / NOW PLAYING";
    if (live.value.track) return "LAST.FM / RECENT TRACK";
    if (spotify.value.track) return "SPOTIFY / PAUSED";
    return "LAST.FM / LISTENING PROFILE";
  });
  const listeningArtwork = computed(() => spotifyIsPlaying.value
    ? spotify.value.albumImage || live.value.trackImage || null
    : live.value.trackImage || spotify.value.albumImage || null);
  const listeningTrackUrl = computed(() => spotifyIsPlaying.value
    ? spotify.value.url || live.value.trackUrl || null
    : live.value.trackUrl || spotify.value.url || null);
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
    portfolioTotals, languageCards, frameworkCards, codeStatsStatus, live, spotify,
    selectedFavoriteCategory, favoriteCategories, favoriteItems,
    hasFavoriteCollection, genreListElement, genreBarsVisible,
    spotifyIsPlaying, listeningTrack, listeningArtist, listeningAlbum, listeningStatus, listeningArtwork,
    listeningTrackUrl, spotifyConnectAvailable, connectSpotify, refreshMedia, mediaLoading, handleArtworkError, genreWidth,
    setGenreListElement, selectFavoriteCategory
  };
}
