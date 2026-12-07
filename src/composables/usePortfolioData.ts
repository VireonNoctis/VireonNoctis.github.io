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
  let mediaRefresh = 0;
  let codeStatsRefresh = 0;
  let codeStatsLoading = false;
  let spotifyLoading = false;
  let lastFmLoading = false;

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
    if (!live.value.lastFmUpdatedAt) live.value = { ...live.value, lastFmStatus: "loading" };
    const requestController = new AbortController();
    const abortRequest = () => requestController.abort();
    const requestTimeout = window.setTimeout(abortRequest, 12_000);
    signal.addEventListener("abort", abortRequest, { once: true });
    try {
      type LastFmSnapshot = {
        generatedAt?: unknown;
        profile?: { scrobbles?: unknown; artists?: unknown; albums?: unknown; tracks?: unknown; lovedTracks?: unknown };
        recentTrack?: {
          name?: unknown; artist?: unknown; album?: unknown; url?: unknown;
          image?: unknown; nowPlaying?: unknown; timestamp?: unknown;
        } | null;
        currentTrackPlays?: {
          artist?: unknown;
          album?: unknown;
          track?: unknown;
        } | null;
      };
      type RecentTrack = {
        name: string;
        artist: string;
        album?: string;
        url?: string;
        image?: string;
        nowPlaying: boolean;
        timestamp?: number;
      };
      const liveFeedController = new AbortController();
      const abortLiveFeed = () => liveFeedController.abort();
      const liveFeedTimeout = window.setTimeout(abortLiveFeed, 4_000);
      signal.addEventListener("abort", abortLiveFeed, { once: true });
      const liveFeedPromise: Promise<{ fetched: boolean; track: RecentTrack | null }> = (async () => {
        try {
          const url = new URL("https://lfm.xiffy.nl/reasfeetadmirer");
          url.searchParams.set("ts", String(Date.now()));
          const response = await fetch(url, { cache: "no-store", signal: liveFeedController.signal });
          if (!response.ok) throw new Error("Last.fm recent feed unavailable");
          const xml = new DOMParser().parseFromString(await response.text(), "application/xml");
          if (xml.querySelector("parsererror")) throw new Error("Last.fm recent feed is not valid XML");
          const channel = Array.from(xml.documentElement.children).find((element) => element.localName.toLowerCase() === "channel");
          const item = channel && Array.from(channel.children).find((element) => element.localName.toLowerCase() === "item");
          if (!item) return { fetched: true, track: null };
          const field = (element: Element, name: string) =>
            Array.from(element.children).find((child) => child.localName.toLowerCase() === name.toLowerCase())?.textContent?.trim() ?? "";
          const name = field(item, "track");
          const artist = field(item, "artist");
          if (!name || !artist) return { fetched: true, track: null };
          const published = field(item, "pubDate");
          const rawTimestamp = field(item, "date_uts");
          const parsedDate = published ? Date.parse(published) : Number.NaN;
          const timestamp = /^\d+$/.test(rawTimestamp) ? Number(rawTimestamp)
            : Number.isFinite(parsedDate) ? Math.floor(parsedDate / 1000) : undefined;
          const nowPlayingValue = [
            item.getAttribute("nowplaying"),
            item.getAttribute("nowPlaying"),
            item.getAttribute("data-nowplaying"),
            item.getAttribute("data-now-playing"),
            field(item, "nowplaying")
          ].join(" ").trim().toLowerCase();
          const nowPlaying = ["1", "true", "yes"].some((value) => nowPlayingValue.split(/\s+/).includes(value)) ||
            (!published && timestamp === undefined);
          const enclosure = Array.from(item.children).find((element) => element.localName.toLowerCase() === "enclosure");
          const urlValue = field(item, "track_url") || field(item, "link");
          const imageValue = enclosure?.getAttribute("url") || field(item, "image");
          return {
            fetched: true,
            track: {
              name,
              artist,
              ...(field(item, "album") ? { album: field(item, "album") } : {}),
              ...(urlValue ? { url: urlValue } : {}),
              ...(imageValue ? { image: imageValue } : {}),
              nowPlaying,
              ...(timestamp !== undefined ? { timestamp } : {})
            }
          };
        } catch {
          return { fetched: false, track: null };
        } finally {
          window.clearTimeout(liveFeedTimeout);
          signal.removeEventListener("abort", abortLiveFeed);
        }
      })();
      const snapshotUrls = [
        new URL("/lastfm-profile.json", window.location.origin),
        new URL("https://raw.githubusercontent.com/VireonNoctis/VireonNoctis.github.io/main/public/lastfm-profile.json")
      ];
      let payload: LastFmSnapshot | null = null;
      for (const url of snapshotUrls) {
        url.searchParams.set("ts", String(Date.now()));
        try {
          const response = await fetch(url, {
            cache: "no-store",
            signal: requestController.signal,
            headers: { "Cache-Control": "no-cache" }
          });
          if (!response.ok) throw new Error("Last.fm snapshot request failed");
          const candidate = await response.json() as LastFmSnapshot;
          if (!candidate || typeof candidate !== "object" || !candidate.profile || !candidate.generatedAt) {
            throw new Error("Last.fm snapshot is incomplete");
          }
          payload = candidate;
          break;
        } catch (error) {
          if (requestController.signal.aborted) throw error;
        }
      }
      if (!payload) throw new Error("No published Last.fm snapshot could be loaded");
      const count = (value: unknown) =>
        typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value
          : typeof value === "string" && /^\d+$/.test(value) ? Number(value) : undefined;
      const stringValue = (value: unknown) =>
        typeof value === "string" && value.trim() ? value.trim() : undefined;
      const profile = payload.profile;
      const liveFeed = await liveFeedPromise;
      const track = liveFeed.track ?? payload.recentTrack;
      const profileUpdatedAt = stringValue(payload.generatedAt);
      const profileTimestamp = profileUpdatedAt ? Date.parse(profileUpdatedAt) : Number.NaN;
      if (!Number.isFinite(profileTimestamp)) throw new Error("Last.fm snapshot has no valid update timestamp");
      const snapshotAge = Date.now() - profileTimestamp;
      const freshnessWindow = track?.nowPlaying === true ? 15 * 60 * 1000 : 24 * 60 * 60 * 1000;
      const profileIsFresh = snapshotAge >= 0 && snapshotAge < freshnessWindow;
      const normalizedTrackValue = (value: unknown) =>
        stringValue(value)?.trim().toLocaleLowerCase() ?? "";
      const countSourceMatchesTrack = !liveFeed.track || (
        normalizedTrackValue(track?.name) === normalizedTrackValue(payload.recentTrack?.name) &&
        normalizedTrackValue(track?.artist) === normalizedTrackValue(payload.recentTrack?.artist) &&
        (
          !normalizedTrackValue(track?.album) ||
          !normalizedTrackValue(payload.recentTrack?.album) ||
          normalizedTrackValue(track?.album) === normalizedTrackValue(payload.recentTrack?.album)
        )
      );
      // The public RSS mirror can be newer than the five-minute snapshot. Never
      // attach the previous song's play counts to a newly scrobbled track.
      const rawCurrentTrackPlays = countSourceMatchesTrack ? payload.currentTrackPlays : null;
      const nullableCount = (value: unknown): number | null | undefined =>
        value === null ? null : count(value);
      const artistPlays = nullableCount(rawCurrentTrackPlays?.artist);
      const albumPlays = nullableCount(rawCurrentTrackPlays?.album);
      const trackPlays = nullableCount(rawCurrentTrackPlays?.track);
      const lastFmCurrentTrackPlays = rawCurrentTrackPlays &&
        artistPlays !== undefined && albumPlays !== undefined && trackPlays !== undefined
        ? { artist: artistPlays, album: albumPlays, track: trackPlays }
        : undefined;
      live.value = {
        ...live.value,
        ...(count(profile?.scrobbles) !== undefined ? { scrobbles: count(profile?.scrobbles) } : {}),
        ...(count(profile?.artists) !== undefined ? { lastFmArtists: count(profile?.artists) } : {}),
        ...(count(profile?.albums) !== undefined ? { lastFmAlbums: count(profile?.albums) } : {}),
        ...(count(profile?.tracks) !== undefined ? { lastFmTracks: count(profile?.tracks) } : {}),
        ...(count(profile?.lovedTracks) !== undefined ? { lastFmLovedTracks: count(profile?.lovedTracks) } : {}),
        track: stringValue(track?.name),
        artist: stringValue(track?.artist),
        trackUrl: stringValue(track?.url),
        trackImage: stringValue(track?.image),
        playing: track?.nowPlaying === true && (liveFeed.fetched || profileIsFresh),
        lastFmCurrentTrackPlays,
        lastFmUpdatedAt: liveFeed.fetched ? new Date().toISOString() : profileUpdatedAt,
        lastFmStatus: liveFeed.fetched || profileIsFresh ? "ready" : "stale"
      };
      lastFmAlbum.value = stringValue(track?.album) ?? null;
    } catch {
      if (!signal.aborted) {
        live.value = {
          ...live.value,
          lastFmStatus: live.value.lastFmUpdatedAt ? "stale" : "unavailable"
        };
      }
    } finally {
      window.clearTimeout(requestTimeout);
      signal.removeEventListener("abort", abortRequest);
      lastFmLoading = false;
    }
  }
  const refreshVisibleMedia = () => {
    if (!controller || controller.signal.aborted || document.visibilityState !== "visible") return;
    void loadSpotify(controller.signal);
    void loadLastFm(controller.signal);
  };
  const refreshCodeStats = () => {
    if (!controller || controller.signal.aborted || document.visibilityState !== "visible") return;
    void loadCodeStats(controller.signal);
  };
  onMounted(() => {
    controller = new AbortController();
    const signal = controller.signal;
    void loadCodeStats(signal);
    void loadSpotify(signal);
    void loadAniList(signal);
    void loadLastFm(signal);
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

  return { codeStats, codeStatsStatus, live, spotify, lastFmAlbum };
}