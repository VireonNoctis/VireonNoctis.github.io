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


class LastFmProfileTests(unittest.TestCase):
    def test_public_profile_totals_and_recent_tracks_are_normalized(self):
        markup = """
        <ul>
          <li class="header-metadata-item">
            <h4 class="header-metadata-title">Scrobbles</h4><p>92,719</p>
          </li>
          <li class="header-metadata-item">
            <h4 class="header-metadata-title">Artists</h4><p>4,191</p>
          </li>
          <li class="header-metadata-item">
            <h4 class="header-metadata-title">Loved Tracks</h4><p>409</p>
          </li>
        </ul>
        <section id="recent-tracks-section">
          <table><tbody>
            <tr class="chartlist-row" data-timestamp="1796390350">
              <td class="chartlist-image"><a href="/music/Artist/_/Album">
                <img src="https://img.example/64s/cover.jpg" alt="Album" />
              </a></td>
              <td class="chartlist-name"><a href="/music/Artist/_/Current+Track">Current Track</a></td>
              <td class="chartlist-artist"><a href="/music/Artist">Artist</a></td>
              <td class="chartlist-timestamp">scrobbling now</td>
            </tr>
            <tr class="chartlist-row" data-timestamp="1796389000">
              <td class="chartlist-image"><img src="https://img.example/64s/older.jpg" alt="Older album" /></td>
              <td class="chartlist-name"><a href="/music/Another/_/Older+Track">Older Track</a></td>
              <td class="chartlist-artist"><a href="/music/Another">Another Artist</a></td>
              <td class="chartlist-timestamp">12 minutes ago</td>
            </tr>
          </tbody></table>
        </section>
        """
        result = MODULE.build_snapshot(markup)
        self.assertEqual(result["profile"], {
            "scrobbles": 92719, "artists": 4191, "lovedTracks": 409
        })
        self.assertEqual(result["recentTrack"]["name"], "Current Track")
        self.assertEqual(result["recentTrack"]["artist"], "Artist")
        self.assertTrue(result["recentTrack"]["nowPlaying"])
        self.assertEqual(result["recentTrack"]["timestamp"], 1796390350)
        self.assertEqual(result["recentTrack"]["image"], "https://img.example/300x300/cover.jpg")
        self.assertEqual(len(result["recentTracks"]), 2)
        self.assertNotIn("topArtists", result)

    def test_missing_optional_loved_total_is_allowed(self):
        markup = """
        <ul>
          <li class="header-metadata-item">
            <h4 class="header-metadata-title">Scrobbles</h4><p>1,234</p>
          </li>
          <li class="header-metadata-item">
            <h4 class="header-metadata-title">Artists</h4><p>56</p>
          </li>
        </ul>
        """
        result = MODULE.build_snapshot(markup)
        self.assertEqual(result["profile"]["scrobbles"], 1234)
        self.assertEqual(result["profile"]["artists"], 56)
        self.assertIsNone(result["recentTrack"])
        self.assertEqual(result["recentTracks"], [])

    def test_missing_required_profile_totals_fail_safely(self):
        with self.assertRaisesRegex(RuntimeError, "usable profile totals"):
            MODULE.build_snapshot("<html><body>No profile totals</body></html>")


if __name__ == "__main__":
    unittest.main()
