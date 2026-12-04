import { onBeforeUnmount, onMounted, ref } from "vue";
import type { AniListFavoriteCategory, AniListFavorites, CodeStats, Live, Repo, SpotifyNowPlaying } from "../types";

type SpotifyPlaybackSnapshot = SpotifyNowPlaying & {
  progressMs: number | null;
  durationMs: number | null;
  updatedAtMs: number | null;
  albumUrl: string | null;
  albumReleaseDate: string | null;
  albumType: string | null;
  albumTotalTracks: number | null;
  trackNumber: number | null;
  discNumber: number | null;
  explicit: boolean | null;
  deviceName: string | null;
  deviceType: string | null;
  volumePercent: number | null;
  shuffleState: boolean | null;
  repeatState: string | null;
  albumArtists: string | null;
};
const EMPTY_SPOTIFY: SpotifyPlaybackSnapshot = {
  configured: false, isPlaying: false, track: null, artist: null, album: null, albumImage: null, url: null,
  progressMs: null, durationMs: null, updatedAtMs: null, albumUrl: null, albumReleaseDate: null,
  albumType: null, albumTotalTracks: null, trackNumber: null, discNumber: null, explicit: null,
  deviceName: null, deviceType: null, volumePercent: null, shuffleState: null, repeatState: null, albumArtists: null
};

