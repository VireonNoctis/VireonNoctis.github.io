<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from "vue";
import AnimatedNumber from "../AnimatedNumber.vue";
import type { PortfolioPageContext } from "../../types/PortfolioPageContext";

const props = defineProps<{ context: PortfolioPageContext }>();
const context = props.context;
const genreTotal = computed(() =>
  (context.live.animeGenres ?? []).reduce((total: number, item: { count: number }) => total + item.count, 0)
);
const albumArtElement = ref<HTMLDivElement | null>(null);
const currentTrackPlays = computed(() => context.live.lastFmCurrentTrackPlays);
const artworkFailed = ref(false);
const lastFmUpdatedLabel = computed(() => {
  const status = context.live.lastFmStatus ?? "loading";
  if (status === "loading") return "SYNCING";
  if (status === "unavailable") return "UNAVAILABLE";
  const timestamp = Date.parse(String(context.live.lastFmUpdatedAt ?? ""));
  if (!Number.isFinite(timestamp)) return status === "stale" ? "STALE" : "WAITING";
  const time = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" })
    .format(new Date(timestamp));
  return `${status === "stale" ? "STALE" : "UPDATED"} ${time}`;
});
watch(() => context.listeningArtwork, () => { artworkFailed.value = false; });
function handleArtworkError(event: Event) {
  artworkFailed.value = true;
  context.handleArtworkError(event);
}
let shatterTimeout = 0;

function shatterArtwork(element: Element) {
  const image = element as HTMLImageElement;
  const wrapper = albumArtElement.value;
  const source = image.currentSrc || image.src;
  if (!wrapper || !source || image.dataset.fallback === "true") return;

  if (shatterTimeout) window.clearTimeout(shatterTimeout);
  wrapper.querySelector(".album-shatter")?.remove();

  const layer = document.createElement("span");
  layer.className = "album-shatter";
  layer.setAttribute("aria-hidden", "true");
  const columns = 5;
  const rows = 5;
  const seed = Array.from(source).reduce((value, character) => value + character.charCodeAt(0), 0);
  let randomState = seed || 1;
  const random = () => {
    randomState = (randomState * 1664525 + 1013904223) >>> 0;
    return randomState / 4294967296;
  };

  // Triangular glass shards follow the jittered-grid approach used by open shatter effects.
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const left = column * (100 / columns);
      const top = row * (100 / rows);
      const split = random() > 0.5;
      const triangles = split
        ? ["polygon(0 0,100% 0,100% 100%)", "polygon(0 0,100% 100%,0 100%)"]
        : ["polygon(0 0,100% 0,0 100%)", "polygon(100% 0,100% 100%,0 100%)"];

      for (let triangle = 0; triangle < 2; triangle += 1) {
        const shard = document.createElement("i");
        const directionX = column - (columns - 1) / 2;
        const directionY = row - (rows - 1) / 2;
        const impulse = 22 + random() * 22;
        shard.className = "album-shard";
        shard.style.left = left + "%";
        shard.style.top = top + "%";
        shard.style.backgroundImage = 'url("' + source.replaceAll('"', "%22") + '")';
        shard.style.backgroundPosition = (column * 25) + "% " + (row * 25) + "%";
        shard.style.clipPath = triangles[triangle];
        shard.style.setProperty("--shard-x", (directionX * impulse + (random() - 0.5) * 16) + "px");
        shard.style.setProperty("--shard-y", (directionY * impulse + (random() - 0.5) * 16) + "px");
        shard.style.setProperty("--shard-z", (18 + random() * 52) + "px");
        shard.style.setProperty("--shard-rx", ((random() - 0.5) * 105) + "deg");
        shard.style.setProperty("--shard-ry", ((random() - 0.5) * 105) + "deg");
        shard.style.setProperty("--shard-rotation", ((random() - 0.5) * 70) + "deg");
        shard.style.setProperty("--shard-delay", (Math.hypot(directionX, directionY) * 16 + random() * 24) + "ms");
        layer.append(shard);
      }
    }
  }

  wrapper.append(layer);
  shatterTimeout = window.setTimeout(() => {
    layer.remove();
    shatterTimeout = 0;
  }, 980);
}

