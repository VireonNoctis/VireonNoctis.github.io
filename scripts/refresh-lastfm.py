#!/usr/bin/env python3
"""Refresh the public Last.fm listening profile through its read API."""

from __future__ import annotations

import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

API_URL = "https://ws.audioscrobbler.com/2.0/"
PROFILE_URL = "https://www.last.fm/user/reasfeetadmirer"
USERNAME = "reasfeetadmirer"
OUTPUT = Path("public/lastfm-profile.json")
API_KEY = os.environ.get("LASTFM_API_KEY", "").strip()


def api_request(method: str, **params: str) -> dict[str, Any]:
    query = {
        "method": method,
        "user": USERNAME,
        "api_key": API_KEY,
        "format": "json",
        **params,
    }
    request = urllib.request.Request(
        API_URL + "?" + urllib.parse.urlencode(query),
        headers={"User-Agent": "VireonPortfolio/3.0", "Accept": "application/json"},
    )
    with urllib.request.urlopen(request, timeout=25) as response:
        if response.status != 200:
            raise RuntimeError(f"Last.fm API returned HTTP {response.status}")
        payload = json.loads(response.read(4_000_000).decode("utf-8"))
    if not isinstance(payload, dict):
        raise RuntimeError(f"Last.fm returned an invalid response for {method}")
    if payload.get("error"):
        raise RuntimeError(
            f"Last.fm API error {payload.get('error')}: {payload.get('message', 'request failed')}"
        )
    return payload


def integer(value: Any) -> int | None:
    try:
        result = int(value)
    except (TypeError, ValueError):
        return None
    return result if result >= 0 else None


def image_url(images: Any) -> str | None:
    if not isinstance(images, list):
        return None
    for preferred in ("extralarge", "large", "medium", "small"):
        for image in images:
            if isinstance(image, dict) and image.get("size") == preferred:
                url = image.get("#text")
                if isinstance(url, str) and url.startswith("https://"):
                    return url
    for image in images:
        if isinstance(image, dict):
            url = image.get("#text")
            if isinstance(url, str) and url.startswith("https://"):
                return url
    return None


def records(payload: dict[str, Any], group: str, key: str) -> list[dict[str, Any]]:
    container = payload.get(group, {})
    if not isinstance(container, dict):
        return []
    items = container.get(key, [])
    if isinstance(items, dict):
        return [items]
    if not isinstance(items, list):
        return []
    return [item for item in items if isinstance(item, dict)]


def total_count(payload: dict[str, Any], group: str) -> int | None:
    container = payload.get(group, {})
    if not isinstance(container, dict):
        return None
    attributes = container.get("@attr", {})
    return integer(attributes.get("total")) if isinstance(attributes, dict) else None


def text_value(value: Any) -> str | None:
    if isinstance(value, dict):
        value = value.get("#text") or value.get("name")
    if isinstance(value, str) and value.strip():
        return value.strip()
    return None


def chart_items(payload: dict[str, Any], group: str, key: str) -> list[dict[str, Any]]:
    result: list[dict[str, Any]] = []
    for item in records(payload, group, key):
        name = text_value(item.get("name"))
        if not name:
            continue
        entry: dict[str, Any] = {
            "name": name,
            "url": item.get("url") if isinstance(item.get("url"), str) else None,
            "image": image_url(item.get("image")),
        }
        artist = text_value(item.get("artist"))
        playcount = integer(item.get("playcount"))
        if artist:
            entry["artist"] = artist
        if playcount is not None:
            entry["playcount"] = playcount
        result.append({field: value for field, value in entry.items() if value is not None})
    return result


def recent_items(payload: dict[str, Any]) -> list[dict[str, Any]]:
    result: list[dict[str, Any]] = []
    for item in records(payload, "recenttracks", "track"):
        name = text_value(item.get("name"))
        artist = text_value(item.get("artist"))
        if not name or not artist:
            continue
        date = item.get("date")
        timestamp = integer(date.get("uts")) if isinstance(date, dict) else None
        attributes = item.get("@attr")
        entry: dict[str, Any] = {
            "name": name,
            "artist": artist,
            "album": text_value(item.get("album")),
            "url": item.get("url") if isinstance(item.get("url"), str) else None,
            "image": image_url(item.get("image")),
            "nowPlaying": isinstance(attributes, dict) and attributes.get("nowplaying") == "true",
        }
        if timestamp is not None:
            entry["timestamp"] = timestamp
        result.append({field: value for field, value in entry.items() if value is not None})
    return result


