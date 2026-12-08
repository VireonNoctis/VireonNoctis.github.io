#![cfg(target_arch = "wasm32")]

use base64::{engine::general_purpose::STANDARD, Engine as _};
use js_sys::{Function, Reflect, Uint8Array};
use scraper::{Html, Selector};
use serde_json::{json, Value};
use std::collections::HashMap;
use url::{form_urlencoded, Url};
use wasm_bindgen::{JsCast, JsValue};
use worker::*;

const LASTFM_PROFILE: &str = "https://www.last.fm/user/reasfeetadmirer";
const SPOTIFY_AUTHORIZE: &str = "https://accounts.spotify.com/authorize";
const SPOTIFY_TOKEN: &str = "https://accounts.spotify.com/api/token";
const SPOTIFY_PLAYBACK: &str = "https://api.spotify.com/v1/me/player";
const LASTFM_BROWSER_USER_AGENT: &str = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

#[event(fetch, respond_with_errors)]
pub async fn main(mut req: Request, env: Env, _ctx: Context) -> Result<Response> {
    let allowed_origin = env
        .var("ALLOWED_ORIGIN")
        .map(|value| value.to_string())
        .unwrap_or_else(|_| "https://vireonnoctis.github.io".to_owned());

    if req.method() == Method::Options {
        return Ok(Response::empty()?
            .with_status(204)
            .with_headers(cors_headers(&allowed_origin)?));
    }

    match (req.method(), req.path().as_str()) {
        (Method::Get, "/health") => {
            json_response(json!({"ok": true, "service": "vireon-media"}), &allowed_origin)
        }
        (Method::Get, "/api/media") => {
            let refresh = req
                .url()?
                .query_pairs()
                .any(|(key, value)| key == "refresh" && value == "1");
            json_response(media_snapshot(&env, refresh).await, &allowed_origin)
        }
        (Method::Post, "/auth/spotify/start") => spotify_authorize(&mut req, &env, &allowed_origin).await,
        (Method::Get, "/auth/spotify/callback") => spotify_callback(&req, &env).await,
        _ => text_error("Not found", 404, &allowed_origin),
    }
}

fn cors_headers(origin: &str) -> Result<Headers> {
    let headers = Headers::new();
    headers.set("Access-Control-Allow-Origin", origin)?;
    headers.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")?;
    headers.set("Access-Control-Allow-Headers", "Content-Type")?;
    headers.set("Access-Control-Max-Age", "86400")?;
    headers.set("Vary", "Origin")?;
    headers.set("Cache-Control", "no-store")?;
    Ok(headers)
}

fn json_response(payload: Value, origin: &str) -> Result<Response> {
    let headers = cors_headers(origin)?;
    headers.set("Content-Type", "application/json; charset=utf-8")?;
    Ok(Response::from_json(&payload)?.with_headers(headers))
}

fn text_error(message: &str, status: u16, origin: &str) -> Result<Response> {
    let headers = cors_headers(origin)?;
    headers.set("Content-Type", "text/plain; charset=utf-8")?;
    Ok(Response::error(message, status)?.with_headers(headers))
}

fn now_ms() -> f64 {
    js_sys::Date::now()
}

fn now_iso() -> String {
    js_sys::Date::new_0().to_iso_string().into()
}

fn error(message: impl Into<String>) -> Error {
    Error::RustError(message.into())
}

fn constant_time_eq(left: &str, right: &str) -> bool {
    if left.len() != right.len() {
        return false;
    }
    left.bytes()
        .zip(right.bytes())
        .fold(0_u8, |difference, (a, b)| difference | (a ^ b))
        == 0
}

fn count(value: &str) -> Option<u64> {
    let digits = value
        .chars()
        .filter(|character| character.is_ascii_digit())
        .collect::<String>();
    if digits.is_empty() {
        None
    } else {
        digits.parse::<u64>().ok()
    }
}

fn clean(value: &str) -> String {
    value.split_whitespace().collect::<Vec<_>>().join(" ")
}

