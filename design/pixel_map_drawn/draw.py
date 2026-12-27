"""모든 부품을 코드로 직접 그리는 스크립트 (원본 이미지를 읽지 않음)."""
import math, os, random
import numpy as np
from PIL import Image, ImageDraw
import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import relief

D = os.path.dirname(os.path.abspath(__file__))
OUT = D + '/assets'
os.makedirs(OUT, exist_ok=True)

def H(s): return tuple(int(s[i:i+2], 16) for i in (0, 2, 4)) + (255,)
INK = H('0d090f')
STONE = [H(c) for c in ('16111a', '241d27', '342b36', '463b46', '594c57', '726370', '8f7f89')]
FAR = [H(c) for c in ('100c14', '16111b', '1d1722', '251e2a', '2e2633', '39303d', '463b49')]
RED = [H(c) for c in ('12080d', '1d0b13', '2b0f1a', '3a1421', '4a1a28', '5c2331', '70333e')]
FLESH = [H(c) for c in ('1a141b', '2b232b', '3f353d', '544850', '6b5d63', '85767a', 'a0908f')]
GOLD = [H(c) for c in ('4a3228', '7a5a40', 'a98560', 'd4b282')]
PURP = [H(c) for c in ('2a1640', '4f2a78', '8250b8', 'c59cf0')]

def new(w, h): return Image.new('RGBA', (w, h), (0, 0, 0, 0))

def mask(size, *polys, holes=()):
    m = Image.new('1', size, 0); d = ImageDraw.Draw(m)
    for p in polys: d.polygon(p, fill=1)
    for p in holes: d.polygon(p, fill=0)
    return m

def rect(x0, y0, x1, y1): return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]

def arch(x0, x1, spring, rise, bottom, n=14):
    """뾰족 아치 모양 다각형"""
    cx = (x0 + x1) / 2
    pts = [(x0, bottom)]
    for i in range(n + 1):
        t = i / n * math.pi / 2
        pts.append((x0 + (cx - x0) * (1 - math.cos(t)) ** .9, spring - rise * math.sin(t) ** 1.1))
    pts += [(x1 - (p[0] - x0), p[1]) for p in pts[::-1][1:-1]]
    pts.append((x1, bottom))
    return pts

def bricks(img, m, ramp=STONE, base=3, bw=13, bh=7, rough=1.0):
    """마스크 영역을 벽돌로 채운다: 윗변 하이라이트, 아랫변 그림자, 점 질감."""
    tex = new(*img.size); d = ImageDraw.Draw(tex)
    W, Ht = img.size
    d.rectangle([0, 0, W, Ht], fill=ramp[max(base - 2, 0)])
    y = 0; row = 0
    while y < Ht:
        x = -random.randint(0, bw)
        while x < W:
            w = random.randint(int(bw * .6), int(bw * 1.4))
            k = base + random.choice([-1, 0, 0, 0, 0, 1 if rough else 0])
            k = max(1, min(len(ramp) - 2, k))
            d.rectangle([x, y, x + w - 2, y + bh - 2], fill=ramp[k])
            d.line([x, y, x + w - 3, y], fill=ramp[k + 1])
            d.line([x, y + bh - 2, x + w - 2, y + bh - 2], fill=ramp[k - 1])
            for _ in range(int(w * bh * .08 * rough)):
                d.point((x + random.randint(0, w - 2), y + random.randint(0, bh - 2)), fill=ramp[k + random.choice([-1, -1, 1])])
            x += w
        y += bh; row += 1
    img.paste(tex, (0, 0), m)

def edge(img, m, light, dark):
    """마스크 윤곽: 위/왼쪽은 빛, 아래/오른쪽은 그림자."""
    a = np.array(m, bool)
    up = a & ~np.pad(a, ((1, 0), (0, 0)))[:-1]
    lf = a & ~np.pad(a, ((0, 0), (1, 0)))[:, :-1]
    dn = a & ~np.pad(a, ((0, 1), (0, 0)))[1:]
    rt = a & ~np.pad(a, ((0, 0), (0, 1)))[:, 1:]
    p = np.array(img)
    p[up | lf] = light
    p[dn | rt] = dark
    img.paste(Image.fromarray(p))

def part(img, poly, ramp=STONE, base=3, bw=13, bh=7, holes=(), rough=1.0, light=None, dark=None):
    m = mask(img.size, poly, holes=holes)
    bricks(img, m, ramp, base, bw, bh, rough)
    edge(img, m, light or ramp[min(base + 2, 6)], dark or ramp[0])
    return m

