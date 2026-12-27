"""두 번째 방: 시체 구덩이 납골당"""
import math, random, json
import numpy as np, cv2
from PIL import Image, ImageDraw
import relief
from draw import *

def ramp(*c): return np.array([[int(x[i:i+2], 16) for i in (0, 2, 4)] for x in c])
PALE = ramp('100c11', '1c161d', '2a2229', '392f36', '493d44', '5a4c52', '6c5c61', '7f6d70', '927f80', 'a59291')
CLOT = ramp('0e070b', '170a10', '230e17', '31121f', '411827', '521f2f', '632837', '743241', '843e4b', '944c57')
ASH = ramp('0e0b11', '17131b', '221c26', '2d2632', '39313d', '463c49', '544855', '625561', '71636d', '81727b')

def light(c, pal, seed):
    """높이맵 → 음영 → 픽셀 스프라이트"""
    SS = relief.SS
    h = cv2.GaussianBlur(c.h, (0, 0), SS*.45)
    gy, gx = np.gradient(h * SS * .9)
    n = np.dstack([-gx, -gy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    L = np.array([-.45, -.75, .48]); L /= np.linalg.norm(L)
    sh = np.zeros_like(h)
    for k in range(1, 5):
        d = k * SS; m = np.zeros_like(h); m[d:, d//2:] = h[:-d, :-d//2]
        sh = np.maximum(sh, np.clip((m - h - k) / 2.5, 0, 1))
    tone = 1.2 + (n @ L) * 7.0 - sh * 2.4 - c.ink * 4
    H_, W_ = h.shape[0]//SS, h.shape[1]//SS
    small = cv2.resize(tone, (W_, H_), interpolation=cv2.INTER_AREA)
    a = cv2.resize((h > .6).astype(np.float32), (W_, H_), interpolation=cv2.INTER_AREA) > .5
    small += np.random.default_rng(seed).choice([-.7, 0, 0, 0, 0, .5], small.shape)
    idx = np.clip(np.rint(small), 1, len(pal)-1).astype(int)
    img = Image.fromarray(np.dstack([pal[idx], a*255]).astype(np.uint8))
    return outline(img)

def corpse(seed):
    """누운 시체 한 구: 머리·몸통·두 팔·두 다리, 일부는 천에 덮임"""
    r = random.Random(seed)
    c = relief.Carving(84, 68)
    ang = r.uniform(-.65, .65) + (math.pi if r.random() < .5 else 0)
    O = np.array((42., 34.))
    V = lambda a: np.array((math.cos(a), math.sin(a)))
    u, v = V(ang), V(ang + math.pi/2)
    hip, chest = O - u*7, O + u*8
    for side in (-1, 1):                              # 다리
        a1 = ang + math.pi + side*r.uniform(.05, .8); knee = hip + v*side*2 + V(a1)*13
        foot = knee + V(a1 + r.uniform(-1.1, 1.1))*12
        c.tube(hip + v*side*2, knee, 3.8, 2.8, 2, 3.5); c.tube(knee, foot, 2.7, 1.7, 1.6, 2.6)
    c.tube(hip, chest, 5.2, 7, 3, 6)
    for k in (-2, 1, 4):                              # 갈비뼈
        p = O + u*k
        c.line([p - v*4, p + u*1.5, p + v*4], .28, .7)
    head = chest + u*10 + v*r.uniform(-3, 3)
    c.tube(chest + u*3, head, 2.4, 2.4, 4, 2)
    ha = ang + r.uniform(-.8, .8); hu, hv = V(ha), V(ha + math.pi/2)
    c.blob([head + hu*6, head + hu*3 + hv*4.5, head - hu*3 + hv*4.5, head - hu*5, head - hu*3 - hv*4.5, head + hu*3 - hv*4.5], 7, 4.5, 4.5)
    for side in (-1, 1):                              # 눈구멍
        e = head + hv*side*2 - hu*.5
        c.line([e, e + hv*.6], 1.0, 1.9)
    c.line([head + hu*2.8 - hv*1.4, head + hu*3 + hv*1.4], .9, 1.2)
    for side in (-1, 1):                              # 팔과 손
        sh_ = chest + v*side*6
        a1 = ang + side*r.uniform(.5, 2.6); el = sh_ + V(a1)*10
        a2 = a1 + r.uniform(-1.4, 1.4); wr = el + V(a2)*9
        c.tube(sh_, el, 2.8, 2.1, 5, 2.8); c.tube(el, wr, 2.1, 1.4, 5.5, 2.2)
        for f in (-.4, .4):
            c.tube(wr + V(a2)*1.5, wr + V(a2 + f)*6, .9, .55, 5.5, 1)
    kind = r.random()
    if kind < .58:                                    # 천 자락
        base = hip + u*r.uniform(-8, 4)
        pts = [base + V(i/9*math.tau)*r.uniform(7, 15) for i in range(9)]
        c.blob(pts, 6, 3, 7)
        for _ in range(4):
            p = base + v*r.uniform(-7, 7)
            c.groove([p + u*7, p + v*r.uniform(-4, 4), p - u*9], 1.5, 1.1)
    pal = CLOT if kind < .2 else (ASH if kind < .58 and r.random() < .5 else PALE)
    img = light(c, pal, seed)
    return img.crop(img.getbbox())

def rag(seed, pal):
    """시체 사이를 덮는 천 뭉치"""
    r = random.Random(seed); c = relief.Carving(64, 36)
    pts = [(32 + math.cos(i/10*math.tau)*r.uniform(17, 30), 18 + math.sin(i/10*math.tau)*r.uniform(7, 15)) for i in range(10)]
    c.blob(pts, 2, 6, 12)
    for _ in range(7):
        x, y = r.uniform(12, 50), r.uniform(8, 26)
        c.groove([(x, y - 6), (x + r.uniform(-7, 7), y + 2), (x + r.uniform(-12, 12), y + 10)], 2, 1.4)
    img = light(c, pal, seed)
    return img.crop(img.getbbox())

def reaching(seed):
    """더미 위로 뻗은 팔"""
    r = random.Random(seed); c = relief.Carving(36, 48)
    el = (18 + r.uniform(-5, 5), 32); wr = np.array((el[0] + r.uniform(-7, 7), 16.))
    c.tube((18, 47), el, 3.4, 2.6, 2, 3); c.tube(el, wr, 2.6, 1.6, 2.5, 2.6)
    d = (wr - el) / np.linalg.norm(wr - el); a = math.atan2(d[1], d[0])
    for f, l in ((-1.0, 5.5), (-.42, 9), (0, 10), (.42, 8.5), (.95, 6)):
        mid = wr + np.array((math.cos(a+f), math.sin(a+f)))*l*.65
        tip = mid + np.array((math.cos(a+f*.4+.5), math.sin(a+f*.4+.5)))*l*.5
        c.tube(wr, mid, 1.3, .9, 3, 1.5); c.tube(mid, tip, .9, .5, 3, 1)
    img = light(c, PALE, seed)
    return img.crop(img.getbbox())

def face(seed):
    """더미 사이로 드러난 얼굴과 어깨"""
    r = random.Random(seed); c = relief.Carving(34, 30); s = r.choice([-1, 1]); t = r.uniform(-.35, .35)
    def P(x, y):
        x *= s
        return (17 + x*math.cos(t) - y*math.sin(t), 13 + x*math.sin(t) + y*math.cos(t))
    c.blob([P(-13, 14), P(-9, 6), P(0, 4), P(10, 7), P(13, 15), P(0, 16)], 2, 4, 6)
    c.blob([P(0, -10), P(6, -7), P(7, 0), P(4, 6), P(0, 8), P(-4, 6), P(-7, 0), P(-6, -7)], 6, 6, 6)
    for x in (-3, 3):
        c.blob([P(x - 2, -2), P(x + 2, -2), P(x + 2, 1), P(x - 2, 1)], 8, 1, 2)
        c.line([P(x - 1.6, -.6), P(x + 1.4, -.4)], 1.0, 1.8)
    c.tube(P(0, -1), P(.4, 3), .8, 1.3, 11, 1)
    c.line([P(-2, 5.3), P(2, 5.1)], 1.0, 1.4)
    if r.random() < .6: c.blob([P(-8, 2), P(-8, -7), P(0, -13), P(8, -7), P(8, 2), P(5, -5), P(0, -8), P(-5, -5)], 11, 2.5, 3)
    img = light(c, PALE, seed)
    return img.crop(img.getbbox())

FACES = [face(800 + i) for i in range(10)]
BODIES = [corpse(500 + i) for i in range(26)]
RAGS = [rag(600 + i, CLOT if i % 3 else ASH) for i in range(9)]
ARMS = [reaching(700 + i) for i in range(8)]

def dim(img, k):
    a = np.array(img).astype(float); a[..., :3] *= k
    return Image.fromarray(a.astype(np.uint8))

def pile(w, h, profile, n, seed, shade=1.0, arms=0):
    r = random.Random(seed)
    img = new(w, h); d = ImageDraw.Draw(img)
    top = lambda x: h - max(0, min(1, profile(x / w))) * (h - 26)
    d.polygon([(0, h)] + [(x, min(h, top(x) + 8 + r.randint(-3, 3))) for x in range(0, w + 1, 5)] + [(w, h)], fill=(20, 9, 15, 255))
    spots = []
    for _ in range(n):
        x = r.uniform(0, w); y0 = top(x) + 6
        if y0 < h - 2: spots.append((x, y0 + r.random() * (h - y0)))
    spots.sort(key=lambda p: p[1])
    armx = sorted(r.uniform(w*.12, w*.88) for _ in range(arms))
    for x in armx:                                    # 팔은 더미 뒤에서 솟아남
        s = dim(r.choice(ARMS), shade)
        if r.random() < .5: s = s.transpose(Image.FLIP_LEFT_RIGHT)
        img.paste(s, (int(x - s.width/2), int(top(x) - s.height + 16)), s)
    for i, (x, y) in enumerate(spots):
        q = r.random()
        s = r.choice(RAGS) if q < .36 else (r.choice(FACES) if q < .52 else r.choice(BODIES))
        if r.random() < .5: s = s.transpose(Image.FLIP_LEFT_RIGHT)
        depth = (y - top(x)) / max(1, h - top(x))
        s = dim(s, shade * (1.05 - depth * .5))
        img.paste(s, (int(x - s.width/2), int(y - s.height*.6)), s)
    return img

def wrapped(w, h, *a, **k):
    """좌우가 이어지는 더미 타일"""
    m = 48
    big = pile(w + m*2, h, *a, **k)
    t = big.crop((m, 0, m + w, h))
    t.alpha_composite(big.crop((0, 0, m, h)), (w - m, 0))
    t.alpha_composite(big.crop((w + m, 0, w + m*2, h)), (0, 0))
    return t

def room1_piles():
    bell = lambda p, s: lambda t: math.exp(-((t - p)/s)**2)
    pile(250, 104, lambda t: max(.68*bell(.16, .24)(t), .46*bell(.52, .2)(t), .22*(1 - t))*min(1, (1 - t)*6, .12 + t*5), 68, 401, .98, 3).save(f'{OUT}/mound_left.png')
    pile(240, 74, lambda t: max(bell(.7, .2)(t), .7*bell(.25, .17)(t), .15)*min(1, t*6, (1 - t)*6), 48, 402, .95, 2).save(f'{OUT}/mound_right.png')
    front = wrapped(520, 96, lambda t: .38 + .2*math.sin(t*math.tau*3) + .12*math.sin(t*math.tau*7 + 1), 180, 403, .66, arms=7)
    stump = column(36, 90, base=2, broken=True, cap=False).rotate(-26, resample=Image.NEAREST, expand=True)
    front.alpha_composite(dim(outline(stump), .8), (396, 8))
    front.alpha_composite(pile(520, 96, lambda t: .14 + .08*math.sin(t*math.tau*5), 60, 404, .5), (0, 0))
    front.save(f'{OUT}/front.png')

# ───────── 배경 ─────────
def skull(d, x, y, k):
    d.ellipse([x, y, x + 8, y + 7], fill=FAR[k]); d.rectangle([x + 2, y + 6, x + 6, y + 9], fill=FAR[k - 1])
    d.line([x + 1, y + 1, x + 5, y], fill=FAR[k + 1])
    d.rectangle([x + 1, y + 3, x + 2, y + 5], fill=INK); d.rectangle([x + 5, y + 3, x + 6, y + 5], fill=INK)

def wall():
    random.seed(211)
    img = new(640, 470); d = ImageDraw.Draw(img)
    bricks(img, mask(img.size, rect(0, 0, 640, 470)), FAR, 2, 18, 10, .3)
    for row, y in enumerate((70, 128, 186, 244, 302)):   # 해골 납골 벽감
        for x in range(12 + (row % 2) * 40, 620, 80):
            d.polygon(arch(x, x + 56, y + 20, 18, y + 44), fill=FAR[0], outline=FAR[3])
            for j, (sx, sy) in enumerate([(x + 5 + i*12, y + 33) for i in range(4)] + [(x + 11 + i*12, y + 25) for i in range(3)] + [(x + 23, y + 17)]):
                if random.random() < .88: skull(d, sx + random.randint(-1, 1), sy, 3 if y > 100 else 2)
            d.rectangle([x - 3, y + 44, x + 59, y + 48], fill=FAR[3]); d.line([x - 3, y + 44, x + 59, y + 44], fill=FAR[4])
    img.save(f'{OUT}/r2_wall.png')

def farpile():
    p = lambda t: .42 + .22*math.sin(t*math.tau*2) + .14*math.sin(t*math.tau*5 + 2)
    big = pile(720, 190, p, 420, 221, .46, 14)
    tile_ = big.crop((40, 0, 680, 190))
    tile_.alpha_composite(big.crop((0, 0, 40, 190)), (600, 0)); tile_.alpha_composite(big.crop((680, 0, 720, 190)), (0, 0))
    tile_.save(f'{OUT}/r2_farpile.png')

def chain_v(d, x, y0, y1, col=STONE):
    y = y0; i = 0
    while y < y1:
        if i % 2: d.line([x, y - 2, x, y + 5], fill=col[4], width=2)
        else: d.ellipse([x - 3, y - 1, x + 3, y + 6], outline=col[3])
        y += 5; i += 1

def window():
    random.seed(231)
    img = new(300, 340); d = ImageDraw.Draw(img)
    cx, cy, R = 150, 96, 78
    d.ellipse([cx - R, cy - R, cx + R, cy + R], fill=H('4a2b3c'))
    for rr, col in ((64, '6a4150'), (46, '8a5c66'), (26, 'ac7f7c'), (11, 'd2a98f')):
        d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=H(col))
    for i in range(12):                                # 창살
        a = i*math.tau/12; ex, ey = cx + math.cos(a)*R, cy + math.sin(a)*R
        d.line([cx, cy, ex, ey], fill=FAR[1], width=4)
        m = a + math.tau/24
        d.ellipse([cx + math.cos(m)*50 - 14, cy + math.sin(m)*50 - 14, cx + math.cos(m)*50 + 14, cy + math.sin(m)*50 + 14], outline=FAR[1], width=3)
    d.ellipse([cx - 22, cy - 22, cx + 22, cy + 22], outline=FAR[1], width=4)
    for poly in ([(178, 44), (214, 62), (192, 82), (170, 70)], [(96, 128), (118, 140), (100, 160), (84, 146)]):
        d.polygon(poly, fill=INK)                      # 깨진 조각
    for rr, w, k in ((R + 16, 12, 4), (R + 3, 5, 3)):
        d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], outline=FAR[k], width=w)
        d.arc([cx - rr, cy - rr, cx + rr, cy + rr], 180, 300, fill=FAR[k + 2], width=2)
    for i in range(20):
        a = i*math.tau/20
        d.line([cx + math.cos(a)*(R+5), cy + math.sin(a)*(R+5), cx + math.cos(a)*(R+15), cy + math.sin(a)*(R+15)], fill=FAR[1])
    beam = new(300, 340); b = ImageDraw.Draw(beam)     # 빛줄기
    for x0, x1, x2, x3, al in ((100, 200, 290, 40, 16), (118, 178, 240, 80, 16), (136, 164, 190, 120, 18)):
        b.polygon([(x0, 130), (x1, 130), (x2, 339), (x3, 339)], fill=(190, 140, 140, al))
    beam.alpha_composite(img)
    beam.save(f'{OUT}/r2_window.png')