fn normalized(value: &str) -> String {
    clean(value).to_lowercase()
}

fn html_text(element: scraper::ElementRef<'_>) -> String {
    clean(&element.text().collect::<Vec<_>>().join(" "))
}

fn metadata(markup: &str) -> HashMap<String, u64> {
    let document = Html::parse_document(markup);
    let item_selector = Selector::parse(".header-metadata-item, .metadata-item")
        .expect("metadata item selector");
    let label_selector = Selector::parse(".header-metadata-title, .metadata-title")
        .expect("metadata label selector");
    let value_selector = Selector::parse(
        ".header-metadata-display, .metadata-display, p[data-top-item-count]",
    )
    .expect("metadata value selector");
    let mut output = HashMap::new();

    for item in document.select(&item_selector) {
        let label = item.select(&label_selector).next().map(html_text).unwrap_or_default();
        let value = item.select(&value_selector).next().map(html_text).and_then(|value| count(&value));
        let Some(value) = value else { continue };
        let key = match normalized(&label).as_str() {
            "scrobbles" | "scrobble count" | "total scrobbles" => "scrobbles",
            "artists" | "artist" | "artists scrobbled" => "artists",
            "albums" | "album" | "albums scrobbled" => "albums",
            "tracks" | "track" | "tracks scrobbled" => "tracks",
            "loved tracks" => "lovedTracks",
            _ => continue,
        };
        output.insert(key.to_owned(), value);
    }
    output
}

fn recent_track(markup: &str) -> Option<Value> {
    let document = Html::parse_document(markup);
    let row_selector = Selector::parse("tr.chartlist-row").expect("recent row selector");
    let name_selector = Selector::parse(".chartlist-name").expect("recent track selector");
    let artist_selector = Selector::parse(".chartlist-artist").expect("recent artist selector");
    let name_link_selector = Selector::parse(".chartlist-name a").expect("track link selector");
    let data_artist_selector = Selector::parse("a[data-artist-name]").expect("artist data selector");
    let image_selector = Selector::parse(".chartlist-image img").expect("artwork selector");
    let mut candidates = Vec::new();

    for row in document.select(&row_selector) {
        let Some(name) = row.select(&name_selector).next().map(html_text).filter(|v| !v.is_empty()) else { continue };
        let artist = row.select(&artist_selector).next().map(html_text).filter(|v| !v.is_empty())
            .or_else(|| row.select(&data_artist_selector).next()
                .and_then(|node| node.value().attr("data-artist-name"))
                .map(clean).filter(|v| !v.is_empty()));
        let Some(artist) = artist else { continue };
        let classes = row.value().attr("class").unwrap_or_default();
        let explicit = row.value().attr("data-nowplaying")
            .or_else(|| row.value().attr("data-now-playing"))
            .map(|v| matches!(v.to_ascii_lowercase().as_str(), "1" | "true" | "yes"))
            .unwrap_or(false);
        let now_playing = explicit || classes.split_whitespace().any(|class_name| {
            matches!(class_name, "chartlist-row--now-scrobbling" | "chartlist-row--nowplaying" | "chartlist-row--now-playing")
        });
        let timestamp = row.value().attr("data-timestamp").and_then(|v| v.parse::<u64>().ok());
        let image_node = row.select(&image_selector).next();
        let image = image_node.and_then(|node| node.value().attr("src").or_else(|| node.value().attr("data-src")).map(str::to_owned));
        let album = image_node.and_then(|node| node.value().attr("alt")).map(clean).filter(|v| !v.is_empty());
        let url = row.select(&name_link_selector).next().and_then(|node| node.value().attr("href")).map(str::to_owned);
        candidates.push((now_playing, timestamp.unwrap_or_default(), json!({
            "name": name, "artist": artist, "album": album, "url": url,
            "image": image, "nowPlaying": now_playing, "timestamp": timestamp
        })));
    }

    candidates.into_iter()
        .max_by_key(|(playing, timestamp, _)| (*playing, *timestamp))
        .map(|(_, _, track)| track)
}

