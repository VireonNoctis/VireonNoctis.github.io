#!/usr/bin/env python3
"""Refresh the public Last.fm RSS snapshot without a Last.fm API key."""

from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor, as_completed
import json
import sys
import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from urllib.parse import urljoin
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
from typing import Any

USERNAME = "reasfeetadmirer"
BASE_URL = "https://lfm.xiffy.nl/" + USERNAME
PROFILE_URL = "https://www.last.fm/user/" + USERNAME
FEED_URLS = {
    "recent": BASE_URL,
    "loved": BASE_URL + "/loved",
    "artists": BASE_URL + "/topartists?period=overall",
    "tracks": BASE_URL + "/toptracks?period=overall",
}
OUTPUTS = (Path("public/lastfm-profile.json"), Path("lastfm-profile.json"))
LFM_NS = "{https://www.last.fm/api}"
USER_AGENT = "VireonPortfolioStats/3.0 (+https://vireonnoctis.github.io/)"

def fetch_feed(url: str) -> str:
    request = urllib.request.Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept": "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
            "Cache-Control": "no-cache",
        },
    )
    errors: list[str] = []
    for attempt in range(3):
        try:
            with urllib.request.urlopen(request, timeout=25) as response:
                if response.status != 200:
                    raise RuntimeError(f"RSS mirror returned HTTP {response.status}")
                return response.read(2_000_000).decode("utf-8", errors="replace")
        except (urllib.error.HTTPError, urllib.error.URLError, TimeoutError, RuntimeError) as error:
            errors.append(str(error))
            if attempt < 2:
                time.sleep(1.0 + attempt)
    raise RuntimeError(f"Could not fetch {url}: {'; '.join(errors)}")


def fetch_profile() -> dict[str, str]:
    """Fetch public sources independently so one broken mirror feed cannot stop scrobbling."""
    feeds: dict[str, str] = {}
    jobs: dict[Any, str] = {}

    with ThreadPoolExecutor(max_workers=len(FEED_URLS) + 1) as executor:
        for name, url in FEED_URLS.items():
            jobs[executor.submit(fetch_feed, url)] = name
        jobs[executor.submit(fetch_page, PROFILE_URL)] = "profile_html"

        for future in as_completed(jobs):
            name = jobs[future]
            try:
                feeds[name] = future.result()
            except Exception as error:
                print(
                    f"Last.fm source '{name}' unavailable; continuing with remaining public sources: {error}",
                    file=sys.stderr,
                )

    return feeds


def fetch_page(url: str) -> str:
    request = urllib.request.Request(
        url,
        headers={
            "User-Agent": (
                "Mozilla/5.0 (X11; Linux x86_64) "
                "AppleWebKit/537.36 (KHTML, like Gecko) "
                "Chrome/131.0.0.0 Safari/537.36"
            ),
            "Accept": (
                "text/html,application/xhtml+xml,application/xml;q=0.9,"
                "image/avif,image/webp,*/*;q=0.8"
            ),
            "Accept-Language": "en-US,en;q=0.9",
            "Cache-Control": "no-cache",
            "Pragma": "no-cache",
            "Upgrade-Insecure-Requests": "1",
            "Sec-Fetch-Dest": "document",
            "Sec-Fetch-Mode": "navigate",
            "Sec-Fetch-Site": "none",
        },
    )
    errors: list[str] = []
    for attempt in range(3):
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                if response.status != 200:
                    raise RuntimeError(f"Last.fm profile returned HTTP {response.status}")
                return response.read(4_000_000).decode("utf-8", errors="replace")
        except (urllib.error.HTTPError, urllib.error.URLError, TimeoutError, RuntimeError) as error:
            errors.append(str(error))
            if attempt < 2:
                time.sleep(1.0 + attempt)
    raise RuntimeError(f"Could not fetch {url}: {'; '.join(errors)}")




