import json
import re
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
CATS_JS = ROOT / "js" / "cats-data.js"


def extract_global(text: str, name: str):
    pattern = rf"window\.{re.escape(name)}\s*=\s*([\[{{][\s\S]*?[\]}}])\s*;"
    match = re.search(pattern, text)
    assert match, f"window.{name} not found in js/cats-data.js"
    return json.loads(match.group(1))


class TestCatMemesAndCopy(unittest.TestCase):
    def test_cats_data_exists_and_has_required_content(self):
        self.assertTrue(CATS_JS.exists(), "js/cats-data.js must exist")
        raw = CATS_JS.read_text(encoding="utf-8")
        memes = extract_global(raw, "CAT_MEMES")
        fortunes = extract_global(raw, "CAT_FORTUNES")
        letter = extract_global(raw, "TEACHER_LETTER")

        self.assertEqual(len(memes), 6, "Expected 6 cat meme cards")
        self.assertGreaterEqual(len(fortunes), 8, "Expected at least 8 interactive cat fortunes")
        self.assertTrue(
            any("thinking-cat.webp" in m["image"] for m in memes),
            "User uploaded thinking-cat.webp must be included in CAT_MEMES",
        )
        svg_cats = [m for m in memes if m["image"].endswith(".svg")]
        self.assertEqual(len(svg_cats), 5, "Expected 5 custom SVG cat illustrations")
        for m in memes:
            self.assertTrue(m.get("backText"), f"Missing interactive backText on cat meme {m['id']}")

        # Collective 54-2 voice ("մենք" / "54-2") across cat memes
        meme_blob = " ".join(m["caption"] for m in memes)
        self.assertIn("մենք", meme_blob.lower())
        self.assertIn("54-2", meme_blob)

        # Verify side-peeking SVG cats exist
        for peeker in ("assets/cats/peeker-left.svg", "assets/cats/peeker-right.svg"):
            p = ROOT / peeker
            self.assertTrue(p.exists(), f"Missing side-peeking SVG cat: {peeker}")
            self.assertGreater(p.stat().st_size, 0)

        # Verify personal teacher and student details in the closing letter
        letter_blob = " ".join(
            [letter["greeting"], *letter["paragraphs"], letter["signatureName"], letter["signatureMeta"]]
        )
        for required in ("ընկեր Մանուկյան", "Ղամբարյան Գագիկ", "54-2", "2-րդ կուրս"):
            self.assertIn(required, letter_blob, f"Missing '{required}' in TEACHER_LETTER")

    def test_cat_images_exist_are_relative_and_lightweight(self):
        raw = CATS_JS.read_text(encoding="utf-8")
        memes = extract_global(raw, "CAT_MEMES")
        letter = extract_global(raw, "TEACHER_LETTER")
        paths = [m["image"] for m in memes] + [letter["flowerCatImage"]]
        for rel in paths:
            self.assertFalse(rel.startswith("/"), f"Cat asset path must be relative: {rel}")
            full = ROOT / rel
            self.assertTrue(full.exists(), f"Missing cat image: {rel}")
            self.assertGreater(full.stat().st_size, 0)
            self.assertLess(full.stat().st_size, 300 * 1024, f"Cat image too heavy: {rel}")

    def test_cat_memes_never_reference_genocide(self):
        raw = CATS_JS.read_text(encoding="utf-8").lower()
        for sensitive in ("ցեղասպանություն", "եղեռն", "1915", "genocide"):
            self.assertNotIn(sensitive, raw, f"Sensitive term '{sensitive}' must never appear in cat meme data")


if __name__ == "__main__":
    unittest.main()
