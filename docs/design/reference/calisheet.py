"""Calligraphy-mode sheet: 田 grid + 四线三格 band, model glyphs in kai (outlines), grey copies."""
import sys, os
sys.path.insert(0, '/home/claude/scripts')
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from sheetgen import guides_for, f, STYLES

KAI = TTFont('/home/claude/gezi/assets/lxgw-wenkai-gezi-v3.woff2')
SS = [TTFont(f'/home/claude/fontdl/fs/fontsource-source-sans-3-5.3.1/package/files/source-sans-3-{s}-400-normal.woff2') for s in ('latin', 'latin-ext')]
INK = '#2B2B2B'  # = estilo "Preto" (--gz-style-black-line)

def glyph_path(font, ch, scale, x, y):
    gs = font.getGlyphSet(); cm = font.getBestCmap()
    g = cm[ord(ch)]
    pen = SVGPathPen(gs, lambda v: f"{v:.2f}".rstrip('0').rstrip('.'))
    gs[g].draw(TransformPen(pen, (scale, 0, 0, -scale, x, y)))
    return pen.getCommands(), gs[g].width * scale

def text_paths(s, size_mm, cx, baseline):
    """Source Sans 3 string centred on cx."""
    parts = []; widths = []
    for ch in s:
        for fnt in SS:
            if ord(ch) in fnt.getBestCmap():
                break
        widths.append((fnt, ch, fnt.getGlyphSet()[fnt.getBestCmap()[ord(ch)]].width * size_mm / 1000))
    total = sum(w for _, _, w in widths)
    x = cx - total / 2
    for fnt, ch, w in widths:
        d, _ = glyph_path(fnt, ch, size_mm / 1000, x, baseline)
        parts.append(d); x += w
    return ''.join(parts)

def calisheet(out, chars, pinyins, copies=1, opacity=0.25, lines_per=1, cell=16, cols=11, band=9, band_gap=1,
              row_gap=3.5, scale=1.0, show_chars=True, show_pinyin=True, style='red'):
    W, H = 210, 297
    border_c, guide_c = STYLES[style]
    bw, iw, gw = 0.45 * scale, 0.25 * scale, 0.2 * scale
    da = f'{f(1*scale)} {f(1*scale)}'
    pitch = band + band_gap + cell + row_gap
    rows = int((H - 30 + row_gap) // pitch)
    gridw = cols * cell
    left = (W - gridw) / 2
    top = (H - (rows * pitch - row_gap)) / 2
    gx, inner, borders, bandp = [], [], [], []
    glyphs = []
    seq = []
    for c, p in zip(chars, pinyins):
        seq += [(c, p)] * lines_per
    for r in range(rows):
        yb = top + r * pitch
        sp = band / 3
        for i in range(4):
            bandp.append(f'M{f(left)} {f(yb + i*sp)}h{f(gridw)}')
        y = yb + band + band_gap
        for c in range(cols):
            gx.extend(guides_for('tian', left + c * cell, y, cell))
        for c in range(1, cols):
            inner.append(f'M{f(left + c*cell)} {f(y)}v{f(cell)}')
        borders.append(f'M{f(left)} {f(y)}h{f(gridw)}v{f(cell)}h{f(-gridw)}z')
        if show_chars and r < len(seq):
            ch, py = seq[r]
            em = 0.85 * cell; s = em / 1000
            ncopy = cols - 1 if copies == 0 else min(copies, cols - 1)
            for k in range(0, 1 + ncopy):
                x0 = left + k * cell + (cell - em) / 2
                base = y + (cell - em) / 2 + 0.880 * em
                d, _ = glyph_path(KAI, ch, s, x0, base)
                glyphs.append((d, 1.0 if k == 0 else opacity))
            if show_pinyin and py:
                xh = sp  # x-height fills the middle space
                size = xh / 0.486
                glyphs.append((text_paths(py, size, left + cell / 2, yb + 2 * sp), 1.0))
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{f(W*2.834646)}" height="{f(H*2.834646)}">',
             f'<rect width="{W}" height="{H}" fill="#FFFFFF"/>',
             f'<path d="{"".join(gx)}" fill="none" stroke="{guide_c}" stroke-width="{f(gw)}" stroke-dasharray="{da}"/>',
             f'<path d="{"".join(bandp)}" fill="none" stroke="{guide_c}" stroke-width="{f(gw*1.2)}"/>',
             f'<path d="{"".join(inner)}" fill="none" stroke="{border_c}" stroke-width="{f(iw)}"/>',
             f'<path d="{"".join(borders)}" fill="none" stroke="{border_c}" stroke-width="{f(bw)}"/>']
    for d, op in glyphs:
        o = '' if op >= 1 else f' fill-opacity="{op}"'
        parts.append(f'<path d="{d}" fill="{INK}"{o}/>')
    parts.append('</svg>')
    open(out, 'w', encoding='utf-8').write(''.join(parts))
    return rows, left, top, pitch, os.path.getsize(out)

if __name__ == '__main__':
    d = '/home/claude/gezi/assets/cali/'
    os.makedirs(d, exist_ok=True)
    A = ('你好世界着', ['nǐ', 'hǎo', 'shì', 'jiè', 'zháo'])
    M = ('你好着行了', ['nǐ', 'hǎo', 'zháo', 'xíng', 'le'])
    print(calisheet(d + 'cali-desktop.svg', *A))
    print(calisheet(d + 'cali-mobile.svg', *M, scale=1.8))
    print(calisheet(d + 'cali-loading.svg', *A, show_chars=False))
    print(calisheet(d + 'cali-loading-card.svg', *A, show_chars=False, scale=1.8))
