#!/usr/bin/env python3
"""Add the `board` mark (tools/svg/board.svg, U+E1BB) to an EXISTING icon font.

Local addition (herdr-board). Unlike build_font.py this rebuilds nothing: every
other glyph is copied byte-for-byte from the input font, so hand-edited marks
(e.g. a customised copilot) survive. Usage:

    add_board_glyph.py [base.ttf] [output.ttf]     (default: dist/HerdrAgentIconsMax-Regular.ttf, in place)
"""
from __future__ import annotations

import sys
import tomllib
from pathlib import Path

from fontTools.ttLib import TTFont

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_font import ADVANCE, ROOT, fit_for, svg_glyph  # noqa: E402

NAME = "board"
CODEPOINT = 0xE1BB


def main() -> int:
    base = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "dist" / "HerdrAgentIconsMax-Regular.ttf"
    out = Path(sys.argv[2]) if len(sys.argv) > 2 else base
    fits = tomllib.loads((ROOT / "tools" / "codepoints.toml").read_text()).get("fit", {})
    glyph = svg_glyph(ROOT / "tools" / "svg" / f"{NAME}.svg", fit_for(fits, NAME))

    font = TTFont(base)
    order = font.getGlyphOrder()
    if NAME not in order:
        font.setGlyphOrder([*order, NAME])
    glyf = font["glyf"]
    glyf.glyphOrder = font.getGlyphOrder()
    glyf.glyphs[NAME] = glyph
    glyph.recalcBounds(glyf)
    font["hmtx"].metrics[NAME] = (ADVANCE, 0)  # same convention as build_font.py
    for table in font["cmap"].tables:
        if table.isUnicode():
            table.cmap[CODEPOINT] = NAME
    font["maxp"].numGlyphs = len(font.getGlyphOrder())
    font.save(out)
    print(f"added {NAME} (U+{CODEPOINT:04X}) -> {out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
