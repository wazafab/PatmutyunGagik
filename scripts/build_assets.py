#!/usr/bin/env python3
"""Convert the 9 approved Armenian presentations into WebP slide decks,
cover thumbnails, compact downloadable PDFs, and js/presentations-data.js.
"""

from __future__ import annotations

import json
import shutil
import subprocess
import tempfile
from pathlib import Path
from PIL import Image


PROJECT_ROOT = Path(__file__).resolve().parent.parent
DOWNLOADS_DIR = Path.home() / "Downloads"

DECKS = [
    {
        "id": "01-tigran-mets",
        "order": 1,
        "source": "Tigranes the Great.pdf_20260915_094841_0000.pdf",
        "era": "ancient",
        "eraLabel": "Հին շրջան",
        "period": "մ.թ.ա. 95–55 թթ.",
        "title": "Տիգրան Մեծ. Կայսրության ճարտարապետությունը",
        "subtitle": "Հայկական լեռնաշխարհի վերածումը հելլենիստական աշխարհի հզորագույն տերության",
        "note": "Ծովից ծով Հայաստանից մինչև Տիգրանակերտ՝ հելլենիստական դարաշրջանի մեծագույն վերելքը։",
        "aspect": "landscape",
        "solemn": False,
        "keepOriginalPdf": False,
    },
    {
        "id": "02-petakanutyan-anatomia",
        "order": 2,
        "source": "Anatomy of Statehood.pdf",
        "era": "ancient",
        "eraLabel": "Հին շրջան",
        "period": "մ.թ.ա. I – մ.թ. I դ.",
        "title": "Պետականության անատոմիան",
        "subtitle": "Դինաստիայի անկումը և պետության հարատևումը Հռոմի ու Պարթևաստանի խաչմերուկում",
        "note": "Ինչպես պահպանել պետական կառույցը, երբ շուրջդ երկու գերտերություններ են մրցում։",
        "aspect": "landscape",
        "solemn": False,
        "keepOriginalPdf": False,
    },
    {
        "id": "03-arshakuniner-hastatum",
        "order": 3,
        "source": "Arshakuni Statehood and Survival.pdf",
        "era": "ancient",
        "eraLabel": "Հին շրջան",
        "period": "I դար",
        "title": "Պետականության վերականգնումը. Արշակունիների թագավորության հաստատումը",
        "subtitle": "Արտաշեսյաններից հետո՝ ոչ թե պետականության ընդհատում, այլ վերակազմակերպում",
        "note": "Նոր արքայատոհմի սկիզբն ու հայկական գահի վերածնունդը։",
        "aspect": "landscape",
        "solemn": False,
        "keepOriginalPdf": False,
    },
    {
        "id": "04-arshakuniner-hamakarg",
        "order": 4,
        "source": "Arshakuni Power Structures.pdf",
        "era": "ancient",
        "eraLabel": "Հին շրջան",
        "period": "I–V դարեր",
        "title": "Արշակունյաց համակարգը. Իշխանություն, ազնվականություն և գոյատևում",
        "subtitle": "Մեծ Հայքի ներքին քաղաքական կառուցվածքը (I–V դարեր)",
        "note": "Արքա, նախարարներ և գործակալություններ՝ ինչպես էր աշխատում Մեծ Հայքի մեխանիզմը։",
        "aspect": "landscape",
        "solemn": False,
        "keepOriginalPdf": False,
    },
    {
        "id": "05-petakanutyan-ankum",
        "order": 5,
        "source": "Architectures of Armenian Survival.pdf",
        "era": "ancient",
        "eraLabel": "Հին շրջան",
        "period": "V դար և հետո",
        "title": "Հայկական պետականության անկումը",
        "subtitle": "Գոյատևման ռազմավարությունները օտար տիրապետության պայմաններում",
        "note": "Երբ թագավորությունը չկա, բայց ազգային ինքնությունն ու կամքը շարունակում են ապրել։",
        "aspect": "landscape",
        "solemn": False,
        "keepOriginalPdf": False,
    },
    {
        "id": "06-azatagrakan-sharjumner",
        "order": 6,
        "source": "Armenian Liberation Movement-1.pdf",
        "era": "early-modern",
        "eraLabel": "Նոր շրջան",
        "period": "XVII–XVIII դարեր",
        "title": "Հայկական ազատագրական շարժումները 17–18-րդ դարերում",
        "subtitle": "Պետականության վերականգնման խնդիրներն ու քաղաքական մարտահրավերները",
        "note": "Իսրայել Օրիից մինչև Դավիթ Բեկ ու Հովսեփ Էմին՝ ազատության երկար ճանապարհը։",
        "aspect": "landscape",
        "solemn": False,
        "keepOriginalPdf": False,
    },
    {
        "id": "07-hayoc-ceghaspanutyun",
        "order": 7,
        "source": "Հայոց_ցեղասպանություն_Ռեֆերատ_3.pdf",
        "era": "modern",
        "eraLabel": "Նորագույն շրջան",
        "period": "1915 թ. · Ռեֆերատ",
        "title": "Հայոց ցեղասպանություն",
        "subtitle": "Պատճառներ, հետևանքներ և պատմական հիշողություն",
        "note": "Պատմական հիշողության և արդարության մասին իմ գրավոր աշխատանքը (ռեֆերատ, 6 էջ)։",
        "aspect": "portrait",
        "solemn": True,
        "keepOriginalPdf": True,
    },
    {
        "id": "08-hayastan-1920-1991",
        "order": 8,
        "source": "Armenia_1920_1991.pdf",
        "era": "modern",
        "eraLabel": "Նորագույն շրջան",
        "period": "1920–1991 թթ.",
        "title": "Հայաստանի խորհրդայնացումը, պետականության վերափոխումը և ազգային ինքնագիտակցությունը",
        "subtitle": "Ազգային ինքնիշխան պետությունից՝ խորհրդային հանրապետություն և անկախության վերականգնում",
        "note": "71 տարի մեկ շնչով՝ փորձություններից ու մշակութային վերելքից մինչև 1991 թ. անկախություն։",
        "aspect": "landscape",
        "solemn": False,
        "keepOriginalPdf": False,
    },
    {
        "id": "09-errord-hanrapetutyun",
        "order": 9,
        "source": "Armenia_Third_Republic_clean.pdf",
        "era": "modern",
        "eraLabel": "Նորագույն շրջան",
        "period": "1995–2017 թթ.",
        "title": "Հայաստանի երրորդ հանրապետություն (1995–2017 թթ.)",
        "subtitle": "Քաղաքական և իրավական փոխակերպումները",
        "note": "Սահմանադրությունից մինչև նորագույն պետական կառավարման մոդելի ձևավորումը։",
        "aspect": "landscape",
        "solemn": False,
        "keepOriginalPdf": False,
    },
]