fn chart_plays(markup: &str, title: &str, artist: &str) -> Option<u64> {
    if title.trim().is_empty() {
        return None;
    }
    let document = Html::parse_document(markup);
    let row_selector = Selector::parse("tr.chartlist-row").expect("chart row selector");
    let name_selector = Selector::parse(".chartlist-name").expect("chart name selector");
    let artist_selector = Selector::parse(".chartlist-artist").expect("chart artist selector");
    let count_selector =
        Selector::parse(".chartlist-count-bar-value, .chartlist-count-bar-slug")
            .expect("chart count selector");

    for row in document.select(&row_selector) {
        let name = row
            .select(&name_selector)
            .next()
            .map(html_text)
            .unwrap_or_default();
        let row_artist = row
            .select(&artist_selector)
            .next()
            .map(html_text)
            .unwrap_or_default();
        let artist_matches = artist.trim().is_empty() || row_artist.is_empty() || normalized(&row_artist) == normalized(artist);
        if normalized(&name) != normalized(title) || !artist_matches {
            continue;
        }
        if let Some(value) = row.value().attr("data-playcount").and_then(count) {
            return Some(value);
        }
        if let Some(value) = row.value().attr("data-count").and_then(count) {
            return Some(value);
        }
        for node in row.select(&count_selector) {
            let attribute = node
                .value()
                .attr("data-stat-value")
                .or_else(|| node.value().attr("title"))
                .or_else(|| node.value().attr("aria-label"));
            if let Some(value) = attribute.and_then(count) {
                return Some(value);
            }
            if let Some(value) = count(&html_text(node)) {
                return Some(value);
            }
        }
    }
    None
}

async fn fetch_text(url: &str, accept: &str) -> Result<String> {
    let mut request = Request::new(url, Method::Get)?;
    request.headers_mut()?.set("User-Agent", LASTFM_BROWSER_USER_AGENT)?;
    request.headers_mut()?.set("Accept", accept)?;
    request.headers_mut()?.set("Accept-Language", "en-US,en;q=0.9")?;
    request.headers_mut()?.set("Cache-Control", "no-cache")?;

    let mut response = Fetch::Request(request).send().await?;
    let status = response.status_code();
    if !(200..300).contains(&status) {
        return Err(error(format!("Upstream request returned HTTP {status}")));
    }
    response.text().await
}

