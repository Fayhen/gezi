"""Ordem dos traços: quadros na faixa 四线三格, um por traço (dados: hanzi-writer-data / Make Me a Hanzi)."""
import sys, os, json
sys.path.insert(0, '/home/claude/scripts')
from fontTools.ttLib import TTFont
from calisheet import glyph_path, text_paths, INK
from sheetgen import guides_for, f, STYLES

KAI = TTFont('/home/claude/gezi/assets/lxgw-wenkai-gezi-v4.woff2')
GB = TTFont('/home/claude/strokes/gb/package/lxgwwenkaigb-regular/169.woff2')  # 齉
DATA = '/home/claude/strokes/pkg/package/'

def model_font(ch):
    return KAI if ord(ch) in KAI.getBestCmap() else GB

def strokes(ch):
    p = DATA + ch + '.json'
    return json.load(open(p, encoding='utf-8'))['strokes'] if os.path.exists(p) else None

def groups_for(total, n, lines):
    F = n * lines
    if total <= F:
        return [[i] for i in range(total)]
    extra = total - F
    g = [[i] for i in range(F - extra)]
    i = F - extra
    while i < total:
        g.append(list(range(i, min(i + 2, total)))); i += 2
    return g

def so_sheet(out, chars, pinyins, copies=1, opacity=0.25, lines_per=1, cell=16, cols=11, band=None, band_gap=1,
             row_gap=3.5, scale=1.0, stroke_order=True, contour='thin', numbers=True, band_on=True, style='red', view=None,
             num_size=2.2, frame_gap=0.8):
    W, H = 210, 297
    band = band if band is not None else cell / 2
    border_c, guide_c = STYLES[style]
    bw, iw, gw = 0.45 * scale, 0.25 * scale, 0.2 * scale
    da = f'{f(1*scale)} {f(1*scale)}'
    bnd = band if band_on else 0
    gap_b = band_gap if band_on else 0
    pitch = bnd + gap_b + cell + row_gap
    rows = int((H - 30 + row_gap) // pitch)
    gridw = cols * cell
    left = (W - gridw) / 2
    top = (H - (rows * pitch - row_gap)) / 2
    n_frames = int(((cols - 1) * cell + frame_gap) // (band + frame_gap)) if cols > 1 else 0
    seq = []
    for c, p in zip(chars, pinyins):
        S = strokes(c) if stroke_order and band_on and n_frames else None
        grp = groups_for(len(S), n_frames, lines_per) if S else None
        for k in range(lines_per):
            seq.append((c, p, S, grp[k * n_frames:(k + 1) * n_frames] if grp else None))
    gx, inner, borders, bandp, glyphs, frames = [], [], [], [], [], []
    for r in range(rows):
        yb = top + r * pitch
        y = yb + bnd + gap_b
        item = seq[r] if r < len(seq) else None
        has_frames = bool(item and item[3])
        if band_on:
            sp = band / 3
            wline = cell if has_frames else gridw
            for i in range(4):
                bandp.append(f'M{f(left)} {f(yb + i*sp)}h{f(wline)}')
        for c in range(cols):
            gx.extend(guides_for('tian', left + c * cell, y, cell))
        for c in range(1, cols):
            inner.append(f'M{f(left + c*cell)} {f(y)}v{f(cell)}')
        borders.append(f'M{f(left)} {f(y)}h{f(gridw)}v{f(cell)}h{f(-gridw)}z')
        if not item:
            continue
        ch, py, S, grp = item
        em = 0.85 * cell; s = em / 1000
        ncopy = cols - 1 if copies == 0 else min(copies, cols - 1)
        mf = model_font(ch)
        for k in range(0, 1 + ncopy):
            x0 = left + k * cell + (cell - em) / 2
            base = y + (cell - em) / 2 + 0.880 * em
            d, _ = glyph_path(mf, ch, s, x0, base)
            glyphs.append((d, INK, 1.0 if k == 0 else opacity))
        if band_on and py:
            sp = band / 3
            glyphs.append((text_paths(py, sp / 0.486, left + cell / 2, yb + 2 * sp), INK, 1.0))
        if has_frames:
            for j, g in enumerate(grp):
                fx = left + cell + j * (band + frame_gap)
                if contour == 'thin':
                    frames.append(f'<rect x="{f(fx)}" y="{f(yb)}" width="{f(band)}" height="{f(band)}" fill="none" stroke="{border_c}" stroke-width="{f(iw)}"/>')
                elif contour == 'dashed':
                    frames.append(f'<rect x="{f(fx)}" y="{f(yb)}" width="{f(band)}" height="{f(band)}" fill="none" stroke="{guide_c}" stroke-width="{f(gw)}" stroke-dasharray="{da}"/>')
                sc = band * 0.9 / 1024
                tx, ty = fx + band * 0.05, yb + band * 0.05 + 900 * sc
                prev = ''.join(f'<path d="{S[i]}"/>' for i in range(g[0]))
                new = ''.join(f'<path d="{S[i]}"/>' for i in g)
                frames.append(f'<g transform="matrix({sc:.6f} 0 0 {-sc:.6f} {tx:.3f} {ty:.3f})">'
                              + (f'<g fill="{INK}" fill-opacity="{opacity}">{prev}</g>' if prev else '')
                              + f'<g fill="{border_c}">{new}</g></g>')
                if numbers:
                    lab = str(g[0] + 1) if len(g) == 1 else f'{g[0]+1}–{g[-1]+1}'
                    frames.append(f'<path d="{text_paths(lab, num_size, fx + band/2, yb - 0.8)}" fill="{border_c}"/>')
    vb = view or (0, 0, W, H)
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{f(vb[0])} {f(vb[1])} {f(vb[2])} {f(vb[3])}" width="{f(vb[2]*2.834646)}" height="{f(vb[3]*2.834646)}">',
             f'<rect x="{f(vb[0])}" y="{f(vb[1])}" width="{f(vb[2])}" height="{f(vb[3])}" fill="#FFFFFF"/>',
             f'<path d="{"".join(gx)}" fill="none" stroke="{guide_c}" stroke-width="{f(gw)}" stroke-dasharray="{da}"/>']
    if bandp:
        parts.append(f'<path d="{"".join(bandp)}" fill="none" stroke="{guide_c}" stroke-width="{f(gw*1.2)}"/>')
    parts += [f'<path d="{"".join(inner)}" fill="none" stroke="{border_c}" stroke-width="{f(iw)}"/>',
              f'<path d="{"".join(borders)}" fill="none" stroke="{border_c}" stroke-width="{f(bw)}"/>']
    for d, col, op in glyphs:
        o = '' if op >= 1 else f' fill-opacity="{op}"'
        parts.append(f'<path d="{d}" fill="{col}"{o}/>')
    parts += frames
    parts.append('</svg>')
    open(out, 'w', encoding='utf-8').write(''.join(parts))
    return dict(rows=rows, left=left, top=top, pitch=pitch, n_frames=n_frames, size=os.path.getsize(out))

def sample_svg(ch='好', upto=3, px=36, opacity=0.25, new_color='#D23F31', prev_color=INK, disabled=None):
    """Inline UI sample: strokes before `upto` in grey, stroke `upto` highlighted."""
    S = strokes(ch)
    sc = px * 0.9 / 1024
    tx, ty = px * 0.05, px * 0.05 + 900 * sc
    if disabled:
        prev_color, new_color, opacity = disabled, disabled, 0.45
    prev = ''.join(f'<path d="{S[i]}"/>' for i in range(upto - 1))
    return (f'<svg width="{px}" height="{px}" viewBox="0 0 {px} {px}" aria-hidden="true" style="display: block">'
            f'<g transform="matrix({sc:.6f} 0 0 {-sc:.6f} {tx:.3f} {ty:.3f})"><g fill="{prev_color}" fill-opacity="{opacity}">{prev}</g>'
            f'<path d="{S[upto-1]}" fill="{new_color}"/></g></svg>')

if __name__ == '__main__':
    d = '/home/claude/gezi/assets/so/'
    os.makedirs(d, exist_ok=True)
    T3 = (['你', '好', '鹰'], ['nǐ', 'hǎo', 'yīng'])
    print('desktop', so_sheet(d + 'so-desktop.svg', *T3))
    print('mobile', so_sheet(d + 'so-mobile.svg', *T3, scale=1.8))
    V1 = (15, 17.5, 52, 31)
    for name, kw in [('dec-dashed', dict(contour='dashed')), ('dec-thin', dict(contour='thin')), ('dec-none', dict(contour='none')), ('dec-nonum', dict(numbers=False))]:
        print(name, so_sheet(d + name + '.svg', *T3, view=V1, **kw)['size'])
    print('qi', so_sheet(d + 'st-qi.svg', ['你', '好', '齉'], ['nǐ', 'hǎo', 'nàng'], view=(15, 74.5, 104, 31))['size'])
    print('resumida', so_sheet(d + 'st-resumida.svg', ['囊'], ['náng'], view=(15, 17.5, 180, 31))['size'])
    print('continua', so_sheet(d + 'st-continua.svg', ['囊'], ['náng'], lines_per=2, view=(15, 17.5, 180, 59.5))['size'])
