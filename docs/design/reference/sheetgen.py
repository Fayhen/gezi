"""Gézi sheet generator: writes vector SVGs of practice sheets in mm units.

Geometry for the initial sheet is taken from the attached PDF:
A4, 15 mm side margins, cells 9 mm, 20 x 21 composition rows,
row pitch 12.6841 mm, first row top 14.267 mm, border 0.45 mm,
inner dividers 0.25 mm (#D23F31), 田 guides 0.2 mm dashed 1/1 mm (#E89A92),
counter every 5 rows, 1.9 mm grey (#6B6B6B), right-aligned to the grid.
"""
import math, sys, os

STYLES = {
    'red':   ('#D23F31', '#E89A92'),
    'green': ('#2E7D4F', '#9CC7AC'),
    'black': ('#2B2B2B', '#A6A6A6'),
    'blue':  ('#2F5FA7', '#9DB5DC'),
}

def f(v):
    s = f"{v:.3f}".rstrip('0').rstrip('.')
    return s if s not in ('-0', '') else '0'

def guides_for(kind, x, y, c):
    """Return list of path segments for the guides of one cell."""
    segs = []
    h = c / 2
    if kind in ('tian', 'mi', 'mihui'):
        segs.append(f"M{f(x)} {f(y+h)}h{f(c)}")
        segs.append(f"M{f(x+h)} {f(y)}v{f(c)}")
    if kind in ('mi', 'mihui'):
        segs.append(f"M{f(x)} {f(y)}l{f(c)} {f(c)}")
        segs.append(f"M{f(x+c)} {f(y)}l{f(-c)} {f(c)}")
    if kind == 'jing':
        for t in (1/3, 2/3):
            segs.append(f"M{f(x)} {f(y+c*t)}h{f(c)}")
            segs.append(f"M{f(x+c*t)} {f(y)}v{f(c)}")
    if kind in ('hui', 'mihui'):
        s = c * 0.56
        o = (c - s) / 2
        segs.append(f"M{f(x+o)} {f(y+o)}h{f(s)}v{f(s)}h{f(-s)}z")
    return segs

def sheet(out, *, page=(210, 297), left=15, top=15, cols=20, rows=21, cell=9,
          row_pitch=None, kind='tian', style='red', widths=(0.45, 0.25, 0.2),
          dash=(1, 1), counter=False, pinyin=0, pinyin_gap=0, scale=1.0,
          lines_only=False, line_group=12, sample=None):
    W, H = page
    border_c, guide_c = STYLES[style]
    bw, iw, gw = (w * scale for w in widths)
    da = ' '.join(f(d * scale) for d in dash)
    gx, borders, inner, texts, pinyin_paths = [], [], [], [], []
    gridw = cols * cell
    if lines_only:
        # 四线三格: groups of four lines (three equal spaces)
        sp = line_group / 3
        for r in range(rows):
            y0 = top + r * row_pitch
            for i in range(4):
                yy = y0 + i * sp
                (inner if i in (1, 2) else gx).append(f"M{f(left)} {f(yy)}h{f(gridw)}")
    else:
        pitch = row_pitch if row_pitch else cell
        contiguous = abs(pitch - cell - pinyin - pinyin_gap) < 1e-6 and pinyin == 0
        for r in range(rows):
            yband = top + r * pitch
            if pinyin:
                sp = pinyin / 3
                for i in range(4):
                    yy = yband + i * sp
                    pinyin_paths.append(f"M{f(left)} {f(yy)}h{f(gridw)}")
            y = yband + (pinyin + pinyin_gap if pinyin else 0)
            for c in range(cols):
                gx.extend(guides_for(kind, left + c * cell, y, cell))
            if contiguous:
                continue
            for c in range(1, cols):
                inner.append(f"M{f(left + c*cell)} {f(y)}v{f(cell)}")
            borders.append(f"M{f(left)} {f(y)}h{f(gridw)}v{f(cell)}h{f(-gridw)}z")
            if counter and (r + 1) % 5 == 0:
                texts.append((left + gridw, y + cell + 1.94, str((r + 1) * cols)))
        if contiguous:
            for c in range(1, cols):
                inner.append(f"M{f(left + c*cell)} {f(top)}v{f(rows*cell)}")
            for r in range(1, rows):
                inner.append(f"M{f(left)} {f(top + r*cell)}h{f(gridw)}")
            borders.append(f"M{f(left)} {f(top)}h{f(gridw)}v{f(rows*cell)}h{f(-gridw)}z")
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {f(W)} {f(H)}" width="{f(W*2.834646)}" height="{f(H*2.834646)}">',
             f'<rect width="{f(W)}" height="{f(H)}" fill="#FFFFFF"/>']
    if gx:
        parts.append(f'<path d="{"".join(gx)}" fill="none" stroke="{guide_c}" stroke-width="{f(gw)}" stroke-dasharray="{da}"/>')
    if pinyin_paths:
        parts.append(f'<path d="{"".join(pinyin_paths)}" fill="none" stroke="{guide_c}" stroke-width="{f(gw*1.2)}"/>')
    if inner:
        parts.append(f'<path d="{"".join(inner)}" fill="none" stroke="{border_c}" stroke-width="{f(iw)}"/>')
    if borders:
        parts.append(f'<path d="{"".join(borders)}" fill="none" stroke="{border_c}" stroke-width="{f(bw)}"/>')
    for x, y, t in texts:
        parts.append(f'<text x="{f(x)}" y="{f(y)}" font-family="Helvetica, Arial, sans-serif" font-size="1.9" fill="#6B6B6B" text-anchor="end">{t}</text>')
    parts.append('</svg>')
    with open(out, 'w', encoding='utf-8') as fh:
        fh.write(''.join(parts))
    return os.path.getsize(out)

if __name__ == '__main__':
    d = sys.argv[1]
    os.makedirs(d, exist_ok=True)
    # 1. The attached PDF, exactly
    print(sheet(f'{d}/sheet-composicao-tian-9.svg', left=15, top=14.267, cols=20, rows=21,
                cell=9, row_pitch=12.6841, kind='tian', counter=True))
    T = 4.0  # stroke scale for thumbnails
    print(sheet(f'{d}/thumb-composicao-tian-9.svg', left=15, top=14.267, cols=20, rows=21,
                cell=9, row_pitch=12.6841, kind='tian', scale=T))
    print(sheet(f'{d}/thumb-tian-16.svg', left=17, top=20.5, cols=11, rows=16, cell=16,
                kind='tian', scale=T))
    print(sheet(f'{d}/thumb-mi-16.svg', left=17, top=20.5, cols=11, rows=16, cell=16,
                kind='mi', scale=T))
    print(sheet(f'{d}/thumb-pinyin-tian-12.svg', left=15, top=16, cols=15, rows=12, cell=12,
                row_pitch=22, pinyin=6, pinyin_gap=1, kind='tian', style='green', scale=T))
    print(sheet(f'{d}/thumb-sixian-12.svg', left=15, top=18, cols=15, rows=14, cell=12,
                row_pitch=19, lines_only=True, line_group=12, style='blue', scale=T))
    print(sheet(f'{d}/thumb-hui-20.svg', left=15, top=18.5, cols=9, rows=13, cell=20,
                kind='hui', style='black', scale=T))