def build_profile_data(
    profile_data: dict[str, Any],
    recent_data: dict[str, Any],
    top_tracks_data: dict[str, Any],
    top_albums_data: dict[str, Any],
    top_artists_data: dict[str, Any],
    loved_data: dict[str, Any],
    existing_profile: dict[str, Any] | None = None,
) -> dict[str, Any]:
    user = profile_data.get("user", {})
    if not isinstance(user, dict):
        raise RuntimeError("Last.fm profile response did not contain a user")

    recent = recent_items(recent_data)
    top_tracks = chart_items(top_tracks_data, "toptracks", "track")
    top_albums = chart_items(top_albums_data, "topalbums", "album")
    top_artists = chart_items(top_artists_data, "topartists", "artist")
    previous = existing_profile if isinstance(existing_profile, dict) else {}

    scrobbles = integer(user.get("playcount"))
    artists = total_count(top_artists_data, "topartists")
    loved_tracks = total_count(loved_data, "lovedtracks")
    if artists is None:
        artists = integer(previous.get("artists"))
    if loved_tracks is None:
        loved_tracks = integer(previous.get("lovedTracks"))
    if scrobbles is None:
        raise RuntimeError("Last.fm profile response did not include playcount")

    return {
        "schemaVersion": 2,
        "generatedAt": datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z"),
        "sourceUrl": PROFILE_URL,
        "profile": {
            "scrobbles": scrobbles,
            "artists": artists,
            "lovedTracks": loved_tracks,
        },
        "recentTrack": recent[0] if recent else None,
        "recentTracks": recent,
        "topTracks": top_tracks,
        "topAlbums": top_albums,
        "topArtists": top_artists,
    }


def read_existing_profile() -> dict[str, Any]:
    try:
        payload = json.loads(OUTPUT.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {}
    profile = payload.get("profile", {}) if isinstance(payload, dict) else {}
    return profile if isinstance(profile, dict) else {}


def is_pro_read_restriction(status_code: int, response_body: bytes) -> bool:
    if status_code != 403:
        return False
    message = response_body.decode("utf-8", errors="replace").lower()
    return "pro required" in message or '"error":33' in message or '"error": 33' in message


def main() -> int:
    if not API_KEY:
        print("Last.fm refresh skipped: LASTFM_API_KEY is not configured.", file=sys.stderr)
        return 2
    try:
        with ThreadPoolExecutor(max_workers=6) as pool:
            profile_future = pool.submit(api_request, "user.getInfo")
            recent_future = pool.submit(api_request, "user.getRecentTracks", limit="10", extended="1")
            tracks_future = pool.submit(api_request, "user.getTopTracks", period="overall", limit="10")
            albums_future = pool.submit(api_request, "user.getTopAlbums", period="overall", limit="10")
            artists_future = pool.submit(api_request, "user.getTopArtists", period="overall", limit="10")
            loved_future = pool.submit(api_request, "user.getLovedTracks", limit="1")
            profile = build_profile_data(
                profile_future.result(),
                recent_future.result(),
                tracks_future.result(),
                albums_future.result(),
                artists_future.result(),
                loved_future.result(),
                read_existing_profile(),
            )
        OUTPUT.parent.mkdir(parents=True, exist_ok=True)
        OUTPUT.write_text(json.dumps(profile, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        totals = profile["profile"]
        print(
            "Updated Last.fm data: "
            f"{totals['scrobbles']:,} scrobbles, {totals['artists'] or 0:,} artists, "
            f"{len(profile['topTracks'])} tracks, {len(profile['topAlbums'])} albums and "
            f"{len(profile['topArtists'])} artists in the charts"
        )
        return 0
    except urllib.error.HTTPError as error:
        response_body = error.read(4096)
        if error.code == 403:
            if is_pro_read_restriction(error.code, response_body):
                print(
                    "Last.fm read access requires Pro for this API key; keeping the last valid profile.",
                    file=sys.stderr,
                )
            else:
                print(
                    "Last.fm denied profile reads (HTTP 403); keeping the last valid profile.",
                    file=sys.stderr,
                )
            return 0
        print(f"Last.fm refresh failed: HTTP {error.code}", file=sys.stderr)
        return 1
    except Exception as error:
        print(f"Last.fm refresh failed: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
