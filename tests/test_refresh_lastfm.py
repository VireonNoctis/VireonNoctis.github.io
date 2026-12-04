from __future__ import annotations

import importlib.util
import json
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "refresh-lastfm.py"
SPEC = importlib.util.spec_from_file_location("refresh_lastfm", SCRIPT)
if SPEC is None or SPEC.loader is None:
    raise RuntimeError("Could not load Last.fm refresh script")
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def feed(items: str, total: int) -> str:
    return (
        '<?xml version="1.0" encoding="utf-8"?>'
        '<rss version="2.0" xmlns:lfm="https://www.last.fm/api"><channel>'
        f"<lfm:total>{total}</lfm:total>{items}</channel></rss>"
    )


class LastFmRssTests(unittest.TestCase):
    def setUp(self):
        self.feeds = {
            "recent": feed(
                """
                <item><title>Artist A - Track A</title><link>https://last.fm/track-a</link>
                  <lfm:artist>Artist A</lfm:artist><lfm:track>Track A</lfm:track>
                  <lfm:track_url>https://last.fm/track-a</lfm:track_url><lfm:album>Album A</lfm:album>
                  <lfm:date_uts>1796380144</lfm:date_uts>
                  <enclosure url="https://img.example/a.jpg"/>
                </item>
                <item><title>Artist A - Track B</title><lfm:artist>Artist A</lfm:artist>
                  <lfm:track>Track B</lfm:track><lfm:album>Album A</lfm:album>
                  <lfm:date_uts>1796380000</lfm:date_uts>
                </item>
                <item><title>Artist B - Track C</title><lfm:artist>Artist B</lfm:artist>
                  <lfm:track>Track C</lfm:track><lfm:album>Album B</lfm:album>
                  <lfm:date_uts>1796379000</lfm:date_uts>
                </item>
                """,
                92739,
            ),
            "loved": feed("<item><lfm:track>Loved</lfm:track></item>", 409),
            "artists": feed(
                """
                <item><title>Artist A</title><link>https://last.fm/a</link><lfm:artist>Artist A</lfm:artist><lfm:playcount>12</lfm:playcount><lfm:rank>1</lfm:rank></item>
                <item><title>Artist B</title><link>https://last.fm/b</link><lfm:artist>Artist B</lfm:artist><lfm:playcount>8</lfm:playcount><lfm:rank>2</lfm:rank></item>
                """,
                4191,
            ),
            "tracks": feed(
                """
                <item><title>Artist A - Track A</title><lfm:artist>Artist A</lfm:artist><lfm:track>Track A</lfm:track><lfm:playcount>4</lfm:playcount><lfm:rank>1</lfm:rank></item>
                <item><title>Artist B - Track C</title><lfm:artist>Artist B</lfm:artist><lfm:track>Track C</lfm:track><lfm:playcount>3</lfm:playcount><lfm:rank>2</lfm:rank></item>
                """,
                14195,
            ),
        }

    def test_serialized_snapshot_is_valid_json_with_a_trailing_newline(self):
        snapshot = MODULE.build_snapshot(self.feeds)
        serialized = MODULE.serialize_snapshot(snapshot)
        self.assertTrue(serialized.endswith("\\n"))
        self.assertEqual(json.loads(serialized), snapshot)

    def test_profile_and_current_track_counts_are_matched(self):
        result = MODULE.build_snapshot(self.feeds)
        self.assertEqual(result["profile"], {
            "scrobbles": 92739, "artists": 4191, "lovedTracks": 409
        })
        self.assertEqual(result["recentTrack"]["name"], "Track A")
        self.assertEqual(result["recentTrack"]["timestamp"], 1796380144)
        self.assertEqual(result["currentTrackPlays"], {
            "artist": 12,
            "artistScope": "ALL_TIME_TOP_50",
            "albumRecent": 2,
            "track": 4,
            "trackScope": "ALL_TIME_TOP_50",
        })
        self.assertEqual(result["schemaVersion"], 5)
        self.assertNotIn("recentTracks", result)
        self.assertNotIn("playTotals", result)
        self.assertNotIn("topArtists", result)
        self.assertNotIn("topTracks", result)

    def test_unlisted_items_use_recent_scrobble_counts_with_clear_scope(self):
        recent = [{"name": "Unlisted Track", "artist": "Unlisted Artist", "album": "Unlisted Album"}]
        self.assertEqual(
            MODULE.current_track_plays(recent[0], recent, [], []),
            {
                "artist": 1,
                "artistScope": "LAST_50_SCROBBLES",
                "albumRecent": 1,
                "track": 1,
                "trackScope": "LAST_50_SCROBBLES",
            },
        )

    def test_missing_album_metadata_is_unknown(self):
        track = {"name": "Track", "artist": "Artist"}
        self.assertEqual(
            MODULE.current_track_plays(track, [track], [], []),
            {
                "artist": 1,
                "artistScope": "LAST_50_SCROBBLES",
                "albumRecent": None,
                "track": 1,
                "trackScope": "LAST_50_SCROBBLES",
            },
        )

    def test_invalid_rss_fails_instead_of_publishing_zero_totals(self):
        with self.assertRaises(Exception):
            MODULE.build_snapshot({**self.feeds, "artists": "<html>blocked</html>"})

    def test_chart_parsers_read_more_than_the_display_count(self):
        artist_items = "".join(
            f"<item><title>Artist {index}</title><lfm:artist>Artist {index}</lfm:artist><lfm:playcount>{index}</lfm:playcount></item>"
            for index in range(1, 61)
        )
        track_items = "".join(
            f"<item><lfm:artist>Artist {index}</lfm:artist><lfm:track>Track {index}</lfm:track><lfm:playcount>{index}</lfm:playcount></item>"
            for index in range(1, 61)
        )
        _, _, parsed_artists = MODULE.parse_feed(feed(artist_items, 4191))
        _, _, parsed_tracks = MODULE.parse_feed(feed(track_items, 14195))
        self.assertEqual(len(MODULE.parse_top_artists(parsed_artists)), 50)
        self.assertEqual(len(MODULE.parse_top_tracks(parsed_tracks)), 50)


if __name__ == "__main__":
    unittest.main()
