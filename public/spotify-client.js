(() => {
  "use strict";

  const TOKEN_URL = "https://accounts.spotify.com/api/token";
  const AUTHORIZE_URL = "https://accounts.spotify.com/authorize";
  const API_URL = "https://api.spotify.com/v1/me/player/currently-playing";
  const REDIRECT_URI = window.location.origin + window.location.pathname;
  const STORAGE = {
    clientId: "vireon-spotify-client-id",
    accessToken: "vireon-spotify-access-token",
    refreshToken: "vireon-spotify-refresh-token",
    expiresAt: "vireon-spotify-expires-at"
  };
  const nativeFetch = window.fetch.bind(window);
  let snapshot = null;
  let refreshTimer = 0;
  let polling = false;
  let controlsMounted = false;

  window.fetch = (input, init) => {
    const rawUrl = typeof input === "string" ? input : input?.url || input?.href || String(input ?? "");
    if (snapshot && rawUrl.includes("spotify-now-playing.json")) {
      return Promise.resolve(new Response(JSON.stringify(snapshot), {
        status: 200,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
      }));
    }
    return nativeFetch(input, init);
  };

  const get = (key) => {
    try { return localStorage.getItem(key); } catch { return null; }
  };
  const put = (key, value) => {
    try { localStorage.setItem(key, value); } catch { throw new Error("Browser storage is unavailable"); }
  };
  const remove = (key) => { try { localStorage.removeItem(key); } catch {} };
  const randomToken = (length = 64) => {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  };
  const base64Url = (buffer) => btoa(String.fromCharCode(...new Uint8Array(buffer)))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  const challengeFor = async (verifier) => base64Url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
  const emitSnapshot = (next) => {
    snapshot = next;
    window.__VIREON_SPOTIFY_SNAPSHOT = next;
    window.dispatchEvent(new Event("focus"));
    window.dispatchEvent(new CustomEvent("vireon:spotify-updated", { detail: next }));
  };
  const status = (message, error = false) => {
    const node = document.querySelector(".spotify-client-status");
    if (node) {
      node.textContent = message;
      node.dataset.state = error ? "error" : "ready";
    }
  };
  const addStyles = () => {
    if (document.getElementById("vireon-spotify-client-style")) return;
    const style = document.createElement("style");
    style.id = "vireon-spotify-client-style";
    style.textContent = [
      ".spotify-client-control{display:inline-flex;align-items:center;gap:7px;flex-wrap:wrap}",
      ".spotify-client-button{appearance:none;border:1px solid #ffffff2b;border-radius:999px;padding:8px 12px;background:#ffffff0a;color:inherit;font:600 9px/1.2 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.1em;cursor:pointer;transition:background .2s,border-color .2s}",
      ".spotify-client-button:hover{background:#ffffff16;border-color:#ffffff65}",
      ".spotify-client-button:focus-visible{outline:2px solid currentColor;outline-offset:3px}",
      ".spotify-client-status{font:8px/1.3 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.08em;color:#ffffff85}",
      ".spotify-client-status[data-state=error]{color:#ff9c9c}",
      ".spotify-client-dialog{width:min(420px,calc(100vw - 32px));border:1px solid #ffffff2a;border-radius:20px;padding:24px;background:#101116;color:#f3f3f3;box-shadow:0 28px 100px #000b}",
      ".spotify-client-dialog::backdrop{background:#000b;backdrop-filter:blur(8px)}",
      ".spotify-client-dialog h3{font:600 18px/1.2 system-ui,sans-serif;letter-spacing:-.03em;margin:0 0 8px}",
      ".spotify-client-dialog p{font:12px/1.6 system-ui,sans-serif;color:#a4a5aa;margin:0 0 16px}",
      ".spotify-client-dialog label{display:block;font:10px/1.5 ui-monospace,monospace;letter-spacing:.1em;margin:14px 0 7px}",
      ".spotify-client-dialog input{width:100%;border:1px solid #ffffff28;border-radius:9px;padding:11px 12px;background:#ffffff08;color:#fff;font:13px system-ui,sans-serif}",
      ".spotify-client-dialog input:focus{outline:2px solid #ffffff80;outline-offset:2px}",
      ".spotify-client-dialog .spotify-client-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:18px}",
      ".spotify-client-dialog button{border:1px solid #ffffff30;border-radius:999px;padding:9px 14px;font:600 10px ui-monospace,monospace;letter-spacing:.08em}",
      ".spotify-client-dialog button[type=submit]{background:#f2f2f2;color:#101116;border-color:#f2f2f2}"
    ].join("");
    document.head.append(style);
  };
  const mountControls = () => {
    if (controlsMounted) return;
    const links = document.querySelector(".music-service-links");
    if (!links) return;
    addStyles();
    const wrapper = document.createElement("span");
    wrapper.className = "spotify-client-control";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "spotify-client-button";
    button.textContent = get(STORAGE.refreshToken) ? "SPOTIFY / CONNECTED" : "CONNECT SPOTIFY";
    button.addEventListener("click", async () => {
      if (get(STORAGE.refreshToken)) {
        await pollPlayback();
      } else if (get(STORAGE.clientId)) {
        await beginAuthorization();
      } else {
        openSetup();
      }
    });
    const label = document.createElement("span");
    label.className = "spotify-client-status";
    label.setAttribute("role", "status");
    label.setAttribute("aria-live", "polite");
    label.textContent = get(STORAGE.refreshToken) ? "READY" : "OPTIONAL";
    wrapper.append(button, label);
    links.append(wrapper);
    controlsMounted = true;
  };
  const openSetup = () => {
    addStyles();
    let dialog = document.querySelector(".spotify-client-dialog");
    if (!dialog) {
      dialog = document.createElement("dialog");
      dialog.className = "spotify-client-dialog";
      dialog.innerHTML = [
        "<form method='dialog' class='spotify-client-form'>",
        "<h3>Connect Spotify.</h3>",
        "<p>Use a public Client ID with Authorization Code + PKCE. The site never asks for or stores a client secret.</p>",
        "<label for='spotify-client-id'>SPOTIFY CLIENT ID</label>",
        "<input id='spotify-client-id' name='clientId' autocomplete='off' spellcheck='false' required maxlength='128' />",
        "<p>Set this exact redirect URI in your Spotify app:<br><code></code></p>",
        "<div class='spotify-client-actions'><button value='cancel'>CANCEL</button><button type='submit' value='connect'>SAVE & CONNECT</button></div>",
        "</form>"
      ].join("");
      dialog.querySelector("code").textContent = REDIRECT_URI;
      dialog.addEventListener("close", () => {
        if (dialog.returnValue !== "connect") return;
        const clientId = dialog.querySelector("input").value.trim();
        if (!clientId) return;
        put(STORAGE.clientId, clientId);
        void beginAuthorization();
      });
      document.body.append(dialog);
    }
    dialog.querySelector("input").value = get(STORAGE.clientId) || "";
    dialog.showModal();
  };
  const tokenRequest = async (params) => {
    const response = await nativeFetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(params)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.access_token) throw new Error(data.error_description || "Spotify token exchange failed");
    put(STORAGE.accessToken, data.access_token);
    put(STORAGE.expiresAt, String(Date.now() + Number(data.expires_in || 3600) * 1000));
    if (data.refresh_token) put(STORAGE.refreshToken, data.refresh_token);
    return data.access_token;
  };
  const beginAuthorization = async () => {
    const clientId = get(STORAGE.clientId);
    if (!clientId) { openSetup(); return; }
    const verifier = randomToken(48);
    const state = randomToken(24);
    sessionStorage.setItem("vireon-spotify-code-verifier", verifier);
    sessionStorage.setItem("vireon-spotify-oauth-state", state);
    const challenge = await challengeFor(verifier);
    const params = new URLSearchParams({
      client_id: clientId,
      response_type: "code",
      redirect_uri: REDIRECT_URI,
      scope: "user-read-currently-playing",
      code_challenge_method: "S256",
      code_challenge: challenge,
      state
    });
    window.location.assign(AUTHORIZE_URL + "?" + params.toString());
  };
  const finishAuthorization = async () => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const returnedState = params.get("state");
    if (!code && !params.has("error")) return;
    const expectedState = sessionStorage.getItem("vireon-spotify-oauth-state");
    const verifier = sessionStorage.getItem("vireon-spotify-code-verifier");
    sessionStorage.removeItem("vireon-spotify-oauth-state");
    sessionStorage.removeItem("vireon-spotify-code-verifier");
    window.history.replaceState({}, document.title, REDIRECT_URI);
    if (params.has("error")) { status("SPOTIFY AUTHORIZATION DENIED", true); return; }
    if (!code || !returnedState || returnedState !== expectedState || !verifier || !get(STORAGE.clientId)) {
      status("SPOTIFY SIGN-IN COULD NOT BE VERIFIED", true);
      return;
    }
    status("CONNECTING SPOTIFY");
    try {
      await tokenRequest({
        grant_type: "authorization_code",
        code,
        redirect_uri: REDIRECT_URI,
        client_id: get(STORAGE.clientId),
        code_verifier: verifier
      });
      const button = document.querySelector(".spotify-client-button");
      if (button) button.textContent = "SPOTIFY / CONNECTED";
      status("CONNECTED");
      await pollPlayback();
    } catch (error) {
      status("SPOTIFY CONNECTION FAILED", true);
      console.warn("[Vireon] Spotify authorization failed:", error);
    }
  };
  const accessToken = async () => {
    const expiresAt = Number(get(STORAGE.expiresAt) || 0);
    const current = get(STORAGE.accessToken);
    if (current && expiresAt > Date.now() + 60_000) return current;
    const refreshToken = get(STORAGE.refreshToken);
    if (!refreshToken) throw new Error("Spotify is not connected");
    return tokenRequest({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
      client_id: get(STORAGE.clientId)
    });
  };
  const requestPlayback = async (token) => nativeFetch(API_URL, {
    headers: { Authorization: "Bearer " + token },
    cache: "no-store"
  });
  const pollPlayback = async () => {
    if (polling || !get(STORAGE.refreshToken)) return;
    polling = true;
    try {
      let token = await accessToken();
      let response = await requestPlayback(token);
      if (response.status === 401) {
        remove(STORAGE.accessToken);
        remove(STORAGE.expiresAt);
        token = await accessToken();
        response = await requestPlayback(token);
      }
      if (response.status === 204) {
        emitSnapshot({
          configured: true, isPlaying: false, track: null, artist: null, album: null,
          albumImage: null, url: null, updatedAtMs: Date.now()
        });
      } else if (response.ok) {
        const data = await response.json();
        const item = data.currently_playing_type === "track" && data.item?.type === "track" ? data.item : null;
        const artist = item?.artists?.map((value) => value.name).filter(Boolean).join(", ") || null;
        emitSnapshot({
          configured: true,
          isPlaying: Boolean(data.is_playing && item),
          track: item?.name || null,
          artist,
          album: item?.album?.name || null,
          albumImage: item?.album?.images?.[0]?.url || null,
          url: item?.external_urls?.spotify || null,
          progressMs: Number.isFinite(data.progress_ms) ? data.progress_ms : null,
          durationMs: Number.isFinite(item?.duration_ms) ? item.duration_ms : null,
          updatedAtMs: Date.now(),
          albumUrl: item?.album?.external_urls?.spotify || null,
          albumReleaseDate: item?.album?.release_date || null,
          albumType: item?.album?.album_type || null,
          albumTotalTracks: Number.isFinite(item?.album?.total_tracks) ? item.album.total_tracks : null,
          trackNumber: Number.isFinite(item?.track_number) ? item.track_number : null,
          discNumber: Number.isFinite(item?.disc_number) ? item.disc_number : null,
          explicit: typeof item?.explicit === "boolean" ? item.explicit : null,
          deviceName: data.device?.name || null,
          deviceType: data.device?.type || null,
          volumePercent: Number.isFinite(data.device?.volume_percent) ? data.device.volume_percent : null,
          shuffleState: typeof data.shuffle_state === "boolean" ? data.shuffle_state : null,
          repeatState: data.repeat_state || null,
          albumArtists: item?.album?.artists?.map((value) => value.name).filter(Boolean).join(", ") || null
        });
      } else if (response.status === 401 || response.status === 403) {
        status("SPOTIFY ACCESS NEEDS RECONNECT", true);
      } else {
        status("SPOTIFY API " + response.status, true);
      }
    } catch (error) {
      status("SPOTIFY TEMPORARILY UNAVAILABLE", true);
      console.warn("[Vireon] Spotify playback refresh failed:", error);
    } finally {
      polling = false;
    }
  };
  const startPolling = () => {
    if (refreshTimer) window.clearInterval(refreshTimer);
    void pollPlayback();
    refreshTimer = window.setInterval(() => {
      if (document.visibilityState === "visible") void pollPlayback();
    }, 30_000);
  };
  const mountWhenReady = () => {
    mountControls();
    if (!controlsMounted) window.setTimeout(mountWhenReady, 500);
  };
  window.addEventListener("load", () => {
    mountWhenReady();
    void finishAuthorization().then(() => {
      if (get(STORAGE.refreshToken)) startPolling();
    });
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && get(STORAGE.refreshToken)) void pollPlayback();
  });
})();