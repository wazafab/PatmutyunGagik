import re
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent


class TestSiteHygiene(unittest.TestCase):
    def test_required_static_files_exist(self):
        for rel in ("index.html", "css/styles.css", "js/app.js", ".nojekyll"):
            self.assertTrue((ROOT / rel).exists(), f"Missing required file: {rel}")

    def test_html_metadata_fonts_and_personalization(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn('lang="hy"', html)
        self.assertIn("Noto+Serif+Armenian", html)
        self.assertIn("Noto+Sans+Armenian", html)
        self.assertIn("viewport", html)
        self.assertIn("ընկեր Մանուկյան", html)
        self.assertIn("Ղամբարյան Գագիկ", html)
        self.assertIn("54-2", html)

        lower = html.lower()
        for forbidden in ("aral", "арал", "tuff", "thames"):
            self.assertNotIn(forbidden, lower, f"Excluded deck text '{forbidden}' found in index.html")

    def test_no_leading_slash_local_asset_paths(self):
        patterns = [
            re.compile(r'''(?:src|href)\s*=\s*["']/(?!/)'''),
            re.compile(r'''url\(\s*["']?/(?!/)'''),
            re.compile(r'''["']/(?:assets|css|js)/'''),
        ]
        files = [
            ROOT / "index.html",
            ROOT / "css" / "styles.css",
            *(ROOT / "js").glob("*.js"),
        ]
        for path in files:
            text = path.read_text(encoding="utf-8")
            for pat in patterns:
                match = pat.search(text)
                self.assertIsNone(
                    match,
                    f"Absolute root-relative path breaks GitHub Pages subpath in {path.name}: {match.group(0) if match else ''}",
                )

    def test_css_respects_reduced_motion(self):
        css = (ROOT / "css" / "styles.css").read_text(encoding="utf-8")
        self.assertIn("prefers-reduced-motion", css)

    def test_viewer_shell_locks_grid_column_width_for_mobile(self):
        css = (ROOT / "css" / "styles.css").read_text(encoding="utf-8")
        self.assertIn("grid-template-columns: minmax(0, 1fr);", css)

    def test_letter_cat_is_not_reordered_above_letter_adjacent_to_solemn_band(self):
        css = (ROOT / "css" / "styles.css").read_text(encoding="utf-8")
        self.assertIsNone(
            re.search(r"\.letter-cat\s*\{[^}]*order\s*:\s*-1", css),
            ".letter-cat must not reorder above the closing letter right beneath #solemn-band on mobile",
        )
        svg = (ROOT / "assets" / "cats" / "thank-you-flowers-cat.svg").read_text(encoding="utf-8").lower()
        self.assertNotIn("forget-me-not", svg)


if __name__ == "__main__":
    unittest.main()
