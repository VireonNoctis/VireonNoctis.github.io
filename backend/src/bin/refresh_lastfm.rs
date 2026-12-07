use chrono::{DateTime, SecondsFormat, Utc};
use reqwest::Client;
use roxmltree::{Document, Node};
use scraper::{ElementRef, Html, Selector};
use serde_json::{json, Map, Value};
use std::{
    collections::{HashMap, HashSet},
    fs,
    path::Path,
    time::Duration,
};
use tokio::time::sleep;

const PROFILE_URL: &str = "https://www.last.fm/user/reasfeetadmirer";
const ALBUM_LIBRARY_URL: &str = "https://www.last.fm/user/reasfeetadmirer/library/albums?date_preset=ALL";
const TRACK_LIBRARY_URL: &str = "https://www.last.fm/user/reasfeetadmirer/library/tracks?date_preset=ALL";
const MIRROR_URL: &str = "https://lfm.xiffy.nl/reasfeetadmirer";
const OUTPUT: &str = "public/lastfm-profile.json";
const USER_AGENT: &str = "VireonPortfolioStats/4.0 (+https://vireonnoctis.github.io/)";

#[derive(Clone, Debug, Default, PartialEq)]
struct Track {
    name: String,
    artist: String,
    album: Option<String>,
    url: Option<String>,
    image: Option<String>,
    now_playing: bool,
    timestamp: Option<i64>,
    playcount: Option<u64>,
}

#[derive(Clone, Debug, Default)]
struct ParsedPage {
    profile: HashMap<String, u64>,
    recent_tracks: Vec<Track>,
    chart_items: Vec<Track>,
}

#[derive(Clone, Debug, Default)]
struct FeedItem {
    fields: HashMap<String, String>,
    attributes: HashMap<String, String>,
    enclosure: Option<String>,
}

#[derive(Clone, Debug, Default)]
struct Feed {
    total: Option<u64>,
    items: Vec<FeedItem>,
}

fn clean(value: &str) -> String {
    value.split_whitespace().collect::<Vec<_>>().join(" ")
}

fn normalized(value: &str) -> String {
    clean(value).to_lowercase()
}

fn parse_count(value: &str) -> Option<u64> {
    let digits = value
        .chars()
        .filter(|character| character.is_ascii_digit())
        .collect::<String>();
    if digits.is_empty() {
        return None;
    }
    digits.parse::<u64>().ok()
}

fn selector(value: &str) -> Selector {
    Selector::parse(value).expect("static HTML selector must be valid")
}

fn element_text(element: ElementRef<'_>) -> String {
    clean(&element.text().collect::<Vec<_>>().join(" "))
}

fn attr_count(element: ElementRef<'_>, names: &[&str]) -> Option<u64> {
    names
        .iter()
        .find_map(|name| element.value().attr(name).and_then(parse_count))
}

fn join_profile_url(value: &str) -> Option<String> {
    if value.trim().is_empty() {
        return None;
    }
    if let Ok(url) = url::Url::parse(value) {
        return Some(url.to_string());
    }
    url::Url::parse(PROFILE_URL)
        .ok()?
        .join(value)
        .ok()
        .map(|url| url.to_string())
}

fn encode_path_segment(value: &str) -> String {
    let mut encoded = String::new();
    for byte in value.bytes() {
        match byte {
            b' ' => encoded.push('+'),
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                encoded.push(byte as char)
            }
            _ => encoded.push_str(&format!("%{byte:02X}")),
        }
    }
    encoded
}

fn library_chart_url(artist: &str, kind: &str) -> String {
    format!(
        "{PROFILE_URL}/library/music/{}/+{}?date_preset=ALL",
        encode_path_segment(artist),
        kind
    )
}

fn metadata_key(label: &str) -> Option<&'static str> {
    match normalized(label).as_str() {
        "scrobbles" | "scrobble count" | "total scrobbles" => Some("scrobbles"),
        "artists" | "artist" => Some("artists"),
        "albums" | "album" => Some("albums"),
        "tracks" | "track" => Some("tracks"),
        "loved tracks" => Some("lovedTracks"),
        "plays" | "play count" | "playcount" | "total plays" => Some("playCount"),
        "album plays" => Some("playCount"),
        "track plays" => Some("playCount"),
        _ => None,
    }
}

