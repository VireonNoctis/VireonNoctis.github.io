from __future__ import annotations

import importlib.util
import json
import unittest
import tempfile
from unittest.mock import patch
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



PUBLIC_PROFILE_HTML = """
<p class="player-bar-track js-player-status" aria-label="now playing">&nbsp;</p>
<ul class="header-metadata">
  <li class="header-metadata-item"><h4 class="header-metadata-title">Scrobbles</h4><div class="header-metadata-display"><p>92,768</p></div></li>
  <li class="header-metadata-item"><h4 class="header-metadata-title">Artists</h4><div class="header-metadata-display"><p>4,191</p></div></li>
  <li class="header-metadata-item"><h4 class="header-metadata-title">Loved tracks</h4><div class="header-metadata-display"><p>409</p></div></li>
</ul>
<table><tbody>
  <tr class="chartlist-row chartlist-row--with-artist" data-scrobble-row="" data-timestamp="1796407554">
    <td><a class="chartlist-play-button" data-track-name="Track A" data-artist-name="Artist A" data-track-url="/music/Artist+A/_/Track+A">Play track</a></td>
    <td class="chartlist-image"><a class="cover-art"><img src="https://lastfm-img.freetls.fastly.net/i/u/64s/album.jpg" alt="Album A" /></a></td>
    <td><a class="chartlist-name" href="/music/Artist+A/_/Track+A">Track A</a></td>
    <td><a class="chartlist-artist" href="/music/Artist+A">Artist A</a></td>
  </tr>
  <tr class="chartlist-row chartlist-row--with-artist" data-timestamp="1796407000">
    <td><a class="chartlist-play-button" data-track-name="Track B" data-artist-name="Artist A" data-track-url="/music/Artist+A/_/Track+B">Play track</a></td>
    <td class="chartlist-image"><img src="https://lastfm-img.freetls.fastly.net/i/u/64s/album-b.jpg" alt="Album B" /></td>
  </tr>
</tbody></table>
"""

PUBLIC_LIBRARY_ALBUMS_HTML = """
<table><tbody>
  <tr class="chartlist-row">
    <td><a class="chartlist-name" href="/music/Artist+A/Album+A">Album A</a></td>
    <td class="chartlist-count-bar">
      <a class="chartlist-count-bar-link"><span class="chartlist-count-bar-value">7 scrobbles</span></a>
    </td>
  </tr>
</tbody></table>
"""

