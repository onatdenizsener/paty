#!/usr/bin/env python3
"""Patches the embedded Pixelify Sans subsets (SIL OFL 1.1, see OFL.txt; no Reserved Font Name is declared) for Paty.
1. The 'liga' feature is emptied. Its f_i / f_l glyphs look like a capital "A" at game sizes
   ("utilisateur final" read as "utilisateur Anal"). This works everywhere, including canvas text in WKWebView.
2. The digits 2 and 5 get distinct shapes. In the original they share their outline with Z and S, so "25" read "2S".
   5: flat top with square corners and a straight left stem. 2: round top, a diagonal and a flat base.
3. C gets a wider opening (it read as O at small sizes: "Oonditions").
Idempotent: running it again changes nothing. Needs fontTools, brotli and skia-pathops (only to re-run it; the
patched .woff2 files are committed, so src/build.py does not need these).
Usage: python3 src/fonts/patch_pixelify.py"""
import pathlib
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.recordingPen import RecordingPen
import pathops

HERE = pathlib.Path(__file__).resolve().parent
MARK = 'Paty patch: no fi/fl ligatures, distinct 2, 5 and C'


def points(gs, name):
    pen = RecordingPen(); gs[name].draw(pen)
    return [v[1][0] for v in pen.value if v[1]]


def rects_to_glyph(rects):
    path = pathops.Path()
    for x0, y0, x1, y1 in rects:
        p = pathops.Path(); p.moveTo(x0, y0); p.lineTo(x0, y1); p.lineTo(x1, y1); p.lineTo(x1, y0); p.close()
        path = pathops.op(path, p, pathops.PathOp.UNION)
    path.simplify(fix_winding=True)
    pen = TTGlyphPen(None)
    path.draw(pen)
    return pen.glyph()


def patch(f):
    t = TTFont(f)
    name = t['name']
    if any(MARK in str(r) for r in name.names if r.nameID == 5):
        return 'already patched'
    gsub = t['GSUB'].table
    for fr in gsub.FeatureList.FeatureRecord:
        if fr.FeatureTag in ('liga', 'clig', 'dlig'):
            fr.Feature.LookupListIndex = []; fr.Feature.LookupCount = 0
    cmap = t.getBestCmap()
    if cmap.get(ord('5')) == 'five':
        gs = t.getGlyphSet()
        S = points(gs, 'S')
        L = min(x for x, _ in S); R = max(x for x, _ in S); B = min(y for _, y in S); T = max(y for _, y in S)
        # S outline (28 points): bottom bar, right bowl, middle bar, then the rounded top. Keep the lower half and
        # replace the top (points 8..19) with a square top-left corner and a flat bar across the full width.
        assert len(S) == 28, len(S)
        mlo, ti = S[7][1], S[19][1]
        five = S[:8] + [(L, mlo), (L, T), (R, T), (R, ti)] + S[20:]
        pen = TTGlyphPen(None); pen.moveTo(five[0])
        for p in five[1:]: pen.lineTo(p)
        pen.closePath(); t['glyf']['five'] = pen.glyph()
        # 2: keep the rounded top of the original (top bar, top-left hook, right side down to the middle),
        # then a 3-step diagonal down to a flat base bar with square corners.
        tw = points(gs, 'two')
        # stroke metrics from the original 2: inner left x of the hook, inner right x, middle bar band, base thickness
        li = tw[8][0]; ri = tw[6][0]; rc = tw[14][0]; lc = tw[13][0]; hook_lo = tw[9][1]; tc = tw[11][1]; ti2 = tw[7][1]
        mhi = tw[17][1]; base = tw[21][1]  # bottom of the right side, inner top of the base bar
        sw = R - ri  # vertical stroke width
        rects = [(lc, ti2, rc, T), (L, hook_lo, li, tc), (ri, mhi, R, tc), (L, B, R, base)]
        # diagonal: 3 stroke-wide cells, evenly spaced from under the right side down to just above the base's left part,
        # overlapping their neighbours a little (like the font's own pixel corners) so they join without seams
        steps, ov = 3, 12
        h = (mhi - base) / steps
        cx_hi, cx_lo = R - sw * 1.5, L + sw * 0.9
        for k in range(steps):
            cx = cx_hi - (cx_hi - cx_lo) * k / (steps - 1)
            rects.append((round(cx - sw / 2 - ov), round(mhi - (k + 1) * h - ov), round(cx + sw / 2 + ov), round(mhi - k * h + ov)))
        t['glyf']['two'] = rects_to_glyph(rects)
        # C: shorten both arms on the right so the opening is about 3 pixel rows instead of 1
        C = points(gs, 'C')
        assert len(C) == 20, len(C)
        top_end, top_corner, bot_end, bot_corner = C[9][1], C[8][1], C[16][1], C[17][1]
        nt = round((top_end + top_corner) / 2); nb = round((bot_end + bot_corner) / 2)
        C = [(x, nt) if i in (9, 10) else (x, nb) if i in (15, 16) else (x, y) for i, (x, y) in enumerate(C)]
        pen = TTGlyphPen(None); pen.moveTo(C[0])
        for p in C[1:]: pen.lineTo(p)
        pen.closePath(); t['glyf']['C'] = pen.glyph()
        for g in ('two', 'five', 'C'):
            t['glyf'][g].recalcBounds(t['glyf'])
            adv, _ = t['hmtx'][g]; t['hmtx'][g] = (adv, t['glyf'][g].xMin)
    for r in name.names:
        if r.nameID == 5:
            r.string = '%s; %s' % (r.toUnicode(), MARK)
    t.save(f)
    return 'patched'


if __name__ == '__main__':
    for f in sorted(HERE.glob('pixelify-sans-*.woff2')):
        print(f.name, patch(str(f)))
