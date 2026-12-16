import json
import re
import unittest
from pathlib import Path
from PIL import Image


ROOT = Path(__file__).resolve().parent.parent
DATA_JS = ROOT / "js" / "presentations-data.js"


def load_presentations():
    text = DATA_JS.read_text(encoding="utf-8")
    match = re.search(r"window\.PRESENTATIONS\s*=\s*(\[[\s\S]*\])\s*;?", text)
    assert match, "window.PRESENTATIONS array not found in js/presentations-data.js"
    return json.loads(match.group(1))


class TestPresentationAssets(unittest.TestCase):
    def test_manifest_exists_with_exact_nine_armenian_works_and_96_slides(self):
        self.assertTrue(DATA_JS.exists(), "js/presentations-data.js must exist")
        items = load_presentations()
        self.assertEqual(len(items), 9, "Expected exactly 9 Armenian works")
        total_slides = sum(item["slideCount"] for item in items)
        self.assertEqual(total_slides, 96, "Expected 96 total slides/pages across 9 works")
        for item in items:
            self.assertEqual(item["slideCount"], len(item["slides"]))

    def test_excluded_decks_never_appear(self):
        raw = DATA_JS.read_text(encoding="utf-8").lower()
        for forbidden in ("aral", "арал", "tuff", "thames"):
            self.assertNotIn(forbidden, raw, f"Forbidden deck keyword '{forbidden}' found in manifest")
        for path in (ROOT / "assets").rglob("*"):
            name = path.name.lower()
            for forbidden in ("aral", "tuff", "thames"):
                self.assertNotIn(forbidden, name, f"Forbidden asset file found: {path}")

    def test_all_asset_paths_are_relative_exist_and_within_size_limits(self):
        items = load_presentations()
        max_pdf_bytes = 10 * 1024 * 1024
        max_webp_bytes = 500 * 1024

        for item in items:
            for rel_path in [item["thumb"], item["pdf"], *item["slides"]]:
                self.assertFalse(
                    rel_path.startswith("/"),
                    f"Asset path must be relative for GitHub Pages subpath: {rel_path}",
                )
                full = ROOT / rel_path
                self.assertTrue(full.exists(), f"Missing asset file: {rel_path}")
                size = full.stat().st_size
                self.assertGreater(size, 0, f"Empty asset file: {rel_path}")
                if rel_path.endswith(".pdf"):
                    self.assertLess(size, max_pdf_bytes, f"PDF exceeds 10MB limit: {rel_path} ({size} bytes)")
                elif rel_path.endswith(".webp"):
                    self.assertLess(size, max_webp_bytes, f"WebP exceeds 500KB limit: {rel_path} ({size} bytes)")

    def test_genocide_referat_solemn_portrait_and_legible_resolution(self):
        items = load_presentations()
        matches = [x for x in items if x["id"] == "07-hayoc-ceghaspanutyun"]
        self.assertEqual(len(matches), 1)
        ref = matches[0]
        self.assertTrue(ref["solemn"])
        self.assertEqual(ref["aspect"], "portrait")
        self.assertEqual(ref["slideCount"], 6)
        first_slide = ROOT / ref["slides"][0]
        with Image.open(first_slide) as img:
            w, h = img.size
            self.assertGreaterEqual(w, 1240, f"Portrait referat width too low for mobile zoom: {w}px")
            self.assertGreater(h, w, "Referat pages must be portrait orientation")


if __name__ == "__main__":
    unittest.main()
