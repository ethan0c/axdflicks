#!/usr/bin/env python3
"""Draw the About card's motif strip and write it to css/motif.css.

    python3 tools/motif.py

The strip is a piece of patterned paper pasted just inside the card's edge, zine and collage style:
a faint red halftone screen, a bold black zigzag, a small black zigzag, and a row of red ticks along the outer edge.
Each side gets its own tile, turned so the ticks always face out. Darkroom gets its own inks.
Change the colours or the drawing here, run it, then run tools/stamp.py.
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
W, H = 24, 20  # one tile, drawn running along the top edge (ticks at the top)

THEMES = {
    ":root": {"paper": "#ffffff", "ink": "#141414", "accent": "#c3271b", "dots": "#c3271b", "dots_alpha": ".28"},
    ".safe": {"paper": "#0d0403", "ink": "#ff5a45", "accent": "#ffb4a6", "dots": "#ff5a45", "dots_alpha": ".22"},
}

# Which way each side's tile is turned, so the outer edge of the tile (where the ticks are) faces out of the card.
SIDES = {
    "t": ("0 0 24 20", ""),
    "b": ("0 0 24 20", "translate(0 20) scale(1 -1)"),
    "l": ("0 0 20 24", "translate(0 24) rotate(-90)"),
    "r": ("0 0 20 24", "translate(20 0) rotate(90)"),
}


def tile(c, side):
    view, turn = SIDES[side]
    dots = "".join(f"<circle cx='{x + 2}' cy='{y + 2}' r='.75'/>" for x in range(0, W, 4) for y in range(0, H, 4))
    body = (
        f"<rect width='{W}' height='{H}' fill='{c['paper']}'/>"
        f"<g fill='{c['dots']}' fill-opacity='{c['dots_alpha']}'>{dots}</g>"
        "<g fill='none' stroke-linejoin='miter' stroke-miterlimit='10' filter='url(#r)'>"
        f"<path d='M2 1v4M6 1v4M10 1v4M14 1v4M18 1v4M22 1v4' stroke='{c['accent']}' stroke-width='1.8'/>"
        f"<path d='M0 15L6 8l6 7 6-7 6 7' stroke='{c['ink']}' stroke-width='3.4'/>"
        f"<path d='M0 19l2-1.6 2 1.6 2-1.6 2 1.6 2-1.6 2 1.6 2-1.6 2 1.6 2-1.6 2 1.6 2-1.6 2 1.6' stroke='{c['ink']}' stroke-width='1.1'/>"
        "</g>"
    )
    rough = ("<filter id='r' x='-5%' y='-5%' width='110%' height='110%'>"
             "<feTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='1' seed='4' stitchTiles='stitch'/>"
             "<feDisplacementMap in='SourceGraphic' scale='1.1'/></filter>")
    svg = f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='{view}'><defs>{rough}</defs><g transform='{turn}'>{body}</g></svg>"
    return 'url("data:image/svg+xml,' + svg.replace("#", "%23").replace("<", "%3C").replace(">", "%3E") + '")'


def main():
    out = ["/* The About card's motif strip, one tile per side. Written by tools/motif.py: change it there, not here. */"]
    for selector, colours in THEMES.items():
        out.append(f"{selector} {{")
        for side in SIDES:
            out.append(f"  --motif-{side}: {tile(colours, side)};")
        out.append("}")
    (ROOT / "css" / "motif.css").write_text("\n".join(out) + "\n", encoding="utf-8")
    print("css/motif.css written.")


if __name__ == "__main__":
    main()