class PublicProfileHTMLParser(HTMLParser):
    """Read only the public profile summary and recent-scrobble rows."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.profile: dict[str, int] = {}
        self.recent_tracks: list[dict[str, Any]] = []
        self._metadata: dict[str, Any] | None = None
        self._metadata_target: str | None = None
        self._row: dict[str, Any] | None = None
        self._anchor_target: str | None = None
        self._anchor_text: list[str] = []
        self._in_album_cell = False

    def _finish_metadata(self) -> None:
        if self._metadata is None:
            return
        label = " ".join(self._metadata["title"]).strip().casefold()
        raw_value = " ".join(self._metadata["value"]).strip()
        value = integer(raw_value)
        field_names = {
            "scrobbles": "scrobbles",
            "artists": "artists",
            "loved tracks": "lovedTracks",
        }
        field_name = field_names.get(label)
        if field_name and value is not None:
            self.profile[field_name] = value
        self._metadata = None
        self._metadata_target = None

    def _finish_row(self) -> None:
        if self._row is None:
            return
        name = " ".join(str(self._row.get("name", "")).split()).strip()
        artist = " ".join(str(self._row.get("artist", "")).split()).strip()
        if name and artist:
            entry: dict[str, Any] = {
                "name": name,
                "artist": artist,
                "nowPlaying": bool(self._row.get("nowPlaying")),
            }
            for key in ("album", "image", "url", "timestamp"):
                value = self._row.get(key)
                if value not in (None, ""):
                    entry[key] = value
            self.recent_tracks.append(entry)
        self._row = None
        self._anchor_target = None
        self._anchor_text = []
        self._in_album_cell = False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        values = {key: value or "" for key, value in attrs}
        classes = set(values.get("class", "").split())

        if tag == "li" and "header-metadata-item" in classes:
            if self._metadata is not None:
                self._finish_metadata()
            self._metadata = {"depth": 1, "title": [], "value": []}
            return

        if self._metadata is not None:
            self._metadata["depth"] += 1
            if tag == "h4" and "header-metadata-title" in classes:
                self._metadata_target = "title"
            elif tag == "p" and self._metadata_target is None:
                self._metadata_target = "value"
            return

        if tag == "tr" and "chartlist-row" in classes:
            if self._row is not None:
                self._finish_row()
            explicit_now_playing = (
                "chartlist-row--nowplaying" in classes
                or "chartlist-row--now-playing" in classes
                or values.get("data-nowplaying", "").casefold() in {"1", "true", "yes"}
                or values.get("data-now-playing", "").casefold() in {"1", "true", "yes"}
            )
            self._row = {
                "timestamp": integer(values.get("data-timestamp", "")),
                "nowPlaying": explicit_now_playing,
            }
            return

        if self._row is None:
            return

        if tag == "a":
            if values.get("data-track-name"):
                self._row["name"] = values["data-track-name"]
            if values.get("data-artist-name"):
                self._row["artist"] = values["data-artist-name"]
            if values.get("data-track-url"):
                self._row["url"] = urljoin(PROFILE_URL, values["data-track-url"])
            if "chartlist-name" in classes:
                self._anchor_target = "name"
                self._anchor_text = []
                if values.get("href"):
                    self._row.setdefault("url", urljoin(PROFILE_URL, values["href"]))
            elif "chartlist-artist" in classes:
                self._anchor_target = "artist"
                self._anchor_text = []
        elif tag == "td" and "chartlist-image" in classes:
            self._in_album_cell = True
        elif tag == "img" and self._in_album_cell:
            if values.get("alt"):
                self._row["album"] = values["alt"].strip()
            image_url = values.get("src") or values.get("data-src")
            if image_url:
                self._row["image"] = urljoin(PROFILE_URL, image_url)

    def handle_data(self, data: str) -> None:
        if self._metadata is not None and self._metadata_target:
            self._metadata[self._metadata_target].append(data)
        if self._row is not None and self._anchor_target:
            self._anchor_text.append(data)

    def handle_endtag(self, tag: str) -> None:
        if self._metadata is not None:
            if tag in {"h4", "p"}:
                self._metadata_target = None
            self._metadata["depth"] -= 1
            if self._metadata["depth"] <= 0:
                self._finish_metadata()
            return

        if self._row is None:
            return
        if tag == "a" and self._anchor_target:
            value = " ".join("".join(self._anchor_text).split()).strip()
            if value:
                self._row.setdefault(self._anchor_target, value)
            self._anchor_target = None
            self._anchor_text = []
        elif tag == "td":
            self._in_album_cell = False
        elif tag == "tr":
            self._finish_row()


def parse_public_profile_html(markup: str) -> dict[str, Any]:
    parser = PublicProfileHTMLParser()
    parser.feed(markup)
    parser.close()
    return {
        "profile": parser.profile,
        "recentTracks": parser.recent_tracks[:5],
    }


def parse_feed(markup: str) -> tuple[ET.Element, ET.Element, list[ET.Element]]:
    root = ET.fromstring(markup)
    channel = root.find("channel")
    if channel is None:
        raise RuntimeError("RSS feed did not contain a channel")
    return root, channel, channel.findall("item")


def field(node: ET.Element, name: str) -> str:
    value = node.findtext(LFM_NS + name, default="")
    return value.strip()


def integer(value: str) -> int | None:
    try:
        result = int(value.strip().replace(",", ""))
        return result if result >= 0 else None
    except (AttributeError, TypeError, ValueError):
        return None


def optional_feed(
    feeds: dict[str, str],
    name: str,
) -> tuple[ET.Element | None, list[ET.Element]]:
    """Parse an optional mirror feed without making it a hard dependency."""
    markup = feeds.get(name)
    if not markup:
        return None, []
    try:
        _, channel, items = parse_feed(markup)
        return channel, items
    except (ET.ParseError, RuntimeError) as error:
        print(
            f"Last.fm {name} feed could not be parsed; continuing without it: {error}",
            file=sys.stderr,
        )
        return None, []


def channel_total(channel: ET.Element | None) -> int | None:
    return integer(field(channel, "total")) if channel is not None else None


def feed_image(item: ET.Element) -> str | None:
    enclosure = item.find("enclosure")
    return enclosure.attrib.get("url") if enclosure is not None else None


def parse_recent(items: list[ET.Element]) -> list[dict[str, Any]]:
    result: list[dict[str, Any]] = []
    seen: set[tuple[str, str, int]] = set()

    for index, item in enumerate(items[:50]):
        name = field(item, "track")
        artist = field(item, "artist")
        if not name or not artist:
            continue

        published = item.findtext("pubDate") or item.findtext("pubdate") or ""
        timestamp = integer(field(item, "date_uts"))
        if timestamp is None and published.strip():
            try:
                parsed = parsedate_to_datetime(published.strip())
                if parsed.tzinfo is None:
                    parsed = parsed.replace(tzinfo=timezone.utc)
                timestamp = int(parsed.timestamp())
            except (TypeError, ValueError, OverflowError):
                timestamp = None

        if timestamp is not None:
            key = (artist.casefold(), name.casefold(), timestamp)
            if key in seen:
                continue
            seen.add(key)

        explicit_now_playing = field(item, "nowplaying").lower() in {"1", "true"}
        # The Last.fm recent-tracks RSS omits pubDate on its first row while
        # that track is currently playing. Dated rows are completed scrobbles.
        now_playing = explicit_now_playing or (
            index == 0 and not published.strip() and timestamp is None
        )

        entry: dict[str, Any] = {
            "name": name,
            "artist": artist,
            "album": field(item, "album") or None,
            "url": field(item, "track_url") or item.findtext("link"),
            "image": feed_image(item),
            "nowPlaying": now_playing,
        }
        if timestamp is not None:
            entry["timestamp"] = timestamp
        result.append({key: value for key, value in entry.items() if value is not None})

    result.sort(
        key=lambda track: (
            bool(track.get("nowPlaying")),
            int(track.get("timestamp", 0)),
        ),
        reverse=True,
    )
    return result[:50]


def parse_top_artists(items: list[ET.Element]) -> list[dict[str, Any]]:
    result: list[dict[str, Any]] = []
    for item in items[:50]:
        name = field(item, "artist") or (item.findtext("title") or "").strip()
        playcount = integer(field(item, "playcount"))
        if not name or playcount is None:
            continue
        result.append({
            "name": name,
            "playcount": playcount,
            "url": field(item, "artist_url") or item.findtext("link"),
            "image": feed_image(item),
        })
    return result


def parse_top_tracks(items: list[ET.Element]) -> list[dict[str, Any]]:
    result: list[dict[str, Any]] = []
    for item in items[:50]:
        name = field(item, "track")
        artist = field(item, "artist")
        playcount = integer(field(item, "playcount"))
        if not name or not artist or playcount is None:
            continue
        result.append({
            "name": name,
            "artist": artist,
            "playcount": playcount,
            "url": field(item, "track_url") or item.findtext("link"),
            "image": feed_image(item),
        })
    return result


def current_track_plays(
    recent_track: dict[str, Any] | None,
    recent_tracks: list[dict[str, Any]],
    top_artists: list[dict[str, Any]],
    top_tracks: list[dict[str, Any]],
) -> dict[str, Any]:
    if not recent_track:
        return {
            "artist": None,
            "artistScope": "LAST_50_SCROBBLES",
            "albumRecent": None,
            "track": None,
            "trackScope": "LAST_50_SCROBBLES",
        }

    artist = str(recent_track.get("artist", "")).strip()
    track = str(recent_track.get("name", "")).strip()
    album = str(recent_track.get("album", "")).strip()
    artist_key = artist.casefold()
    track_key = track.casefold()
    album_key = album.casefold()

    artist_plays = next(
        (item["playcount"] for item in top_artists
         if str(item["name"]).casefold() == artist_key),
        None,
    )
    track_plays = next(
        (item["playcount"] for item in top_tracks
         if str(item["artist"]).casefold() == artist_key
         and str(item["name"]).casefold() == track_key),
        None,
    )

    artist_scope = "ALL_TIME_TOP_50" if artist_plays is not None else "LAST_50_SCROBBLES"
    track_scope = "ALL_TIME_TOP_50" if track_plays is not None else "LAST_50_SCROBBLES"
    completed_scrobbles = [
        item for item in recent_tracks if item.get("nowPlaying") is not True
    ]
    if artist_plays is None:
        artist_plays = sum(
            1 for item in completed_scrobbles
            if str(item.get("artist", "")).casefold() == artist_key
        )
    if track_plays is None:
        track_plays = sum(
            1 for item in completed_scrobbles
            if str(item.get("artist", "")).casefold() == artist_key
            and str(item.get("name", "")).casefold() == track_key
        )
    album_plays_recent = (
        sum(
            1 for item in completed_scrobbles
            if album_key
            and str(item.get("artist", "")).casefold() == artist_key
            and str(item.get("album", "")).casefold() == album_key
        )
        if album_key else None
    )

    return {
        "artist": artist_plays,
        "artistScope": artist_scope,
        "albumRecent": album_plays_recent,
        "track": track_plays,
        "trackScope": track_scope,
    }


def build_snapshot(feeds: dict[str, str]) -> dict[str, Any]:
    recent_channel, recent_items = optional_feed(feeds, "recent")
    loved_channel, _ = optional_feed(feeds, "loved")
    artist_channel, artist_items = optional_feed(feeds, "artists")
    _, track_items = optional_feed(feeds, "tracks")

    recent_tracks = parse_recent(recent_items)
    top_artists = parse_top_artists(artist_items)
    top_tracks = parse_top_tracks(track_items)
    rss_recent_track = recent_tracks[0] if recent_tracks else None
    public_profile = parse_public_profile_html(feeds.get("profile_html", ""))
    public_recent_tracks = public_profile["recentTracks"]
    public_recent_track = public_recent_tracks[0] if public_recent_tracks else None

    recent_track = public_recent_track or rss_recent_track
    if public_recent_track and rss_recent_track:
        same_track = (
            str(public_recent_track.get("name", "")).casefold()
            == str(rss_recent_track.get("name", "")).casefold()
            and str(public_recent_track.get("artist", "")).casefold()
            == str(rss_recent_track.get("artist", "")).casefold()
        )
        if same_track:
            if rss_recent_track.get("image"):
                public_recent_track["image"] = rss_recent_track["image"]
            if rss_recent_track.get("nowPlaying") is True:
                public_recent_track["nowPlaying"] = True

    rss_scrobbles = channel_total(recent_channel)
    rss_artists = channel_total(artist_channel)
    rss_loved_tracks = channel_total(loved_channel)
    public_counts = public_profile["profile"]
    scrobbles = public_counts.get("scrobbles", rss_scrobbles)
    artists = public_counts.get("artists", rss_artists)
    loved_tracks = public_counts.get("lovedTracks", rss_loved_tracks)
    if scrobbles is None or artists is None:
        raise RuntimeError("Public profile and RSS feeds did not contain usable profile totals")

    profile = {"scrobbles": scrobbles, "artists": artists}
    if loved_tracks is not None:
        profile["lovedTracks"] = loved_tracks

    profile_page_available = bool(public_counts or public_recent_tracks)
    source_type = (
        "public Last.fm profile HTML with available RSS chart data"
        if profile_page_available and any(name in feeds for name in FEED_URLS)
        else "public Last.fm profile HTML"
        if profile_page_available
        else "public Last.fm RSS mirror"
    )
    source_url = PROFILE_URL if profile_page_available else FEED_URLS["recent"]
    counts_recent_tracks = recent_tracks or public_recent_tracks
    if public_recent_track and rss_recent_track and (
        str(public_recent_track.get("name", "")).casefold()
        != str(rss_recent_track.get("name", "")).casefold()
        or str(public_recent_track.get("artist", "")).casefold()
        != str(rss_recent_track.get("artist", "")).casefold()
    ):
        counts_recent_tracks = [public_recent_track, *recent_tracks]

    snapshot: dict[str, Any] = {
        "schemaVersion": 6,
        "generatedAt": datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z"),
        "sourceUrl": source_url,
        "sourceType": source_type,
        "profile": profile,
        "recentTrack": recent_track,
        "currentTrackPlays": current_track_plays(
            recent_track, counts_recent_tracks, top_artists, top_tracks
        ),
    }
    if public_recent_tracks:
        snapshot["recentTracks"] = public_recent_tracks
    return snapshot


def snapshot_data_changed(
    current: dict[str, Any],
    previous: dict[str, Any],
) -> bool:
    current_data = {key: value for key, value in current.items() if key != "generatedAt"}
    previous_data = {key: value for key, value in previous.items() if key != "generatedAt"}
    return current_data != previous_data


def serialize_snapshot(snapshot: dict[str, Any]) -> str:
    return json.dumps(snapshot, ensure_ascii=False, indent=2) + "\n"


def main() -> int:
    try:
        snapshot = build_snapshot(fetch_profile())
        primary_output = OUTPUTS[0]
        if primary_output.is_file():
            try:
                previous = json.loads(primary_output.read_text(encoding="utf-8"))
            except (OSError, ValueError):
                previous = None
            current_track = snapshot.get("recentTrack")
            is_now_playing = isinstance(current_track, dict) and current_track.get("nowPlaying") is True
            if (
                isinstance(previous, dict)
                and not snapshot_data_changed(snapshot, previous)
                and not is_now_playing
            ):
                snapshot["generatedAt"] = previous.get("generatedAt", snapshot["generatedAt"])

        serialized = serialize_snapshot(snapshot)
        if all(path.is_file() and path.read_text(encoding="utf-8") == serialized for path in OUTPUTS):
            print("Last.fm data is unchanged and both published copies are synchronized.")
            return 0

        for path in OUTPUTS:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(serialized, encoding="utf-8")

        plays = snapshot["currentTrackPlays"]
        print(
            "Synchronized Last.fm snapshot: "
            f"{snapshot['profile']['scrobbles']:,} scrobbles, "
            f"{snapshot['profile']['artists']:,} artists, "
            f"current item matches (artist / album / track): "
            f"{plays['artist']}, {plays['albumRecent']}, {plays['track']}"
        )
        return 0
    except Exception as error:
        print(f"Last.fm snapshot refresh failed: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
