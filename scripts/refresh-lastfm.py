#!/usr/bin/env python3
"""Refresh the portfolio's cached, public Last.fm profile snapshot."""

from __future__ import annotations

import json
import re
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from typing import Any

try:
    from curl_cffi import requests as curl_requests
except ImportError:  # Local parser tests do not need the HTTP client.
    curl_requests = None

BASE_PROFILE_URL = "https://www.last.fm/user/reasfeetadmirer"
PROFILE_URL = BASE_PROFILE_URL + "?artists_date_preset=ALL&albums_date_preset=ALL&tracks_date_preset=ALL&format=rss"
OUTPUT = Path("public/lastfm-profile.json")
VOID_TAGS = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"}


class DocumentParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.root: dict[str, Any] = {"tag": "document", "attrs": {}, "children": [], "text": []}
        self.stack = [self.root]

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        node = {"tag": tag, "attrs": dict(attrs), "children": [], "text": []}
        self.stack[-1]["children"].append(node)
        if tag not in VOID_TAGS:
            self.stack.append(node)

    def handle_startendtag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        self.stack[-1]["children"].append({
            "tag": tag, "attrs": dict(attrs), "children": [], "text": []
        })

    def handle_endtag(self, tag: str) -> None:
        for index in range(len(self.stack) - 1, 0, -1):
            if self.stack[index]["tag"] == tag:
                del self.stack[index:]
                return

    def handle_data(self, data: str) -> None:
        self.stack[-1]["text"].append(data)


def classes(node: dict[str, Any]) -> set[str]:
    return set(str(node["attrs"].get("class", "")).split())


def descendants(node: dict[str, Any], predicate) -> list[dict[str, Any]]:
    found: list[dict[str, Any]] = []
    for child in node["children"]:
        if predicate(child):
            found.append(child)
        found.extend(descendants(child, predicate))
    return found


def text_content(node: dict[str, Any]) -> str:
    pieces = list(node["text"])
    for child in node["children"]:
        pieces.append(text_content(child))
    return re.sub(r"\s+", " ", " ".join(pieces)).strip()


def first(node: dict[str, Any], predicate) -> dict[str, Any] | None:
    matches = descendants(node, predicate)
    return matches[0] if matches else None


def number_from(value: str) -> int | None:
    match = re.search(r"[\d,]+", value)
    if not match:
        return None
    try:
        return int(match.group(0).replace(",", ""))
    except ValueError:
        return None


def absolute_url(value: str | None) -> str | None:
    if not value:
        return None
    if value.startswith("//"):
        return "https:" + value
    if value.startswith("/"):
        return "https://www.last.fm" + value
    if value.startswith("https://"):
        return value
    return None



def parse_top_artists(root: dict[str, Any]) -> list[dict[str, Any]]:
    section = first(
        root,
        lambda node: node["tag"] == "section" and node["attrs"].get("id") == "top-artists",
    )
    if not section:
        return []

    items = descendants(
        section,
        lambda node: node["tag"] == "li" and "grid-items-item" in classes(node),
    )
    result: list[dict[str, Any]] = []
    for item in items[:8]:
        name_block = first(
            item,
            lambda node: node["tag"] == "p" and "grid-items-item-main-text" in classes(node),
        )
        plays_block = first(
            item,
            lambda node: node["tag"] == "p" and "grid-items-item-aux-text" in classes(node),
        )
        name_link = first(name_block, lambda node: node["tag"] == "a") if name_block else None
        image = first(item, lambda node: node["tag"] == "img")
        name = text_content(name_link) if name_link else ""
        playcount = number_from(text_content(plays_block)) if plays_block else None
        if not name or playcount is None:
            continue
        entry: dict[str, Any] = {
            "name": name,
            "playcount": playcount,
            "url": absolute_url(name_link["attrs"].get("href")) if name_link else None,
            "image": absolute_url(image["attrs"].get("src")) if image else None,
        }
        result.append({key: value for key, value in entry.items() if value is not None})
    return result