export function usePortfolioData() {
  const repos = ref<Repo[]>([]);
  const codeStats = ref<CodeStats | null>(null);
  const codeStatsStatus = ref<"loading" | "ready" | "unavailable">("loading");
  const githubStatus = ref<"loading" | "ready" | "unavailable">("loading");
  const live = ref<Live>({});
  const lastFmAlbum = ref<string | null>(null);
  const spotify = ref<SpotifyPlaybackSnapshot>({ ...EMPTY_SPOTIFY });
  let controller: AbortController | null = null;
  let mediaRefresh = 0;
  let spotifyLoading = false;
  let lastFmLoading = false;

  async function loadCodeStats(signal: AbortSignal) {
    try {
      const response = await fetch(
        "https://raw.githubusercontent.com/VireonNoctis/VireonNoctis/main/code-stats.json?ts=" + Date.now(),
        { cache: "no-store", signal }
      );
      if (!response.ok) throw new Error("Code stats unavailable");
      const payload = await response.json() as Partial<CodeStats>;
      const totals = payload.totals;
      const totalKeys: Array<keyof CodeStats["totals"]> = [
        "repositories", "ownedRepositories", "contributorRepositories", "failedRepositories",
        "files", "lines", "nonblankLines", "characters", "words", "stars", "forks"
      ];
      const valid = typeof payload.generatedAt === "string" && Boolean(totals) &&
        totalKeys.every((key) => Number.isFinite(totals?.[key])) &&
        Array.isArray(payload.languages) && Array.isArray(payload.repositories) &&
        Array.isArray(payload.manualProjectEstimates);
      if (!valid) throw new Error("Code stats schema mismatch");
      codeStats.value = payload as CodeStats;
      codeStatsStatus.value = "ready";
    } catch {
      if (!signal.aborted) codeStatsStatus.value = "unavailable";
    }
  }

  async function loadSpotify(signal: AbortSignal) {
    if (spotifyLoading || signal.aborted) return;
    spotifyLoading = true;
    try {
      const path = new URL("https://raw.githubusercontent.com/VireonNoctis/VireonNoctis.github.io/main/public/spotify-now-playing.json");
      path.searchParams.set("ts", String(Date.now()));
      const response = await fetch(path, { cache: "no-store", signal });
      if (!response.ok) return;
      const data = await response.json() as Partial<SpotifyPlaybackSnapshot>;
      const numberOrNull = (value: unknown) => typeof value === "number" && Number.isFinite(value) ? value : null;
      const stringOrNull = (value: unknown) => typeof value === "string" && value.length > 0 ? value : null;
      spotify.value = {
        configured: data.configured === true,
        isPlaying: data.isPlaying === true,
        track: stringOrNull(data.track),
        artist: stringOrNull(data.artist),
        album: stringOrNull(data.album),
        albumImage: stringOrNull(data.albumImage),
        url: stringOrNull(data.url),
        progressMs: numberOrNull(data.progressMs),
        durationMs: numberOrNull(data.durationMs),
        updatedAtMs: numberOrNull(data.updatedAtMs),
        albumUrl: stringOrNull(data.albumUrl),
        albumReleaseDate: stringOrNull(data.albumReleaseDate),
        albumType: stringOrNull(data.albumType),
        albumTotalTracks: numberOrNull(data.albumTotalTracks),
        trackNumber: numberOrNull(data.trackNumber),
        discNumber: numberOrNull(data.discNumber),
        explicit: typeof data.explicit === "boolean" ? data.explicit : null,
        deviceName: stringOrNull(data.deviceName),
        deviceType: stringOrNull(data.deviceType),
        volumePercent: numberOrNull(data.volumePercent),
        shuffleState: typeof data.shuffleState === "boolean" ? data.shuffleState : null,
        repeatState: stringOrNull(data.repeatState),
        albumArtists: stringOrNull(data.albumArtists)
      };
    } catch { /* Live playback is progressive enhancement. */ }
    finally { spotifyLoading = false; }
  }

  async function loadGithub(signal: AbortSignal) {
    const requests = await Promise.allSettled([
      fetch("https://api.github.com/users/VireonNoctis", {
        signal,
        headers: { Accept: "application/vnd.github+json" }
      }),
      fetch("https://api.github.com/users/VireonNoctis/repos?type=owner&sort=updated&per_page=100", {
        signal,
        headers: { Accept: "application/vnd.github+json" }
      })
    ]);

    let hasProfileData = false;
    const userResult = requests[0];
    if (userResult.status === "fulfilled" && userResult.value.ok) {
      try {
        const user = await userResult.value.json() as {
          followers?: unknown;
          public_repos?: unknown;
        };
        const count = (value: unknown) =>
          typeof value === "number" && Number.isSafeInteger(value) && value >= 0
            ? value
            : undefined;
        const followers = count(user.followers);
        const publicRepositories = count(user.public_repos);
        if (followers !== undefined || publicRepositories !== undefined) {
          live.value = {
            ...live.value,
            ...(followers !== undefined ? { followers } : {}),
            ...(publicRepositories !== undefined ? { repos: publicRepositories } : {})
          };
          hasProfileData = true;
        }
      } catch { /* The repository endpoint may still return usable data. */ }
    }

    const repositoriesResult = requests[1];
    if (repositoriesResult.status === "fulfilled" && repositoriesResult.value.ok) {
      try {
        const payload = await repositoriesResult.value.json() as unknown;
        if (Array.isArray(payload)) {
          repos.value = (payload as Repo[])
            .filter((repository) =>
              typeof repository.name === "string" &&
              typeof repository.html_url === "string" &&
              /^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/?$/i.test(repository.html_url) &&
              !repository.fork &&
              !repository.archived
            )
            .sort((left, right) => Date.parse(right.pushed_at || right.updated_at) - Date.parse(left.pushed_at || left.updated_at))
            .slice(0, 8);
          hasProfileData = true;
        }
      } catch { /* Snapshot data remains available if the profile endpoint fails. */ }
    }

    if (!signal.aborted) githubStatus.value = hasProfileData ? "ready" : "unavailable";
  }

  async function loadAniList(signal: AbortSignal) {
    const query = `query PortfolioProfile {
      User(name: "Vireon") {
        statistics {
          anime { count episodesWatched minutesWatched meanScore genres(limit: 5, sort: COUNT_DESC) { genre count } }
          manga { count chaptersRead volumesRead meanScore genres(limit: 5, sort: COUNT_DESC) { genre count } }
        }
        favourites {
          anime(page: 1, perPage: 50) { nodes { id siteUrl title { userPreferred } coverImage { large extraLarge } } }
          manga(page: 1, perPage: 50) { nodes { id siteUrl title { userPreferred } coverImage { large extraLarge } } }
          characters(page: 1, perPage: 50) { nodes { id siteUrl name { full } image { large } } }
          staff(page: 1, perPage: 50) { nodes { id siteUrl name { full } image { large } } }
          studios(page: 1, perPage: 50) { nodes { id siteUrl name isAnimationStudio } }
        }
      }
    }`;
    try {
      const response = await fetch("https://graphql.anilist.co", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
        signal
      });
      if (!response.ok) return;
      const payload = await response.json();
      const profile = payload?.data?.User;
      const stats = profile?.statistics;
      const favourites = profile?.favourites;
      if (!stats && !favourites) return;

      const mapFavourites = (category: AniListFavoriteCategory): AniListFavorites[AniListFavoriteCategory] => {
        const nodes = favourites?.[category]?.nodes;
        if (!Array.isArray(nodes)) return [];
        return nodes.flatMap((item: any) => {
          const id = Number(item?.id);
          if (!Number.isFinite(id) || id <= 0) return [];
          const title = String(item?.title?.userPreferred ?? item?.name?.full ?? item?.name ?? "").trim();
          const image = item?.coverImage?.extraLarge ?? item?.coverImage?.large ?? item?.image?.large ?? item?.image?.medium;
          const path = category === "characters" ? "character" : category === "studios" ? "studio" : category;
          return [{
            id,
            title: title || "Untitled",
            ...(typeof image === "string" && image.startsWith("http") ? { image } : {}),
            url: typeof item?.siteUrl === "string" ? item.siteUrl : `https://anilist.co/${path}/${id}`
          }];
        });
      };
      const anilistFavorites: AniListFavorites = {
        anime: mapFavourites("anime"),
        manga: mapFavourites("manga"),
        characters: mapFavourites("characters"),
        staff: mapFavourites("staff"),
        studios: mapFavourites("studios")
      };

      live.value = {
        ...live.value,
        ...(stats ? {
          anime: stats.anime?.count,
          manga: stats.manga?.count,
          animeEpisodes: stats.anime?.episodesWatched,
          animeMinutes: stats.anime?.minutesWatched,
          animeScore: stats.anime?.meanScore,
          mangaChapters: stats.manga?.chaptersRead,
          mangaVolumes: stats.manga?.volumesRead,
          mangaScore: stats.manga?.meanScore,
          animeGenres: Array.isArray(stats.anime?.genres) ? stats.anime.genres : [],
          mangaGenres: Array.isArray(stats.manga?.genres) ? stats.manga.genres : []
        } : {}),
        ...(favourites ? { anilistFavorites } : {})
      };
    } catch { /* AniList is non-blocking. */ }
  }

  async function loadLastFm(signal: AbortSignal) {
    if (lastFmLoading || signal.aborted) return;
    lastFmLoading = true;
    try {
      const response = await fetch(
        "https://raw.githubusercontent.com/VireonNoctis/VireonNoctis.github.io/main/public/lastfm-profile.json?ts=" + Date.now(),
        { cache: "no-store", signal }
      );
      if (!response.ok) throw new Error("Last.fm data unavailable");
      const payload = await response.json() as {
        generatedAt?: unknown;
        profile?: { scrobbles?: unknown; artists?: unknown; lovedTracks?: unknown };
        recentTrack?: {
          name?: unknown; artist?: unknown; album?: unknown; url?: unknown;
          image?: unknown; nowPlaying?: unknown; timestamp?: unknown;
        } | null;
        recentTracks?: unknown; topArtists?: unknown; topAlbums?: unknown; topTracks?: unknown;
        playTotals?: {
          artistPlays?: unknown; albumPlays?: unknown; trackPlays?: unknown;
          artistEntries?: unknown; albumEntries?: unknown; trackEntries?: unknown;
          artistScope?: unknown; albumScope?: unknown; trackScope?: unknown;
        } | null;
      };
      const count = (value: unknown) =>
        typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value
          : typeof value === "string" && /^\d+$/.test(value) ? Number(value) : undefined;
      const stringValue = (value: unknown) =>
        typeof value === "string" && value.trim() ? value.trim() : undefined;
      const normalizeItems = (items: unknown) => Array.isArray(items)
        ? items.flatMap((value) => {
            if (!value || typeof value !== "object") return [];
            const item = value as Record<string, unknown>;
            const name = stringValue(item.name);
            if (!name) return [];
            const playcount = count(item.playcount);
            const timestamp = count(item.timestamp);
            return [{
              name,
              ...(playcount !== undefined ? { playcount } : {}),
              ...(stringValue(item.url) ? { url: stringValue(item.url) } : {}),
              ...(stringValue(item.artist) ? { artist: stringValue(item.artist) } : {}),
              ...(stringValue(item.album) ? { album: stringValue(item.album) } : {}),
              ...(stringValue(item.image) ? { image: stringValue(item.image) } : {}),
              ...(typeof item.nowPlaying === "boolean" ? { nowPlaying: item.nowPlaying } : {}),
              ...(timestamp !== undefined ? { timestamp } : {})
            }];
          })
        : undefined;
      const profile = payload.profile;
      const track = payload.recentTrack;
      const profileUpdatedAt = stringValue(payload.generatedAt);
      const profileTimestamp = profileUpdatedAt ? Date.parse(profileUpdatedAt) : Number.NaN;
      const profileIsFresh = Number.isFinite(profileTimestamp) &&
        Date.now() >= profileTimestamp && Date.now() - profileTimestamp < 20 * 60 * 1000;
      const recentTracks = normalizeItems(payload.recentTracks);
      const topArtists = normalizeItems(payload.topArtists);
      const topAlbums = normalizeItems(payload.topAlbums);
      const topTracks = normalizeItems(payload.topTracks);
      const rawPlayTotals = payload.playTotals;
      const artistPlays = count(rawPlayTotals?.artistPlays);
      const albumPlays = count(rawPlayTotals?.albumPlays);
      const trackPlays = count(rawPlayTotals?.trackPlays);
      const lastFmPlayTotals = artistPlays !== undefined && albumPlays !== undefined && trackPlays !== undefined
        ? {
            artistPlays, albumPlays, trackPlays,
            artistEntries: count(rawPlayTotals?.artistEntries) ?? 0,
            albumEntries: count(rawPlayTotals?.albumEntries) ?? 0,
            trackEntries: count(rawPlayTotals?.trackEntries) ?? 0,
            artistScope: rawPlayTotals?.artistScope === "ALL_TIME_TOP_8" ? "ALL_TIME_TOP_8" as const : "ALL_TIME_TOP_8" as const,
            albumScope: rawPlayTotals?.albumScope === "LATEST_50_SCROBBLES" ? "LATEST_50_SCROBBLES" as const : "LATEST_50_SCROBBLES" as const,
            trackScope: rawPlayTotals?.trackScope === "ALL_TIME_TOP_8" ? "ALL_TIME_TOP_8" as const : "ALL_TIME_TOP_8" as const
          }
        : undefined;
      live.value = {
        ...live.value,
        ...(count(profile?.scrobbles) !== undefined ? { scrobbles: count(profile?.scrobbles) } : {}),
        ...(count(profile?.artists) !== undefined ? { lastFmArtists: count(profile?.artists) } : {}),
        ...(count(profile?.lovedTracks) !== undefined ? { lastFmLovedTracks: count(profile?.lovedTracks) } : {}),
        ...(stringValue(track?.name) ? { track: stringValue(track?.name) } : {}),
        ...(stringValue(track?.artist) ? { artist: stringValue(track?.artist) } : {}),
        ...(stringValue(track?.url) ? { trackUrl: stringValue(track?.url) } : {}),
        ...(stringValue(track?.image) ? { trackImage: stringValue(track?.image) } : {}),
        ...(typeof track?.nowPlaying === "boolean" ? { playing: track.nowPlaying && profileIsFresh } : {}),
        ...(recentTracks ? { recentTracks } : {}),
        ...(topArtists ? { topArtists } : {}),
        ...(topAlbums ? { topAlbums } : {}),
        ...(topTracks ? { topTracks } : {}),
        ...(lastFmPlayTotals ? { lastFmPlayTotals } : {}),
        ...(profileUpdatedAt ? { lastFmUpdatedAt: profileUpdatedAt } : {})
      };
      lastFmAlbum.value = stringValue(track?.album) ?? null;
    } catch {
      // Keep the last known public data visible while a refresh is unavailable.
    } finally { lastFmLoading = false; }
  }
  const refreshVisibleMedia = () => {
    if (!controller || controller.signal.aborted || document.visibilityState !== "visible") return;
    void loadSpotify(controller.signal);
    void loadLastFm(controller.signal);
  };
  onMounted(() => {
    controller = new AbortController();
    const signal = controller.signal;
    void loadCodeStats(signal);
    void loadSpotify(signal);
    void loadGithub(signal);
    void loadAniList(signal);
    void loadLastFm(signal);
    document.addEventListener("visibilitychange", refreshVisibleMedia);
    window.addEventListener("focus", refreshVisibleMedia);
    mediaRefresh = window.setInterval(refreshVisibleMedia, 15_000);
  });

  onBeforeUnmount(() => {
    controller?.abort();
    document.removeEventListener("visibilitychange", refreshVisibleMedia);
    window.removeEventListener("focus", refreshVisibleMedia);
    if (mediaRefresh) window.clearInterval(mediaRefresh);
  });

  return { repos, codeStats, codeStatsStatus, githubStatus, live, spotify, lastFmAlbum };
}