fn parse_public_page(markup: &str, artist_hint: Option<&str>) -> ParsedPage {
    if markup.trim().is_empty() {
        return ParsedPage::default();
    }

    let document = Html::parse_document(markup);
    let metadata_items = selector(".header-metadata-item");
    let metadata_title = selector(".header-metadata-title");
    let metadata_value = selector(".header-metadata-display, p");

    let mut result = ParsedPage::default();
    for item in document.select(&metadata_items) {
        let label = item
            .select(&metadata_title)
            .next()
            .map(element_text)
            .unwrap_or_default();
        let raw_value = item
            .select(&metadata_value)
            .next()
            .map(element_text)
            .unwrap_or_default();
        if let (Some(key), Some(value)) = (metadata_key(&label), parse_count(&raw_value)) {
            result.profile.insert(key.to_owned(), value);
        }
    }

    let rows = selector("tr.chartlist-row");
    let names = selector(".chartlist-name");
    let artists = selector(".chartlist-artist");
    let anchors = selector("a");
    let images = selector("td.chartlist-image img, .chartlist-image img");
    let count_values = selector(".chartlist-count-bar-value, .chartlist-count-bar-slug");

    for row in document.select(&rows) {
        let name_anchor = row.select(&names).next();
        let data_track_name = row.select(&anchors)
            .find_map(|anchor| anchor.value().attr("data-track-name").map(clean));
        let data_artist_name = row.select(&anchors)
            .find_map(|anchor| anchor.value().attr("data-artist-name").map(clean));
        let data_track_url = row.select(&anchors)
            .find_map(|anchor| anchor.value().attr("data-track-url").and_then(join_profile_url));
        let name = name_anchor.map(element_text).filter(|value| !value.is_empty())
            .or(data_track_name)
            .or_else(|| row.value().attr("data-track-name").map(clean))
            .unwrap_or_default();
        let artist = row.select(&artists).next().map(element_text).filter(|value| !value.is_empty())
            .or(data_artist_name)
            .or_else(|| row.value().attr("data-artist-name").map(clean))
            .or_else(|| artist_hint.map(clean))
            .unwrap_or_default();
        if name.is_empty() || artist.is_empty() {
            continue;
        }

        let mut playcount = attr_count(row, &["data-playcount", "data-count", "data-scrobbles"]);
        for value in row.select(&count_values) {
            playcount = playcount
                .or_else(|| attr_count(value, &["data-stat-value", "title", "aria-label"]))
                .or_else(|| parse_count(&element_text(value)));
            if playcount.is_some() {
                break;
            }
        }

        let image = row.select(&images).next();
        let image_url = image.and_then(|node| {
            node.value()
                .attr("src")
                .or_else(|| node.value().attr("data-src"))
                .and_then(join_profile_url)
        });
        let album = image
            .and_then(|node| node.value().attr("alt"))
            .map(clean)
            .filter(|value| !value.is_empty());
        let name_url = name_anchor.and_then(|node| node.value().attr("href"))
            .and_then(join_profile_url)
            .or(data_track_url)
            .or_else(|| row.value().attr("data-track-url").and_then(join_profile_url));
        let classes = row.value().attr("class").unwrap_or_default();
        let now_playing = classes.split_whitespace().any(|class_name| {
            matches!(class_name, "chartlist-row--nowplaying" | "chartlist-row--now-playing")
        }) || ["data-nowplaying", "data-now-playing"].iter().any(|attribute| {
            row.value()
                .attr(attribute)
                .map(|value| matches!(value.to_lowercase().as_str(), "1" | "true" | "yes"))
                .unwrap_or(false)
        });
        let timestamp = row
            .value()
            .attr("data-timestamp")
            .and_then(parse_count)
            .and_then(|value| i64::try_from(value).ok());

        let track = Track {
            name,
            artist,
            album,
            url: name_url,
            image: image_url,
            now_playing,
            timestamp,
            playcount,
        };
        result.chart_items.push(track.clone());
        result.recent_tracks.push(track);
    }

    result.recent_tracks.truncate(5);
    result.chart_items.truncate(100);
    result
}

fn xml_field(item: Node<'_, '_>, name: &str) -> Option<String> {
    let node = item.descendants().find(|node| {
        node.is_element() && node.tag_name().name().eq_ignore_ascii_case(name)
    })?;
    let direct = node.text().map(clean).unwrap_or_default();
    if !direct.is_empty() {
        return Some(direct);
    }
    node.descendants()
        .find(|child| child.is_element() && child.tag_name().name().eq_ignore_ascii_case("name"))
        .and_then(|child| child.text())
        .map(clean)
        .filter(|value| !value.is_empty())
}

fn parse_feed(markup: &str) -> Result<Feed, String> {
    let document = Document::parse(markup).map_err(|error| error.to_string())?;
    let channel = document
        .descendants()
        .find(|node| node.is_element() && node.tag_name().name().eq_ignore_ascii_case("channel"))
        .ok_or_else(|| "RSS feed did not contain a channel".to_owned())?;

    let total = xml_field(channel, "total").and_then(|value| parse_count(&value));
    let mut feed = Feed { total, items: Vec::new() };
    for item in channel.children().filter(|node| {
        node.is_element() && node.tag_name().name().eq_ignore_ascii_case("item")
    }) {
        let mut fields = HashMap::new();
        for field in [
            "track", "artist", "album", "track_url", "artist_url", "playcount",
            "date_uts", "nowplaying", "pubDate", "link", "title",
        ] {
            if let Some(value) = xml_field(item, field) {
                fields.insert(field.to_lowercase(), value);
            }
        }
        let attributes = item
            .attributes()
            .map(|attribute| (attribute.name().to_owned(), attribute.value().to_owned()))
            .collect::<HashMap<_, _>>();
        let enclosure = item
            .descendants()
            .find(|node| node.is_element() && node.tag_name().name().eq_ignore_ascii_case("enclosure"))
            .and_then(|node| node.attribute("url"))
            .map(str::to_owned);
        feed.items.push(FeedItem { fields, attributes, enclosure });
    }
    Ok(feed)
}

