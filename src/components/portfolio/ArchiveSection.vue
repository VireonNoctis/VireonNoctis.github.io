<script setup lang="ts">
import AnimatedNumber from "../AnimatedNumber.vue";
import GlowButton from "../ui/GlowButton.vue";
import type { PortfolioPageContext } from "../../types/PortfolioPageContext";

const props = defineProps<{ context: PortfolioPageContext }>();
const context = props.context;
</script>

<template>
  <section class="archive-section section-shell section-space" id="interests" aria-labelledby="interests-title" v-reveal>
    <h2 id="interests-title" class="chapter-title">Interests.</h2>
    <div class="archive-grid">
      <article class="archive-card listening-card">
        <div class="listening-main">
          <div class="album-art">
            <Transition name="track-art" mode="out-in">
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
            <span class="listening-status">{{ context.listeningStatus }}</span>
            <h3 :title="context.listeningTrack">{{ context.listeningTrack }}</h3>
            <p>{{ context.listeningArtist }}<template v-if="context.listeningAlbum && context.listeningAlbum !== 'Album unavailable'"> · {{ context.listeningAlbum }}</template></p>
            <GlowButton v-if="context.listeningTrackUrl" :href="context.listeningTrackUrl" external variant="quiet">Open track</GlowButton>
          </div>
        </div>
        <div class="lastfm-stats" aria-label="Last.fm profile statistics">
          <div><strong v-if="context.live.scrobbles !== undefined"><AnimatedNumber :value="context.live.scrobbles" immediate /></strong><strong v-else>—</strong><span>Scrobbles</span></div>
          <div><strong v-if="context.live.lastFmArtists !== undefined"><AnimatedNumber :value="context.live.lastFmArtists" immediate /></strong><strong v-else>—</strong><span>Artists</span></div>
          <div><strong v-if="context.live.lastFmLovedTracks !== undefined"><AnimatedNumber :value="context.live.lastFmLovedTracks" immediate /></strong><strong v-else>—</strong><span>Loved</span></div>
        </div>
        <a class="archive-profile-link" href="https://www.last.fm/user/reasfeetadmirer" target="_blank" rel="noopener noreferrer">Last.fm ↗</a>
      </article>

      <article class="archive-card media-card">
        <div class="media-card-heading">
          <h3>Anime & manga</h3>
          <a href="https://anilist.co/user/Vireon" target="_blank" rel="noopener noreferrer">AniList ↗</a>
        </div>
        <div class="media-stats">
          <div><strong><AnimatedNumber :value="context.live.anime ?? 0" immediate /></strong><span>Anime</span></div>
          <div><strong><AnimatedNumber :value="context.live.animeEpisodes ?? 0" immediate /></strong><span>Episodes</span></div>
          <div><strong><AnimatedNumber :value="context.live.manga ?? 0" immediate /></strong><span>Manga</span></div>
          <div><strong><AnimatedNumber :value="context.live.mangaChapters ?? 0" immediate /></strong><span>Chapters</span></div>
        </div>
        <div v-if="context.live.animeGenres?.length" :ref="context.setGenreListElement" class="genre-list" :class="{ 'is-visible': context.genreBarsVisible }">
          <div v-for="(genre, index) in context.live.animeGenres.slice(0, 5)" :key="genre.genre" class="genre-row">
            <span>{{ genre.genre }}</span>
            <span class="genre-bar"><i :style="{ '--genre-width': context.genreWidth(context.live.animeGenres, genre.count) + '%', transitionDelay: (index * 90) + 'ms' }"></i></span>
          </div>
        </div>
      </article>
    </div>

    <section v-if="context.hasFavoriteCollection" class="favorites-section" aria-label="Favourite collections">
      <div class="favorites-heading"><h3>Favourites</h3></div>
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
            v-for="item in context.favoriteItems"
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
          <p v-if="!context.favoriteItems.length" class="favorites-empty">No favourites</p>
        </div>
      </Transition>
    </section>
  </section>
</template>