def compress_pdf(src: Path, dst: Path, keep_original: bool) -> None:
    dst.parent.mkdir(parents=True, exist_ok=True)
    if keep_original:
        shutil.copy2(src, dst)
        return

    with tempfile.TemporaryDirectory(prefix="patm_gs_") as tmp_dir:
        tmp_out = Path(tmp_dir) / "compressed.pdf"
        for dpi in (130, 105):
            cmd = [
                "gs",
                "-sDEVICE=pdfwrite",
                "-dCompatibilityLevel=1.4",
                "-dPDFSETTINGS=/ebook",
                "-dDownsampleColorImages=true",
                "-dColorImageDownsampleType=/Bicubic",
                f"-dColorImageResolution={dpi}",
                f"-dGrayImageResolution={dpi}",
                "-dAutoRotatePages=/None",
                "-dNOPAUSE",
                "-dQUIET",
                "-dBATCH",
                f"-sOutputFile={tmp_out.name}",
                str(src),
            ]
            subprocess.run(cmd, cwd=tmp_dir, check=True)
            if tmp_out.stat().st_size < 9.5 * 1024 * 1024:
                break
        shutil.copy2(tmp_out, dst)


def save_webp_under_limit(img: Image.Image, dst: Path, max_bytes: int = 440 * 1024) -> None:
    rgb = img.convert("RGB")
    for quality in (82, 74, 66, 58):
        rgb.save(dst, format="WEBP", quality=quality, method=4)
        if dst.stat().st_size <= max_bytes:
            return


