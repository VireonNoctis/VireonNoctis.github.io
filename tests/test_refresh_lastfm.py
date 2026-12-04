from __future__ import annotations

import importlib.util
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

    def test_profile_recent_track_and_all_time_chart_counts(self):
        result = MODULE.build_snapshot(self.feeds)
        self.assertEqual(result["profile"], {
            "scrobbles": 92739, "artists": 4191, "lovedTracks": 409
        })
        self.assertEqual(result["recentTrack"]["name"], "Track A")
        self.assertEqual(result["recentTrack"]["timestamp"], 1796380144)
        self.assertEqual(result["topArtists"][0]["playcount"], 12)
        self.assertEqual(result["topTracks"][0]["playcount"], 4)
        self.assertEqual(result["playTotals"], {
            "artistPlays": 20,
            "albumPlays": 3,
            "trackPlays": 7,
            "artistEntries": 2,
            "albumEntries": 2,
            "trackEntries": 2,
            "artistScope": "ALL_TIME_TOP_8",
            "albumScope": "LATEST_50_SCROBBLES",
            "trackScope": "ALL_TIME_TOP_8",
        })

    def test_invalid_rss_fails_instead_of_publishing_zero_totals(self):
        with self.assertRaises(Exception):
            MODULE.build_snapshot({**self.feeds, "artists": "<html>blocked</html>"})

    def test_recent_album_counts_only_include_scrobbles_with_album_metadata(self):
        tracks = [
            {"name": "A", "artist": "X", "album": "Same"},
            {"name": "B", "artist": "X", "album": "Same"},
            {"name": "C", "artist": "Y", "album": "Same"},
            {"name": "D", "artist": "Y"},
        ]
        result = MODULE.parse_recent_albums(tracks)
        self.assertEqual(result[0]["playcount"], 2)
        self.assertEqual(result[1]["playcount"], 1)


if __name__ == "__main__":
    unittest.main()