PUBLIC_LIBRARY_TRACKS_HTML = """
<table><tbody>
  <tr class="chartlist-row" data-playcount="4">
    <td><a class="chartlist-name" href="/music/Artist+A/_/Track+A">Track A</a></td>
  </tr>
</tbody></table>
"""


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


    def test_refresh_continues_when_one_rss_source_is_unavailable(self):
        def fake_fetch_feed(url):
            name = next(key for key, value in MODULE.FEED_URLS.items() if value == url)
            if name == "loved":
                raise RuntimeError("temporary mirror outage")
            return self.feeds[name]

        with patch.object(MODULE, "fetch_feed", side_effect=fake_fetch_feed), patch.object(
            MODULE, "fetch_profile_html", return_value=PUBLIC_PROFILE_HTML
        ), patch.object(MODULE, "fetch_library_html", return_value=""):
            fetched = MODULE.fetch_profile()

        self.assertIn("recent", fetched)
        self.assertIn("artists", fetched)
        self.assertIn("tracks", fetched)
        self.assertIn("profile_html", fetched)
        self.assertNotIn("loved", fetched)
        snapshot = MODULE.build_snapshot(fetched)
        self.assertEqual(snapshot["profile"]["scrobbles"], 92768)
        self.assertEqual(snapshot["profile"]["artists"], 4191)
        self.assertEqual(snapshot["currentTrackPlays"], {"artist": 12, "album": None, "track": 4})

    def test_public_profile_current_artist_wins_over_stale_rss_artist(self):
        profile = PUBLIC_PROFILE_HTML.replace("Track A", "Denzel Track").replace("Artist A", "Denzel")
        profile = profile.replace(
            "chartlist-row chartlist-row--with-artist",
            "chartlist-row chartlist-row--with-artist chartlist-row--nowplaying",
            1,
        )
        stale_rss = feed(
            """
            <item><lfm:artist>Don Toliver</lfm:artist><lfm:track>TF?</lfm:track>
              <lfm:album>Old Album</lfm:album><lfm:date_uts>1796300000</lfm:date_uts>
              <pubDate>Sat, 05 Dec 2026 18:00:00 -0000</pubDate>
            </item>
            """,
            93094,
        )
        result = MODULE.build_snapshot({**self.feeds, "recent": stale_rss, "profile_html": profile})
        self.assertEqual(result["recentTrack"]["artist"], "Denzel")
        self.assertEqual(result["recentTrack"]["name"], "Denzel Track")
        self.assertTrue(result["recentTrack"]["nowPlaying"])

    def test_public_profile_alone_can_supply_scrobbles_and_recent_track(self):
        snapshot = MODULE.build_snapshot({"profile_html": PUBLIC_PROFILE_HTML})
        self.assertEqual(snapshot["profile"], {
            "scrobbles": 92768, "artists": 4191, "lovedTracks": 409
        })
        self.assertEqual(snapshot["recentTrack"]["name"], "Track A")
        self.assertEqual(snapshot["currentTrackPlays"], {"artist": None, "album": None, "track": None})

    def test_public_profile_html_extracts_summary_and_recent_scrobbles(self):
        result = MODULE.parse_public_profile_html(PUBLIC_PROFILE_HTML)
        self.assertEqual(result["profile"], {
            "scrobbles": 92768, "artists": 4191, "lovedTracks": 409
        })
        self.assertEqual(len(result["recentTracks"]), 2)
        self.assertEqual(result["recentTracks"][0], {
            "name": "Track A",
            "artist": "Artist A",
            "nowPlaying": False,
            "album": "Album A",
            "image": "https://lastfm-img.freetls.fastly.net/i/u/64s/album.jpg",
            "url": "https://www.last.fm/music/Artist+A/_/Track+A",
            "timestamp": 1796407554,
        })
        self.assertEqual(result["recentTracks"][1]["name"], "Track B")

    def test_player_bar_copy_does_not_mark_a_scrobble_as_now_playing(self):
        result = MODULE.parse_public_profile_html(PUBLIC_PROFILE_HTML)
        self.assertFalse(result["recentTracks"][0]["nowPlaying"])

    def test_explicit_now_playing_row_marker_is_respected(self):
        markup = PUBLIC_PROFILE_HTML.replace(
            "chartlist-row chartlist-row--with-artist",
            "chartlist-row chartlist-row--with-artist chartlist-row--nowplaying",
            1,
        )
        result = MODULE.parse_public_profile_html(markup)
        self.assertTrue(result["recentTracks"][0]["nowPlaying"])

    def test_snapshot_prefers_public_profile_and_preserves_rss_artwork_resolution(self):
        result = MODULE.build_snapshot({**self.feeds, "profile_html": PUBLIC_PROFILE_HTML})
        self.assertEqual(result["schemaVersion"], 7)
        self.assertEqual(result["sourceType"], "public Last.fm profile HTML with available RSS chart data")
        self.assertEqual(result["sourceUrl"], MODULE.PROFILE_URL)
        self.assertEqual(result["profile"], {
            "scrobbles": 92768, "artists": 4191, "lovedTracks": 409
        })
        self.assertEqual(result["recentTrack"]["name"], "Track A")
        self.assertEqual(result["recentTrack"]["timestamp"], 1796407554)
        self.assertEqual(result["recentTrack"]["image"], "https://img.example/a.jpg")
        self.assertEqual(len(result["recentTracks"]), 2)


    def test_rss_row_without_pubdate_is_the_current_playing_track(self):
        recent_feed = feed(
            """
            <item>
              <lfm:artist>Jennifer Lopez</lfm:artist>
              <lfm:track>If You Had My Love</lfm:track>
              <lfm:track_url>https://www.last.fm/music/Jennifer+Lopez/_/If+You+Had+My+Love</lfm:track_url>
              <lfm:album>On the 6</lfm:album>
              <enclosure url="https://lastfm-img.freetls.fastly.net/i/u/174s/on-the-6.jpg"/>
            </item>
            <item>
              <lfm:artist>Craig David</lfm:artist>
              <lfm:track>Can't Be Messin' Around</lfm:track>
              <lfm:album>Born to Do It</lfm:album>
              <pubDate>Sat, 05 Dec 2026 17:38:00 -0000</pubDate>
            </item>
            """,
            93071,
        )
        _, _, items = MODULE.parse_feed(recent_feed)
        recent = MODULE.parse_recent(items)
        self.assertEqual(recent[0]["name"], "If You Had My Love")
        self.assertTrue(recent[0]["nowPlaying"])
        self.assertNotIn("timestamp", recent[0])
        self.assertEqual(
            recent[0]["image"],
            "https://lastfm-img.freetls.fastly.net/i/u/174s/on-the-6.jpg",
        )
        self.assertFalse(recent[1]["nowPlaying"])
        self.assertEqual(recent[1]["timestamp"], 1796492280)

    def test_rss_item_nowplaying_attribute_is_respected(self):
        recent_feed = feed(
            """
            <item nowplaying="true">
              <lfm:artist>Current Artist</lfm:artist>
              <lfm:track>Current Track</lfm:track>
              <lfm:album>Current Album</lfm:album>
              <lfm:date_uts>1796407554</lfm:date_uts>
            </item>
            """,
            92739,
        )
        _, _, items = MODULE.parse_feed(recent_feed)
        recent = MODULE.parse_recent(items)
        self.assertEqual(recent[0]["name"], "Current Track")
        self.assertTrue(recent[0]["nowPlaying"])

    def test_current_rss_track_takes_priority_over_a_stale_profile_row(self):
        live_feed = feed(
            """
            <item nowplaying="true">
              <lfm:artist>Current Artist</lfm:artist>
              <lfm:track>Current Track</lfm:track>
              <lfm:album>Current Album</lfm:album>
              <lfm:track_url>https://www.last.fm/music/Current+Artist/_/Current+Track</lfm:track_url>
            </item>
            """,
            92740,
        )
        snapshot = MODULE.build_snapshot({**self.feeds, "recent": live_feed, "profile_html": PUBLIC_PROFILE_HTML})
        self.assertEqual(snapshot["recentTrack"]["name"], "Current Track")
        self.assertEqual(snapshot["recentTrack"]["artist"], "Current Artist")
        self.assertTrue(snapshot["recentTrack"]["nowPlaying"])

    def test_newer_rss_scrobble_replaces_a_stale_profile_page_row(self):
        newer_feed = feed(
            """
            <item>
              <lfm:artist>New Artist</lfm:artist>
              <lfm:track>New Scrobble</lfm:track>
              <lfm:album>New Album</lfm:album>
              <lfm:track_url>https://www.last.fm/music/New+Artist/_/New+Scrobble</lfm:track_url>
              <lfm:date_uts>1796409000</lfm:date_uts>
            </item>
            """,
            92740,
        )
        snapshot = MODULE.build_snapshot({**self.feeds, "recent": newer_feed, "profile_html": PUBLIC_PROFILE_HTML})
        self.assertEqual(snapshot["recentTrack"]["name"], "New Scrobble")
        self.assertEqual(snapshot["recentTrack"]["artist"], "New Artist")
        self.assertEqual(snapshot["recentTrack"]["timestamp"], 1796409000)
        self.assertFalse(snapshot["recentTrack"]["nowPlaying"])

    def test_recent_scrobbles_are_never_used_as_all_time_play_counts(self):
        current = {
            "name": "If You Had My Love",
            "artist": "Jennifer Lopez",
            "album": "On the 6",
            "nowPlaying": True,
        }
        self.assertEqual(
            MODULE.current_track_plays(current, [], []),
            {"artist": None, "album": None, "track": None},
        )

    def test_all_time_artist_and_track_charts_are_used_without_recent_fallback(self):
        current = {"name": "Track A", "artist": "Artist A", "album": "Album A"}
        self.assertEqual(
            MODULE.current_track_plays(
                current,
                [{"name": "Artist A", "playcount": 12}],
                [{"artist": "Artist A", "name": "Track A", "playcount": 4}],
            ),
            {"artist": 12, "album": None, "track": 4},
        )

    def test_public_library_chart_parser_reads_exact_scrobble_counts(self):
        albums = MODULE.parse_public_library_chart(PUBLIC_LIBRARY_ALBUMS_HTML, "Artist A")
        tracks = MODULE.parse_public_library_chart(PUBLIC_LIBRARY_TRACKS_HTML, "Artist A")
        self.assertEqual(albums[0]["name"], "Album A")
        self.assertEqual(albums[0]["artist"], "Artist A")
        self.assertEqual(albums[0]["playcount"], 7)
        self.assertEqual(tracks[0]["name"], "Track A")
        self.assertEqual(tracks[0]["playcount"], 4)

    def test_snapshot_uses_artist_library_album_and_track_counts(self):
        feeds = {
            **self.feeds,
            "library_albums_html": PUBLIC_LIBRARY_ALBUMS_HTML,
            "library_tracks_html": PUBLIC_LIBRARY_TRACKS_HTML,
        }
        snapshot = MODULE.build_snapshot(feeds)
        self.assertEqual(snapshot["currentTrackPlays"], {
            "artist": 12,
            "album": 7,
            "track": 4,
        })
        self.assertIn("artist library HTML", snapshot["sourceType"])

    def test_unavailable_chart_pages_preserve_counts_for_the_same_track(self):
        snapshot = {
            "recentTrack": {"name": "Track A", "artist": "Artist A", "album": "Album A"},
            "currentTrackPlays": {"artist": None, "album": None, "track": None},
        }
        previous = {
            "recentTrack": {"name": "Track A", "artist": "Artist A", "album": "Album A"},
            "currentTrackPlays": {"artist": 12, "album": 7, "track": 4},
        }
        MODULE.preserve_matching_track_plays(snapshot, previous)
        self.assertEqual(snapshot["currentTrackPlays"], {
            "artist": 12, "album": 7, "track": 4,
        })

    def test_unavailable_album_chart_does_not_restore_another_album_count(self):
        snapshot = {
            "recentTrack": {"name": "Track A", "artist": "Artist A", "album": "New Album"},
            "currentTrackPlays": {"artist": None, "album": None, "track": None},
        }
        previous = {
            "recentTrack": {"name": "Track A", "artist": "Artist A", "album": "Old Album"},
            "currentTrackPlays": {"artist": 12, "album": 7, "track": 4},
        }
        MODULE.preserve_matching_track_plays(snapshot, previous)
        self.assertEqual(snapshot["currentTrackPlays"], {
            "artist": 12, "album": None, "track": 4,
        })

    def test_unavailable_chart_pages_do_not_preserve_counts_for_a_new_track(self):
        snapshot = {
            "recentTrack": {"name": "Track B", "artist": "Artist A", "album": "Album A"},
            "currentTrackPlays": {"artist": None, "album": None, "track": None},
        }
        previous = {
            "recentTrack": {"name": "Track A", "artist": "Artist A", "album": "Album A"},
            "currentTrackPlays": {"artist": 12, "album": 7, "track": 4},
        }
        MODULE.preserve_matching_track_plays(snapshot, previous)
        self.assertEqual(snapshot["currentTrackPlays"], {
            "artist": None, "album": None, "track": None,
        })

    def test_now_playing_snapshot_refreshes_its_timestamp_heartbeat(self):
        snapshot = MODULE.build_snapshot(self.feeds)
        snapshot["recentTrack"]["nowPlaying"] = True
        previous = {**snapshot, "generatedAt": "2026-12-05T17:38:00Z"}
        fresh = {**snapshot, "generatedAt": "2026-12-05T17:43:00Z"}

        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory) / "lastfm-profile.json"
            public = Path(directory) / "public" / "lastfm-profile.json"
            public.parent.mkdir(parents=True)
            root.write_text(MODULE.serialize_snapshot(previous), encoding="utf-8")
            public.write_text(MODULE.serialize_snapshot(previous), encoding="utf-8")

            with patch.object(MODULE, "OUTPUTS", (public, root)), patch.object(
                MODULE, "fetch_profile", return_value=self.feeds
            ), patch.object(MODULE, "build_snapshot", return_value=fresh):
                self.assertEqual(MODULE.main(), 0)

            self.assertEqual(json.loads(root.read_text(encoding="utf-8"))["generatedAt"], fresh["generatedAt"])
            self.assertEqual(json.loads(public.read_text(encoding="utf-8"))["generatedAt"], fresh["generatedAt"])

    def test_recent_mirror_items_are_sorted_and_duplicate_rows_are_removed(self):
        recent_feed = feed(
            """
            <item><lfm:artist>Old Artist</lfm:artist><lfm:track>Old Track</lfm:track>
              <pubDate>Sat, 05 Dec 2026 16:40:00 -0000</pubDate></item>
            <item><lfm:artist>Jentzen</lfm:artist><lfm:track>Flippin</lfm:track>
              <pubDate>Sat, 05 Dec 2026 16:57:00 -0000</pubDate></item>
            <item><lfm:artist>Jentzen</lfm:artist><lfm:track>Flippin</lfm:track>
              <pubDate>Sat, 05 Dec 2026 16:57:00 -0000</pubDate></item>
            <item><lfm:artist>Kendrick Lamar</lfm:artist><lfm:track>wacced out murals</lfm:track>
              <pubDate>Sat, 05 Dec 2026 16:51:00 -0000</pubDate></item>
            """,
            93045,
        )
        _, _, items = MODULE.parse_feed(recent_feed)
        recent = MODULE.parse_recent(items)
        self.assertEqual(
            [track["name"] for track in recent],
            ["Flippin", "wacced out murals", "Old Track"],
        )
        self.assertEqual(recent[0]["timestamp"], 1796489820)
        self.assertEqual(len(recent), 3)

    def test_main_synchronizes_the_root_copy_without_faking_a_new_timestamp(self):
        snapshot = MODULE.build_snapshot(self.feeds)
        previous = {**snapshot, "generatedAt": "2026-12-01T18:46:00Z"}
        serialized = MODULE.serialize_snapshot(previous)

        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory) / "lastfm-profile.json"
            public = Path(directory) / "public" / "lastfm-profile.json"
            public.parent.mkdir(parents=True)
            public.write_text(serialized, encoding="utf-8")
            root.write_text('{"schemaVersion":1}', encoding="utf-8")

            with patch.object(MODULE, "OUTPUTS", (public, root)), patch.object(
                MODULE, "fetch_profile", return_value=self.feeds
            ):
                self.assertEqual(MODULE.main(), 0)

            self.assertEqual(root.read_text(encoding="utf-8"), serialized)
            self.assertEqual(public.read_text(encoding="utf-8"), serialized)

    def test_generated_timestamp_alone_does_not_count_as_a_data_change(self):
        snapshot = MODULE.build_snapshot(self.feeds)
        previous = {**snapshot, "generatedAt": "2026-01-01T00:00:00Z"}
        current = {**snapshot, "generatedAt": "2026-12-04T00:05:00Z"}
        self.assertFalse(MODULE.snapshot_data_changed(current, previous))

    def test_changed_profile_data_is_published(self):
        snapshot = MODULE.build_snapshot(self.feeds)
        previous = {**snapshot, "generatedAt": "2026-01-01T00:00:00Z"}
        current = {
            **snapshot,
            "generatedAt": "2026-12-04T00:05:00Z",
            "profile": {**snapshot["profile"], "scrobbles": 92740},
        }
        self.assertTrue(MODULE.snapshot_data_changed(current, previous))

    def test_serialized_snapshot_is_valid_json_with_a_trailing_newline(self):
        snapshot = MODULE.build_snapshot(self.feeds)
        serialized = MODULE.serialize_snapshot(snapshot)
        self.assertTrue(serialized.endswith("\n"))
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
            "album": None,
            "track": 4,
        })
        self.assertEqual(result["schemaVersion"], 7)
        self.assertNotIn("recentTracks", result)
        self.assertNotIn("playTotals", result)
        self.assertNotIn("topArtists", result)
        self.assertNotIn("topTracks", result)

    def test_unlisted_items_without_all_time_sources_stay_unknown(self):
        track = {"name": "Unlisted Track", "artist": "Unlisted Artist", "album": "Unlisted Album"}
        self.assertEqual(
            MODULE.current_track_plays(track, [], []),
            {"artist": None, "album": None, "track": None},
        )

    def test_missing_album_metadata_is_unknown(self):
        track = {"name": "Track", "artist": "Artist"}
        self.assertEqual(
            MODULE.current_track_plays(track, [], []),
            {"artist": None, "album": None, "track": None},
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
