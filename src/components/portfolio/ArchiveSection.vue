<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from "vue";
import AnimatedNumber from "../AnimatedNumber.vue";
import type { PortfolioPageContext } from "../../types/PortfolioPageContext";

const props = defineProps<{ context: PortfolioPageContext }>();
const context = props.context;
const genreTotal = computed(() =>
  (context.live.animeGenres ?? []).reduce((total: number, item: { count: number }) => total + item.count, 0)
);
const lastFmCharts = computed(() => [
  { id: "recent", title: "RECENT TRACKS", items: context.live.recentTracks ?? [] }
].filter((chart) => chart.items.length));
const albumArtElement = ref<HTMLDivElement | null>(null);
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
  const triangles = [
    "polygon(0 0,100% 0,0 100%)",
    "polygon(100% 0,100% 100%,0 100%)"
  ];

  for (let row = 0; row < 3; row += 1) {
    for (let column = 0; column < 3; column += 1) {
      for (let triangle = 0; triangle < 2; triangle += 1) {
        const shard = document.createElement("i");
        shard.className = triangle === 0 ? "album-shard is-odd" : "album-shard is-even";
        shard.style.left = (column * (100 / 3)) + "%";
        shard.style.top = (row * (100 / 3)) + "%";
        shard.style.backgroundImage = 'url("' + source.replaceAll('"', "%22") + '")';
        shard.style.backgroundPosition = (column * 50) + "% " + (row * 50) + "%";
        shard.style.clipPath = triangles[triangle];
        shard.style.setProperty("--shard-x", ((column - 1) * 34 + (triangle ? 12 : -8)) + "px");
        shard.style.setProperty("--shard-y", ((row - 1) * 38 + (triangle ? -9 : 11)) + "px");
        shard.style.setProperty("--shard-rotation", ((triangle === 0 ? -1 : 1) * (22 + Math.abs(column - row) * 7)) + "deg");
        shard.style.setProperty("--shard-delay", ((2 - Math.abs(column - 1) - Math.abs(row - 1)) * 24) + "ms");
        layer.append(shard);
      }
    }
  }

  wrapper.append(layer);
  shatterTimeout = window.setTimeout(() => {
    layer.remove();
    shatterTimeout = 0;
  }, 760);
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
      <span class="section-index">INTERESTS</span>
      <h2 id="interests-title">Interests.</h2>
    </div>

    <div class="interests-grid">
      <article class="interest-panel listening-panel glass-panel">
        <div class="interest-panel-head">
          <span class="interest-overline"><i class="live-dot"></i> {{ context.listeningStatus }}</span>
          <a href="https://www.last.fm/user/reasfeetadmirer" target="_blank" rel="noopener noreferrer">LAST.FM ↗</a>
        </div>
        <div class="listening-main">
          <div ref="albumArtElement" class="album-art">
            <Transition name="track-art" mode="out-in" @before-leave="shatterArtwork">
              <img
                v-if="context.listeningArtwork"
                :key="context.listeningArtwork"
                :src="context.listeningArtwork"
                :alt="context.listeningTrack + ' by ' + context.listeningArtist"
                loading="lazy"
                @error="context.handleArtworkError"
              />
              <img v-else key="lastfm-fallback" src="/brands/lastfm.svg" alt="Last.fm" />
            </Transition>
          </div>
          <div class="listening-copy">
            <span class="interest-label">RECENT TRACK</span>
            <h3 :title="context.listeningTrack">{{ context.listeningTrack }}</h3>
            <p>{{ context.listeningArtist }}<template v-if="context.listeningAlbum && context.listeningAlbum !== 'Album unavailable'"> · {{ context.listeningAlbum }}</template></p>
            <a v-if="context.listeningTrackUrl" class="text-arrow" :href="context.listeningTrackUrl" target="_blank" rel="noopener noreferrer">Open track ↗</a>
          </div>
        </div>
        <div class="listening-metrics">
          <div><strong v-if="context.live.scrobbles !== undefined"><AnimatedNumber :key="context.live.lastFmUpdatedAt + '-scrobbles'" :value="context.live.scrobbles" immediate /></strong><strong v-else>—</strong><span>SCROBBLES</span></div>
          <div><strong v-if="context.live.lastFmArtists !== undefined"><AnimatedNumber :key="context.live.lastFmUpdatedAt + '-artists'" :value="context.live.lastFmArtists" immediate /></strong><strong v-else>—</strong><span>ARTISTS</span></div>
          <div><strong v-if="context.live.lastFmLovedTracks !== undefined"><AnimatedNumber :key="context.live.lastFmUpdatedAt + '-loved'" :value="context.live.lastFmLovedTracks" immediate /></strong><strong v-else>—</strong><span>LOVED</span></div>
        </div>
      </article>

      <article class="interest-panel media-panel glass-panel">
        <div class="interest-panel-head">
          <span class="interest-overline">ANIME / MANGA</span>
          <a href="https://anilist.co/user/Vireon" target="_blank" rel="noopener noreferrer">ANILIST ↗</a>
        </div>
        <div class="media-overview">
          <div><strong><AnimatedNumber :value="context.live.anime ?? 0" immediate /></strong><span>ANIME</span></div>
          <div><strong><AnimatedNumber :value="context.live.animeEpisodes ?? 0" immediate /></strong><span>EPISODES</span></div>
          <div><strong><AnimatedNumber :value="context.live.manga ?? 0" immediate /></strong><span>MANGA</span></div>
          <div><strong><AnimatedNumber :value="context.live.mangaChapters ?? 0" immediate /></strong><span>CHAPTERS</span></div>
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

    <section v-if="context.live.lastFmPlayTotals" class="lastfm-play-counts" aria-label="Last.fm play counts">
      <div class="lastfm-play-counts-heading">
        <span>PLAY COUNTS</span>
        <small>ARTISTS / TRACKS · ALL-TIME TOP 8 · ALBUMS · LATEST 50 SCROBBLES</small>
      </div>
      <div class="lastfm-play-counts-grid">
        <article class="lastfm-play-count">
          <span>ARTIST PLAYS</span>
          <strong><AnimatedNumber :key="context.live.lastFmUpdatedAt + '-artist-plays'" :value="context.live.lastFmPlayTotals.artistPlays" /></strong>
          <small>{{ context.live.lastFmPlayTotals.artistEntries }} ARTISTS · ALL-TIME TOP 8</small>
        </article>
        <article class="lastfm-play-count">
          <span>ALBUM PLAYS</span>
          <strong><AnimatedNumber :key="context.live.lastFmUpdatedAt + '-album-plays'" :value="context.live.lastFmPlayTotals.albumPlays" /></strong>
          <small>{{ context.live.lastFmPlayTotals.albumEntries }} ALBUMS · LATEST 50 SCROBBLES</small>
        </article>
        <article class="lastfm-play-count">
          <span>TRACK PLAYS</span>
          <strong><AnimatedNumber :key="context.live.lastFmUpdatedAt + '-track-plays'" :value="context.live.lastFmPlayTotals.trackPlays" /></strong>
          <small>{{ context.live.lastFmPlayTotals.trackEntries }} TRACKS · ALL-TIME TOP 8</small>
        </article>
      </div>
    </section>

    <section v-if="lastFmCharts.length" class="lastfm-charts" aria-label="Last.fm listening history">
      <article v-for="chart in lastFmCharts" :key="chart.id" class="lastfm-chart glass-panel">
        <div class="lastfm-chart-heading">
          <span>{{ chart.title }}</span>
          <span>{{ chart.items.length }}</span>
        </div>
        <a
          v-for="(item, index) in chart.items.slice(0, 6)"
          :key="item.name + index"
          class="lastfm-chart-row"
          :href="item.url || 'https://www.last.fm/user/reasfeetadmirer'"
          target="_blank"
          rel="noopener noreferrer"
        ><img v-if="item.image" :src="item.image" alt="" loading="lazy" decoding="async" />
          <span v-else class="lastfm-chart-placeholder" aria-hidden="true"></span>
          <span class="lastfm-chart-copy">
            <strong>{{ item.name }}</strong>
            <small>{{ item.artist || " " }}<template v-if="item.playcount"> · {{ Number(item.playcount).toLocaleString() }} PLAYS</template></small>
          </span>
        </a>
      </article>
    </section>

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
        Show 5 more <span aria-hidden="true">＋</span>
      </button>
    </section>
  </section>
</template>