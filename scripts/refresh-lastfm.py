#!/usr/bin/env python3
"""Refresh the public Last.fm RSS snapshot without a Last.fm API key."""

from __future__ import annotations

import json
import sys
import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

USERNAME = "reasfeetadmirer"
BASE_URL = "https://lfm.xiffy.nl/" + USERNAME
FEED_URLS = {
    "recent": BASE_URL,
    "loved": BASE_URL + "/loved",
    "artists": BASE_URL + "/topartists?period=overall",
    "tracks": BASE_URL + "/toptracks?period=overall",
}
OUTPUT = Path("public/lastfm-profile.json")
LFM_NS = "{https://www.last.fm/api}"
USER_AGENT = "VireonPortfolioStats/2.0 (+https://vireonnoctis.github.io/)"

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
    return {name: fetch_feed(url) for name, url in FEED_URLS.items()}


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
        result = int(value.strip())
        return result if result >= 0 else None
    except (AttributeError, TypeError, ValueError):
        return None


def channel_total(channel: ET.Element) -> int | None:
    return integer(field(channel, "total"))


def feed_image(item: ET.Element) -> str | None:
    enclosure = item.find("enclosure")
    return enclosure.attrib.get("url") if enclosure is not None else None


def parse_recent(items: list[ET.Element]) -> list[dict[str, Any]]:
    result: list[dict[str, Any]] = []
    for item in items[:50]:
        name = field(item, "track")
        artist = field(item, "artist")
        if not name or not artist:
            continue
        timestamp = integer(field(item, "date_uts"))
        entry: dict[str, Any] = {
            "name": name,
            "artist": artist,
            "album": field(item, "album") or None,
            "url": field(item, "track_url") or item.findtext("link"),
            "image": feed_image(item),
            "nowPlaying": field(item, "nowplaying").lower() in {"1", "true"},
        }
        if timestamp is not None:
            entry["timestamp"] = timestamp
        result.append({key: value for key, value in entry.items() if value is not None})
    return result


def parse_top_artists(items: list[ET.Element]) -> list[dict[str, Any]]:
    result: list[dict[str, Any]] = []
    for item in items[:8]:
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
    for item in items[:8]:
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


def parse_recent_albums(recent_tracks: list[dict[str, Any]]) -> list[dict[str, Any]]:
    counts: Counter[tuple[str, str]] = Counter()
    details: dict[tuple[str, str], dict[str, Any]] = {}
    for track in recent_tracks:
        album = track.get("album")
        if not album:
            continue
        key = (track["artist"], album)
        counts[key] += 1
        details[key] = {
            "name": album,
            "artist": track["artist"],
            "url": track.get("albumUrl") or track.get("url"),
            "image": track.get("image"),
        }
    result = []
    for key, count in counts.most_common(8):
        result.append({**details[key], "playcount": count})
    return result


def build_snapshot(feeds: dict[str, str]) -> dict[str, Any]:
    _, recent_channel, recent_items = parse_feed(feeds["recent"])
    _, loved_channel, _ = parse_feed(feeds["loved"])
    _, artist_channel, artist_items = parse_feed(feeds["artists"])
    _, track_channel, track_items = parse_feed(feeds["tracks"])

    recent_tracks = parse_recent(recent_items)
    top_artists = parse_top_artists(artist_items)
    top_tracks = parse_top_tracks(track_items)
    top_albums = parse_recent_albums(recent_tracks)

    scrobbles = channel_total(recent_channel)
    artists = channel_total(artist_channel)
    loved_tracks = channel_total(loved_channel)
    if scrobbles is None or artists is None:
        raise RuntimeError("RSS feeds did not contain usable profile totals")

    play_totals = {
        "artistPlays": sum(item["playcount"] for item in top_artists),
        "albumPlays": sum(item["playcount"] for item in top_albums),
        "trackPlays": sum(item["playcount"] for item in top_tracks),
        "artistEntries": len(top_artists),
        "albumEntries": len(top_albums),
        "trackEntries": len(top_tracks),
        "artistScope": "ALL_TIME_TOP_8",
        "albumScope": "LATEST_50_SCROBBLES",
        "trackScope": "ALL_TIME_TOP_8",
    }
    profile = {"scrobbles": scrobbles, "artists": artists}
    if loved_tracks is not None:
        profile["lovedTracks"] = loved_tracks

    return {
        "schemaVersion": 4,
        "generatedAt": datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z"),
        "sourceUrl": FEED_URLS["recent"],
        "sourceType": "public Last.fm RSS mirror",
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
        OUTPUT.write_text(
            json.dumps(snapshot, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
        totals = snapshot["playTotals"]
        print(
            "Updated Last.fm RSS snapshot: "
            f"{snapshot['profile']['scrobbles']:,} scrobbles, "
            f"{snapshot['profile']['artists']:,} artists, "
            f"{totals['artistPlays']:,} top-eight artist plays, "
            f"{totals['albumPlays']:,} plays across recent albums, "
            f"{totals['trackPlays']:,} top-eight track plays"
        )
        return 0
    except Exception as error:
        print(f"Last.fm snapshot refresh failed: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
