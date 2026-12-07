import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import type { AniListFavoriteCategory, AniListFavorites, CodeStats, Live, SpotifyNowPlaying } from "../types";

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
  const codeStats = ref<CodeStats | null>(null);
  const codeStatsStatus = ref<"loading" | "ready" | "unavailable">("loading");
  const live = ref<Live>({});
  const lastFmAlbum = ref<string | null>(null);
  const spotify = ref<SpotifyPlaybackSnapshot>({ ...EMPTY_SPOTIFY });
  let controller: AbortController | null = null;
  let mediaRefresh = 0;
  let codeStatsRefresh = 0;
  let codeStatsLoading = false;
  const mediaApiBaseUrl = ref<string | null>(null);
  const mediaLoading = ref(false);
  let mediaConfigLoaded = false;
  const spotifyConnectAvailable = computed(() =>
    Boolean(mediaApiBaseUrl.value) && !spotify.value.configured
  );

  async function loadCodeStats(signal: AbortSignal) {
    if (codeStatsLoading || signal.aborted) return;
    codeStatsLoading = true;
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
      if (!signal.aborted && !codeStats.value) codeStatsStatus.value = "unavailable";
    } finally {
      codeStatsLoading = false;
    }
  }

  async function loadMedia(signal: AbortSignal, force = false) {
    if (mediaLoading.value || signal.aborted) return;
    mediaLoading.value = true;
    try {
      if (!mediaConfigLoaded) {
        mediaConfigLoaded = true;
        try {
          const configResponse = await fetch("/media-config.json", { cache: "no-store", signal });
          if (configResponse.ok) {
            const config = await configResponse.json() as { apiBaseUrl?: unknown };
            const apiBaseUrl = typeof config.apiBaseUrl === "string" ? config.apiBaseUrl.trim() : "";
            mediaApiBaseUrl.value = apiBaseUrl ? apiBaseUrl.replace(/\/+$/, "") : null;
          }
        } catch {
          mediaApiBaseUrl.value = null;
        }
      }

      if (!mediaApiBaseUrl.value) {
        const fallbackResponse = await fetch("/lastfm-profile.json?ts=" + Date.now(), { cache: "no-store", signal });
        if (fallbackResponse.ok) {
          const fallback = await fallbackResponse.json() as {
            generatedAt?: unknown;
            profile?: { scrobbles?: unknown; artists?: unknown; albums?: unknown; tracks?: unknown; lovedTracks?: unknown };
            recentTrack?: { name?: unknown; artist?: unknown; album?: unknown; url?: unknown; image?: unknown; nowPlaying?: unknown } | null;
          };
          const number = (value: unknown) =>
            typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : undefined;
          const string = (value: unknown) => typeof value === "string" && value.trim() ? value.trim() : undefined;
          const profile = fallback.profile;
          const track = fallback.recentTrack;
          live.value = {
            ...live.value,
            ...(number(profile?.scrobbles) !== undefined ? { scrobbles: number(profile?.scrobbles) } : {}),
            ...(number(profile?.artists) !== undefined ? { lastFmArtists: number(profile?.artists) } : {}),
            ...(number(profile?.albums) !== undefined ? { lastFmAlbums: number(profile?.albums) } : {}),
            ...(number(profile?.tracks) !== undefined ? { lastFmTracks: number(profile?.tracks) } : {}),
            ...(number(profile?.lovedTracks) !== undefined ? { lastFmLovedTracks: number(profile?.lovedTracks) } : {}),
            track: string(track?.name),
            artist: string(track?.artist),
            trackUrl: string(track?.url),
            trackImage: string(track?.image),
            playing: track?.nowPlaying === true,
            lastFmUpdatedAt: string(fallback.generatedAt),
            lastFmStatus: "stale"
          };
          lastFmAlbum.value = string(track?.album) ?? null;
        } else {
          live.value = { ...live.value, lastFmStatus: "unavailable" };
        }
        spotify.value = { ...EMPTY_SPOTIFY };
        return;
      }

      const endpoint = new URL(mediaApiBaseUrl.value + "/api/media");
      if (force) endpoint.searchParams.set("refresh", "1");
      const response = await fetch(endpoint, {
        cache: "no-store",
        signal
      });
      if (!response.ok) throw new Error("Media service returned HTTP " + response.status);

      const payload = await response.json() as {
        lastfm?: {
          status?: unknown;
          generatedAt?: unknown;
          profile?: { scrobbles?: unknown; artists?: unknown; albums?: unknown; tracks?: unknown; lovedTracks?: unknown };
          recentTrack?: {
            name?: unknown; artist?: unknown; album?: unknown; url?: unknown;
            image?: unknown; nowPlaying?: unknown; timestamp?: unknown;
          } | null;
          currentTrackPlays?: { artist?: unknown; album?: unknown; track?: unknown };
        };
        spotify?: Partial<SpotifyPlaybackSnapshot>;
      };
      const number = (value: unknown) =>
        typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : undefined;
      const string = (value: unknown) => typeof value === "string" && value.trim() ? value.trim() : undefined;
      const nullableCount = (value: unknown): number | null =>
        value === null ? null : number(value) ?? null;
      const lastfm = payload.lastfm;
      const profile = lastfm?.profile;
      const track = lastfm?.recentTrack;
      const timestamp = string(lastfm?.generatedAt);

      live.value = {
        ...live.value,
        ...(number(profile?.scrobbles) !== undefined ? { scrobbles: number(profile?.scrobbles) } : {}),
        ...(number(profile?.artists) !== undefined ? { lastFmArtists: number(profile?.artists) } : {}),
        ...(number(profile?.albums) !== undefined ? { lastFmAlbums: number(profile?.albums) } : {}),
        ...(number(profile?.tracks) !== undefined ? { lastFmTracks: number(profile?.tracks) } : {}),
        ...(number(profile?.lovedTracks) !== undefined ? { lastFmLovedTracks: number(profile?.lovedTracks) } : {}),
        track: string(track?.name),
        artist: string(track?.artist),
        trackUrl: string(track?.url),
        trackImage: string(track?.image),
        playing: track?.nowPlaying === true,
        lastFmCurrentTrackPlays: {
          artist: nullableCount(lastfm?.currentTrackPlays?.artist),
          album: nullableCount(lastfm?.currentTrackPlays?.album),
          track: nullableCount(lastfm?.currentTrackPlays?.track)
        },
        lastFmUpdatedAt: timestamp,
        lastFmStatus: lastfm?.status === "ready"
          ? "ready"
          : live.value.lastFmUpdatedAt ? "stale" : "unavailable"
      };
      lastFmAlbum.value = string(track?.album) ?? null;

      const spotifyData = payload.spotify;
      const numberOrNull = (value: unknown) => typeof value === "number" && Number.isFinite(value) ? value : null;
      const stringOrNull = (value: unknown) => typeof value === "string" && value.length > 0 ? value : null;
      spotify.value = {
        configured: spotifyData?.configured === true,
        isPlaying: spotifyData?.isPlaying === true,
        track: stringOrNull(spotifyData?.track),
        artist: stringOrNull(spotifyData?.artist),
        album: stringOrNull(spotifyData?.album),
        albumImage: stringOrNull(spotifyData?.albumImage),
        url: stringOrNull(spotifyData?.url),
        progressMs: numberOrNull(spotifyData?.progressMs),
        durationMs: numberOrNull(spotifyData?.durationMs),
        updatedAtMs: numberOrNull(spotifyData?.updatedAtMs),
        albumUrl: stringOrNull(spotifyData?.albumUrl),
        albumReleaseDate: stringOrNull(spotifyData?.albumReleaseDate),
        albumType: stringOrNull(spotifyData?.albumType),
        albumTotalTracks: numberOrNull(spotifyData?.albumTotalTracks),
        trackNumber: numberOrNull(spotifyData?.trackNumber),
        discNumber: numberOrNull(spotifyData?.discNumber),
        explicit: typeof spotifyData?.explicit === "boolean" ? spotifyData.explicit : null,
        deviceName: stringOrNull(spotifyData?.deviceName),
        deviceType: stringOrNull(spotifyData?.deviceType),
        volumePercent: numberOrNull(spotifyData?.volumePercent),
        shuffleState: typeof spotifyData?.shuffleState === "boolean" ? spotifyData.shuffleState : null,
        repeatState: stringOrNull(spotifyData?.repeatState),
        albumArtists: stringOrNull(spotifyData?.albumArtists)
      };
    } catch {
      if (!signal.aborted) {
        live.value = {
          ...live.value,
          lastFmStatus: live.value.lastFmUpdatedAt ? "stale" : "unavailable"
        };
      }
    } finally {
      mediaLoading.value = false;
    }
  }

  function refreshMedia() {
    if (controller && !controller.signal.aborted) void loadMedia(controller.signal, true);
  }

  async function connectSpotify() {
    const baseUrl = mediaApiBaseUrl.value;
    if (!baseUrl || spotify.value.configured) return;
    const code = window.prompt("Enter the private one-time Spotify setup code configured for the media service.");
    if (!code) return;
    try {
      const response = await fetch(baseUrl + "/auth/spotify/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code })
      });
      if (!response.ok) throw new Error("Spotify authorization could not be started.");
      const payload = await response.json() as { authorizeUrl?: unknown };
      if (typeof payload.authorizeUrl !== "string" ||
          new URL(payload.authorizeUrl).origin !== "https://accounts.spotify.com") {
        throw new Error("Spotify returned an invalid authorization URL.");
      }
      window.location.assign(payload.authorizeUrl);
    } catch (error) {
      console.warn("[Vireon] Spotify connection could not start:", error);
      window.alert("Spotify connection could not start. Check the media service configuration and setup code.");
    }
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

  const refreshVisibleMedia = () => {
    if (!controller || controller.signal.aborted || document.visibilityState !== "visible") return;
    void loadMedia(controller.signal);
  };
  const refreshCodeStats = () => {
    if (!controller || controller.signal.aborted || document.visibilityState !== "visible") return;
    void loadCodeStats(controller.signal);
  };
  onMounted(() => {
    controller = new AbortController();
    const signal = controller.signal;
    void loadCodeStats(signal);
    void loadMedia(signal);
    void loadAniList(signal);
    document.addEventListener("visibilitychange", refreshVisibleMedia);
    window.addEventListener("focus", refreshVisibleMedia);
    document.addEventListener("visibilitychange", refreshCodeStats);
    window.addEventListener("focus", refreshCodeStats);
    mediaRefresh = window.setInterval(refreshVisibleMedia, 15_000);
    codeStatsRefresh = window.setInterval(refreshCodeStats, 5 * 60_000);
  });

  onBeforeUnmount(() => {
    controller?.abort();
    document.removeEventListener("visibilitychange", refreshVisibleMedia);
    window.removeEventListener("focus", refreshVisibleMedia);
    document.removeEventListener("visibilitychange", refreshCodeStats);
    window.removeEventListener("focus", refreshCodeStats);
    if (mediaRefresh) window.clearInterval(mediaRefresh);
    if (codeStatsRefresh) window.clearInterval(codeStatsRefresh);
  });

  return { codeStats, codeStatsStatus, live, spotify, lastFmAlbum, spotifyConnectAvailable, connectSpotify, mediaLoading, refreshMedia };
}