async fn scrape_lastfm(kv: &KvStore, force: bool) -> Result<Value> {
    if !force {
        if let Some(cached) = kv.get("lastfm:snapshot").text().await? {
            if let Ok(snapshot) = serde_json::from_str::<Value>(&cached) { return Ok(snapshot); }
        }
    } else {
        if let Some(last_refresh) = kv.get("lastfm:manual-refresh").text().await? {
            let last_refresh = last_refresh.parse::<f64>().unwrap_or(0.0);
            if now_ms() - last_refresh < 10_000.0 {
                if let Some(cached) = kv.get("lastfm:snapshot").text().await? {
                    if let Ok(snapshot) = serde_json::from_str::<Value>(&cached) { return Ok(snapshot); }
                }
            }
        }
        kv.put("lastfm:manual-refresh", now_ms().to_string())?.expiration_ttl(10).execute().await?;
    }

    // The public all-time pages work without an explicit date filter.
    // Last.fm currently shows a login form for those same pages with a date filter.
    let albums_url = format!("{LASTFM_PROFILE}/library/albums");
    let tracks_url = format!("{LASTFM_PROFILE}/library/tracks");
    let artists_url = format!("{LASTFM_PROFILE}/library/artists");
    let accept = "text/html,application/xhtml+xml";
    let profile_html = fetch_text(LASTFM_PROFILE, accept).await?;
    let album_html = fetch_text(&albums_url, accept).await.unwrap_or_default();
    let track_html = fetch_text(&tracks_url, accept).await.unwrap_or_default();
    let artists_html = fetch_text(&artists_url, accept).await.unwrap_or_default();

    let profile = metadata(&profile_html);
    let album_profile = metadata(&album_html);
    let track_profile = metadata(&track_html);
    let artist_profile = metadata(&artists_html);
    let scrobbles = profile.get("scrobbles").copied();
    let artists = profile.get("artists").or_else(|| artist_profile.get("artists")).copied();
    let albums = album_profile.get("albums").copied();
    let tracks = track_profile.get("tracks").copied();
    let loved_tracks = profile.get("lovedTracks").copied();
    let track = recent_track(&profile_html);

    let (artist_plays, album_plays, track_plays) = if let Some(current) = track.as_ref() {
        let artist = current["artist"].as_str().unwrap_or_default();
        let title = current["name"].as_str().unwrap_or_default();
        let album = current["album"].as_str().unwrap_or_default();
        let artist_plays = chart_plays(&artists_html, artist, "");
        let encoded_artist = form_urlencoded::byte_serialize(artist.as_bytes()).collect::<String>();
        let artist_base = format!("{LASTFM_PROFILE}/library/music/{encoded_artist}");
        let artist_albums = fetch_text(&format!("{artist_base}/+albums"), accept).await.unwrap_or_default();
        let artist_tracks = fetch_text(&format!("{artist_base}/+tracks"), accept).await.unwrap_or_default();
        (artist_plays, chart_plays(&artist_albums, album, artist), chart_plays(&artist_tracks, title, artist))
    } else { (None, None, None) };

    let profile_value = json!({
        "scrobbles": scrobbles, "artists": artists, "albums": albums,
        "tracks": tracks, "lovedTracks": loved_tracks
    });
    let ready = scrobbles.is_some() && artists.is_some();
    let snapshot = json!({
        "status": if ready { "ready" } else { "unavailable" },
        "generatedAt": now_iso(),
        "sourceUrl": LASTFM_PROFILE,
        "sourceType": "Last.fm public profile and all-time library HTML; no API",
        "profile": profile_value,
        "recentTrack": track,
        "currentTrackPlays": {"artist": artist_plays, "album": album_plays, "track": track_plays}
    });
    if ready {
        kv.put("lastfm:snapshot", snapshot.to_string())?.expiration_ttl(15).execute().await?;
    }
    Ok(snapshot)
}

async fn spotify_authorize(
    req: &mut Request,
    env: &Env,
    origin: &str,
) -> Result<Response> {
    let body: Value = req.json().await?;
    let submitted_code = body["code"].as_str().unwrap_or_default();
    let expected_code = env.secret("SPOTIFY_CONNECT_CODE")?.to_string();
    if !constant_time_eq(submitted_code, &expected_code) {
        return text_error("Spotify setup code is invalid", 403, origin);
    }

    let client_id = env.secret("SPOTIFY_CLIENT_ID")?.to_string();
    let kv = env.kv("MEDIA_STATE")?;
    let already_connected = kv
        .get("spotify:owner_connected")
        .text()
        .await?
        .is_some();
    if already_connected {
        return text_error("Spotify is already connected", 409, origin);
    }

    let state = random_hex(32)?;
    kv.put(&format!("spotify:oauth:{state}"), "started")?
        .expiration_ttl(600)
        .execute()
        .await?;

    let mut callback = req.url()?;
    callback.set_path("/auth/spotify/callback");
    callback.set_query(None);
    callback.set_fragment(None);

    let mut authorize = Url::parse(SPOTIFY_AUTHORIZE).map_err(|e| error(e.to_string()))?;
    authorize
        .query_pairs_mut()
        .append_pair("client_id", &client_id)
        .append_pair("response_type", "code")
        .append_pair("redirect_uri", callback.as_str())
        .append_pair("scope", "user-read-playback-state")
        .append_pair("state", &state);

    let payload = json!({"authorizeUrl": authorize.as_str()});
    json_response(payload, origin)
}