def parse_table_chart(root: dict[str, Any], section_id: str) -> list[dict[str, Any]]:
    section = first(
        root,
        lambda node: node["tag"] == "section" and node["attrs"].get("id") == section_id,
    )
    if not section:
        return []

    rows = descendants(
        section,
        lambda node: node["tag"] == "tr" and "chartlist-row" in classes(node),
    )
    result: list[dict[str, Any]] = []
    for row in rows[:8]:
        name_cell = first(row, lambda node: node["tag"] == "td" and "chartlist-name" in classes(node))
        artist_cell = first(row, lambda node: node["tag"] == "td" and "chartlist-artist" in classes(node))
        image_cell = first(row, lambda node: node["tag"] == "td" and "chartlist-image" in classes(node))
        count_cell = first(row, lambda node: node["tag"] == "td" and "chartlist-bar" in classes(node))
        name_link = first(name_cell, lambda node: node["tag"] == "a") if name_cell else None
        artist_link = first(artist_cell, lambda node: node["tag"] == "a") if artist_cell else None
        image = first(image_cell, lambda node: node["tag"] == "img") if image_cell else None
        count_value = first(count_cell, lambda node: "chartlist-count-bar-value" in classes(node)) if count_cell else None
        name = text_content(name_link) if name_link else ""
        playcount = number_from(text_content(count_value or count_cell)) if count_value or count_cell else None
        if not name or playcount is None:
            continue

        image_url = image["attrs"].get("src") if image else None
        if isinstance(image_url, str):
            image_url = re.sub(r"/64s/", "/300x300/", image_url)
        entry: dict[str, Any] = {
            "name": name,
            "playcount": playcount,
            "url": absolute_url(name_link["attrs"].get("href")) if name_link else None,
            "artist": text_content(artist_link) if artist_link else None,
            "image": absolute_url(image_url),
        }
        result.append({key: value for key, value in entry.items() if value is not None})
    return result


def fetch_profile() -> str:
    urls = [
        PROFILE_URL,
        BASE_PROFILE_URL + "?artists_date_preset=ALL&albums_date_preset=ALL&tracks_date_preset=ALL",
    ]
    headers = {
        "Accept": (
            "text/html,application/xhtml+xml,application/xml;q=0.9,"
            "image/avif,image/webp,*/*;q=0.8"
        ),
        "Accept-Language": "en-US,en;q=0.9",
        "Cache-Control": "no-cache",
        "Pragma": "no-cache",
        "Upgrade-Insecure-Requests": "1",
    }
    errors: list[str] = []
    for url in urls:
        for attempt in range(2):
            try:
                if curl_requests is not None:
                    response = curl_requests.get(
                        url,
                        impersonate="chrome",
                        headers=headers,
                        timeout=30,
                    )
                    response.raise_for_status()
                    return response.content[:3_000_000].decode("utf-8", errors="replace")

                request = urllib.request.Request(
                    url,
                    headers={
                        **headers,
                        "User-Agent": (
                            "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
                            "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
                        ),
                    },
                )
                with urllib.request.urlopen(request, timeout=30) as response:
                    if response.status != 200:
                        raise RuntimeError(f"Last.fm returned HTTP {response.status}")
                    return response.read(3_000_000).decode("utf-8", errors="replace")
            except Exception as error:
                errors.append(f"{url}: {error}")
                if attempt == 0:
                    time.sleep(2)
    raise RuntimeError("Last.fm public profile could not be fetched: " + " | ".join(errors[-3:]))


