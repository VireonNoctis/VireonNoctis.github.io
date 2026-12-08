use chrono::{SecondsFormat, Utc};
use reqwest::Client;
use scraper::{ElementRef, Html, Selector};
use serde_json::{json, Map, Value};
use std::{
    collections::HashMap,
    fs,
    path::Path,
    time::Duration,
};
use tokio::time::sleep;

const PROFILE_URL: &str = "https://www.last.fm/user/reasfeetadmirer";
const ALBUM_LIBRARY_URL: &str = "https://www.last.fm/user/reasfeetadmirer/library/albums";
const TRACK_LIBRARY_URL: &str = "https://www.last.fm/user/reasfeetadmirer/library/tracks";
const ARTIST_LIBRARY_URL: &str = "https://www.last.fm/user/reasfeetadmirer/library/artists";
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
        "{PROFILE_URL}/library/music/{}/+{}",
        encode_path_segment(artist),
        kind
    )
}

fn metadata_key(label: &str) -> Option<&'static str> {
    match normalized(label).as_str() {
        "scrobbles" | "scrobble count" | "total scrobbles" => Some("scrobbles"),
        "artists" | "artist" | "artists scrobbled" => Some("artists"),
        "albums" | "album" | "albums scrobbled" => Some("albums"),
        "tracks" | "track" | "tracks scrobbled" => Some("tracks"),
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
    let metadata_items = selector(".header-metadata-item, .metadata-item");
    let metadata_title = selector(".header-metadata-title, .metadata-title");
    let metadata_value = selector(".header-metadata-display, .metadata-display, p[data-top-item-count]");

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
            .unwrap_or_else(|| name.clone());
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
            matches!(class_name, "chartlist-row--now-scrobbling" | "chartlist-row--nowplaying" | "chartlist-row--now-playing")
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

    result.recent_tracks.sort_by_key(|track| (track.now_playing, track.timestamp.unwrap_or_default()));
    result.recent_tracks.reverse();
    result.recent_tracks.truncate(5);
    result.chart_items.truncate(100);
    result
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
    let (profile, album_library, track_library, artists_library) = tokio::join!(
        fetch_text(client, PROFILE_URL, true),
        fetch_text(client, ALBUM_LIBRARY_URL, true),
        fetch_text(client, TRACK_LIBRARY_URL, true),
        fetch_text(client, ARTIST_LIBRARY_URL, true),
    );

    let mut result = HashMap::new();
    for (name, value) in [
        ("profile_html", profile),
        ("album_library_html", album_library),
        ("track_library_html", track_library),
        ("artists_library_html", artists_library),
    ] {
        match value {
            Ok(value) => { result.insert(name.to_owned(), Some(value)); }
            Err(error) => {
                eprintln!("Last.fm public page {name} unavailable; continuing with remaining pages: {error}");
                result.insert(name.to_owned(), None);
            }
        }
    }

    let recent_page = result
        .get("profile_html")
        .and_then(Option::as_deref)
        .map(|markup| parse_public_page(markup, None))
        .unwrap_or_default();

    if let Some(artist) = recent_page
        .recent_tracks
        .first()
        .map(|track| track.artist.trim())
        .filter(|artist| !artist.is_empty())
    {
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

fn build_snapshot(pages: &HashMap<String, Option<String>>) -> Result<Value, String> {
    let parse_page = |name: &str| {
        pages
            .get(name)
            .and_then(Option::as_deref)
            .map(|markup| parse_public_page(markup, None))
            .unwrap_or_default()
    };
    let profile_page = parse_page("profile_html");
    let album_library_page = parse_page("album_library_html");
    let track_library_page = parse_page("track_library_html");
    let artists_library_page = parse_page("artists_library_html");
    let recent_track = profile_page.recent_tracks.first().cloned();

    let scrobbles = profile_page.profile.get("scrobbles").copied()
        .or_else(|| album_library_page.profile.get("scrobbles").copied())
        .or_else(|| track_library_page.profile.get("scrobbles").copied());
    let artists = profile_page.profile.get("artists").copied()
        .or_else(|| artists_library_page.profile.get("artists").copied());
    let loved_tracks = profile_page.profile.get("lovedTracks").copied();
    let albums = album_library_page.profile.get("albums").copied();
    let tracks = track_library_page.profile.get("tracks").copied();

    let scrobbles = scrobbles.ok_or_else(|| {
        "The public Last.fm profile did not contain a usable scrobble total".to_owned()
    })?;
    let artists = artists.ok_or_else(|| {
        "The public Last.fm profile and artists page did not contain a usable artist total".to_owned()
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

    let top_artists = artists_library_page
        .chart_items
        .iter()
        .filter_map(|item| item.playcount.map(|plays| (item.name.clone(), plays)))
        .collect::<Vec<_>>();
    let library_artist = recent_track.as_ref().map(|track| track.artist.as_str()).unwrap_or_default();
    let library_albums = pages
        .get("library_albums_html")
        .and_then(Option::as_deref)
        .map(|markup| parse_public_page(markup, Some(library_artist)).chart_items)
        .unwrap_or_default();
    let library_tracks = pages
        .get("library_tracks_html")
        .and_then(Option::as_deref)
        .map(|markup| parse_public_page(markup, Some(library_artist)).chart_items)
        .unwrap_or_default();

    let profile_available = !profile_page.profile.is_empty() || !profile_page.recent_tracks.is_empty();
    let library_counts_available = albums.is_some() || tracks.is_some();
    let library_charts_available = !library_albums.is_empty() || !library_tracks.is_empty();
    let source_type = if profile_available && (library_counts_available || library_charts_available) {
        "public Last.fm profile and all-time library HTML; no API"
    } else if library_counts_available || library_charts_available {
        "public Last.fm all-time library HTML; no API"
    } else {
        "public Last.fm profile HTML; no API"
    };

    let mut snapshot = json!({
        "schemaVersion": 9,
        "generatedAt": Utc::now().to_rfc3339_opts(SecondsFormat::Secs, true),
        "sourceUrl": PROFILE_URL,
        "sourceType": source_type,
        "profile": Value::Object(profile),
        "recentTrack": recent_track.as_ref().map(track_json),
        "currentTrackPlays": current_track_plays(
            recent_track.as_ref(),
            &top_artists,
            &[],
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
    fn parses_real_public_library_metadata_markup() {
        let html = r#"
          <div class="library-top-wrap" data-results="6,850">
            <ul class="metadata-list">
              <li class="metadata-item">
                <h2 class="metadata-title">Albums Scrobbled</h2>
                <p data-top-item-count="" class="metadata-display">6,850</p>
              </li>
            </ul>
          </div>
        "#;
        let parsed = parse_public_page(html, None);
        assert_eq!(parsed.profile.get("albums"), Some(&6_850));
    }

    #[test]
    fn now_scrobbling_row_is_preferred_and_recent_rows_are_timestamp_sorted() {
        let html = r#"
          <table><tbody>
            <tr class="chartlist-row" data-timestamp="1796737000">
              <td class="chartlist-name"><a href="/music/Older/_/Track">Older</a></td>
              <td class="chartlist-artist"><a>Older artist</a></td>
            </tr>
            <tr class="chartlist-row chartlist-row--now-scrobbling" data-timestamp="1796738836">
              <td class="chartlist-name"><a href="/music/parallel21/_/cyan">cyan</a></td>
              <td class="chartlist-artist"><a>parallel21</a></td>
            </tr>
          </tbody></table>
        "#;
        let parsed = parse_public_page(html, None);
        assert_eq!(parsed.recent_tracks.first().map(|track| track.name.as_str()), Some("cyan"));
        assert!(parsed.recent_tracks.first().unwrap().now_playing);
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