async fn spotify_callback(req: &Request, env: &Env) -> Result<Response> {
    let url = req.url()?;
    let query = |name: &str| -> Option<String> {
        url.query_pairs()
            .find(|(key, _)| key == name)
            .map(|(_, value)| value.into_owned())
    };
    let site_url = env
        .var("SITE_URL")
        .map(|value| value.to_string())
        .unwrap_or_else(|_| "https://vireonnoctis.github.io/#interests".to_owned());

    let Some(code) = query("code") else {
        return site_redirect(&site_url, "error");
    };
    let Some(state) = query("state") else {
        return site_redirect(&site_url, "error");
    };

    let kv = env.kv("MEDIA_STATE")?;
    let state_key = format!("spotify:oauth:{state}");
    let valid_state = kv.get(&state_key).text().await?.is_some();
    kv.delete(&state_key).await?;
    if !valid_state {
        return site_redirect(&site_url, "error");
    }

    let mut callback = url.clone();
    callback.set_path("/auth/spotify/callback");
    callback.set_query(None);
    callback.set_fragment(None);

    let client_id = env.secret("SPOTIFY_CLIENT_ID")?.to_string();
    let client_secret = env.secret("SPOTIFY_CLIENT_SECRET")?.to_string();
    let token = request_spotify_token(
        &client_id,
        &client_secret,
        &[
            ("grant_type", "authorization_code"),
            ("code", code.as_str()),
            ("redirect_uri", callback.as_str()),
        ],
    )
    .await?;
    store_spotify_tokens(&kv, &token, None).await?;
    kv.put("spotify:owner_connected", "true")?.execute().await?;
    site_redirect(&site_url, "connected")
}

fn site_redirect(site_url: &str, status: &str) -> Result<Response> {
    let mut destination = Url::parse(site_url).map_err(|e| error(e.to_string()))?;
    destination.query_pairs_mut().append_pair("spotify", status);
    redirect(destination.as_str())
}

fn redirect(location: &str) -> Result<Response> {
    let headers = Headers::new();
    headers.set("Location", location)?;
    headers.set("Cache-Control", "no-store")?;
    Ok(Response::empty()?.with_status(302).with_headers(headers))
}

fn random_hex(length: usize) -> Result<String> {
    let crypto = Reflect::get(&js_sys::global(), &JsValue::from_str("crypto"))
        .map_err(|_| error("Secure random generator is unavailable"))?;
    let random_fn: Function = Reflect::get(&crypto, &JsValue::from_str("getRandomValues"))
        .map_err(|_| error("Secure random generator is unavailable"))?
        .dyn_into()
        .map_err(|_| error("Secure random generator is unavailable"))?;
    let bytes = Uint8Array::new_with_length(length as u32);
    random_fn
        .call1(&crypto, &bytes)
        .map_err(|_| error("Secure random generator failed"))?;
    Ok(bytes
        .to_vec()
        .iter()
        .map(|byte| format!("{byte:02x}"))
        .collect())
}

async fn request_spotify_token(
    client_id: &str,
    client_secret: &str,
    fields: &[(&str, &str)],
) -> Result<Value> {
    let form = form_urlencoded::Serializer::new(String::new())
        .extend_pairs(fields.iter().copied())
        .finish();
    let credentials = STANDARD.encode(format!("{client_id}:{client_secret}"));
    let headers = Headers::new();
    headers.set("Authorization", &format!("Basic {credentials}"))?;
    headers.set("Content-Type", "application/x-www-form-urlencoded")?;
    headers.set("Accept", "application/json")?;

    let mut init = RequestInit::new();
    init.with_method(Method::Post)
        .with_headers(headers)
        .with_body(Some(JsValue::from_str(&form)));
    let request = Request::new_with_init(SPOTIFY_TOKEN, &init)?;
    let mut response = Fetch::Request(request).send().await?;
    let status = response.status_code();
    let body = response.text().await?;
    if !(200..300).contains(&status) {
        return Err(error(format!("Spotify token exchange returned HTTP {status}")));
    }
    serde_json::from_str(&body).map_err(|e| error(format!("Invalid Spotify token response: {e}")))
}

