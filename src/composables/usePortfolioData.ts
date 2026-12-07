import { onBeforeUnmount, onMounted, ref } from "vue";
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
  let codeStatsRefresh = 0;
  let codeStatsLoading = false;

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

  const refreshCodeStats = () => {
    if (!controller || controller.signal.aborted || document.visibilityState !== "visible") return;
    void loadCodeStats(controller.signal);
  };
  function applyMusicUpdate(event: Event) {
    const detail = (event as CustomEvent<{
      lastFm?: {
        scrobbles?: number | null;
        artists?: number | null;
        albums?: number | null;
        tracks?: number | null;
        track?: { name?: string; artist?: string; album?: string; url?: string; image?: string; nowPlaying?: boolean } | null;
        currentTrackPlays?: { artist: number | null; album: number | null; track: number | null };
        updatedAt?: string;
        status?: "loading" | "ready" | "stale" | "unavailable";
      };
      spotify?: Partial<SpotifyPlaybackSnapshot>;
    }>).detail;

    const stats = detail?.lastFm;
    if (stats) {
      const track = stats.track;
      live.value = {
        ...live.value,
        ...(typeof stats.scrobbles === "number" ? { scrobbles: stats.scrobbles } : {}),
        ...(typeof stats.artists === "number" ? { lastFmArtists: stats.artists } : {}),
        ...(typeof stats.albums === "number" ? { lastFmAlbums: stats.albums } : {}),
        ...(typeof stats.tracks === "number" ? { lastFmTracks: stats.tracks } : {}),
        track: typeof track?.name === "string" ? track.name : undefined,
        artist: typeof track?.artist === "string" ? track.artist : undefined,
        trackUrl: typeof track?.url === "string" ? track.url : undefined,
        trackImage: typeof track?.image === "string" ? track.image : undefined,
        playing: track?.nowPlaying === true,
        lastFmCurrentTrackPlays: stats.currentTrackPlays,
        lastFmUpdatedAt: stats.updatedAt,
        lastFmStatus: stats.status ?? "ready"
      };
      lastFmAlbum.value = typeof track?.album === "string" ? track.album : null;
    }

    if (detail?.spotify) {
      spotify.value = { ...EMPTY_SPOTIFY, ...detail.spotify };
    }
  }

  onMounted(() => {
    controller = new AbortController();
    const signal = controller.signal;
    void loadCodeStats(signal);
    void loadAniList(signal);
    window.addEventListener("vireon:music-update", applyMusicUpdate);
    document.addEventListener("visibilitychange", refreshCodeStats);
    window.addEventListener("focus", refreshCodeStats);
    codeStatsRefresh = window.setInterval(refreshCodeStats, 5 * 60_000);
  });

  onBeforeUnmount(() => {
    controller?.abort();
    window.removeEventListener("vireon:music-update", applyMusicUpdate);
    document.removeEventListener("visibilitychange", refreshCodeStats);
    window.removeEventListener("focus", refreshCodeStats);
    if (codeStatsRefresh) window.clearInterval(codeStatsRefresh);
  });

  return { codeStats, codeStatsStatus, live, spotify, lastFmAlbum };
}