def build_all(downloads_dir: Path = DOWNLOADS_DIR, project_root: Path = PROJECT_ROOT) -> list[dict]:
    slides_root = project_root / "assets" / "slides"
    pdfs_root = project_root / "assets" / "pdfs"
    slides_root.mkdir(parents=True, exist_ok=True)
    pdfs_root.mkdir(parents=True, exist_ok=True)

    manifest: list[dict] = []

    for deck in DECKS:
        src_pdf = downloads_dir / deck["source"]
        if not src_pdf.exists():
            raise FileNotFoundError(f"Source presentation not found: {src_pdf}")

        slug = deck["id"]
        deck_dir = slides_root / slug
        if deck_dir.exists():
            shutil.rmtree(deck_dir)
        deck_dir.mkdir(parents=True, exist_ok=True)

        target_width = 1400 if deck["aspect"] == "portrait" else 1600

        with tempfile.TemporaryDirectory(prefix=f"patm_{slug}_") as tmp_dir:
            tmp_prefix = Path(tmp_dir) / "page"
            subprocess.run(
                [
                    "pdftoppm",
                    "-png",
                    "-scale-to-x",
                    str(target_width),
                    "-scale-to-y",
                    "-1",
                    str(src_pdf),
                    str(tmp_prefix),
                ],
                check=True,
            )
            png_pages = sorted(Path(tmp_dir).glob("page-*.png"))
            if not png_pages:
                raise RuntimeError(f"No slides rendered for {src_pdf}")

            slide_rel_paths: list[str] = []
            for idx, png_path in enumerate(png_pages, start=1):
                slide_name = f"slide-{idx:02d}.webp"
                slide_dst = deck_dir / slide_name
                with Image.open(png_path) as im:
                    save_webp_under_limit(im, slide_dst)
                    if idx == 1:
                        thumb_w = 640
                        thumb_h = max(1, round(im.height * (thumb_w / im.width)))
                        thumb_im = im.convert("RGB").resize((thumb_w, thumb_h), Image.Resampling.LANCZOS)
                        thumb_im.save(deck_dir / "thumb.webp", format="WEBP", quality=80, method=4)
                slide_rel_paths.append(f"assets/slides/{slug}/{slide_name}")

        pdf_dst = pdfs_root / f"{slug}.pdf"
        compress_pdf(src_pdf, pdf_dst, deck["keepOriginalPdf"])

        entry = {
            "id": slug,
            "order": deck["order"],
            "era": deck["era"],
            "eraLabel": deck["eraLabel"],
            "period": deck["period"],
            "title": deck["title"],
            "subtitle": deck["subtitle"],
            "note": deck["note"],
            "aspect": deck["aspect"],
            "solemn": deck["solemn"],
            "slideCount": len(slide_rel_paths),
            "thumb": f"assets/slides/{slug}/thumb.webp",
            "pdf": f"assets/pdfs/{slug}.pdf",
            "slides": slide_rel_paths,
        }
        manifest.append(entry)
        pdf_mb = pdf_dst.stat().st_size / (1024 * 1024)
        print(f"[OK] {slug}: {len(slide_rel_paths)} slides, compact PDF = {pdf_mb:.2f} MB")

    data_js = project_root / "js" / "presentations-data.js"
    data_js.parent.mkdir(parents=True, exist_ok=True)
    header = "/* Auto-generated by scripts/build_assets.py — do not hand-edit paths. */\n"
    body = "window.PRESENTATIONS = " + json.dumps(manifest, ensure_ascii=False, indent=2) + ";\n"
    data_js.write_text(header + body, encoding="utf-8")

    total_slides = sum(item["slideCount"] for item in manifest)
    print(f"Done: {len(manifest)} works, {total_slides} slides written to {data_js}")
    return manifest


if __name__ == "__main__":
    build_all()