async fn store_spotify_tokens(
    kv: &KvStore,
    payload: &Value,
    previous_refresh: Option<&str>,
) -> Result<String> {
    let access_token = payload["access_token"]
        .as_str()
        .ok_or_else(|| error("Spotify did not return an access token"))?;
    let expires_in = payload["expires_in"].as_u64().unwrap_or(3600);
    let expires_at = now_ms() + (expires_in as f64 * 1000.0);

    kv.put("spotify:access_token", access_token.to_owned())?
        .expiration_ttl(expires_in.saturating_sub(30).max(30))
        .execute()
        .await?;
    kv.put("spotify:access_expires_at", expires_at.to_string())?
        .expiration_ttl(expires_in.saturating_sub(30).max(30))
        .execute()
        .await?;

    if let Some(refresh_token) = payload["refresh_token"].as_str().or(previous_refresh) {
        kv.put("spotify:refresh_token", refresh_token.to_owned())?
            .execute()
            .await?;
    }
    Ok(access_token.to_owned())
}

async fn spotify_access_token(env: &Env, kv: &KvStore) -> Result<Option<String>> {
    let refresh_token = kv.get("spotify:refresh_token").text().await?;
    let Some(refresh_token) = refresh_token else {
        return Ok(None);
    };

    let cached_token = kv.get("spotify:access_token").text().await?;
    let expires_at = kv
        .get("spotify:access_expires_at")
        .text()
        .await?
        .and_then(|value| value.parse::<f64>().ok())
        .unwrap_or(0.0);
    if let Some(token) = cached_token {
        if expires_at > now_ms() + 60_000.0 {
            return Ok(Some(token));
        }
    }

    let client_id = env.secret("SPOTIFY_CLIENT_ID")?.to_string();
    let client_secret = env.secret("SPOTIFY_CLIENT_SECRET")?.to_string();
    let payload = request_spotify_token(
        &client_id,
        &client_secret,
        &[
            ("grant_type", "refresh_token"),
            ("refresh_token", refresh_token.as_str()),
        ],
    )
    .await?;
    let token = store_spotify_tokens(&kv, &payload, Some(&refresh_token)).await?;
    Ok(Some(token))
}

fn empty_spotify(configured: bool) -> Value {
    json!({
        "configured": configured,
        "isPlaying": false,
        "track": null,
        "artist": null,
        "album": null,
        "albumImage": null,
        "url": null,
        "updatedAtMs": now_ms()
    })
}

async fn spotify_snapshot(env: &Env, force: bool) -> Result<Value> {
    let kv = env.kv("MEDIA_STATE")?;
    if !force {
        if let Some(cached) = kv.get("spotify:playback").text().await? {
            if let Ok(snapshot) = serde_json::from_str::<Value>(&cached) {
                return Ok(snapshot);
            }
        }
    } else if let Some(last_refresh) = kv.get("spotify:manual-refresh").text().await? {
        let last_refresh = last_refresh.parse::<f64>().unwrap_or(0.0);
        if now_ms() - last_refresh < 10_000.0 {
            if let Some(cached) = kv.get("spotify:playback").text().await? {
                if let Ok(snapshot) = serde_json::from_str::<Value>(&cached) {
                    return Ok(snapshot);
                }
            }
        }
    }

    if force {
        kv.put("spotify:manual-refresh", now_ms().to_string())?
            .expiration_ttl(10)
            .execute()
            .await?;
    }

    let Some(mut token) = spotify_access_token(env, &kv).await? else {
        return Ok(empty_spotify(false));
    };
    let mut playback = fetch_spotify_playback(&token).await?;
    if playback["statusCode"].as_u64() == Some(401) {
        kv.delete("spotify:access_token").await?;
        kv.delete("spotify:access_expires_at").await?;
        token = spotify_access_token(env, &kv)
            .await?
            .ok_or_else(|| error("Spotify authorization has expired"))?;
        playback = fetch_spotify_playback(&token).await?;
    }

    let snapshot = playback["snapshot"].clone();
    if !snapshot.is_null() {
        kv.put("spotify:playback", snapshot.to_string())?
            .expiration_ttl(12)
            .execute()
            .await?;
    }
    Ok(if snapshot.is_null() {
        empty_spotify(true)
    } else {
        snapshot
    })
}