fn feed_field<'a>(item: &'a FeedItem, name: &str) -> Option<&'a str> {
    item.fields
        .get(&name.to_lowercase())
        .map(String::as_str)
        .filter(|value| !value.trim().is_empty())
}

fn parse_recent(feed: Option<&Feed>) -> Vec<Track> {
    let Some(feed) = feed else {
        return Vec::new();
    };
    let mut tracks = Vec::new();
    let mut seen = HashSet::new();

    for (index, item) in feed.items.iter().take(50).enumerate() {
        let Some(name) = feed_field(item, "track").map(clean).filter(|value| !value.is_empty()) else {
            continue;
        };
        let Some(artist) = feed_field(item, "artist").map(clean).filter(|value| !value.is_empty()) else {
            continue;
        };

        let published = feed_field(item, "pubdate").unwrap_or_default();
        let timestamp = feed_field(item, "date_uts")
            .and_then(parse_count)
            .and_then(|value| i64::try_from(value).ok())
            .or_else(|| {
                DateTime::parse_from_rfc2822(published)
                    .ok()
                    .map(|date| date.timestamp())
            });
        if let Some(timestamp) = timestamp {
            let key = (normalized(&artist), normalized(&name), timestamp);
            if !seen.insert(key) {
                continue;
            }
        }

        let truthy = |value: &str| matches!(value.to_lowercase().as_str(), "1" | "true" | "yes");
        let explicit_now_playing = [
            "nowplaying", "nowPlaying", "data-nowplaying", "data-now-playing",
        ]
        .iter()
        .any(|attribute| item.attributes.get(*attribute).map(|value| truthy(value)).unwrap_or(false))
            || feed_field(item, "nowplaying").map(truthy).unwrap_or(false);
        let now_playing = explicit_now_playing
            || (index == 0 && published.trim().is_empty() && timestamp.is_none());

        let url = feed_field(item, "track_url")
            .or_else(|| feed_field(item, "link"))
            .and_then(join_profile_url);
        let track = Track {
            name,
            artist,
            album: feed_field(item, "album").map(clean).filter(|value| !value.is_empty()),
            url,
            image: item.enclosure.clone(),
            now_playing,
            timestamp,
            playcount: None,
        };
        tracks.push(track);
    }

    tracks.sort_by_key(|track| {
        (
            track.now_playing,
            track.timestamp.unwrap_or_default(),
        )
    });
    tracks.reverse();
    tracks.truncate(50);
    tracks
}

fn parse_top_artists(feed: Option<&Feed>) -> Vec<(String, u64)> {
    feed.into_iter()
        .flat_map(|feed| feed.items.iter())
        .take(50)
        .filter_map(|item| {
            let name = feed_field(item, "artist")
                .or_else(|| feed_field(item, "title"))
                .map(clean)?;
            let plays = feed_field(item, "playcount").and_then(parse_count)?;
            (!name.is_empty()).then_some((name, plays))
        })
        .collect()
}

fn parse_top_tracks(feed: Option<&Feed>) -> Vec<Track> {
    feed.into_iter()
        .flat_map(|feed| feed.items.iter())
        .take(50)
        .filter_map(|item| {
            let name = feed_field(item, "track").map(clean)?;
            let artist = feed_field(item, "artist").map(clean)?;
            let playcount = feed_field(item, "playcount").and_then(parse_count)?;
            if name.is_empty() || artist.is_empty() {
                return None;
            }
            Some(Track {
                name,
                artist,
                url: feed_field(item, "track_url")
                    .or_else(|| feed_field(item, "link"))
                    .and_then(join_profile_url),
                image: item.enclosure.clone(),
                playcount: Some(playcount),
                ..Track::default()
            })
        })
        .collect()
}