def outline(img, col=INK):
    p = np.array(img); a = p[..., 3] > 0
    g = np.zeros_like(a)
    g[1:] |= a[:-1]; g[:-1] |= a[1:]; g[:, 1:] |= a[:, :-1]; g[:, :-1] |= a[:, 1:]
    p[g & ~a] = col
    return Image.fromarray(p)

def crack(d, x, y, n, col=INK, dx=1):
    for _ in range(n):
        nx, ny = x + random.choice([dx, dx, 0, -dx]) * random.randint(1, 3), y + random.randint(2, 5)
        d.line([x, y, nx, ny], fill=col); x, y = nx, ny

def save(img, name, line=True):
    if line: img = outline(img)
    img.save(f'{OUT}/{name}.png'); return img

# ───────────── 기둥 ─────────────
def shaft(img, x0, x1, y0, y1, ramp, base):
    d = ImageDraw.Draw(img); w = x1 - x0
    for x in range(x0, x1 + 1):
        t = (x - x0) / w
        k = base + (1 if .12 < t < .45 else 0) - (1 if t > .68 else 0) - (1 if t > .9 else 0)
        flute = (x - x0) % 6
        if flute == 0: k -= 2
        elif flute == 1: k += 1
        d.line([x, y0, x, y1], fill=ramp[max(0, min(6, k))])
    y = y0 + random.randint(8, 20)
    while y < y1:                                   # 북 모양 돌 이음새
        d.line([x0, y, x1, y], fill=ramp[0]); d.line([x0, y + 1, x1, y + 1], fill=ramp[min(base + 1, 6)])
        y += random.randint(18, 34)
    for _ in range(w * (y1 - y0) // 18):
        d.point((random.randint(x0, x1), random.randint(y0, y1)), fill=ramp[max(0, base + random.choice([-2, -1, 1]))])

def column(w, h, ramp=STONE, base=3, broken=False, cap=True):
    img = new(w + 2, h + 2); d = ImageDraw.Draw(img)
    s0, s1 = int(w * .2), int(w * .8)
    top = 26 if cap else 4
    shaft(img, s0, s1, top, h - 14, ramp, base)
    if cap:
        part(img, rect(1, 2, w - 1, 9), ramp, base + 1, 11, 7)
        part(img, [(3, 10), (w - 3, 10), (s1 + 2, 24), (s0 - 2, 24)], ramp, base, 7, 8)
        for x in range(s0, s1, 7):                   # 잎 장식
            d.polygon([(x, 23), (x + 3, 13), (x + 6, 23)], outline=ramp[base + 2])
        part(img, rect(s0 - 3, 24, s1 + 3, 29), ramp, base + 1, 9, 6)
    part(img, rect(s0 - 3, h - 15, s1 + 3, h - 9), ramp, base, 9, 6)
    part(img, rect(1, h - 9, w - 1, h), ramp, base, 12, 9)
    if broken:
        d.polygon([(0, 0), (w + 2, 0), (w + 2, 22), (s1 - 6, 12), (w // 2, 30), (s0 + 6, 16), (0, 26)], fill=(0, 0, 0, 0))
    crack(d, w // 2, int(h * .45), 9, ramp[0])
    return img

# ───────────── 천 / 문양 ─────────────
def emblem(d, cx, cy, r, sword, col=GOLD):
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=col[2])
    d.ellipse([cx - r + 1, cy - r + 1, cx + r - 1, cy + r - 1], outline=col[0])
    for i in range(12):
        if i in (3, 9): continue
        a = i * math.pi / 6; l = r * (1.9 if i % 3 == 0 else 1.55)
        d.line([cx + math.cos(a) * r, cy + math.sin(a) * r, cx + math.cos(a) * l, cy + math.sin(a) * l], fill=col[2 if i % 3 == 0 else 1])
    d.line([cx, cy - sword * .42, cx, cy + sword * .58], fill=col[2])
    d.line([cx + 1, cy - sword * .42, cx + 1, cy + sword * .58], fill=col[0])
    for yy, l in ((cy - sword * .3, 3), (cy + sword * .4, 4)):
        d.line([cx - l, yy, cx + l, yy], fill=col[1])
    d.point((cx, cy - sword * .42 - 1), fill=col[3])

def cloth(w, h, top, tail, sym=None):
    """너덜너덜한 천. top: 윗변, tail(t): 가로 위치별 길이(0~1)"""
    img = new(w + 2, h + 2); d = ImageDraw.Draw(img)
    jag = 0
    for x in range(1, w):
        t = x / w
        if x % 3 == 0: jag = random.randint(-9, 9)
        y0 = int(top(t)); y1 = int(min(h, tail(t) * h + jag))
        fold = math.sin(t * 19 + math.sin(t * 7) * 2)
        k = 3 + (1 if fold > .55 else 0) - (1 if fold < -.3 else 0) - (1 if fold < -.8 else 0)
        for y in range(y0, max(y0 + 1, y1)):
            kk = k
            if y > y1 - 10 and (x + y) % 2: kk -= 1
            if y < y0 + 3: kk += 1
            wave = math.sin(y * .11 + t * 9)
            if wave > .8 and (x + y) % 2: kk += 1
            elif wave < -.7 and (x * 3 + y) % 4 == 0: kk -= 1
            d.point((x, y), fill=RED[max(0, min(6, kk))])
    for _ in range(4):                               # 찢어진 구멍
        x, y = random.randint(w // 5, w * 4 // 5), random.randint(h // 3, h * 2 // 3)
        d.polygon([(x, y), (x + 3, y + 5), (x + 1, y + 13), (x - 2, y + 6)], fill=(0, 0, 0, 0))
    if sym: emblem(d, *sym)
    return img

# ───────────── 손 / 시체 더미 ─────────────
def limb(d, pts, width, ramp, k):
    d.line(pts, fill=ramp[k - 2], width=width + 2, joint='curve')
    d.line(pts, fill=ramp[k], width=width, joint='curve')
    d.line([(x, y - width // 3) for x, y in pts], fill=ramp[k + 1], width=1)

def hand(d, x, y, ang, s=1.0, ramp=FLESH, k=4):
    """(x,y)=손목, ang=뻗는 방향(라디안)"""
    ux, uy = math.cos(ang), math.sin(ang); vx, vy = -uy, ux
    P = lambda a, b: (x + (ux * a + vx * b) * s, y + (uy * a + vy * b) * s)
    d.polygon([P(0, -2.5), P(8, -4), P(8, 4), P(0, 2.5)], fill=ramp[k], outline=ramp[k - 2])
    for i, (b, l) in enumerate(((-3.5, 6), (-1.2, 8), (1.2, 8), (3.5, 6))):
        pts = [P(7, b), P(7 + l * .6, b * 1.5), P(7 + l, b * 1.45 + 2.5)]
        d.line(pts, fill=ramp[k - 2], width=3); d.line(pts, fill=ramp[k + (i < 2)], width=1)
    d.line([P(2, -3), P(6, -7), P(9, -7)], fill=ramp[k], width=2)

def shroud(d, x, y, s, ramp, k):
    """천에 감긴 덩어리: 윗면에 빛, 아래로 흐르는 주름"""
    rx, ry = random.uniform(12, 24) * s, random.uniform(6, 11) * s
    tilt = random.uniform(-.45, .45)
    pts = []
    for i in range(16):
        a = i / 16 * math.tau; j = random.uniform(.72, 1.15)
        px, py = math.cos(a) * rx * j, math.sin(a) * ry * j
        pts.append((x + px, y + py + px * tilt))
    d.polygon(pts, fill=ramp[k - 1], outline=ramp[max(k - 3, 0)])
    top = [(px, py + 1) for px, py in pts[8:16]] + [(pts[0][0], pts[0][1] + 1)]
    d.line(top, fill=ramp[k], width=2)
    d.line(top[2:6], fill=ramp[min(k + 1, 6)], width=1)
    for _ in range(int(3 * s) + 2):
        px, py = x + random.uniform(-.7, .7) * rx, y + random.uniform(-.6, .2) * ry
        mx, my = px + random.randint(-5, 5), py + random.randint(2, 5)
        fold = [(px, py), (mx, my), (mx + random.randint(-6, 6), my + random.randint(1, 4))]
        d.line(fold, fill=ramp[max(k - 3, 0)])
        d.line([(a + 1, b) for a, b in fold], fill=ramp[k])

# ───────────── 부조 사당 ─────────────
def mourner(d, x, y, s=1.0):
    """두건 쓰고 고개 숙여 기도하는 옆모습 부조 (오른쪽을 봄)"""
    P = lambda pts: [(x + a * s, y + b * s) for a, b in pts]
    robe = P([(10, 16), (20, 18), (30, 30), (26, 40), (31, 70), (0, 70), (2, 44), (4, 26)])
    d.polygon(robe, fill=STONE[4], outline=STONE[1])
    for a in (6, 11, 17, 24):
        d.line(P([(a, 34), (a - 2, 69)]), fill=STONE[2]); d.line(P([(a + 1, 36), (a - 1, 69)]), fill=STONE[5])
    veil = P([(8, 8), (15, 0), (25, 1), (29, 8), (23, 9), (20, 17), (16, 30), (6, 34), (5, 18)])
    d.polygon(veil, fill=STONE[5], outline=STONE[1])
    d.line(P([(10, 9), (16, 2), (23, 2)]), fill=STONE[6])
    d.line(P([(9, 14), (9, 30)]), fill=STONE[3]); d.line(P([(13, 12), (13, 27)]), fill=STONE[3])
    face = P([(21, 7), (28, 8), (29, 12), (32, 15), (28, 16), (28, 19), (23, 20), (20, 15)])
    d.polygon(face, fill=STONE[6], outline=STONE[2])
    d.line(P([(24, 12), (27, 13)]), fill=STONE[2]); d.line(P([(26, 17), (28, 17)]), fill=STONE[2])
    limb(d, P([(14, 30), (20, 45), (31, 32)]), max(3, int(5 * s)), STONE, 4)
    d.polygon(P([(29, 33), (35, 19), (38, 20), (35, 34)]), fill=STONE[6], outline=STONE[2])
    d.line(P([(33, 33), (36, 21)]), fill=STONE[3])

def shrine():
    random.seed(11)
    w, h = 172, 250
    img = new(w, h); d = ImageDraw.Draw(img)
    part(img, [(26, h), (26, 66), (40, 62), (44, 44), (62, 38), (66, 26), (92, 18), (108, 24), (122, 40),
               (146, 52), (150, 74), (164, 80), (164, h)], base=3)
    for o, k in ((0, 5), (4, 2), (7, 4)):            # 아치 몰딩
        d.polygon(arch(40 + o, 152 - o, 104, 62 - o, 198 - o), outline=STONE[k])
    niche = mask(img.size, arch(46, 146, 106, 54, 192))
    panel = new(w, h); panel.paste(relief.render(), (46, 52))
    img.paste(panel, (0, 0), niche); edge(img, niche, STONE[0], STONE[4])
    d = ImageDraw.Draw(img)
    d.rectangle([48, 182, 144, 192], fill=STONE[2])
    part(img, rect(36, 190, 158, 198), base=4, bw=26, bh=8)
    part(img, rect(30, 198, 164, 208), base=3, bw=18, bh=10)
    shaft(img, 8, 30, 68, h - 14, STONE, 3)          # 왼쪽 부속 기둥
    part(img, rect(1, 48, 40, 58), base=4, bw=14, bh=10)
    part(img, [(4, 59), (36, 59), (30, 70), (10, 70)], base=3, bw=9, bh=11)
    part(img, rect(3, h - 14, 36, h), base=3, bw=14)
    crack(d, 30, 150, 12); crack(d, 140, 60, 8, dx=-1); crack(d, 18, 112, 8)
    return save(img, 'shrine')

# ───────────── 봉인된 문 ─────────────
def chain(d, x0, y0, x1, y1):
    n = int(math.hypot(x1 - x0, y1 - y0) // 6)
    for i in range(n + 1):
        x = x0 + (x1 - x0) * i / n; y = y0 + (y1 - y0) * i / n
        if i % 2:
            d.line([x - 2, y - 2 * (1 if y1 > y0 else -1), x + 2, y + 2 * (1 if y1 > y0 else -1)], fill=STONE[5], width=2)
        else:
            d.ellipse([x - 4, y - 3, x + 4, y + 3], outline=INK, width=3)
            d.ellipse([x - 3, y - 2, x + 3, y + 2], outline=STONE[5]); d.point((x - 1, y - 2), fill=STONE[6])

def gate():
    random.seed(23)
    w, h = 172, 342
    img = new(w, h); d = ImageDraw.Draw(img)
    # 무너진 상단 트레이서리
    part(img, [(16, 92), (30, 66), (44, 62), (52, 40), (70, 36), (84, 12), (104, 6), (120, 0), (170, 4), (170, 92)],
         base=3, bw=11,
         holes=[arch(60, 82, 74, 20, 84), arch(94, 126, 62, 30, 80), arch(136, 160, 66, 22, 82), rect(112, 16, 128, 32)])
    for cx, cy, r in ((110, 46, 14), (146, 28, 11), (71, 62, 8)):
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=STONE[4], width=3)
        d.line([cx - r, cy, cx + r, cy], fill=STONE[3], width=2); d.line([cx, cy - r, cx, cy + r], fill=STONE[3], width=2)
    part(img, rect(22, 100, 170, h), base=2, bw=14)
    for o, k in ((0, 5), (3, 3), (6, 1), (9, 4)):
        d.polygon(arch(46 + o, 144 - o, 164, 66 - o, h), outline=STONE[k], width=2)
    m = mask(img.size, arch(56, 134, 166, 56, h - 8))        # 나무 문
    wood = new(w, h); wd = ImageDraw.Draw(wood)
    cols = [H('120d12'), H('1d151a'), H('271c22'), H('32242a')]
    for x in range(56, 136):
        k = 2 if (x - 56) % 11 not in (0, 1) else (0 if (x - 56) % 11 == 0 else 3)
        wd.line([x, 90, x, h], fill=cols[k])
    for _ in range(380):
        x, y = random.randint(56, 134), random.randint(100, h - 10)
        wd.line([x, y, x, y + random.randint(2, 9)], fill=cols[random.choice([1, 3])])
    crack(wd, 82, 270, 12, INK)
    img.paste(wood, (0, 0), m); edge(img, m, INK, STONE[3])
    emblem(d, 95, 160, 13, 150)
    chain(d, 54, 188, 138, 266); chain(d, 138, 182, 56, 262)
    d.ellipse([88, 216, 103, 231], fill=STONE[2], outline=STONE[6]); d.rectangle([94, 221, 97, 227], fill=INK)
    for x0 in (24, 146):
        shaft(img, x0 + 2, x0 + 20, 116, h - 24, STONE, 3)
        part(img, rect(x0 - 3, h - 26, x0 + 25, h - 16), base=4, bw=14, bh=10)
        part(img, rect(x0 - 5, h - 16, x0 + 27, h), base=3, bw=14, bh=8)
        part(img, [(x0 - 4, 106), (x0 + 26, 106), (x0 + 20, 120), (x0 + 2, 120)], base=4, bw=8, bh=14)
    part(img, [(6, 92), (170, 84), (170, 96), (8, 106)], base=4, bw=16, bh=6)
    part(img, [(10, 84), (70, 44), (76, 52), (22, 90)], base=4, bw=9, bh=5)
    part(img, [(96, 30), (170, 74), (170, 84), (90, 40)], base=4, bw=9, bh=5)
    for x in (40, 88, 150):                          # 늘어진 돌고드름
        d.polygon([(x, 104), (x + 7, 103), (x + 4, 122 + random.randint(0, 10))], fill=STONE[3], outline=STONE[1])
    crack(d, 160, 200, 10, dx=-1); crack(d, 30, 150, 8)
    return save(img, 'gate')

# ───────────── 솟아오른 제단 ─────────────
def altar():
    random.seed(31)
    w, h = 204, 122
    img = new(w, h); d = ImageDraw.Draw(img)
    sl = lambda x: 40 - (x - 6) * 34 / 188           # 기울어진 상판
    under = [(14, sl(14) + 12), (188, sl(188) + 12), (188, 100), (14, 118)]
    spans = [(24, 46), (56, 78), (124, 148), (157, 177)]
    part(img, under, base=3, bw=10, bh=6)
    for x0, x1 in spans:
        top = sl((x0 + x1) / 2) + 22
        a = arch(x0, x1, top + 18, 17, 122)
        d.polygon(a, fill=INK, outline=STONE[5])
        d.line([x0 + 2, top + 22, x0 + 2, 110], fill=PURP[1]); d.line([x0 + 3, top + 30, x0 + 3, 100], fill=PURP[2])
    for x in (16, 49, 81, 117, 150, 180):
        top = int(sl(x) + 30)
        shaft(img, x, x + 6, top, 120, STONE, 4)
        part(img, rect(x - 2, top - 4, x + 8, top + 1), base=4, bw=8, bh=5)
    part(img, [(4, sl(4)), (194, sl(194)), (198, sl(194) + 9), (6, sl(4) + 10)], base=4, bw=15, bh=5)
    part(img, [(4, sl(4)), (30, sl(30) - 7), (200, 1), (194, sl(194))], base=5, bw=18, bh=4)
    for i in range(14):                              # 상판의 보랏빛 균열
        x = 62 + i * 7; y = sl(x) - 3 + random.randint(-1, 1)
        d.line([x, y, x + 7, y - 2], fill=PURP[1], width=2); d.point((x + 3, y - 1), fill=PURP[3])
    ban = cloth(34, 66, lambda t: 1 + (1 - t) * 6, lambda t: .7 + .28 * math.sin(t * 3.1), (17, 28, 7, 36))
    img.alpha_composite(ban, (86, int(sl(102)) + 2))
    side = cloth(24, 54, lambda t: 1 + (1 - t) * 4, lambda t: .5 + .45 * t)
    img.alpha_composite(side, (172, int(sl(186)) + 3))
    img.alpha_composite(cloth(12, 46, lambda t: 1, lambda t: .8), (6, int(sl(12)) + 9))
    return save(img, 'altar_ruin')

# ───────────── 원경 촛불 제단 ─────────────
def far_altar():
    random.seed(41)
    w, h = 250, 190
    img = new(w, h); d = ImageDraw.Draw(img)
    d.polygon(arch(42, 208, 84, 72, 170), fill=FAR[0])
    for x0 in (30, 200):
        shaft(img, x0, x0 + 18, 82, 176, FAR, 3)
        part(img, rect(x0 - 5, 72, x0 + 23, 83), FAR, 3, 10, 6)
    outer, inner = arch(34, 216, 84, 82, 86), arch(48, 202, 84, 66, 86)
    m = mask(img.size, outer, holes=[inner]); bricks(img, m, FAR, 3, 8, 6); edge(img, m, FAR[5], FAR[0])
    cx = 125
    d.arc([cx - 34, 36, cx + 34, 104], 165, 375, fill=GOLD[0], width=2)      # 후광
    for i in range(9):
        a = math.pi * (1 + i / 8)
        d.line([cx + math.cos(a) * 32, 70 + math.sin(a) * 32, cx + math.cos(a) * 45, 70 + math.sin(a) * 45], fill=GOLD[0])
    for i, x in enumerate(range(cx - 24, cx + 25, 6)):                       # 첨탑
        t = 118 - (62 - abs(x - cx) * 1.6) + random.randint(-4, 4)
        d.rectangle([x - 2, t, x + 2, 122], fill=FAR[5]); d.line([x - 2, t, x - 2, 122], fill=FAR[6])
        d.polygon([(x - 2, t), (x, t - 8), (x + 2, t)], fill=FAR[6])
    part(img, rect(80, 120, 170, 154), FAR, 4, 14, 8)
    part(img, rect(58, 140, 79, 160), FAR, 3, 10, 7); part(img, rect(171, 138, 194, 160), FAR, 3, 10, 7)
    part(img, rect(40, 158, 210, 168), FAR, 4, 18, 5)
    part(img, [(46, 169), (204, 169), (190, 180), (60, 180)], FAR, 2, 14, 5)
    img.alpha_composite(cloth(22, 44, lambda t: 2 + t * 3, lambda t: .5 + .45 * t), (92, 119))
    img.alpha_composite(cloth(16, 36, lambda t: 2, lambda t: .9 - .4 * t), (138, 119))
    flames = []
    for x0, x1, y, step in ((84, 168, 120, 5), (60, 78, 140, 5), (174, 193, 138, 5), (44, 58, 158, 6), (196, 210, 158, 6), (108, 144, 108, 8)):
        for x in range(x0, x1, step):
            ch = random.randint(3, 11)
            d.line([x, y - ch, x, y - 1], fill=GOLD[2 if ch > 7 else 1])
            d.point((x, y - ch - 1), fill=H('ffd9a0')); d.point((x, y - ch - 2), fill=H('d98a55'))
            flames.append([x, y - ch - 1])
    img.save(f'{OUT}/far_altar.png')
    return flames

# ───────────── 바닥 (이음매 없는 타일) ─────────────
def floor():
    random.seed(51)
    w, h = 240, 70
    img = new(w, h); d = ImageDraw.Draw(img)
    d.rectangle([0, 0, w, h], fill=H('09060a'))
    for x0 in range(0, w, 60):                       # 아래 받침 아치
        part(img, rect(x0 + 2, 20, x0 + 18, h - 1), base=2, bw=9, bh=7)
        for s in range(3):
            d.arc([x0 + 16 + s, 24 + s, x0 + 64 - s, 70 - s], 180, 360, fill=STONE[3 - s], width=2)
        for x in range(x0 + 18, x0 + 62, 5):
            if random.random() < .5:
                d.polygon([(x, 22), (x + 4, 22), (x + 2, 27 + random.randint(0, 9))], fill=STONE[2])
    for y0, y1, base, bw in ((3, 8, 5, 11), (8, 17, 3, 20), (17, 26, 2, 15)):
        x = 0
        while x < w:
            ww = min(random.randint(bw - 4, bw + 5), w - x)
            if w - x - ww < 5: ww = w - x
            drop = random.choice([0, 0, 1, 2]) if y0 == 17 else 0
            d.rectangle([x, y0, x + ww - 1, y1 - 1 + drop], fill=STONE[base])
            d.line([x, y0, x + ww - 2, y0], fill=STONE[base + 1])
            d.line([x + ww - 1, y0, x + ww - 1, y1 - 1 + drop], fill=STONE[0])
            d.line([x, y1 - 1 + drop, x + ww - 1, y1 - 1 + drop], fill=STONE[max(base - 2, 0)])
            for _ in range(ww // 2):
                d.point((random.randint(x, x + ww - 2), random.randint(y0 + 1, y1 - 1)), fill=STONE[base - 1])
            x += ww
    for x in range(0, w):                            # 닳은 상판 모서리
        if random.random() < .7: d.point((x, 3), fill=STONE[6])
    d.line([0, 2, w, 2], fill=INK)
    d.rectangle([0, 0, w, 1], fill=(0, 0, 0, 0))
    img.save(f'{OUT}/floor.png')

def drip():
    random.seed(61)
    img = cloth(36, 64, lambda t: 1, lambda t: .25 + .65 * abs(math.sin(t * 8.3)) * (1 - abs(t - .55)))
    save(img, 'drip', line=False)

# ───────────── 캐릭터 ─────────────
def hero():
    random.seed(71)
    img = new(68, 64); d = ImageDraw.Draw(img)
    coat = [H('14101a'), H('201a26'), H('2e2634'), H('41374a')]
    skin = [H('7a5650'), H('b08678'), H('d2aa97')]
    # 망토
    d.polygon([(30, 24), (42, 24), (40, 40), (30, 55), (22, 61), (6, 61), (16, 54), (19, 40), (23, 29)], fill=RED[2], outline=INK)
    for a, b in (((28, 30), (17, 55)), ((34, 30), (27, 52)), ((38, 33), (34, 46))):
        d.line([a, b], fill=RED[1], width=2); d.line([(a[0] - 2, a[1]), (b[0] - 2, b[1])], fill=RED[4])
    # 다리(무릎 꿇음)
    d.polygon([(30, 44), (42, 46), (55, 54), (57, 61), (30, 62), (26, 54)], fill=coat[1], outline=INK)
    d.line([(36, 49), (51, 56)], fill=coat[3], width=2); d.line([(31, 59), (48, 59)], fill=coat[0], width=2)
    d.rectangle([22, 58, 32, 62], fill=coat[0], outline=INK)
    # 상체
    d.polygon([(33, 25), (44, 27), (47, 37), (43, 50), (30, 50), (29, 35)], fill=coat[2], outline=INK)
    d.line([(31, 36), (32, 47)], fill=coat[3]); d.line([(31, 45), (43, 45)], fill=coat[0], width=2)
    d.line([(38, 30), (40, 40), (50, 34)], fill=INK, width=7)
    d.line([(38, 30), (40, 40), (50, 34)], fill=coat[2], width=5); d.line([(38, 29), (41, 37), (49, 32)], fill=coat[3])
    d.polygon([(48, 36), (52, 24), (55, 23), (55, 29), (52, 36)], fill=skin[1], outline=INK)
    d.line([(51, 33), (54, 25)], fill=skin[2])
    # 목도리
    d.polygon([(31, 22), (42, 24), (47, 28), (42, 32), (32, 29)], fill=RED[3], outline=INK)
    d.line([(34, 24), (44, 28)], fill=RED[5])
    # 머리(숙임)
    d.polygon([(40, 14), (50, 15), (52, 20), (51, 25), (46, 26), (40, 22)], fill=skin[1], outline=INK)
    d.line([(47, 19), (50, 20)], fill=INK); d.point((51, 23), fill=skin[0])
    hair = [(34, 17), (36, 11), (40, 8), (43, 9), (46, 6), (48, 9), (54, 11), (52, 13), (55, 18), (50, 16), (48, 19), (44, 17), (43, 24), (39, 23), (35, 24), (36, 20), (32, 21)]
    d.polygon(hair, fill=coat[0], outline=INK)
    for a, b in (((39, 11), (45, 10)), ((37, 15), (41, 13)), ((47, 11), (51, 13))):
        d.line([a, b], fill=coat[3])
    # 등에서 피어오르는 보랏빛 기운
    for sx, sy, n in ((29, 31, 8), (26, 38, 7), (31, 27, 6), (22, 46, 5)):
        x, y = sx, sy
        for i in range(n):
            nx, ny = x - random.randint(0, 4), y + random.randint(-2, 5)
            d.line([x, y, nx, ny], fill=PURP[1 if i > n // 2 else 2], width=2 if i < 3 else 1)
            if i % 3 == 0: d.point((x, y), fill=PURP[3])
            x, y = nx, ny
    save(img, 'hero', line=False)

# ───────────── 배경 타일 ─────────────
def bg_wall():
    random.seed(81)
    W, Hh = 640, 470
    img = new(W, Hh); d = ImageDraw.Draw(img)
    d.rectangle([0, 0, W, Hh], fill=H('0c090f'))
    for row, y in enumerate(range(0, Hh, 9)):
        x = (row % 2) * 10
        while x < W + 20:
            glow = max(0, 1 - abs(y - 210) / 230)
            if random.random() < .25 + glow * .6:
                col = FAR[1] if random.random() < .8 else FAR[2]
                for dx in (0, -W):
                    d.rectangle([x + dx, y, x + dx + 18, y + 7], fill=col)
                    d.line([x + dx, y, x + dx + 18, y], fill=FAR[2])
            x += 20
    for cx, cy in ((250, 120), (560, 230), (40, 260)):
        crack(d, cx, cy, 16, H('070509'))
    img.save(f'{OUT}/bg_wall.png')

def bg_arches():
    random.seed(91)
    W, Hh = 640, 470
    big = new(W * 2, Hh); d = ImageDraw.Draw(big)
    for x0 in range(0, W * 2, 160):
        outer, inner = arch(x0, x0 + 160, 130, 112, 132), arch(x0 + 13, x0 + 147, 130, 94, 132)
        m = mask(big.size, outer, holes=[inner]); bricks(big, m, FAR, 3, 9, 6); edge(big, m, FAR[4], FAR[0])
        d.polygon(arch(x0 + 20, x0 + 140, 134, 80, 136), outline=FAR[2])
    for x0 in range(0, W * 2 + 1, 160):
        shaft(big, x0 - 11, x0 + 11, 132, Hh, FAR, 3)
        part(big, rect(x0 - 18, 122, x0 + 18, 134), FAR, 4, 10, 6)
        for _ in range(3):
            x = x0 + random.randint(-60, 60); l = random.randint(14, 38)
            d.polygon([(x, 0), (x + 9, 0), (x + 4, l)], fill=FAR[2])
    big.crop((160, 0, 160 + W, Hh)).save(f'{OUT}/bg_arches.png')

def rock(name, r, seed):
    random.seed(seed)
    img = new(r * 2 + 4, r * 2 + 4); d = ImageDraw.Draw(img); c = r + 2
    pts = [(c + math.cos(i * math.pi / 3 + .3) * r * random.uniform(.75, 1), c + math.sin(i * math.pi / 3 + .3) * r * random.uniform(.75, 1)) for i in range(6)]
    d.polygon(pts, fill=STONE[3])
    d.polygon([pts[3], pts[4], pts[5], (c, c)], fill=STONE[5])
    d.polygon([pts[0], pts[1], pts[2], (c, c)], fill=STONE[2])
    save(img, name)

bell = lambda p, s: lambda t: math.exp(-((t - p) / s) ** 2)

if __name__ == '__main__':
    shrine(); gate(); altar(); floor(); drip(); bg_wall(); bg_arches()
    FL = far_altar()
    open(D + '/flames.json', 'w').write(str(FL))
    random.seed(5)
    save(column(50, 300), 'column')
    save(column(40, 250, base=2), 'pillar_far')
    save(column(52, 340, base=2), 'pillar_tall')
    save(column(38, 150, base=2, broken=True, cap=False).rotate(17, resample=Image.NEAREST, expand=True), 'pillar_broken', line=False)
    save(column(36, 92, base=2, broken=True, cap=False), 'stump')
    save(cloth(150, 222, lambda t: 6 + math.sin(t * math.pi) * 30 - t * 4,
               lambda t: .24 + .72 * max(0, 1 - abs(t - .62) * 2.1) + .2 * (t < .1), (90, 90, 17, 130)), 'banner')
    import room2; room2.room1_piles()                  # 시체 더미는 2번 방과 같은 방식
    for i, r in enumerate((9, 6, 7, 10)): rock(f'rock{i}', r, 200 + i)