async fn fetch_spotify_playback(token: &str) -> Result<Value> {
    let mut request = Request::new(SPOTIFY_PLAYBACK, Method::Get)?;
    request
        .headers_mut()?
        .set("Authorization", &format!("Bearer {token}"))?;
    request.headers_mut()?.set("Accept", "application/json")?;
    let mut response = Fetch::Request(request).send().await?;
    let status = response.status_code();

    if status == 204 {
        return Ok(json!({"snapshot": empty_spotify(true)}));
    }
    if status == 401 {
        return Ok(json!({"statusCode": 401, "snapshot": null}));
    }
    if !(200..300).contains(&status) {
        return Ok(json!({"statusCode": status, "snapshot": empty_spotify(true)}));
    }

    let payload: Value = response.json().await?;
    let item_value = if payload["currently_playing_type"] == "track"
        && payload["item"]["type"] == "track"
    {
        payload["item"].clone()
    } else {
        Value::Null
    };
    let item = &item_value;
    let artists = item["artists"]
        .as_array()
        .map(|values| {
            values
                .iter()
                .filter_map(|value| value["name"].as_str())
                .collect::<Vec<_>>()
                .join(", ")
        })
        .unwrap_or_default();
    let album_image = item["album"]["images"]
        .as_array()
        .and_then(|values| values.first())
        .and_then(|value| value["url"].as_str());
    let is_playing = payload["is_playing"].as_bool().unwrap_or(false) && !item.is_null();

    Ok(json!({
        "snapshot": {
            "configured": true,
            "isPlaying": is_playing,
            "track": item["name"],
            "artist": if artists.is_empty() { Value::Null } else { json!(artists) },
            "album": item["album"]["name"],
            "albumImage": album_image,
            "url": item["external_urls"]["spotify"],
            "progressMs": payload["progress_ms"],
            "durationMs": item["duration_ms"],
            "updatedAtMs": now_ms(),
            "albumUrl": item["album"]["external_urls"]["spotify"],
            "albumReleaseDate": item["album"]["release_date"],
            "albumType": item["album"]["album_type"],
            "albumTotalTracks": item["album"]["total_tracks"],
            "trackNumber": item["track_number"],
            "discNumber": item["disc_number"],
            "explicit": item["explicit"],
            "deviceName": payload["device"]["name"],
            "deviceType": payload["device"]["type"],
            "volumePercent": payload["device"]["volume_percent"],
            "shuffleState": payload["shuffle_state"],
            "repeatState": payload["repeat_state"],
            "albumArtists": item["album"]["artists"]
                .as_array()
                .map(|values| values.iter().filter_map(|value| value["name"].as_str()).collect::<Vec<_>>().join(", "))
        }
    }))
}

async fn media_snapshot(env: &Env, force: bool) -> Value {
    let kv = match env.kv("MEDIA_STATE") {
        Ok(kv) => kv,
        Err(_) => return json!({"lastfm": {"status": "unavailable"}, "spotify": empty_spotify(false)}),
    };

    let lastfm = match scrape_lastfm(&kv, force).await {
        Ok(snapshot) => snapshot,
        Err(err) => {
            console_error!("[Vireon] Last.fm request failed: {}", err);
            json!({"status": "unavailable", "profile": {}, "recentTrack": null})
        }
    };
    let spotify = match spotify_snapshot(env, force).await {
        Ok(snapshot) => snapshot,
        Err(err) => {
            console_error!("[Vireon] Spotify request failed: {}", err);
            empty_spotify(false)
        }
    };
    json!({"lastfm": lastfm, "spotify": spotify})
}