def cage(name, seed, length):
    random.seed(seed)
    img = new(62, length + 92); d = ImageDraw.Draw(img)
    chain_v(d, 31, 0, length)
    y = length
    body_ = dim(BODIES[seed % len(BODIES)], .85).rotate(78, resample=Image.NEAREST, expand=True)
    body_.thumbnail((36, 66), Image.NEAREST)
    img.paste(body_, (31 - body_.width//2, y + 86 - body_.height), body_)
    d.arc([8, y, 54, y + 40], 180, 360, fill=STONE[4], width=3)
    for x in (8, 17, 26, 36, 45, 53):
        top = y + 20 - int(20*math.sqrt(max(0, 1 - ((x - 31)/23)**2)))
        d.line([x, top, x, y + 84], fill=STONE[3], width=2); d.line([x, top, x, y + 84], fill=STONE[5])
    for yy in (y + 24, y + 56, y + 84):
        d.rectangle([7, yy, 55, yy + 3], fill=STONE[3]); d.line([7, yy, 55, yy], fill=STONE[5])
    d.polygon([(14, y + 88), (48, y + 88), (38, y + 91), (24, y + 91)], fill=STONE[2])
    save(img, name)

def hanged(name, seed, length, h):
    """사슬에 매달린 천에 싸인 시신"""
    c = relief.Carving(34, h)
    c.blob([(17, 2), (24, 8), (22, 17), (29, 27), (27, h*.6), (21, h - 4), (17, h - 1), (13, h - 4), (7, h*.6), (5, 27), (12, 17), (10, 8)], 2, 8, 10)
    r = random.Random(seed)
    for k in range(6):
        y = 18 + k*(h - 26)/6
        c.groove([(3, y + r.uniform(-3, 3)), (17, y + 5), (31, y + r.uniform(-5, 2))], 2, 1.3)
    body_ = light(c, ASH, seed)
    img = new(34, length + h); d = ImageDraw.Draw(img)
    chain_v(d, 17, 0, length + 6); img.alpha_composite(body_, (0, length))
    for y in (length + 17, length + int(h*.62)):
        d.line([8, y, 26, y + 3], fill=GOLD[0], width=2)
    img.save(f'{OUT}/{name}.png')

def portcullis():
    random.seed(241)
    img = new(190, 272); d = ImageDraw.Draw(img)
    part(img, rect(8, 34, 182, 271), base=3, bw=16, bh=9)
    for i in range(9):                                 # 아치 돌
        a0, a1 = math.pi + i*math.pi/9, math.pi + (i + 1)*math.pi/9 - .03
        P = lambda a, r: (95 + math.cos(a)*r, 100 + math.sin(a)*r)
        part(img, [P(a0, 66), P(a0, 90), P(a1, 90), P(a1, 66)], base=4 - i % 2, bw=30, bh=30)
    d.polygon(arch(34, 156, 108, 60, 268), fill=H('070509'))
    m = new(190, 272); md = ImageDraw.Draw(m)
    for x in range(42, 156, 16):
        md.line([x, 30, x, 246], fill=STONE[2], width=5); md.line([x - 1, 30, x - 1, 246], fill=STONE[5])
        md.polygon([(x - 3, 246), (x + 3, 246), (x, 258)], fill=STONE[4])
    for y in range(84, 244, 34):
        md.rectangle([34, y, 156, y + 5], fill=STONE[3]); md.line([34, y, 156, y], fill=STONE[5])
        for x in range(42, 156, 16): md.point((x, y + 3), fill=STONE[6])
    clip = mask(img.size, arch(34, 156, 108, 60, 268))
    img.paste(m, (0, 0), Image.fromarray((np.array(clip) * (np.array(m)[..., 3] > 0) * 255).astype(np.uint8)))
    d = ImageDraw.Draw(img)
    for x0 in (8, 156):
        shaft(img, x0 + 3, x0 + 23, 108, 252, STONE, 3)
        part(img, rect(x0 - 4, 98, x0 + 30, 110), base=4, bw=13, bh=12)
        part(img, rect(x0 - 4, 252, x0 + 30, 271), base=3, bw=13, bh=9)
    part(img, [(0, 34), (20, 14), (58, 20), (80, 4), (112, 8), (128, 18), (170, 12), (189, 34)], base=4, bw=14, bh=8)
    d.ellipse([83, 12, 107, 34], fill=STONE[5], outline=INK)    # 해골 쐐기돌
    d.rectangle([88, 30, 102, 40], fill=STONE[4], outline=INK)
    for x in (88, 97): d.ellipse([x, 20, x + 5, 26], fill=INK)
    for x in range(91, 101, 3): d.line([x, 34, x, 39], fill=INK)
    img.alpha_composite(cloth(24, 110, lambda t: 1, lambda t: .55 + .4*math.sin(t*3), (12, 30, 5, 30)), (6, 110))
    img.alpha_composite(cloth(24, 90, lambda t: 1, lambda t: .9 - .4*t, (12, 30, 5, 30)), (158, 110))
    crack(d, 20, 40, 14); crack(d, 170, 130, 12, dx=-1)
    save(img, 'r2_gate')

def sarcophagus():
    random.seed(251)
    img = new(150, 92); d = ImageDraw.Draw(img)
    d.polygon([(16, 40), (134, 40), (128, 50), (22, 50)], fill=INK)
    body_ = BODIES[3]
    img.paste(body_, (44, 16), body_)
    part(img, rect(14, 46, 136, 82), base=3, bw=20, bh=12)
    for x in range(24, 120, 28):
        d.polygon(arch(x, x + 20, 62, 9, 76), fill=STONE[1], outline=STONE[5])
        d.line([x + 10, 58, x + 10, 74], fill=GOLD[0]); d.line([x + 6, 64, x + 14, 64], fill=GOLD[0])
    part(img, rect(8, 42, 142, 49), base=5, bw=30, bh=7)
    part(img, rect(6, 80, 144, 91), base=3, bw=26, bh=11)
    part(img, [(0, 34), (62, 6), (70, 16), (10, 43)], base=4, bw=16, bh=9)   # 밀려난 뚜껑
    save(img, 'r2_sarcophagus')

def candles():
    random.seed(261)
    img = new(46, 36); d = ImageDraw.Draw(img); flames = []
    for x in (5, 11, 17, 24, 30, 37, 41):
        h = random.randint(6, 22)
        d.rectangle([x, 34 - h, x + 2, 34], fill=GOLD[2]); d.line([x, 34 - h, x, 34], fill=GOLD[3])
        d.line([x + 2, 34 - h, x + 2, 34], fill=GOLD[1])
        d.point((x + 1, 32 - h), fill=H('ffd9a0')); flames.append([x + 1, 33 - h])
    d.ellipse([1, 31, 45, 36], fill=GOLD[1])
    img.save(f'{OUT}/r2_candles.png')
    return flames

def stakes():
    img = new(70, 130); d = ImageDraw.Draw(img)
    for x, top, lean in ((14, 30, -5), (36, 4, 1), (56, 40, 7)):
        d.line([x, 129, x + lean, top], fill=STONE[2], width=4); d.line([x - 1, 129, x + lean - 1, top], fill=STONE[4])
        y = top + 16; xx = x + lean*(129 - y)/(129 - top)
        d.line([xx - 10, y, xx + 10, y], fill=STONE[3], width=3)
        d.polygon([(x + lean - 3, top), (x + lean, top - 4), (x + lean + 3, top)], fill=STONE[5])
    img.alpha_composite(cloth(16, 46, lambda t: 1, lambda t: .4 + .55*t), (30, 22))
    save(img, 'r2_stakes')

def floor2():
    random.seed(271)
    img = new(240, 70); d = ImageDraw.Draw(img)
    d.rectangle([0, 0, 240, 70], fill=H('09060a'))
    for y0, y1, base, bw in ((3, 9, 4, 26), (9, 22, 3, 30), (22, 34, 2, 20), (34, 46, 1, 24)):
        x = 0
        while x < 240:
            w = min(random.randint(bw - 6, bw + 8), 240 - x)
            if 240 - x - w < 8: w = 240 - x
            d.rectangle([x, y0, x + w - 1, y1 - 1], fill=STONE[base], outline=STONE[0])
            d.line([x + 1, y0, x + w - 2, y0], fill=STONE[base + 2])
            for _ in range(w):
                d.point((random.randint(x + 1, max(x + 1, x + w - 2)), random.randint(y0 + 1, y1 - 2)), fill=STONE[max(0, base + random.choice([-1, 1]))])
            x += w
    for x0 in (50, 170):                               # 배수 쇠창살
        d.rectangle([x0, 24, x0 + 30, 44], fill=H('060406'), outline=STONE[4])
        for x in range(x0 + 5, x0 + 30, 6): d.line([x, 24, x, 44], fill=STONE[3], width=2)
        for x in range(x0 + 2, x0 + 30, 5):
            d.line([x, 44, x, 46 + random.randint(2, 22)], fill=RED[2], width=random.choice([1, 2]))
    for x in range(0, 240, 3):
        d.polygon([(x, 46), (x + 3, 46), (x + 1, 46 + random.randint(1, 9))], fill=STONE[1])
    for x in (12, 108, 132, 215):
        for i in range(random.randint(10, 24)): d.point((x, 3 + i), fill=RED[4 if i < 6 else 3])
    d.rectangle([0, 0, 240, 1], fill=(0, 0, 0, 0)); d.line([0, 2, 240, 2], fill=INK)
    img.save(f'{OUT}/r2_floor.png')

def build():
    wall(); farpile(); window(); portcullis(); sarcophagus(); stakes(); floor2()
    flames = candles()
    cage('r2_cage_a', 281, 90); cage('r2_cage_b', 283, 40)
    hanged('r2_hanged_a', 291, 60, 84); hanged('r2_hanged_b', 292, 120, 72)
    bell = lambda p, s: lambda t: math.exp(-((t - p)/s)**2)
    pile(420, 190, lambda t: bell(.5, .24)(t)*.97 + .08*min(1, t*8, (1-t)*8), 200, 301, 1.0, 7).save(f'{OUT}/r2_mountain.png')
    pile(230, 92, lambda t: max(bell(.3, .22)(t)*.9, bell(.72, .18)(t)*.6)*min(1, t*5, (1-t)*5), 54, 302, .95, 3).save(f'{OUT}/r2_pile_a.png')
    pile(180, 66, lambda t: bell(.55, .26)(t)*.9*min(1, t*5, (1-t)*5), 30, 303, .9, 2).save(f'{OUT}/r2_pile_b.png')
    wrapped(520, 92, lambda t: .34 + .2*math.sin(t*math.pi*6) + .14*math.sin(t*math.pi*14), 180, 304, .66, arms=7).save(f'{OUT}/r2_front.png')
    return flames

if __name__ == '__main__':
    json.dump(build(), open(D + '/flames2.json', 'w'))