fn select_recent_track(rss: Option<&Track>, profile: Option<&Track>) -> Option<Track> {
    let rss_is_now_playing = rss.map(|track| track.now_playing).unwrap_or(false);
    let rss_timestamp = rss.and_then(|track| track.timestamp);
    let profile_timestamp = profile.and_then(|track| track.timestamp);
    let rss_is_newer = rss_timestamp
        .map(|timestamp| profile_timestamp.map(|profile| timestamp > profile).unwrap_or(true))
        .unwrap_or(false);

    let mut selected = if rss_is_now_playing || rss_is_newer {
        rss.cloned()
    } else {
        profile.cloned().or_else(|| rss.cloned())
    };

    if let (Some(profile), Some(rss)) = (profile, rss) {
        if normalized(&profile.name) == normalized(&rss.name)
            && normalized(&profile.artist) == normalized(&rss.artist)
        {
            if let Some(selected) = selected.as_mut() {
                if selected.image.is_none() {
                    selected.image = rss.image.clone();
                }
                if rss.now_playing {
                    selected.now_playing = true;
                }
            }
        }
    }
    selected
}

fn chart_count(items: &[Track], title: &str, artist: &str) -> Option<u64> {
    if title.trim().is_empty() {
        return None;
    }
    items.iter().find_map(|item| {
        let artist_matches = item.artist.trim().is_empty()
            || normalized(&item.artist) == normalized(artist);
        (normalized(&item.name) == normalized(title)
            && artist_matches
            && item.playcount.is_some())
        .then_some(item.playcount.unwrap_or_default())
    })
}

fn current_track_plays(
    track: Option<&Track>,
    top_artists: &[(String, u64)],
    top_tracks: &[Track],
    library_albums: &[Track],
    library_tracks: &[Track],
) -> Value {
    let Some(track) = track else {
        return json!({"artist": null, "album": null, "track": null});
    };
    let artist = top_artists.iter().find_map(|(name, plays)| {
        (normalized(name) == normalized(&track.artist)).then_some(*plays)
    });
    let track_plays = chart_count(library_tracks, &track.name, &track.artist)
        .or_else(|| chart_count(top_tracks, &track.name, &track.artist));
    let album_plays = chart_count(
        library_albums,
        track.album.as_deref().unwrap_or_default(),
        &track.artist,
    );
    json!({"artist": artist, "album": album_plays, "track": track_plays})
}

fn track_json(track: &Track) -> Value {
    let mut value = json!({
        "name": track.name,
        "artist": track.artist,
        "nowPlaying": track.now_playing
    });
    if let Some(album) = &track.album {
        value["album"] = json!(album);
    }
    if let Some(url) = &track.url {
        value["url"] = json!(url);
    }
    if let Some(image) = &track.image {
        value["image"] = json!(image);
    }
    if let Some(timestamp) = track.timestamp {
        value["timestamp"] = json!(timestamp);
    }
    value
}

fn feed_from_result(name: &str, result: Result<String, String>) -> Option<Feed> {
    match result {
        Ok(markup) => match parse_feed(&markup) {
            Ok(feed) => Some(feed),
            Err(error) => {
                eprintln!("Last.fm {name} feed could not be parsed; continuing without it: {error}");
                None
            }
        },
        Err(error) => {
            eprintln!("Last.fm source {name} unavailable; continuing with remaining sources: {error}");
            None
        }
    }
}

async fn fetch_text(client: &Client, url: &str, browser_headers: bool) -> Result<String, String> {
    let mut errors = Vec::new();
    for attempt in 0..3 {
        let mut request = client
            .get(url)
            .header("User-Agent", if browser_headers { "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36" } else { USER_AGENT })
            .header("Accept", if browser_headers { "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8" } else { "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8" })
            .header("Cache-Control", "no-cache");
        if browser_headers {
            request = request.header("Accept-Language", "en-US,en;q=0.9");
        }
        match request.send().await {
            Ok(response) if response.status().is_success() => match response.text().await {
                Ok(content) => return Ok(content),
                Err(error) => errors.push(error.to_string()),
            },
            Ok(response) => errors.push(format!("HTTP {}", response.status())),
            Err(error) => errors.push(error.to_string()),
        }
        if attempt < 2 {
            sleep(Duration::from_secs(attempt + 1)).await;
        }
    }
    Err(format!("Could not fetch {url}: {}", errors.join("; ")))
}

