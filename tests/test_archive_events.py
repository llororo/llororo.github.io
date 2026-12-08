from __future__ import annotations

import re
import subprocess
import tempfile
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "scripts" / "archive_events.py"

# Stable input: the published page changes when these events are archived.
UPCOMING_PAGE = """<a href="#proximas-comunicacions" data-upcoming-link>Próximas</a>
<div id="proximas-comunicacions" data-upcoming-section>
  <article class="upcoming-item" id="comunicacion-ciil-2026" data-cv-item data-event-date="2026-11-20" data-event-code="CIIL 2026">
    <p class="upcoming-event">EDIFICIO REDEIRAS · UNIVERSIDADE DE VIGO</p>
    <h4><cite>No English, No Science?</cite> <a class="item-anchor" href="#comunicacion-ciil-2026">#</a></h4>
    <p>Estela Fidalgo-Garra e Miguel Guisantes-Alonso</p>
  </article>
  <article class="upcoming-item" id="comunicacion-silg-2026" data-cv-item data-event-date="2026-11-26" data-event-code="SILG 2026">
    <p class="upcoming-event">Facultade de Filoloxía</p>
    <h4><cite>Celta vs. Dépor</cite> <a class="item-anchor" href="#comunicacion-silg-2026">#</a></h4>
    <p>Estela Fidalgo-Garra e Miguel Guisantes-Alonso</p>
  </article>
</div>
        <ol class="entry-list compact" data-archive-target>
        </ol>
"""


class ArchiveEventsTest(unittest.TestCase):
    def setUp(self) -> None:
        self.tempdir = tempfile.TemporaryDirectory()
        self.index = Path(self.tempdir.name) / "index.html"
        self.sitemap = Path(self.tempdir.name) / "sitemap.xml"
        self.index.write_text(UPCOMING_PAGE, encoding="utf-8")
        self.sitemap.write_text(
            "<urlset><url><lastmod>2026-11-19</lastmod></url></urlset>",
            encoding="utf-8",
        )

    def tearDown(self) -> None:
        self.tempdir.cleanup()

    def run_archive(self, today: str) -> str:
        result = subprocess.run(
            [
                "python3",
                str(SCRIPT),
                "--today",
                today,
                "--index",
                str(self.index),
                "--sitemap",
                str(self.sitemap),
            ],
            check=True,
            capture_output=True,
            text=True,
        )
        return result.stdout

    def test_event_stays_upcoming_during_its_date(self) -> None:
        output = self.run_archive("2026-11-20")
        html = self.index.read_text(encoding="utf-8")
        self.assertIn("Non hai eventos que arquivar", output)
        self.assertIn('data-event-date="2026-11-20"', html)
        self.assertNotIn('data-archived-date="2026-11-20"', html)

    def test_first_event_moves_to_history_the_next_day(self) -> None:
        self.run_archive("2026-11-21")
        html = self.index.read_text(encoding="utf-8")
        self.assertNotIn('data-event-date="2026-11-20"', html)
        self.assertIn('data-archived-date="2026-11-20"', html)
        self.assertIn('id="comunicacion-ciil-2026" data-cv-item', html)
        self.assertIn('href="#comunicacion-ciil-2026"', html)
        self.assertIn('<time datetime="2026">2026</time><span>CIIL 2026</span>', html)
        self.assertNotIn("EDIFICIO REDEIRAS · UNIVERSIDADE DE VIGO", html)
        self.assertIn('data-event-date="2026-11-26"', html)
        self.assertNotIn("data-upcoming-section hidden", html)
        self.assertIn("<lastmod>2026-11-21</lastmod>", self.sitemap.read_text())

    def test_all_events_archive_in_reverse_chronological_order(self) -> None:
        self.run_archive("2026-11-27")
        html = self.index.read_text(encoding="utf-8")
        silg = html.index('data-archived-date="2026-11-26"')
        ciil = html.index('data-archived-date="2026-11-20"')
        self.assertLess(silg, ciil)
        self.assertIn("data-upcoming-section hidden", html)
        self.assertIn("data-upcoming-link hidden", html)

    def test_second_run_is_idempotent(self) -> None:
        self.run_archive("2026-11-27")
        first_html = self.index.read_text(encoding="utf-8")
        output = self.run_archive("2026-11-28")
        self.assertEqual(first_html, self.index.read_text(encoding="utf-8"))
        self.assertIn("Non hai eventos que arquivar", output)


class DirectLinksTest(unittest.TestCase):
    def test_every_cv_item_has_one_stable_direct_link(self) -> None:
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        item_ids = re.findall(r'\bid="([^"]+)" data-cv-item', html)
        self.assertGreater(len(item_ids), 0)
        self.assertEqual(len(item_ids), len(set(item_ids)))
        for item_id in item_ids:
            self.assertIn(f'href="#{item_id}"', html)


if __name__ == "__main__":
    unittest.main()
