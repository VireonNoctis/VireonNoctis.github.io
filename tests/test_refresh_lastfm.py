import importlib.util
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "refresh-lastfm.py"
SPEC = importlib.util.spec_from_file_location("refresh_lastfm", SCRIPT)
if SPEC is None or SPEC.loader is None:
    raise RuntimeError("Could not load Last.fm refresh script")
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)
build_profile_data = MODULE.build_profile_data


class LastFmProfileTests(unittest.TestCase):
    def setUp(self):
        self.profile = {"user": {"playcount": "1200"}}
        self.recent = {
            "recenttracks": {"track": [{
                "name": "Current Track",
                "artist": {"#text": "Artist"},
                "album": {"#text": "Album"},
                "url": "https://www.last.fm/music/Artist/_/Current+Track",
                "image": [{"size": "large", "#text": "https://img.example/cover.jpg"}],
                "@attr": {"nowplaying": "true"},
            }]}
        }
        self.tracks = {
            "toptracks": {"track": [{
                "name": "Top Track", "artist": {"name": "Artist"}, "playcount": "42",
                "url": "https://www.last.fm/music/Artist/_/Top+Track",
            }]}
        }
        self.albums = {
            "topalbums": {"album": [{
                "name": "Top Album", "artist": {"name": "Artist"}, "playcount": "21",
                "image": [{"size": "large", "#text": "https://img.example/album.jpg"}],
            }]}
        }
        self.artists = {
            "topartists": {"@attr": {"total": "18"}, "artist": [{"name": "Artist", "playcount": "200"}]}
        }
        self.loved = {"lovedtracks": {"@attr": {"total": "7"}, "track": []}}

    def test_profile_and_chart_fields_are_normalized(self):
        result = build_profile_data(
            self.profile, self.recent, self.tracks, self.albums, self.artists, self.loved
        )
        self.assertEqual(result["profile"], {"scrobbles": 1200, "artists": 18, "lovedTracks": 7})
        self.assertEqual(result["recentTrack"]["name"], "Current Track")
        self.assertTrue(result["recentTrack"]["nowPlaying"])
        self.assertEqual(result["topTracks"][0]["playcount"], 42)
        self.assertEqual(result["topAlbums"][0]["image"], "https://img.example/album.jpg")
        self.assertEqual(result["topArtists"][0]["name"], "Artist")

    def test_pro_read_restriction_is_detected(self):
        self.assertTrue(MODULE.is_pro_read_restriction(403, b'{"error":33,"message":"Pro Required"}'))
        self.assertFalse(MODULE.is_pro_read_restriction(403, b'{"error":17,"message":"Login required"}'))
        self.assertFalse(MODULE.is_pro_read_restriction(429, b'{"error":29}'))

    def test_existing_profile_totals_survive_missing_optional_totals(self):
        result = build_profile_data(
            self.profile,
            {"recenttracks": {"track": []}},
            {"toptracks": {"track": []}},
            {"topalbums": {"album": []}},
            {"topartists": {"artist": []}},
            {"lovedtracks": {"track": []}},
            {"artists": 4, "lovedTracks": 3},
        )
        self.assertEqual(result["profile"]["artists"], 4)
        self.assertEqual(result["profile"]["lovedTracks"], 3)
        self.assertIsNone(result["recentTrack"])
        self.assertEqual(result["topTracks"], [])


if __name__ == "__main__":
    unittest.main()