async fn fetch_profile(client: &Client) -> HashMap<String, Option<String>> {
    let loved_url = format!("{MIRROR_URL}/loved");
    let artists_url = format!("{MIRROR_URL}/topartists?period=overall");
    let tracks_url = format!("{MIRROR_URL}/toptracks?period=overall");
    let (profile, album_library, track_library, recent, loved, artists, tracks) = tokio::join!(
        fetch_text(client, PROFILE_URL, true),
        fetch_text(client, ALBUM_LIBRARY_URL, true),
        fetch_text(client, TRACK_LIBRARY_URL, true),
        fetch_text(client, MIRROR_URL, false),
        fetch_text(client, &loved_url, false),
        fetch_text(client, &artists_url, false),
        fetch_text(client, &tracks_url, false),
    );

    let mut result = HashMap::new();
    for (name, value) in [
        ("profile_html", profile),
        ("album_library_html", album_library),
        ("track_library_html", track_library),
        ("recent", recent),
        ("loved", loved),
        ("artists", artists),
        ("tracks", tracks),
    ] {
        match value {
            Ok(value) => { result.insert(name.to_owned(), Some(value)); }
            Err(error) => {
                eprintln!("Last.fm source {name} unavailable; continuing with remaining sources: {error}");
                result.insert(name.to_owned(), None);
            }
        }
    }

    let recent_page = result
        .get("profile_html")
        .and_then(Option::as_deref)
        .map(|markup| parse_public_page(markup, None))
        .unwrap_or_default();
    let rss_recent = result
        .get("recent")
        .and_then(Option::as_deref)
        .and_then(|markup| parse_feed(markup).ok())
        .map(|feed| parse_recent(Some(&feed)))
        .unwrap_or_default();
    let current_track = select_recent_track(rss_recent.first(), recent_page.recent_tracks.first());

    if let Some(artist) = current_track.as_ref().map(|track| track.artist.trim()).filter(|artist| !artist.is_empty()) {
        let album_url = library_chart_url(artist, "albums");
        let track_url = library_chart_url(artist, "tracks");
        let (albums, tracks) = tokio::join!(
            fetch_text(client, &album_url, true),
            fetch_text(client, &track_url, true),
        );
        for (name, value) in [("library_albums_html", albums), ("library_tracks_html", tracks)] {
            match value {
                Ok(markup) => { result.insert(name.to_owned(), Some(markup)); }
                Err(error) => {
                    eprintln!("Last.fm {name} unavailable; current-item counts may remain unknown: {error}");
                    result.insert(name.to_owned(), None);
                }
            }
        }
    }
    result
}

fn parse_optional_feed(feeds: &HashMap<String, Option<String>>, name: &str) -> Option<Feed> {
    feeds
        .get(name)
        .and_then(Option::as_deref)
        .and_then(|markup| feed_from_result(name, Ok(markup.to_owned())))
}

fn build_snapshot(feeds: &HashMap<String, Option<String>>) -> Result<Value, String> {
    let profile_page = feeds
        .get("profile_html")
        .and_then(Option::as_deref)
        .map(|markup| parse_public_page(markup, None))
        .unwrap_or_default();
    let album_library_page = feeds
        .get("album_library_html")
        .and_then(Option::as_deref)
        .map(|markup| parse_public_page(markup, None))
        .unwrap_or_default();
    let track_library_page = feeds
        .get("track_library_html")
        .and_then(Option::as_deref)
        .map(|markup| parse_public_page(markup, None))
        .unwrap_or_default();

    let recent_feed = parse_optional_feed(feeds, "recent");
    let loved_feed = parse_optional_feed(feeds, "loved");
    let artist_feed = parse_optional_feed(feeds, "artists");
    let track_feed = parse_optional_feed(feeds, "tracks");

    let recent_tracks = parse_recent(recent_feed.as_ref());
    let top_artists = parse_top_artists(artist_feed.as_ref());
    let top_tracks = parse_top_tracks(track_feed.as_ref());
    let recent_track = select_recent_track(recent_tracks.first(), profile_page.recent_tracks.first());

    let scrobbles = profile_page.profile.get("scrobbles").copied()
        .or_else(|| album_library_page.profile.get("scrobbles").copied())
        .or_else(|| track_library_page.profile.get("scrobbles").copied())
        .or_else(|| recent_feed.as_ref().and_then(|feed| feed.total));
    let artists = profile_page.profile.get("artists").copied()
        .or_else(|| album_library_page.profile.get("artists").copied())
        .or_else(|| track_library_page.profile.get("artists").copied())
        .or_else(|| artist_feed.as_ref().and_then(|feed| feed.total));
    let loved_tracks = profile_page.profile.get("lovedTracks").copied()
        .or_else(|| album_library_page.profile.get("lovedTracks").copied())
        .or_else(|| track_library_page.profile.get("lovedTracks").copied())
        .or_else(|| loved_feed.as_ref().and_then(|feed| feed.total));
    let albums = album_library_page.profile.get("albums").copied()
        .or_else(|| profile_page.profile.get("albums").copied())
        .or_else(|| track_library_page.profile.get("albums").copied());
    let tracks = track_library_page.profile.get("tracks").copied()
        .or_else(|| profile_page.profile.get("tracks").copied())
        .or_else(|| album_library_page.profile.get("tracks").copied());

    let scrobbles = scrobbles.ok_or_else(|| {
        "Last.fm profile and RSS sources did not contain a usable scrobble total".to_owned()
    })?;
    let artists = artists.ok_or_else(|| {
        "Last.fm profile and RSS sources did not contain a usable artist total".to_owned()
    })?;

    let mut profile = Map::new();
    profile.insert("scrobbles".to_owned(), json!(scrobbles));
    profile.insert("artists".to_owned(), json!(artists));
    if let Some(value) = albums {
        profile.insert("albums".to_owned(), json!(value));
    }
    if let Some(value) = tracks {
        profile.insert("tracks".to_owned(), json!(value));
    }
    if let Some(value) = loved_tracks {
        profile.insert("lovedTracks".to_owned(), json!(value));
    }

    let library_artist = recent_track.as_ref().map(|track| track.artist.as_str()).unwrap_or_default();
    let library_albums = feeds
        .get("library_albums_html")
        .and_then(Option::as_deref)
        .map(|markup| parse_public_page(markup, Some(library_artist)).chart_items)
        .unwrap_or_default();
    let library_tracks = feeds
        .get("library_tracks_html")
        .and_then(Option::as_deref)
        .map(|markup| parse_public_page(markup, Some(library_artist)).chart_items)
        .unwrap_or_default();

    let profile_available = !profile_page.profile.is_empty() || !profile_page.recent_tracks.is_empty();
    let library_counts_available = albums.is_some() || tracks.is_some();
    let library_charts_available = !library_albums.is_empty() || !library_tracks.is_empty();
    let any_feed_available = ["recent", "loved", "artists", "tracks"]
        .iter()
        .any(|name| feeds.get(*name).and_then(Option::as_ref).is_some());
    let source_type = if profile_available && (library_counts_available || library_charts_available) {
        "public Last.fm profile and library HTML with RSS chart data"
    } else if library_counts_available || library_charts_available {
        "public Last.fm library HTML with RSS chart data"
    } else if profile_available && any_feed_available {
        "public Last.fm profile HTML with available RSS chart data"
    } else if profile_available {
        "public Last.fm profile HTML"
    } else {
        "public Last.fm RSS mirror"
    };

    let mut snapshot = json!({
        "schemaVersion": 8,
        "generatedAt": Utc::now().to_rfc3339_opts(SecondsFormat::Secs, true),
        "sourceUrl": if profile_available { PROFILE_URL } else { MIRROR_URL },
        "sourceType": source_type,
        "profile": Value::Object(profile),
        "recentTrack": recent_track.as_ref().map(track_json),
        "currentTrackPlays": current_track_plays(
            recent_track.as_ref(),
            &top_artists,
            &top_tracks,
            &library_albums,
            &library_tracks
        )
    });

    if !profile_page.recent_tracks.is_empty() {
        snapshot["recentTracks"] = Value::Array(
            profile_page.recent_tracks.iter().map(track_json).collect()
        );
    }
    Ok(snapshot)
}

