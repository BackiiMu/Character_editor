"""스킬창 리메이크: 우리 맵과 같은 방식(돌 질감, 입체 음영)으로 UI 그림을 만들고 HTML로 묶는다."""
import math, random, json, base64, io, os, re
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from draw import *
from hero2 import Figure, ramp, V
from room3 import raw

D2 = D + '/assets_ui'
GAME = __import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)), '..', '..', 'game')
g = np.random.default_rng(7)

STN  = ramp('0b090d', '131016', '1c1821', '26212b', '312b36', '3d3642', '4a424e', '59505b', '6b616b', '80757e')
DARK = ramp('07050a', '0a080d', '0e0b11', '121016', '17141b', '1c1820', '221d26', '29232d', '322b36', '3d3440')
WINE = ramp('0e0509', '17080f', '220b15', '2e0f1d', '3b1325', '49182e', '591e38', '6a2643', '7d3150', '93405f')

def noise(w, h, cell):
    a = g.random((h//cell + 2, w//cell + 2)).astype(np.float32)
    return np.array(Image.fromarray(a).resize(((w//cell + 2)*cell, (h//cell + 2)*cell), Image.BICUBIC))[:h, :w] - .5

def stone(w, h, pal, base, facet=1.0, grain=1.0, cell=26):
    """깨진 면 + 얼룩 + 알갱이. 팔레트 번호 배열을 색으로 바꾼다."""
    yy, xx = np.mgrid[0:h, 0:w].astype(float)
    wx, wy = xx + noise(w, h, 9)*10, yy + noise(w, h, 9)*10
    nx, ny = w//cell + 3, h//cell + 3
    sx = (np.arange(nx) - 1)*cell + g.uniform(0, cell, (ny, nx)); sy = (np.arange(ny)[:, None] - 1)*cell + g.uniform(0, cell, (ny, nx))
    tilt = g.uniform(-1, 1, (ny, nx, 2))
    best = np.full((h, w), 1e9); second = best.copy(); fx = np.zeros((h, w)); 
    gx, gy = (wx//cell).astype(int) + 1, (wy//cell).astype(int) + 1
    for dj in (-1, 0, 1):
        for di in (-1, 0, 1):
            j, i = np.clip(gy + dj, 0, ny - 1), np.clip(gx + di, 0, nx - 1)
            d = np.hypot(wx - sx[j, i], wy - sy[j, i])
            better = d < best
            second = np.where(better, best, np.minimum(second, d))
            val = (-tilt[j, i, 0]*(wx - sx[j, i]) - tilt[j, i, 1]*(wy - sy[j, i]))/cell*1.3 - tilt[j, i, 1]*.5
            fx = np.where(better, val, fx); best = np.where(better, d, best)
    tone = base + fx*facet + noise(w, h, 17)*1.6 + noise(w, h, 4)*1.0*grain
    crack_ = (second - best < 1.2) & (noise(w, h, 31) > .06)
    tone[crack_] -= 1.8*facet
    tone[np.roll(crack_, 1, 0) & ~crack_] += .8*facet
    sp = g.random((h, w)); tone[sp < .05*grain] -= 1.2; tone[sp > 1 - .035*grain] += 1.1
    return np.asarray(pal)[np.clip(np.rint(tone), 0, len(pal) - 1).astype(int)].astype(np.uint8)

def plate(w, h, pal=STN, base=4.5, bevel=4, notch=6, facet=.8, raised=True, cell=26):
    """모서리를 깎은 돌판. raised=False면 파인 홈."""
    rgb = stone(w, h, pal, base, facet, 1.0, cell).astype(float)
    n = notch
    m = np.array(mask((w, h), [(n, 0), (w-1-n, 0), (w-1, n), (w-1, h-1-n), (w-1-n, h-1), (n, h-1), (0, h-1-n), (0, n)]), bool)
    chip = (noise(w, h, 5) > .30)
    edge_dist = np.minimum.reduce([np.mgrid[0:h, 0:w][1], w-1-np.mgrid[0:h, 0:w][1], np.mgrid[0:h, 0:w][0], h-1-np.mgrid[0:h, 0:w][0]])
    m &= ~(chip & (edge_dist < 2))
    yy, xx = np.mgrid[0:h, 0:w]
    lit, sh = (1.55, .5) if raised else (.45, 1.45)
    rgb[(yy < bevel) | (xx < bevel)] *= lit
    rgb[(yy >= h - bevel) | (xx >= w - bevel)] *= sh
    a = np.dstack([np.clip(rgb, 0, 255), m*255]).astype(np.uint8)
    return outline(Image.fromarray(a), (5, 3, 7, 255))

def crunch(img, contrast=1.2, step=13, clean=False):
    img = img.convert('RGBA')
    a = np.array(img).astype(float)
    if clean:   # 잡티를 뭉쳐 도트 덩어리로
        a[..., :3] = np.array(img.convert('RGB').filter(ImageFilter.MedianFilter(3)))
    rgb = np.clip((a[..., :3] - 46)*contrast + 53, 0, 255)
    lum = rgb @ [.3, .55, .15]
    a[..., :3] = np.clip(rgb*((np.round(lum/step)*step + 3)/(lum + 3))[..., None], 0, 255)   # 색조는 두고 밝기만 단계로
    a[..., 3] = np.where(a[..., 3] > 110, 255, 0)
    return Image.fromarray(a.astype(np.uint8))

def rough(img, amount=1.0):
    """이 빠진 가장자리, 패인 자국, 튀는 하이라이트, 굵은 검은 윤곽"""
    a = np.array(img).astype(float)
    h, w = a.shape[:2]
    op = a[..., 3] > 0
    def nb(m):
        o = np.zeros_like(m)
        o[1:] |= m[:-1]; o[:-1] |= m[1:]; o[:, 1:] |= m[:, :-1]; o[:, :-1] |= m[:, 1:]
        return o
    edge_ = op & nb(~op)
    op &= ~(edge_ & (g.random((h, w)) < .22*amount))
    lum = a[..., :3] @ [.3, .55, .15]
    pit = op & (g.random((h, w)) < .035*amount) & (lum < 120)
    pit |= np.roll(pit, 1, 1) & op & (g.random((h, w)) < .6)
    a[pit, :3] *= .35
    chip = np.roll(pit, 1, 0) & op & ~pit
    a[chip, :3] = np.clip(a[chip, :3]*1.7 + 16, 0, 255)
    ink = (op & nb(~op)) | (nb(op) & ~op)
    a[ink, :3] = (4, 2, 6)
    a[..., 3] = np.where(op | ink, 255, 0)
    return Image.fromarray(a.astype(np.uint8))

def half(img, amount=1.0):
    return rough(crunch(img.resize((img.width//2, img.height//2), Image.NEAREST), 1.4, 22), amount)

def put(img, part_, x, y): img.alpha_composite(part_, (int(x), int(y)))

def chain(d, x, y0, y1):
    for i, y in enumerate(range(y0, y1, 9)):
        if i % 2: d.line([x, y - 3, x, y + 8], fill=(96, 88, 100, 255), width=3)
        else:
            d.ellipse([x - 5, y - 1, x + 5, y + 10], outline=(10, 7, 12, 255), width=4)
            d.ellipse([x - 4, y, x + 4, y + 9], outline=(112, 102, 116, 255)); d.point((x - 2, y + 2), fill=(170, 160, 172, 255))

# ───────── 창틀 (960×540, 레이아웃 좌표의 2배) ─────────
def window():
    random.seed(3)
    img = new(960, 540)
    d = ImageDraw.Draw(img)
    for x in (112, 848): chain(d, x, -2, 46)
    put(img, plate(776, 492, STN, 4.2, 5, 14, 1.1, cell=30), 92, 32)          # 바깥 돌틀
    put(img, plate(736, 452, DARK, 3.6, 4, 8, .7, raised=False, cell=44), 112, 52)
    d = ImageDraw.Draw(img)
    for x in range(96, 860, 58):                                                # 틀의 돌 이음새
        for y0, y1 in ((34, 51), (505, 522)):
            xx = x + random.randint(-8, 8); d.line([xx, y0, xx + random.randint(-2, 2), y1], fill=(9, 7, 11, 255), width=2); d.line([xx + 2, y0, xx + 2, y1], fill=(96, 86, 96, 255))
    for y in range(86, 500, 52):
        for x0, x1 in ((94, 111), (849, 866)):
            yy = y + random.randint(-7, 7); d.line([x0, yy, x1, yy + random.randint(-2, 2)], fill=(9, 7, 11, 255), width=2); d.line([x0, yy + 2, x1, yy + 2], fill=(96, 86, 96, 255))
    for bx, by, bw, bh in ((122, 56, 30, 142), (808, 56, 30, 126)):             # 해진 깃발
        put(img, outline(cloth(bw, bh, lambda t: 1, lambda t: .62 + .34*math.sin(t*4.4 + bx), (bw//2, 34, 6, 40))), bx, by)
        d = ImageDraw.Draw(img); d.rectangle([bx - 4, by - 4, bx + bw + 5, by + 2], fill=(92, 70, 52, 255), outline=(8, 6, 9, 255))
    put(img, plate(390, 266, STN, 3.6, 4, 10, .8), 156, 132)                    # 목록
    put(img, plate(372, 248, DARK, 3.2, 3, 6, .4, raised=False), 165, 141)
    put(img, plate(288, 266, STN, 3.6, 4, 10, .8), 550, 132)                    # 상세
    put(img, plate(270, 248, DARK, 3.4, 3, 6, .4, raised=False), 559, 141)
    for x, w in ((124, 604), (736, 92)):                                        # 단축키 바
        put(img, plate(w, 112, STN, 3.9, 4, 8, .9), x, 400)
        put(img, plate(w - 14, 98, WINE, 1.7, 3, 4, .3, raised=False), x + 7, 407)
    # 제목: 첨두 아치 머릿돌
    crest = new(360, 92); cd = ImageDraw.Draw(crest)
    m = mask((360, 92), [(4, 66), (40, 40), (110, 26), (150, 12), (180, 0), (210, 12), (250, 26), (320, 40), (356, 66), (340, 90), (20, 90)])
    crest.paste(Image.fromarray(stone(360, 92, STN, 4.8, 1.0)).convert('RGBA'), (0, 0), m)
    edge(crest, m, (128, 116, 126, 255), (16, 12, 18, 255))
    put(img, outline(crest, (5, 3, 7, 255)), 300, -1)
    put(img, plate(292, 50, WINE, 3.4, 3, 8, .5), 334, 38)
    d = ImageDraw.Draw(img)
    emblem(d, 480, 19, 9, 34)
    for x in (356, 604): emblem(d, x, 63, 6, 26)
    for x, y, w in ((150, 40, 62), (748, 40, 62), (58, 506, 74), (828, 506, 74)):   # 촛대 받침
        put(img, plate(w, 16, STN, 5.2, 3, 4, .4), x, y)
    for x, y, n in ((140, 470, 9), (826, 300, 7), (300, 36, 4), (660, 508, 4)):     # 갈라진 금
        d = ImageDraw.Draw(img); crack(d, x, y, n, (6, 4, 8, 255))
    for x, l in ((250, 16), (404, 24), (690, 12), (712, 28)):                       # 흘러내린 피
        d.line([x, 522, x, 522 + l], fill=RED[3], width=3); d.ellipse([x - 2, 519 + l, x + 2, 524 + l], fill=RED[4])
    half(img).save(f'{D2}/frame.png')

def slots():
    for s in (24, 27, 30, 32, 39, 62):
        S_ = s*2
        im = plate(S_, S_, STN, 5.0, 3, 5, .5, cell=18)
        put(im, plate(S_ - 12, S_ - 12, DARK, 2.0, 3, 3, .5, raised=False, cell=14), 6, 6)
        half(im, .5).save(f'{D2}/slot{s}.png')
    for on, pal, base in ((0, STN, 3.8), (1, WINE, 4.6)):
        for name, w in (('a', 94), ('b', 92), ('c', 98)):
            half(plate(w*2, 38, pal, base, 4, 7, .6)).save(f'{D2}/tab_{name}{on}.png')
    half(plate(188, 22, WINE, 4.0, 2, 4, .3)).save(f'{D2}/name.png')
    half(plate(112, 22, ramp('0c0712', '150c1f', '1f112d', '29173b', '351e4b', '43275c', '53326f', '654083', '795298', '9069ae'), 3.2, 2, 4, .3)).save(f'{D2}/tag.png')

# ───────── 아이콘 (64×64, 입체 음영) ─────────
STEEL = ramp('121218', '1f1f28', '30303c', '454553', '5c5b6b', '757485', '908e9e', 'adabb9', 'cbc9d4', 'eceaf2')
IRONI = ramp('0e0d12', '191720', '26242e', '35323e', '47434f', '5b5662', '716b77', '88818d', 'a099a3', 'bab3bc')
WOODI = ramp('120a07', '1f120c', '2e1b11', '3f2617', '51321e', '654027', '7a5031', '90613d', 'a7744b', 'bd895c')
GOLDI = ramp('1c1208', '2e1f0d', '443014', '5d431c', '785826', '946f31', 'b0883f', 'caa352', 'e2bf6c', 'f6dc94')
BLOOD = ramp('12050a', '210810', '340d18', '4a1220', '621828', '7b1f31', '95283b', 'ae3447', 'c64757', 'dc636c')
VIO   = ramp('12081f', '1f0e35', '2e154d', '411f69', '552a86', '6c39a5', '854cc0', 'a066d8', 'bd87ea', 'ddb4fa')
FLESH2 = ramp('1c100f', '2f1b19', '472a26', '613b35', '7b4e45', '946256', 'ab7768', 'c08d7c', 'd4a591', 'e6c0ac')

def icon(name, size):
    z = size/32
    f = Figure(size, size)
    P = lambda *p: V(p[0]*z, p[1]*z)
    def tube(pal, a, b, r0, r1, h_=4, bulge=5, ridge=False):
        def dr(c):
            c.tube(P(*a), P(*b), r0*z, r1*z, h_, bulge)
            if ridge: c.line([P(*a), P(*b)], .35, .8)
        f.add(pal, dr)
    def blade(a, b, c_, w):   # 날: 밑동 a, 끝머리 b, 뾰족점 c_
        tube(STEEL, a, b, w, w*.85, 5, 4, True); tube(STEEL, b, c_, w*.85, .15, 5, 3, True)
    def arc_(pal, cx, cy, r, a0, a1, w):
        def dr(c):
            n = 14
            for i in range(n):
                t0, t1 = a0 + (a1-a0)*i/n, a0 + (a1-a0)*(i+1)/n
                k = lambda i_: w*z*(.25 + .75*math.sin(math.pi*min(.92, i_/n + .05)))
                c.tube(P(cx + math.cos(t0)*r, cy + math.sin(t0)*r), P(cx + math.cos(t1)*r, cy + math.sin(t1)*r), k(i), k(i+1), 3, 3)
        f.add(pal, dr)
    def knob(pal, x, y, r, h_=8): f.add(pal, lambda c: c.blob([P(x + math.cos(i*math.pi/4)*r, y + math.sin(i*math.pi/4)*r) for i in range(8)], h_, 5, r*z))
    if name == 'great':
        tube(WOODI, (10, 22), (5, 27), 1.5, 1.5); blade((12, 20), (26, 6), (30.5, 1.5), 3.5)
        tube(GOLDI, (6.5, 16.5), (15.5, 25.5), 1.6, 1.6, 8); knob(GOLDI, 4, 28, 2.2)
    elif name == 'short':
        tube(WOODI, (12, 20), (7, 25), 1.5, 1.5); blade((13.5, 18.5), (23, 9), (28, 4), 2.5)
        tube(GOLDI, (9.5, 15.5), (16.5, 22.5), 1.4, 1.4, 8); knob(GOLDI, 5.5, 26.5, 2)
    elif name == 'sword':
        tube(WOODI, (11, 21), (4.5, 27.5), 1.4, 1.4); blade((12, 20), (26.5, 5.5), (30.5, 1.5), 2)
        tube(IRONI, (7.5, 16.5), (15.5, 24.5), 1.3, 1.3, 8); knob(IRONI, 3.6, 28.4, 2)
    elif name == 'bow':
        f.add(STEEL, lambda c: c.tube(P(25.5, 3.5), P(3.5, 25.5), .9, .9, 2, 1.5), cast=False)
        arc_(WOODI, 6, 6, 20, -.2, 1.77, 2.2)
        tube(WOODI, (6, 6), (25, 25), .9, .9, 6, 2); blade((21, 21), (25, 25), (29.5, 29.5), 1.8)
        for e in ((3, 9), (9, 3)): tube(BLOOD, (8, 8), e, 1.3, .5, 7, 3)
        knob(GOLDI, 19.5, 19.5, 1.4)
    elif name == 'hammer':
        tube(WOODI, (4.5, 28.5), (19, 14), 1.7, 1.7); tube(IRONI, (15, 5), (27, 17), 5.2, 5.2, 6, 8)
        for a, b in (((13.5, 8), (18.5, 3)), ((23.5, 18), (28.5, 13))): tube(STEEL, a, b, 1.5, 1.5, 14, 3)
        knob(GOLDI, 19.5, 12.5, 2.4, 15); knob(GOLDI, 4.5, 28.5, 2)
    elif name == 'axe':
        tube(WOODI, (5, 29), (23, 7), 1.7, 1.6)
        f.add(STEEL, lambda c: (c.blob([P(19, 8), P(13, 2), P(7.5, 5), P(6, 12), P(9.5, 19), P(12.5, 15), P(17, 14), P(22, 13)], 6, 4, 5),
                                c.line([P(12.5, 4.5), P(9, 8), P(8.5, 13), P(10.5, 17)], .45, .8)))
        tube(IRONI, (21, 9), (27, 13), 2.2, .5, 7, 3); knob(GOLDI, 20.5, 10.5, 2, 12); knob(IRONI, 5, 29, 2)
    elif name == 'spear':
        tube(WOODI, (3, 29), (21, 11), 1.3, 1.3)
        for e in ((13, 11.5), (21.5, 19)): tube(BLOOD, (19.5, 12.5), e, 1.6, .4, 6, 3)
        blade((21, 11), (25, 7), (31, 1), 3.2); tube(GOLDI, (18.5, 11), (21.5, 14), 1.4, 1.4, 12, 3)
    elif name == 'punch':
        tube(FLESH2, (16, 24), (16, 30), 5.5, 5.2, 3, 8)
        f.add(FLESH2, lambda c: c.blob([P(8, 10), P(25, 10), P(26, 19), P(21, 23), P(11, 23), P(6, 18)], 5, 6, 10))
        for i in range(4):
            x = 9.3 + i*4.7; tube(FLESH2, (x, 8), (x, 15.5), 2.3, 2.2, 9, 5)
        tube(FLESH2, (8, 20), (20, 18), 2.8, 2.3, 16, 5)
        for y in (25, 27.6): tube(BLOOD, (10.5, y), (21.5, y - 1), 1.1, 1.1, 14, 2)
    elif name == 'glaive':
        for a0 in (-.35, math.pi - .35): arc_(VIO, 16, 16, 12.5, a0, a0 + 2.3, 1.9)
        tube(WOODI, (10, 22), (22, 10), 1.2, 1.2, 8, 3)
        blade((21, 11), (24, 8), (30, 2), 2.6); blade((11, 21), (8, 24), (2, 30), 2.6); knob(GOLDI, 16, 16, 2.6, 12)
    elif name == 'rise':
        for a, b, w in (((1.5, 23), (13, 15), 1.5), ((6, 30), (18, 20), 2.0), ((15, 31), (23, 23), 1.4)): tube(VIO, a, b, .2, w, 2, 3)
        tube(IRONI, (8, 24), (21, 11), 1.4, 1.5, 6, 3); blade((20, 12), (24, 8), (31, 1), 3.8); tube(GOLDI, (17.5, 8.5), (23.5, 14.5), 1.1, 1.1, 14, 3)
    a = f.a; gr = np.zeros_like(a)
    gr[1:] |= a[:-1]; gr[:-1] |= a[1:]; gr[:, 1:] |= a[:, :-1]; gr[:, :-1] |= a[:, 1:]
    px = np.dstack([f.rgb, a*255]).astype(np.uint8); px[gr & ~a] = (8, 5, 10, 255)
    crunch(Image.fromarray(px), 1.35, 24).save(f'{D2}/ic_{name}{size}.png')

def background():
    """프롤로그 언덕 + 돌 제단 (카메라 0 위치)"""
    A = lambda n: Image.open(f'{D}/assets/{n}.png').convert('RGBA')
    im = new(836, 470)
    for n in ('r3_sky', 'r3_far'):
        s = A(n)
        for x in range(0, 836, s.width): im.alpha_composite(s.crop((0, 0, min(s.width, 836 - x), 470)), (x, 0))
    t = A('r3_tree'); put(im, t, 0, 330 - t.height)
    c = A('r3_cross')
    for x, b in ((176, 322), (736, 372)): put(im, c, x, b - c.height)
    put(im, A('r3_hill_back'), 0, 180); put(im, A('r3_rock'), 612, 232); put(im, A('r3_hill_front'), 0, 180)
    s = A('r3_ground')
    for x in range(0, 836, s.width): im.alpha_composite(s.crop((0, 0, min(s.width, 836 - x), s.height)), (x, 388))
    crunch(im.crop((356, 152, 836, 422)), 1.2, 14).convert('RGB').save(f'{D2}/bg.png')

def build():
    window(); slots(); background()
    for n in ('great', 'short', 'bow', 'hammer', 'axe', 'spear', 'sword', 'punch', 'glaive', 'rise'):
        for s in (22, 32, 48): icon(n, s)
    src = open(f'{GAME}/skill_ui_mock.html').read()
    sheets = re.search(r'const SHEETS = (\{.*?\});\n', src).group(1)
    uri = {f[:-4]: 'data:image/png;base64,' + base64.b64encode(open(f'{D2}/{f}', 'rb').read()).decode() for f in sorted(os.listdir(D2)) if f.endswith('.png')}
    # 원본의 조작 코드는 그대로 가져온다
    logic = src[src.index('// ───────────────────────── 조작'):src.index('// ───────────────────────── 실행')]
    head = src[src.index('// ───────────────────────── 기술'):src.index('// ───────────────────────── 아이콘')]
    html = open(f'{D}/skillui_template.html').read()
    html = html.replace('__HEAD__', head).replace('__LOGIC__', logic).replace('__SHEETS__', sheets).replace('__ART__', json.dumps(uri))
    open(f'{GAME}/skill_ui_remake.html', 'w').write(html)

if __name__ == '__main__':
    build()
