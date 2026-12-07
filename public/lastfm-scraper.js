(() => {
  "use strict";

  const USERNAME = "reasfeetadmirer";
  const PROFILE = "https://www.last.fm/user/" + USERNAME;
  const MIRROR = "https://lfm.xiffy.nl/" + USERNAME;
  const PROXY = "https://api.allorigins.win/raw";
  const nativeFetch = window.fetch.bind(window);
  let activeSnapshot = null;
  let running = false;
  let refreshTimer = 0;
  let controlsMounted = false;

  window.fetch = (input, init) => {
    const rawUrl = typeof input === "string" ? input : input?.url || input?.href || String(input ?? "");
    if (activeSnapshot && rawUrl.includes("lastfm-profile.json")) {
      return Promise.resolve(new Response(JSON.stringify(activeSnapshot), {
        status: 200,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
      }));
    }
    return nativeFetch(input, init);
  };

  const integer = (value) => {
    const digits = String(value ?? "").replace(/[^\d]/g, "");
    if (!digits) return null;
    const count = Number(digits);
    return Number.isSafeInteger(count) && count >= 0 ? count : null;
  };
  const clean = (value) => String(value ?? "").replace(/\s+/g, " ").trim();
  const normalized = (value) => clean(value).toLocaleLowerCase();
  const childText = (node, name) => {
    const child = Array.from(node?.children || []).find((item) => item.localName?.toLowerCase() === name.toLowerCase());
    return clean(child?.textContent);
  };
  const setStatus = (message, state = "idle") => {
    const status = document.querySelector(".lastfm-scraper-status");
    if (status) {
      status.textContent = message;
      status.dataset.state = state;
    }
  };
  const ensureStats = () => {
    let panel = document.querySelector(".lastfm-total-stats");
    if (panel) return panel;
    const anchor = document.querySelector(".listening-main");
    if (!anchor) return null;
    panel = document.createElement("div");
    panel.className = "lastfm-total-stats";
    panel.setAttribute("aria-label", "Last.fm lifetime listening totals");
    for (const [key, label] of [
      ["scrobbles", "TOTAL SCROBBLES"],
      ["artists", "ARTISTS"],
      ["albums", "ALBUMS"],
      ["tracks", "TRACKS"]
    ]) {
      const card = document.createElement("article");
      card.className = "lastfm-total-stat";
      card.dataset.stat = key;
      const caption = document.createElement("span");
      caption.textContent = label;
      const value = document.createElement("strong");
      value.textContent = "—";
      card.append(caption, value);
      panel.append(card);
    }
    anchor.parentElement?.insertBefore(panel, anchor);
    return panel;
  };
  const updateStats = (data) => {
    const panel = ensureStats();
    if (!panel) return;
    const values = {
      scrobbles: data?.profile?.scrobbles,
      artists: data?.profile?.artists,
      albums: data?.profile?.albums,
      tracks: data?.profile?.tracks
    };
    for (const [key, value] of Object.entries(values)) {
      const target = panel.querySelector('[data-stat="' + key + '"] strong');
      if (!target) continue;
      const count = integer(value);
      const formatted = count === null ? "—" : new Intl.NumberFormat().format(count);
      if (target.textContent !== formatted) target.textContent = formatted;
    }
  };
  const addStyles = () => {
    if (document.getElementById("vireon-lastfm-scraper-style")) return;
    const style = document.createElement("style");
    style.id = "vireon-lastfm-scraper-style";
    style.textContent = [
      ".lastfm-scraper-control{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap}",
      ".lastfm-scrape-button{appearance:none;border:1px solid #ffffff2b;border-radius:999px;padding:8px 12px;background:#ffffff0a;color:inherit;font:600 9px/1.2 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.1em;cursor:pointer;transition:background .2s,border-color .2s,opacity .2s}",
      ".lastfm-scrape-button:hover{background:#ffffff16;border-color:#ffffff65}",
      ".lastfm-scrape-button:focus-visible{outline:2px solid currentColor;outline-offset:3px}",
      ".lastfm-scrape-button:disabled{opacity:.5;cursor:progress}",
      ".lastfm-scraper-status{font:8px/1.3 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.08em;color:#ffffff85}",
      ".lastfm-scraper-status[data-state=error]{color:#ff9c9c}",
      ".lastfm-scraper-status[data-state=working]{color:#d6d6d6}",
      ".lastfm-total-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:16px 0 20px}",
      ".lastfm-total-stat{min-width:0;display:grid;gap:8px;padding:13px 12px;border:1px solid #ffffff18;border-radius:13px;background:#ffffff05}",
      ".lastfm-total-stat>span{font:8px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.1em;color:#ffffff80}",
      ".lastfm-total-stat>strong{font:600 clamp(16px,2.2vw,23px)/1.1 system-ui,sans-serif;letter-spacing:-.04em;font-variant-numeric:tabular-nums;color:#f4f4f4;overflow-wrap:anywhere}",
      "@media(max-width:640px){.lastfm-total-stats{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.lastfm-total-stat{padding:11px 10px}}"
    ].join("");
    document.head.append(style);
  };
  const mountControls = () => {
    if (controlsMounted) return;
    const links = document.querySelector(".music-service-links");
    if (!links) return;
    addStyles();
    ensureStats();
    const wrapper = document.createElement("span");
    wrapper.className = "lastfm-scraper-control";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "lastfm-scrape-button";
    button.textContent = "REFRESH LAST.FM";
    button.setAttribute("aria-label", "Refresh listening statistics directly from Last.fm");
    const status = document.createElement("span");
    status.className = "lastfm-scraper-status";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    status.textContent = "LIVE SCRAPER";
    button.addEventListener("click", () => refresh(button));
    wrapper.append(button, status);
    links.append(wrapper);
    controlsMounted = true;
  };
  const fetchText = async (target, signal) => {
    const url = new URL(PROXY);
    url.searchParams.set("url", target);
    url.searchParams.set("_", String(Date.now()));
    const response = await nativeFetch(url, { cache: "no-store", signal });
    if (!response.ok) throw new Error("Last.fm proxy returned HTTP " + response.status);
    const content = await response.text();
    if (!content.trim()) throw new Error("Last.fm returned an empty page");
    return content;
  };
  const parseMetadata = (markup) => {
    const doc = new DOMParser().parseFromString(markup, "text/html");
    const values = {};
    for (const item of doc.querySelectorAll(".header-metadata-item")) {
      const label = normalized(item.querySelector(".header-metadata-title")?.textContent);
      const value = integer(item.querySelector(".header-metadata-display")?.textContent || item.querySelector("p")?.textContent);
      if (value === null) continue;
      if (["scrobbles", "scrobble count", "total scrobbles"].includes(label)) values.scrobbles = value;
      if (["artists", "artist"].includes(label)) values.artists = value;
      if (["albums", "album"].includes(label)) values.albums = value;
      if (["tracks", "track"].includes(label)) values.tracks = value;
      if (label === "loved tracks") values.lovedTracks = value;
    }
    return { doc, values };
  };
  const parseFeed = (markup) => {
    const doc = new DOMParser().parseFromString(markup, "application/xml");
    if (doc.querySelector("parsererror")) throw new Error("Last.fm returned malformed RSS");
    const channel = Array.from(doc.documentElement.children).find((node) => node.localName.toLowerCase() === "channel");
    if (!channel) throw new Error("Last.fm RSS channel was missing");
    const total = integer(childText(channel, "total"));
    const items = Array.from(channel.children).filter((node) => node.localName.toLowerCase() === "item");
    const tracks = items.flatMap((item, index) => {
      const name = childText(item, "track");
      const artist = childText(item, "artist");
      if (!name || !artist) return [];
      const pubDate = childText(item, "pubDate");
      const rawTimestamp = integer(childText(item, "date_uts"));
      const timestamp = rawTimestamp ?? (pubDate && Number.isFinite(Date.parse(pubDate)) ? Math.floor(Date.parse(pubDate) / 1000) : null);
      const nowPlayingMarker = [
        item.getAttribute("nowplaying"), item.getAttribute("nowPlaying"),
        item.getAttribute("data-nowplaying"), item.getAttribute("data-now-playing"),
        childText(item, "nowplaying")
      ].join(" ").toLowerCase().split(/\s+/);
      const enclosure = Array.from(item.children).find((node) => node.localName.toLowerCase() === "enclosure");
      const url = childText(item, "track_url") || childText(item, "link");
      return [{
        name, artist,
        ...(childText(item, "album") ? { album: childText(item, "album") } : {}),
        ...(url ? { url } : {}),
        ...(enclosure?.getAttribute("url") ? { image: enclosure.getAttribute("url") } : {}),
        nowPlaying: ["1", "true", "yes"].some((flag) => nowPlayingMarker.includes(flag)) || (index === 0 && !pubDate && timestamp === null),
        ...(timestamp !== null ? { timestamp } : {})
      }];
    });
    return { total, items, tracks };
  };
  const parseArtistFeed = (feed) => feed.items.flatMap((item) => {
    const name = childText(item, "artist") || childText(item, "title");
    const playcount = integer(childText(item, "playcount"));
    return name && playcount !== null ? [{ name, playcount }] : [];
  });
  const parseTrackFeed = (feed) => feed.items.flatMap((item) => {
    const name = childText(item, "track");
    const artist = childText(item, "artist");
    const playcount = integer(childText(item, "playcount"));
    const enclosure = Array.from(item.children).find((node) => node.localName.toLowerCase() === "enclosure");
    if (!name || !artist || playcount === null) return [];
    const url = childText(item, "track_url") || childText(item, "link");
    return [{
      name, artist, playcount,
      ...(childText(item, "album") ? { album: childText(item, "album") } : {}),
      ...(url ? { url } : {}),
      ...(enclosure?.getAttribute("url") ? { image: enclosure.getAttribute("url") } : {})
    }];
  });
  const chartRows = (markup, artistHint) => {
    const doc = new DOMParser().parseFromString(markup, "text/html");
    return Array.from(doc.querySelectorAll("tr.chartlist-row")).flatMap((row) => {
      const nameNode = row.querySelector(".chartlist-name");
      const image = row.querySelector("td.chartlist-image img,.chartlist-image img");
      const name = clean(nameNode?.textContent || row.querySelector("[data-track-name]")?.getAttribute("data-track-name"));
      const artist = clean(row.querySelector(".chartlist-artist")?.textContent || row.querySelector("[data-artist-name]")?.getAttribute("data-artist-name") || artistHint);
      const countNode = row.querySelector(".chartlist-count-bar-value,.chartlist-count-bar-slug");
      const playcount = integer(row.getAttribute("data-playcount") || row.getAttribute("data-count") || countNode?.getAttribute("data-stat-value") || countNode?.getAttribute("title") || countNode?.textContent);
      if (!name || !artist || playcount === null) return [];
      return [{ name, artist, playcount, ...(image?.getAttribute("alt") ? { album: image.getAttribute("alt") } : {}) }];
    });
  };
  const matchPlaycount = (items, name, artist) => items.find((item) =>
    normalized(item.name) === normalized(name) &&
    (!item.artist || normalized(item.artist) === normalized(artist))
  )?.playcount ?? null;
  const scrape = async () => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 25_000);
    try {
      const urls = {
        profile: PROFILE,
        albums: PROFILE + "/library/albums?date_preset=ALL",
        tracks: PROFILE + "/library/tracks?date_preset=ALL"
      };
      const [profileHtml, albumHtml, trackHtml, recentXml, artistsXml, tracksXml, lovedXml] = await Promise.all([
        fetchText(urls.profile, controller.signal),
        fetchText(urls.albums, controller.signal),
        fetchText(urls.tracks, controller.signal),
        nativeFetch(MIRROR + "?_=" + Date.now(), { cache: "no-store", signal: controller.signal }).then(async (r) => { if (!r.ok) throw new Error("Recent Last.fm feed unavailable"); return r.text(); }),
        nativeFetch(MIRROR + "/topartists?period=overall&_=" + Date.now(), { cache: "no-store", signal: controller.signal }).then(async (r) => { if (!r.ok) throw new Error("Top artists feed unavailable"); return r.text(); }),
        nativeFetch(MIRROR + "/toptracks?period=overall&_=" + Date.now(), { cache: "no-store", signal: controller.signal }).then(async (r) => { if (!r.ok) throw new Error("Top tracks feed unavailable"); return r.text(); }),
        nativeFetch(MIRROR + "/loved?_=" + Date.now(), { cache: "no-store", signal: controller.signal }).then(async (r) => { if (!r.ok) throw new Error("Loved tracks feed unavailable"); return r.text(); })
      ]);
      const profile = parseMetadata(profileHtml).values;
      const albumPage = parseMetadata(albumHtml).values;
      const trackPage = parseMetadata(trackHtml).values;
      const recentFeed = parseFeed(recentXml);
      const artistsFeed = parseFeed(artistsXml);
      const tracksFeed = parseFeed(tracksXml);
      const lovedFeed = parseFeed(lovedXml);
      const recentTracks = recentFeed.tracks;
      const current = recentTracks[0] || null;
      const topArtists = parseArtistFeed(artistsFeed);
      const topTracks = parseTrackFeed(tracksFeed);
      let artistAlbums = [];
      let artistTracks = [];
      if (current?.artist) {
        const encodedArtist = encodeURIComponent(current.artist).replace(/%20/g, "+");
        const artistBase = PROFILE + "/library/music/" + encodedArtist;
        const [artistAlbumsHtml, artistTracksHtml] = await Promise.all([
          fetchText(artistBase + "/+albums?date_preset=ALL", controller.signal),
          fetchText(artistBase + "/+tracks?date_preset=ALL", controller.signal)
        ]);
        artistAlbums = chartRows(artistAlbumsHtml, current.artist);
        artistTracks = chartRows(artistTracksHtml, current.artist);
      }
      const scrobbles = profile.scrobbles ?? albumPage.scrobbles ?? trackPage.scrobbles ?? recentFeed.total;
      const artists = profile.artists ?? albumPage.artists ?? trackPage.artists ?? artistsFeed.total;
      const albums = albumPage.albums ?? profile.albums ?? trackPage.albums;
      const tracks = trackPage.tracks ?? profile.tracks ?? albumPage.tracks;
      if (scrobbles === null || scrobbles === undefined || artists === null || artists === undefined) {
        throw new Error("Last.fm did not expose its lifetime scrobble and artist totals");
      }
      const track = current;
      const snapshot = {
        schemaVersion: 8,
        generatedAt: new Date().toISOString(),
        sourceUrl: PROFILE,
        sourceType: "Live Last.fm profile, library and RSS scrape",
        profile: {
          scrobbles, artists,
          ...(albums !== null && albums !== undefined ? { albums } : {}),
          ...(tracks !== null && tracks !== undefined ? { tracks } : {}),
          ...(profile.lovedTracks ?? lovedFeed.total) !== null ? { lovedTracks: profile.lovedTracks ?? lovedFeed.total } : {}
        },
        recentTrack: track,
        recentTracks,
        topArtists,
        topTracks,
        currentTrackPlays: track ? {
          artist: topArtists.find((item) => normalized(item.name) === normalized(track.artist))?.playcount ?? null,
          album: track.album ? matchPlaycount(artistAlbums, track.album, track.artist) : null,
          track: matchPlaycount(artistTracks, track.name, track.artist) ?? matchPlaycount(topTracks, track.name, track.artist)
        } : { artist: null, album: null, track: null }
      };
      return snapshot;
    } finally {
      window.clearTimeout(timeout);
    }
  };
  const refresh = async (button) => {
    if (running) return;
    running = true;
    if (button) button.disabled = true;
    setStatus("SCRAPING LAST.FM", "working");
    try {
      const snapshot = await scrape();
      activeSnapshot = snapshot;
      window.__VIREON_LASTFM_SNAPSHOT = snapshot;
      updateStats(snapshot);
      window.dispatchEvent(new Event("focus"));
      window.dispatchEvent(new CustomEvent("vireon:lastfm-updated", { detail: snapshot }));
      const date = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" }).format(new Date(snapshot.generatedAt));
      setStatus("UPDATED " + date, "ready");
    } catch (error) {
      setStatus(error?.name === "AbortError" ? "SCRAPE TIMED OUT" : "SCRAPE UNAVAILABLE", "error");
      console.warn("[Vireon] Last.fm browser scrape failed:", error);
    } finally {
      running = false;
      if (button) button.disabled = false;
    }
  };
  const mountWhenReady = () => {
    mountControls();
    if (!controlsMounted) window.setTimeout(mountWhenReady, 500);
  };
  window.addEventListener("load", () => {
    mountWhenReady();
    const statsObserver = new MutationObserver(() => {
      if (activeSnapshot) updateStats(activeSnapshot);
    });
    statsObserver.observe(document.body, { childList: true, characterData: true, subtree: true });
    nativeFetch("/lastfm-profile.json?ts=" + Date.now(), { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => { if (data) updateStats(data); })
      .catch(() => {});
    window.setTimeout(() => { const button = document.querySelector(".lastfm-scrape-button"); void refresh(button); }, 1800);
    refreshTimer = window.setInterval(() => {
      if (document.visibilityState === "visible") void refresh(document.querySelector(".lastfm-scrape-button"));
    }, 3 * 60_000);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && !controlsMounted) mountWhenReady();
  });
})();