fn snapshot_data_changed(current: &Value, previous: &Value) -> bool {
    let mut current = current.clone();
    let mut previous = previous.clone();
    if let Some(object) = current.as_object_mut() {
        object.remove("generatedAt");
    }
    if let Some(object) = previous.as_object_mut() {
        object.remove("generatedAt");
    }
    current != previous
}

fn preserve_matching_track_plays(snapshot: &mut Value, previous: &Value) {
    let current_track = &snapshot["recentTrack"];
    let previous_track = &previous["recentTrack"];
    let same_track = !current_track["name"].is_null()
        && normalized(current_track["name"].as_str().unwrap_or_default())
            == normalized(previous_track["name"].as_str().unwrap_or_default())
        && normalized(current_track["artist"].as_str().unwrap_or_default())
            == normalized(previous_track["artist"].as_str().unwrap_or_default());
    if !same_track {
        return;
    }

    let same_album = !current_track["album"].is_null()
        && normalized(current_track["album"].as_str().unwrap_or_default())
            == normalized(previous_track["album"].as_str().unwrap_or_default());
    let keys = if same_album {
        ["artist", "track", "album"]
    } else {
        ["artist", "track", ""]
    };
    for key in keys.into_iter().filter(|key| !key.is_empty()) {
        if snapshot["currentTrackPlays"][key].is_null()
            && previous["currentTrackPlays"][key].as_u64().is_some()
        {
            snapshot["currentTrackPlays"][key] = previous["currentTrackPlays"][key].clone();
        }
    }
}