onBeforeUnmount(() => {
  if (shatterTimeout) window.clearTimeout(shatterTimeout);
});

const visibleFavoriteCount = ref(5);
const visibleFavoriteItems = computed(() => context.favoriteItems.slice(0, visibleFavoriteCount.value));

async function showMoreFavorites() {
  const scrollY = window.scrollY;
  visibleFavoriteCount.value += 5;
  await nextTick();
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => window.scrollTo({ top: scrollY, behavior: "auto" }));
  });
}
watch(() => context.selectedFavoriteCategory, () => { visibleFavoriteCount.value = 5; });
watch(() => context.favoriteItems.length, () => { visibleFavoriteCount.value = 5; });
</script>

<template>
  <section class="archive-section redesign-section section-shell section-space" id="interests" aria-labelledby="interests-title" v-reveal>
    <div class="section-intro interests-intro">
      <h2 id="interests-title">Interests.</h2>
    </div>

    <div class="interests-grid">
      <article class="interest-panel listening-panel glass-panel">
        <div class="interest-panel-head">
          <span class="interest-overline">
            <svg class="lastfm-brand-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.1 10.1c0-3.5 1.8-5.8 5-5.8 3.5 0 4.5 2.1 5.8 5.5l1.5 4c.8 2.1 1.5 3 3.1 3 1.5 0 2.4-.8 2.4-2.1 0-1.4-.9-2.2-2.6-2.2h-1.2v-3.1h1.5c3.4 0 5.1 2.1 5.1 5.1 0 3.1-2.1 5.3-5.2 5.3-3.2 0-4.5-1.9-5.6-4.8l-1.7-4.5c-.9-2.3-1.6-3.2-3-3.2-1.6 0-2.5 1.1-2.5 3 0 2.1 1 3.4 2.7 3.4.8 0 1.4-.2 1.9-.6v3.1c-.7.4-1.6.6-2.5.6-3.9 0-6.7-2.8-6.7-6.7Z" /></svg>
            <i class="live-dot"></i> {{ context.listeningStatus }}
          </span>
          <div class="music-service-links">
            <a class="lastfm-profile-link" href="https://www.last.fm/user/reasfeetadmirer" target="_blank" rel="noopener noreferrer">
              <span>LAST.FM ↗</span>
              <small class="lastfm-sync-label" :class="{ 'is-stale': context.live.lastFmStatus === 'stale', 'is-unavailable': context.live.lastFmStatus === 'unavailable' }">{{ lastFmUpdatedLabel }}</small>
            </a>
            <button v-if="context.spotifyConnectAvailable" class="spotify-profile-link spotify-connect-control" type="button" @click="context.connectSpotify()" aria-label="Connect the portfolio Spotify account">
              <img src="/brands/spotify.svg" alt="" /> CONNECT SPOTIFY ↗
            </button>
            <a v-if="context.spotifyIsPlaying && context.spotify?.url" class="spotify-profile-link" :href="context.spotify.url" target="_blank" rel="noopener noreferrer">
              <img src="/brands/spotify.svg" alt="" /> SPOTIFY ↗
            </a>
            <button class="lastfm-refresh-control" type="button" :disabled="context.mediaLoading" @click="context.refreshMedia()" aria-label="Refresh Last.fm and Spotify data">
              {{ context.mediaLoading ? "REFRESHING" : "REFRESH" }}
            </button>
          </div>
        </div>
        <div class="lastfm-total-stats" aria-label="Last.fm lifetime listening totals">
          <article class="lastfm-total-stat">
            <span>TOTAL SCROBBLES</span>
            <strong v-if="context.live.scrobbles != null"><AnimatedNumber :key="context.live.lastFmUpdatedAt + '-scrobbles'" :value="context.live.scrobbles" /></strong>
            <strong v-else>—</strong>
          </article>
          <article class="lastfm-total-stat">
            <span>ARTISTS</span>
            <strong v-if="context.live.lastFmArtists != null"><AnimatedNumber :key="context.live.lastFmUpdatedAt + '-artists'" :value="context.live.lastFmArtists" /></strong>
            <strong v-else>—</strong>
          </article>
          <article class="lastfm-total-stat">
            <span>ALBUMS</span>
            <strong v-if="context.live.lastFmAlbums != null"><AnimatedNumber :key="context.live.lastFmUpdatedAt + '-albums'" :value="context.live.lastFmAlbums" /></strong>
            <strong v-else>—</strong>
          </article>
          <article class="lastfm-total-stat">
            <span>TRACKS</span>
            <strong v-if="context.live.lastFmTracks != null"><AnimatedNumber :key="context.live.lastFmUpdatedAt + '-tracks'" :value="context.live.lastFmTracks" /></strong>
            <strong v-else>—</strong>
          </article>
        </div>
        <div class="listening-main">
          <div class="listening-current">
            <div ref="albumArtElement" class="album-art" :class="{ 'is-fallback': !context.listeningArtwork || artworkFailed }">
              <Transition name="track-art" mode="out-in" @before-leave="shatterArtwork">
                <img
                  v-if="context.listeningArtwork && !artworkFailed"
                  :key="context.listeningArtwork"
                  :src="context.listeningArtwork"
                  :alt="context.listeningTrack + ' by ' + context.listeningArtist"
                  loading="lazy"
                  decoding="async"
                  @error="handleArtworkError"
                />
                <div v-else key="lastfm-fallback" class="lastfm-art-fallback" role="img" aria-label="Last.fm">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.1 10.1c0-3.5 1.8-5.8 5-5.8 3.5 0 4.5 1.9 5.6 4.8l1.7 4.5c.9 2.3 1.6 3.2 3 3.2 1.6 0 2.5-1.1 2.5-3 0-2.1-1-3.4-2.7-3.4-.8 0-1.4.2-1.9.6v-3.1c.7-.4 1.6-.6 2.5-.6 3.9 0 6.7 2.8 6.7 6.7 0 3.5-1.8 5.8-5 5.8-3.5 0-4.5-2.1-5.8-5.5l-1.5-4c-.8-2.1-1.5-3-3.1-3-1.5 0-2.4.8-2.4 2.1 0 1.4.9 2.2 2.6 2.2h1.2v3.1H8.9c-3.4 0-5.1-2.1-5.1-5.1Z" /></svg>
                </div>
              </Transition>
            </div>
            <div class="listening-copy">
              <span class="interest-label">{{ context.spotifyIsPlaying || context.live.playing ? "NOW PLAYING" : "RECENT TRACK" }}</span>
              <h3 :title="context.listeningTrack">{{ context.listeningTrack }}</h3>
              <p>{{ context.listeningArtist }}<template v-if="context.listeningAlbum && context.listeningAlbum !== 'Album unavailable'"> · {{ context.listeningAlbum }}</template></p>
              <a v-if="context.listeningTrackUrl" class="text-arrow" :href="context.listeningTrackUrl" target="_blank" rel="noopener noreferrer">{{ context.spotifyIsPlaying ? "Open in Spotify ↗" : "Open on Last.fm ↗" }}</a>
            </div>
          </div>
          <div class="listening-divider" aria-hidden="true"></div>
          <div class="listening-play-stats" aria-label="All-time play counts for the current track">
            <article class="listening-play-stat">
              <span>ARTIST PLAYS</span>
              <strong v-if="currentTrackPlays?.artist != null"><AnimatedNumber :key="context.live.lastFmUpdatedAt + '-artist-plays'" :value="currentTrackPlays.artist" /></strong>
              <strong v-else aria-label="All-time count unavailable">—</strong>
              <small>{{ currentTrackPlays?.artist != null ? "ALL-TIME" : "UNAVAILABLE" }}</small>
            </article>
            <article class="listening-play-stat">
              <span>ALBUM PLAYS</span>
              <strong v-if="currentTrackPlays?.album != null"><AnimatedNumber :key="context.live.lastFmUpdatedAt + '-album-plays'" :value="currentTrackPlays.album" /></strong>
              <strong v-else aria-label="All-time count unavailable">—</strong>
              <small>{{ currentTrackPlays?.album != null ? "ALL-TIME" : "UNAVAILABLE" }}</small>
            </article>
            <article class="listening-play-stat">
              <span>TRACK PLAYS</span>
              <strong v-if="currentTrackPlays?.track != null"><AnimatedNumber :key="context.live.lastFmUpdatedAt + '-track-plays'" :value="currentTrackPlays.track" /></strong>
              <strong v-else aria-label="All-time count unavailable">—</strong>
              <small>{{ currentTrackPlays?.track != null ? "ALL-TIME" : "UNAVAILABLE" }}</small>
            </article>
          </div>
        </div>
      </article>

      <article class="interest-panel media-panel glass-panel">
        <div class="interest-panel-head">
          <span class="interest-overline">ANIME / MANGA</span>
          <a href="https://anilist.co/user/Vireon" target="_blank" rel="noopener noreferrer">ANILIST ↗</a>
        </div>
        <div class="media-overview">
          <div><strong><AnimatedNumber :value="context.live.anime ?? 0" /></strong><span>ANIME</span></div>
          <div><strong><AnimatedNumber :value="context.live.animeEpisodes ?? 0" /></strong><span>EPISODES</span></div>
          <div><strong><AnimatedNumber :value="context.live.manga ?? 0" /></strong><span>MANGA</span></div>
          <div><strong><AnimatedNumber :value="context.live.mangaChapters ?? 0" /></strong><span>CHAPTERS</span></div>
        </div>
        <div v-if="context.live.animeGenres?.length" :ref="context.setGenreListElement" class="interest-genres" :class="{ 'is-visible': context.genreBarsVisible }">
          <div class="interest-genres-head"><span>GENRE ROTATION</span><span>{{ genreTotal.toLocaleString() }}</span></div>
          <div v-for="(genre, index) in context.live.animeGenres.slice(0, 5)" :key="genre.genre" class="interest-genre">
            <span>{{ genre.genre }}</span>
            <span class="interest-genre-track"><i :style="{ '--genre-width': context.genreWidth(context.live.animeGenres, genre.count) + '%', transitionDelay: (index * 80) + 'ms' }"></i></span>
          </div>
        </div>
      </article>
    </div>

    <section v-if="context.hasFavoriteCollection" class="favorites-section glass-panel" aria-label="Favourite collections">
      <div class="favorites-heading">
        <div><span class="interest-label">PERSONAL INDEX</span><h3>Favourites.</h3></div>
        <span>{{ context.favoriteItems.length }} ITEMS</span>
      </div>
      <div class="favorites-controls" role="group" aria-label="Favourite category">
        <button
          v-for="category in context.favoriteCategories"
          :key="category.key"
          v-tactile
          type="button"
          class="favorite-category-button tactile-surface"
          :class="{ 'is-active': context.selectedFavoriteCategory === category.key }"
          :aria-pressed="context.selectedFavoriteCategory === category.key"
          @click="context.selectFavoriteCategory(category.key)"
        >{{ category.label }}</button>
      </div>
      <Transition name="favorite-switch" mode="out-in">
        <div :key="context.selectedFavoriteCategory" class="anilist-favorite-grid" aria-live="polite">
          <a
            v-for="item in visibleFavoriteItems"
            :key="item.id"
            class="anilist-favorite-card"
            :class="{ 'is-webnovel': context.selectedFavoriteCategory === 'webnovels' }"
            :href="item.url"
            target="_blank"
            rel="noopener noreferrer"
            :title="item.title"
          >
            <span class="anilist-favorite-image">
              <img v-if="item.image" :src="item.image" :alt="item.title" loading="lazy" decoding="async" referrerpolicy="no-referrer" />
              <span v-else>{{ item.title.slice(0, 1) }}</span>
            </span>
            <span class="anilist-favorite-title">{{ item.title }}</span>
          </a>
          <p v-if="!context.favoriteItems.length" class="favorites-empty">No favourites in this collection.</p>
        </div>
      </Transition>
      <button v-if="visibleFavoriteItems.length < context.favoriteItems.length" type="button" class="favorites-more" @click="showMoreFavorites">
        Show more <span aria-hidden="true">＋</span>
      </button>
    </section>
  </section>
</template>