def build_snapshot(markup: str) -> dict[str, Any]:
    parser = DocumentParser()
    parser.feed(markup)
    root = parser.root

    profile: dict[str, int] = {}
    metadata = descendants(
        root,
        lambda node: node["tag"] == "li" and "header-metadata-item" in classes(node),
    )
    for item in metadata:
        heading = first(item, lambda node: node["tag"] == "h4" and "header-metadata-title" in classes(node))
        if not heading:
            continue
        label = text_content(heading).lower()
        value = number_from(text_content(item))
        if value is None:
            continue
        if label == "scrobbles":
            profile["scrobbles"] = value
        elif label == "artists":
            profile["artists"] = value
        elif label == "loved tracks":
            profile["lovedTracks"] = value

    recent_section = first(root, lambda node: node["tag"] == "section" and node["attrs"].get("id") == "recent-tracks-section")
    recent_tracks: list[dict[str, Any]] = []
    if recent_section:
        rows = descendants(
            recent_section,
            lambda node: node["tag"] == "tr" and "chartlist-row" in classes(node),
        )
        for row in rows[:10]:
            name_cell = first(row, lambda node: node["tag"] == "td" and "chartlist-name" in classes(node))
            artist_cell = first(row, lambda node: node["tag"] == "td" and "chartlist-artist" in classes(node))
            image_cell = first(row, lambda node: node["tag"] == "td" and "chartlist-image" in classes(node))
            timestamp_cell = first(row, lambda node: node["tag"] == "td" and "chartlist-timestamp" in classes(node))
            name_link = first(name_cell, lambda node: node["tag"] == "a") if name_cell else None
            artist_link = first(artist_cell, lambda node: node["tag"] == "a") if artist_cell else None
            album_image = first(image_cell, lambda node: node["tag"] == "img") if image_cell else None
            track_name = text_content(name_link) if name_link else ""
            artist_name = text_content(artist_link) if artist_link else ""
            if not track_name or not artist_name:
                continue
            image_url = album_image["attrs"].get("src") if album_image else None
            if isinstance(image_url, str):
                image_url = re.sub(r"/64s/", "/300x300/", image_url)
            timestamp = number_from(str(row["attrs"].get("data-timestamp", "")))
            recent_track: dict[str, Any] = {
                "name": track_name,
                "artist": artist_name,
                "album": album_image["attrs"].get("alt") if album_image else None,
                "url": absolute_url(name_link["attrs"].get("href")) if name_link else None,
                "image": absolute_url(image_url),
                "nowPlaying": bool(timestamp_cell and "scrobbling now" in text_content(timestamp_cell).lower()),
            }
            if timestamp is not None:
                recent_track["timestamp"] = timestamp
            recent_tracks.append({key: value for key, value in recent_track.items() if value is not None})

    top_artists = parse_top_artists(root)
    top_albums = parse_table_chart(root, "top-albums")
    top_tracks = parse_table_chart(root, "top-tracks")

    if profile.get("scrobbles") is None or profile.get("artists") is None:
        raise RuntimeError("Last.fm profile markup did not contain usable profile totals")

    play_totals = {
        "artistPlays": sum(item["playcount"] for item in top_artists),
        "albumPlays": sum(item["playcount"] for item in top_albums),
        "trackPlays": sum(item["playcount"] for item in top_tracks),
        "artistEntries": len(top_artists),
        "albumEntries": len(top_albums),
        "trackEntries": len(top_tracks),
        "period": "ALL",
    }
    return {
        "schemaVersion": 3,
        "generatedAt": datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z"),
        "sourceUrl": PROFILE_URL,
        "profile": profile,
        "recentTrack": recent_tracks[0] if recent_tracks else None,
        "recentTracks": recent_tracks,
        "topArtists": top_artists,
        "topAlbums": top_albums,
        "topTracks": top_tracks,
        "playTotals": play_totals,
    }


def main() -> int:
    try:
        snapshot = build_snapshot(fetch_profile())
        OUTPUT.parent.mkdir(parents=True, exist_ok=True)
        serialized = json.dumps(snapshot, ensure_ascii=False, indent=2) + "\n"
        OUTPUT.write_text(serialized, encoding="utf-8")
        print(
            "Updated Last.fm snapshot: "
            f"{snapshot['profile']['scrobbles']:,} scrobbles, "
            f"{snapshot['profile']['artists']:,} artists, "
            f"{len(snapshot['recentTracks'])} recent tracks, "
            f"{snapshot['playTotals']['artistPlays']:,} top-chart artist plays, "
            f"{snapshot['playTotals']['albumPlays']:,} album plays, "
            f"{snapshot['playTotals']['trackPlays']:,} track plays"
        )
        return 0
    except Exception as error:
        print(f"Last.fm snapshot refresh failed: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