async fn run() -> Result<(), String> {
    let client = Client::builder()
        .timeout(Duration::from_secs(25))
        .user_agent(USER_AGENT)
        .build()
        .map_err(|error| format!("Could not initialize the Last.fm HTTP client: {error}"))?;

    let feeds = fetch_profile(&client).await;
    let mut snapshot = build_snapshot(&feeds)?;
    let output = Path::new(OUTPUT);
    if let Ok(previous_text) = fs::read_to_string(output) {
        if let Ok(previous) = serde_json::from_str::<Value>(&previous_text) {
            preserve_matching_track_plays(&mut snapshot, &previous);
            let is_now_playing = snapshot["recentTrack"]["nowPlaying"].as_bool().unwrap_or(false);
            if !snapshot_data_changed(&snapshot, &previous) && !is_now_playing {
                if let Some(timestamp) = previous["generatedAt"].as_str() {
                    snapshot["generatedAt"] = json!(timestamp);
                }
            }
            let serialized = format!("{}\n", serde_json::to_string_pretty(&snapshot).unwrap());
            if previous_text == serialized {
                println!("Last.fm profile data is unchanged.");
                return Ok(());
            }
            fs::write(output, serialized)
                .map_err(|error| format!("Could not write {OUTPUT}: {error}"))?;
        } else {
            write_snapshot(output, &snapshot)?;
        }
    } else {
        write_snapshot(output, &snapshot)?;
    }

    println!(
        "Last.fm totals: {} scrobbles · {} artists · {} albums · {} tracks",
        snapshot["profile"]["scrobbles"].as_u64().unwrap_or_default(),
        snapshot["profile"]["artists"].as_u64().unwrap_or_default(),
        snapshot["profile"]["albums"].as_u64().map(|value| value.to_string()).unwrap_or_else(|| "unavailable".to_owned()),
        snapshot["profile"]["tracks"].as_u64().map(|value| value.to_string()).unwrap_or_else(|| "unavailable".to_owned())
    );
    Ok(())
}

fn write_snapshot(path: &Path, snapshot: &Value) -> Result<(), String> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)
            .map_err(|error| format!("Could not create {}: {error}", parent.display()))?;
    }
    let serialized = format!("{}\n", serde_json::to_string_pretty(snapshot).unwrap());
    fs::write(path, serialized)
        .map_err(|error| format!("Could not write {}: {error}", path.display()))
}

