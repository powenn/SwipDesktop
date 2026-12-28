#!/usr/bin/python3 -I
"""Draws a flat window frame for xfwm4. frame.py <folder> <title colour> <unfocused colour> <text> <close colour>"""
import os, struct, sys, zlib
out, title, dim, text, close = sys.argv[1:]
H, R, B, S = 36, 11, 30, 4      # title height, corner radius, button width, samples per pixel side
rgb = lambda c: tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))
os.makedirs(out, exist_ok=True)

def save(name, w, h, layers):
    """layers: (colour, inside(x, y) -> bool or opacity), painted one over the other with smooth edges."""
    rows = b''
    for y in range(h):
        rows += b'\0'
        for x in range(w):
            r = g = b = a = 0.0
            for colour, inside in layers:
                k = sum(float(inside(x + (i + .5) / S, y + (j + .5) / S)) for i in range(S) for j in range(S)) / S / S
                na = k + a * (1 - k)
                if na:
                    r, g, b = ((c * k + o * a * (1 - k)) / na for c, o in zip(colour, (r, g, b)))
                a = na
            rows += bytes(round(v) for v in (r, g, b, a * 255))
    chunk = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    with open(f'{out}/{name}.png', 'wb') as f:
        f.write(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(rows)) + chunk(b'IEND', b''))

full = lambda x, y: True
line = lambda ax, ay, bx, by, t: (lambda x, y: (lambda k: (x - ax - k * (bx - ax)) ** 2 + (y - ay - k * (by - ay)) ** 2 <= t * t)(max(0, min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)))))
any_of = lambda *f: lambda x, y: any(g(x, y) for g in f)
cx, cy = B / 2, H / 2
disc = lambda x, y: (x - cx) ** 2 + (y - cy) ** 2 <= 12 ** 2
box = lambda r: any_of(line(cx - r, cy - r, cx + r, cy - r, .8), line(cx + r, cy - r, cx + r, cy + r, .8), line(cx + r, cy + r, cx - r, cy + r, .8), line(cx - r, cy + r, cx - r, cy - r, .8))
icons = {'close': any_of(line(cx - 4, cy - 4, cx + 4, cy + 4, .9), line(cx + 4, cy - 4, cx - 4, cy + 4, .9)),
         'maximize': box(4), 'hide': line(cx - 4.5, cy + 3.5, cx + 4.5, cy + 3.5, .9),
         'shade': line(cx - 4, cy, cx + 4, cy, .9), 'stick': lambda x, y: (x - cx) ** 2 + (y - cy) ** 2 <= 9}
for state, back, ink in ('active', title, text), ('inactive', dim, '#8a8a8a'):
    back, ink = rgb(back), rgb(ink)
    for n in range(1, 6):
        save(f'title-{n}-{state}', 2, H, [(back, full)])
    save(f'top-left-{state}', R, H, [(back, lambda x, y: y > R or (x - R) ** 2 + (y - R) ** 2 <= R * R)])
    save(f'top-right-{state}', R, H, [(back, lambda x, y: y > R or x ** 2 + (y - R) ** 2 <= R * R)])
    for side in 'left', 'right':
        save(f'{side}-{state}', 1, 4, [(back, full)])
        save(f'bottom-{side}-{state}', 1, 2, [(back, full)])
    save(f'bottom-{state}', 4, 2, [(back, full)])
    save(f'menu-{state}', B, H, [(back, full)])
    for name, icon in icons.items():
        faint = (255, 255, 255), (lambda x, y: disc(x, y) * .1)
        save(f'{name}-{state}', B, H, [(back, full), (rgb(close), disc) if name == 'close' and state == 'active' else faint, (((255, 255, 255) if name == 'close' and state == 'active' else ink), icon)])
for name, icon in icons.items():
    for state, k in ('prelight', .2), ('pressed', .32):
        layers = [(rgb(title), full)] + ([(rgb(close), disc)] if name == 'close' else [])
        save(f'{name}-{state}', B, H, layers + [((255, 255, 255), lambda x, y, k=k: disc(x, y) * k), ((255, 255, 255), icon)])
save('menu-pressed', B, H, [(rgb(title), full)])
with open(f'{out}/themerc', 'w') as f:
    f.write(f'active_text_color={text}\ninactive_text_color=#8a8a8a\nbutton_offset=4\nbutton_spacing=4\nshow_app_icon=false\nfull_width_title=true\nmaximized_offset=0\n'
            'title_horizontal_offset=6\ntitle_shadow_active=false\ntitle_shadow_inactive=false\ntitle_vertical_offset_active=0\ntitle_vertical_offset_inactive=0\n')