#[tokio::main]
async fn main() {
    if let Err(error) = run().await {
        eprintln!("Last.fm profile refresh failed: {error}");
        std::process::exit(1);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_profile_and_library_totals_separately() {
        let html = r#"
          <ul>
            <li class="header-metadata-item"><h4 class="header-metadata-title">Scrobbles</h4><p class="header-metadata-display">93,420</p></li>
            <li class="header-metadata-item"><h4 class="header-metadata-title">Artists</h4><p class="header-metadata-display">4,192</p></li>
            <li class="header-metadata-item"><h4 class="header-metadata-title">Albums</h4><p class="header-metadata-display">2,015</p></li>
            <li class="header-metadata-item"><h4 class="header-metadata-title">Tracks</h4><p class="header-metadata-display">8,991</p></li>
          </ul>
        "#;
        let parsed = parse_public_page(html, None);
        assert_eq!(parsed.profile.get("scrobbles"), Some(&93_420));
        assert_eq!(parsed.profile.get("artists"), Some(&4_192));
        assert_eq!(parsed.profile.get("albums"), Some(&2_015));
        assert_eq!(parsed.profile.get("tracks"), Some(&8_991));
    }

    #[test]
    fn build_snapshot_reads_album_and_track_totals_from_lastfm_library_pages() {
        let mut feeds = HashMap::new();
        feeds.insert(
            "profile_html".to_owned(),
            Some(r#"
              <ul>
                <li class="header-metadata-item"><h4 class="header-metadata-title">Scrobbles</h4><p class="header-metadata-display">93,420</p></li>
                <li class="header-metadata-item"><h4 class="header-metadata-title">Artists</h4><p class="header-metadata-display">4,192</p></li>
              </ul>
            "#.to_owned()),
        );
        feeds.insert(
            "album_library_html".to_owned(),
            Some(r#"
              <li class="header-metadata-item"><h4 class="header-metadata-title">Albums</h4><p class="header-metadata-display">2,015</p></li>
            "#.to_owned()),
        );
        feeds.insert(
            "track_library_html".to_owned(),
            Some(r#"
              <li class="header-metadata-item"><h4 class="header-metadata-title">Tracks</h4><p class="header-metadata-display">8,991</p></li>
            "#.to_owned()),
        );

        let snapshot = build_snapshot(&feeds).expect("profile and library totals should parse");
        assert_eq!(snapshot["profile"]["scrobbles"].as_u64(), Some(93_420));
        assert_eq!(snapshot["profile"]["artists"].as_u64(), Some(4_192));
        assert_eq!(snapshot["profile"]["albums"].as_u64(), Some(2_015));
        assert_eq!(snapshot["profile"]["tracks"].as_u64(), Some(8_991));
    }

    #[test]
    fn parses_artist_filtered_all_time_chart_rows() {
        let html = r#"
          <table><tbody>
            <tr class="chartlist-row">
              <td class="chartlist-image"><img alt="TA13OO" src="/album-art.png"></td>
              <td><a class="chartlist-name" href="/music/Denzel+Curry/TA13OO">TA13OO</a></td>
              <td><a class="chartlist-artist">Denzel Curry</a></td>
              <td><span class="chartlist-count-bar-value" data-stat-value="456">456</span></td>
            </tr>
          </tbody></table>
        "#;
        let items = parse_public_page(html, Some("Denzel Curry")).chart_items;
        assert_eq!(items.len(), 1);
        assert_eq!(items[0].name, "TA13OO");
        assert_eq!(items[0].artist, "Denzel Curry");
        assert_eq!(items[0].playcount, Some(456));
        assert_eq!(items[0].album.as_deref(), Some("TA13OO"));
    }


    #[test]
    fn public_profile_parser_reads_track_metadata_from_data_attributes() {
        let html = r#"
          <table><tbody>
            <tr class="chartlist-row" data-timestamp="1796407000">
              <td><a class="chartlist-play-button"
                data-track-name="Track B"
                data-artist-name="Artist A"
                data-track-url="/music/Artist+A/_/Track+B">Play</a></td>
              <td class="chartlist-image"><img src="https://lastfm-img.example/album-b.jpg" alt="Album B"></td>
            </tr>
          </tbody></table>
        "#;
        let tracks = parse_public_page(html, None).recent_tracks;
        assert_eq!(tracks.len(), 1);
        assert_eq!(tracks[0].name, "Track B");
        assert_eq!(tracks[0].artist, "Artist A");
        assert!(tracks[0].url.as_deref().unwrap_or_default().ends_with("/music/Artist+A/_/Track+B"));
        assert_eq!(tracks[0].album.as_deref(), Some("Album B"));
    }

    #[test]
    fn uses_exact_current_item_counts_only() {
        let current = Track {
            name: "MAD I GOT IT".to_owned(),
            artist: "Denzel Curry".to_owned(),
            album: Some("TA13OO".to_owned()),
            ..Track::default()
        };
        let artists = vec![("Denzel Curry".to_owned(), 456)];
        let albums = vec![Track {
            name: "TA13OO".to_owned(),
            artist: "Denzel Curry".to_owned(),
            playcount: Some(80),
            ..Track::default()
        }];
        let tracks = vec![Track {
            name: "MAD I GOT IT".to_owned(),
            artist: "Denzel Curry".to_owned(),
            playcount: Some(7),
            ..Track::default()
        }];
        let plays = current_track_plays(Some(&current), &artists, &[], &albums, &tracks);
        assert_eq!(plays["artist"].as_u64(), Some(456));
        assert_eq!(plays["album"].as_u64(), Some(80));
        assert_eq!(plays["track"].as_u64(), Some(7));
    }

    #[test]
    fn recent_scrobbles_are_not_used_as_all_time_play_counts() {
        let current = Track {
            name: "Not in charts".to_owned(),
            artist: "Unknown Artist".to_owned(),
            album: Some("Unknown Album".to_owned()),
            ..Track::default()
        };
        let plays = current_track_plays(Some(&current), &[], &[], &[], &[]);
        assert!(plays["artist"].is_null());
        assert!(plays["album"].is_null());
        assert!(plays["track"].is_null());
    }

    #[test]
    fn rss_parser_reads_totals_and_now_playing_rows() {
        let xml = r#"
          <rss><channel>
            <total>10</total>
            <item nowplaying="true">
              <lfm:track xmlns:lfm="https://www.last.fm/api">Track title</lfm:track>
              <lfm:artist xmlns:lfm="https://www.last.fm/api">Artist name</lfm:artist>
              <lfm:album xmlns:lfm="https://www.last.fm/api">Album name</lfm:album>
              <link>https://www.last.fm/music/Artist/_/Track</link>
            </item>
          </channel></rss>
        "#;
        let feed = parse_feed(xml).unwrap();
        let recent = parse_recent(Some(&feed));
        assert_eq!(feed.total, Some(10));
        assert_eq!(recent.len(), 1);
        assert!(recent[0].now_playing);
        assert_eq!(recent[0].artist, "Artist name");
        assert_eq!(recent[0].album.as_deref(), Some("Album name"));
    }

    #[test]
    fn old_current_track_counts_are_preserved_only_for_the_same_track() {
        let mut current = json!({
            "recentTrack": {"name": "Track", "artist": "Artist", "album": "Album"},
            "currentTrackPlays": {"artist": null, "album": null, "track": null}
        });
        let previous = json!({
            "recentTrack": {"name": "Track", "artist": "Artist", "album": "Album"},
            "currentTrackPlays": {"artist": 14, "album": 10, "track": 4}
        });
        preserve_matching_track_plays(&mut current, &previous);
        assert_eq!(current["currentTrackPlays"]["artist"].as_u64(), Some(14));
        assert_eq!(current["currentTrackPlays"]["album"].as_u64(), Some(10));
        assert_eq!(current["currentTrackPlays"]["track"].as_u64(), Some(4));

        current["recentTrack"]["name"] = json!("Another track");
        current["currentTrackPlays"] = json!({"artist": null, "album": null, "track": null});
        preserve_matching_track_plays(&mut current, &previous);
        assert!(current["currentTrackPlays"]["artist"].is_null());
    }
}
