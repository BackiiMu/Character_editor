"""세 번째 방: 비 내리는 시체 언덕 (배경 + 컷신 부품). 레퍼런스는 구도·색감 참고만 한다."""
import math, random, json
import numpy as np
from PIL import Image, ImageDraw
from draw import *
import hero2
from hero2 import Figure, V, unit, front, frame, ramp

SHIRT = ramp('0c0a0b', '141112', '1d191a', '282223', '342d2c', '423936', '514741', '61564e', '73675d')
DRAB  = ramp('090808', '100e0d', '181513', '211c19', '2b251f', '362e27', '42392f', '4f4538', '5d5243')
WINE  = ramp('0c0708', '140a0c', '1c0d10', '251014', '2f1318', '39171c', '441c21', '502227', '5c2a2e')
DEAD  = ramp('121011', '1f1b1c', '2e2828', '3f3736', '524846', '665b56', '7b6f67', '908379', 'a6988c')
ROCK  = ramp('0b090b', '131012', '1c1719', '272022', '332a2b', '413536', '504243', '605152', '736264')
MUD   = ramp('0b0809', '110d0d', '181212', '201918', '29201e', '332826', '3e312d', '4a3b35', '57463e')

def raw(fig):
    """굵게 뭉개지 않고 윤곽선만"""
    a = fig.a; g = np.zeros_like(a)
    g[1:] |= a[:-1]; g[:-1] |= a[1:]; g[:, 1:] |= a[:, :-1]; g[:, :-1] |= a[:, 1:]
    out = np.dstack([fig.rgb, a*255]).astype(np.uint8); out[g & ~a] = (9, 6, 9, 255)
    img = Image.fromarray(out)
    return img.crop(img.getbbox())

def corpse(seed):
    """누운 시신: 옷 입은 몸통, 창백한 얼굴, 늘어진 팔"""
    r = random.Random(seed); fig = Figure(120, 70, 2/3)
    s = r.choice([-1, -1, 1]); ang = r.uniform(-.3, .3)
    O = V(60, 34); u = V(math.cos(ang)*s, math.sin(ang)); v = V(-u[1], u[0])
    if v[1] < 0: v = -v
    P = lambda a, b: O + u*a + v*b
    cloth_, legs = r.choice([SHIRT, SHIRT, DRAB, WINE]), r.choice([DRAB, DRAB, WINE])
    for off in (-4, 4):
        k = P(-27, off + r.uniform(-4, 6))
        fig.add(legs, lambda c: (c.tube(P(-12, off*.6), k, 5.5, 4, 2, 4), c.tube(k, k - u*15 + v*r.uniform(-4, 7), 4, 3, 2, 3)), .15)
    def torso(c):
        c.blob([P(-15, -7), P(-4, -10), P(9, -11), P(17, -6), P(17, 6), P(8, 10), P(-5, 8), P(-15, 8)], 3, 7, 9)
        for _ in range(5):
            p = P(r.uniform(-11, 9), r.uniform(-6, 6))
            c.groove([p - v*4, p + u*r.uniform(-3, 3), p + v*5 + u*r.uniform(-5, 5)], 1.6, 1.1)
    fig.add(cloth_, torso)
    if r.random() < .55:                               # 걸쳐진 천
        fig.add(WINE, lambda c: (c.blob([P(-22, -6), P(-8, -10), P(-3, 0), P(-7, 11), P(-19, 12), P(-26, 4)], 9, 3.5, 6),
                                 c.groove([P(-20, -3), P(-12, 3), P(-14, 11)], 1.8, 1.2), c.groove([P(-10, -8), P(-7, 2), P(-9, 9)], 1.4, 1)))
    head = P(25, r.uniform(-4, 3))
    fig.add(DEAD, lambda c: c.tube(P(15, -1), head, 3.4, 3.4, 4, 3), .2)
    t = r.uniform(-.45, .45)
    Hd = lambda x, y: head + V(x*math.cos(t) - y*math.sin(t), x*math.sin(t) + y*math.cos(t))
    def face(c):
        c.blob([Hd(0, -9), Hd(6, -6.5), Hd(7, 0), Hd(4.5, 6), Hd(2.5, 9), Hd(-2.5, 9), Hd(-4.5, 6), Hd(-7, 0), Hd(-6, -6.5)], 5, 6, 6)
        for x in (-2.8, 2.8):
            c.blob([Hd(x - 2, -2), Hd(x + 2, -2), Hd(x + 2, 1.4), Hd(x - 2, 1.4)], 7, .5, 2)
            c.line([Hd(x - 1.3, -.4), Hd(x + 1.3, -.4)], 1.0, 2.6)
        c.line([Hd(0, 1.5), Hd(0, 2.8)], .9, 1.2)
        c.line([Hd(-1.6, 5.6), Hd(1.6, 5.4)], 1.0, 2.2 if r.random() < .5 else 1.1)
    fig.add(DEAD, face)
    q = r.random()
    if q < .45:                                        # 두건
        fig.add(SHIRT, lambda c: c.blob([Hd(-9, 4), Hd(-9, -6), Hd(-3, -12), Hd(4, -12), Hd(10, -6), Hd(9, 4), Hd(6, -3), Hd(2, -7.5), Hd(-3, -7.5), Hd(-6, -3)], 10, 3, 4))
    elif q < .65:
        fig.add(DRAB, lambda c: c.blob([Hd(-7, -1), Hd(-6, -9), Hd(2, -11), Hd(8, -6), Hd(7, 0), Hd(4, -6), Hd(-2, -5)], 10, 2.5, 3), cast=False)
    sh = P(12, r.uniform(2, 7)); el = sh + u*r.uniform(-9, 14) + v*r.uniform(5, 14); ha = el + u*r.uniform(-12, 14) + v*r.uniform(1, 10)
    d = unit(ha - el); n = front(d)
    fig.add(cloth_, lambda c: c.tube(sh, el, 5, 3.8, 9, 4))
    def arm(c):
        c.tube(el, ha, 3.2, 2.2, 10, 3); c.tube(ha, ha + d*3, 3, 2.6, 10.5, 2.5)
        for f, l in ((-.6, 6), (-.2, 8), (.2, 8), (.6, 6)):
            c.tube(ha + d*2, ha + d*3 + (d + n*f)*l, 1.1, .6, 10.5, 1.2)
    fig.add(DEAD, arm)
    img = raw(fig)
    if r.random() < .6:                                # 핏자국
        a = np.array(img); d2 = ImageDraw.Draw(img)
        cx, cy = img.width//2 + r.randint(-8, 8), img.height//2 + r.randint(-4, 3)
        for _ in range(26):
            x, y = cx + int(r.gauss(0, 1.8)), cy + int(r.gauss(0, 1.4))
            if 0 <= x < img.width and 0 <= y < img.height and a[y, x, 3] > 0:
                d2.point((x, y), fill=RED[r.choice([3, 4, 4, 5])])
                if r.random() < .12: d2.line([x, y, x, y + r.randint(2, 5)], fill=RED[3])
    return img

BODIES = [corpse(1000 + i) for i in range(22)]

def dim(img, k):
    a = np.array(img).astype(float); a[..., :3] *= k
    return Image.fromarray(a.astype(np.uint8))

def lerp_path(pts):
    xs, ys = zip(*pts)
    return lambda x: float(np.interp(x, xs, ys))

def hill(img, top, seed, rows, y_off, shade_=1.0, xr=(0, 836)):
    """윗선(top)을 따라 줄지어 시신을 쌓는다. 뒤(위)부터 그려 앞줄이 덮는다."""
    r = random.Random(seed); d = ImageDraw.Draw(img)
    pts = [(x, top(x) - y_off + 7 + r.randint(-3, 3)) for x in range(xr[0], xr[1] + 1, 5)]
    d.polygon([(xr[0], img.height)] + pts + [(xr[1], img.height)], fill=(25, 15, 17, 255))
    for x, y in pts:                                   # 흙덩이 능선
        for _ in range(3):
            px, py, q = x + r.randint(-4, 4), y + r.randint(-2, 7), r.randint(2, 4)
            d.ellipse([px - q, py - q*.7, px + q, py + q*.7], fill=tuple(MUD[r.randint(2, 4)]) + (255,), outline=INK)
    for row in range(rows):
        x = xr[0] - 20 + r.randint(0, 40)
        while x < xr[1] + 20:
            y = top(x) + (row + .3) / rows * max(30, 392 - top(x)) + r.uniform(-6, 6)
            s = r.choice(BODIES)
            if r.random() < .5: s = s.transpose(Image.FLIP_LEFT_RIGHT)
            s = dim(s, shade_ * (.62 + .42 * min(1, (row + 1) / rows)))
            img.paste(s, (int(x - s.width/2), int(y - y_off - s.height*.45)), s)
            x += r.randint(31, 45)

HILL_Y = 180
def hills():
    back = new(836, 250); front_ = new(836, 250)
    top = lerp_path([(0, 275), (60, 281), (130, 300), (200, 312), (330, 312), (420, 314), (480, 328), (560, 323), (700, 341), (780, 360), (836, 367)])
    hill(back, top, 11, 5, HILL_Y, .9)
    low = lerp_path([(0, 337), (150, 348), (330, 357), (470, 350), (560, 347), (640, 346), (720, 355), (836, 378)])
    hill(front_, low, 12, 3, HILL_Y)
    back.save(f'{OUT}/r3_hill_back.png'); front_.save(f'{OUT}/r3_hill_front.png')

def rock():
    """자연석 제단: 각지게 깨진 면 + 알갱이 질감 + 갈라진 금. 윗면만 평평하다."""
    r = random.Random(33); g = np.random.default_rng(33); W_, H_ = 190, 150
    pal = ramp('0e0e10', '1a1a1d', '262629', '333337', '414145', '505054', '616064', '737175', '868387', '9a9699')
    def poly_mask(pts):
        # 윤곽선을 잘게 흔들어 깨진 돌 모양으로
        out = []
        for i, a_ in enumerate(pts):
            b_ = pts[(i + 1) % len(pts)]; n = max(1, int(math.dist(a_, b_) // 7))
            for k in range(n):
                t = k/n
                out.append((a_[0] + (b_[0]-a_[0])*t + r.uniform(-2.5, 2.5), a_[1] + (b_[1]-a_[1])*t + r.uniform(-2, 2)))
        return np.array(mask((W_, H_), out), bool)
    body = poly_mask([(46, 40), (146, 36), (136, 62), (144, 92), (162, 122), (174, 149), (24, 149), (40, 118), (56, 96), (48, 64)])
    slab = poly_mask([(8, 30), (60, 20), (184, 10), (186, 26), (170, 40), (120, 44), (70, 52), (14, 50)])
    top = poly_mask([(8, 30), (28, 18), (100, 10), (188, 6), (184, 13), (110, 20), (50, 28)])
    yy, xx = np.mgrid[0:H_, 0:W_].astype(float)
    def noise(cell):
        small = g.random((H_//cell + 2, W_//cell + 2)).astype(np.float32)
        big = Image.fromarray(small).resize(((W_//cell + 2)*cell, (H_//cell + 2)*cell), Image.BICUBIC)
        return np.array(big)[:H_, :W_] - .5
    # 깨진 면(보로노이): 면마다 기울기가 달라 밝기가 다르다
    wx, wy = xx + noise(9)*9, yy + noise(9)*9
    seeds = np.array([(x + r.uniform(-9, 9), y + r.uniform(-9, 9)) for y in range(4, H_ + 12, 19) for x in range(4, W_ + 12, 23)])
    dist = np.sqrt((wx[..., None] - seeds[:, 0])**2 + ((wy[..., None] - seeds[:, 1])*1.15)**2)
    cell = dist.argmin(2)
    srt = np.partition(dist, 1, axis=2); border = srt[..., 1] - srt[..., 0] < 1.3
    tilt = g.uniform(-1, 1, (len(seeds), 2))
    facet = (-(tilt[cell, 0]*(wx - seeds[cell, 0]) + tilt[cell, 1]*(wy - seeds[cell, 1]))*.07
             - tilt[cell, 0]*.8 - tilt[cell, 1]*1.1)
    tone = 4.1 + facet + noise(14)*1.8 + noise(4)*1.5
    tone += (xx < 80)*.6 - np.clip((xx - 110)/40, 0, 1)*1.2 - np.clip((yy - 100)/50, 0, 1)*1.4
    under = np.roll(slab, 9, axis=0) & body & ~slab        # 석판 아래 그늘
    tone -= under*1.8
    tone += slab*.5
    tone = np.where(top, 6.6 + noise(5)*2 + noise(14), tone)
    a = body | slab | top
    tone -= .9
    crack_ = border & (noise(22) > -.02) & ~top
    tone[crack_] -= 2.4
    tone[np.roll(crack_, 1, axis=0) & ~crack_] += 1.1       # 금 아래 턱의 빛
    for m_ in (slab, top):                                  # 모서리 빛과 그늘
        tone[m_ & ~np.roll(m_, 1, axis=0)] += 1.8
        tone[m_ & ~np.roll(m_, -2, axis=0)] -= 1.8
    sp = g.random((H_, W_)); tone[sp < .07] -= 1.5; tone[sp > .95] += 1.3   # 알갱이
    px = np.dstack([pal[np.clip(np.rint(tone), 1, 9).astype(int)], a*255]).astype(np.uint8)
    img = Image.fromarray(px); d = ImageDraw.Draw(img)
    for x, y, n in ((70, 56, 11), (124, 42, 9), (100, 92, 8), (30, 30, 4)):   # 깊은 균열
        for _ in range(n):
            nx, ny = x + r.randint(-5, 5), y + r.randint(3, 7)
            d.line([x, y, nx, ny], fill=(10, 9, 11, 255), width=2 if _ < n//2 else 1)
            d.point((x + 2, y), fill=tuple(pal[7]) + (255,)); x, y = nx, ny
    for _ in range(16):                                     # 상판의 피
        x = r.randint(30, 165); y = int(24 - x*.08) + r.randint(-2, 3)
        d.line([x, y, x + r.randint(2, 8), y], fill=RED[r.choice([2, 3])])
    for x in (27, 52, 101, 139, 162):                       # 가장자리로 흘러내린 자국
        y = int(31 - x*.11)
        d.line([x, y, x, y + r.randint(9, 24)], fill=RED[r.choice([2, 3])])
    img = outline(img, (8, 7, 9, 255))
    img.crop((0, 0, W_, H_)).save(f'{OUT}/r3_rock.png')
    return []

def shrink(img, k=2/3):
    """가는 선이 끊기지 않게 평균 축소 후 알파를 끊는다"""
    a = np.array(img.resize((round(img.width*k), round(img.height*k)), Image.BOX))
    on = a[..., 3] > 70
    a[..., 3] = np.where(on, 255, 0)
    return Image.fromarray(a)

def sky():
    W_, H_ = 640, 470
    yy, xx = np.mgrid[0:H_//2, 0:W_//2].astype(float)
    n = np.zeros_like(xx)
    for fx, fy, a, p in ((2, 5, 1, 0), (3, 9, .7, 2), (5, 13, .5, 4), (8, 23, .3, 1), (13, 31, .2, 5)):
        n += a*np.sin(xx/(W_//2)*math.tau*fx + np.sin(yy*fy/70 + p)*2.2 + p) * np.sin(yy*fy/55 + p*1.7)
    bayer = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]])/16 - .5
    t = 2.2 + n*1.1 + np.clip((yy - 70)/90, 0, 1)*2.2 + np.tile(bayer, (H_//8 + 1, W_//8 + 1))[:H_//2, :W_//2]*.9
    pal = ramp('17151c', '1e1c24', '26232c', '2e2a34', '36313c', '3f3945', '49424e', '524a56')
    Image.fromarray(pal[np.clip(np.rint(t), 0, 7).astype(int)].astype(np.uint8)).resize((W_, H_), Image.NEAREST).save(f'{OUT}/r3_sky.png')

def branch(d, x, y, ang, length, width, col, r, depth=0):
    if length < 5 or depth > 6: return
    pts = [(x, y)]
    for i in range(3):
        ang += r.uniform(-.35, .35); x += math.cos(ang)*length/3; y += math.sin(ang)*length/3
        pts.append((x, y))
        d.line(pts[-2:], fill=col, width=max(1, int(width*(1 - i*.12))))
    for k in range(r.randint(2, 3)):
        px, py = pts[r.randint(1, 3)] if k else pts[-1]
        branch(d, px, py, ang + r.uniform(-1.1, 1.1) - .15, length*r.uniform(.55, .76), width*.56, col, r, depth + 1)

def far():
    r = random.Random(31); W_, H_ = 640, 470
    img = new(W_, H_); d = ImageDraw.Draw(img)
    for base, amp, col, ph in ((276, 17, (52, 46, 58, 255), 0), (300, 14, (43, 38, 48, 255), 2.4), (328, 11, (34, 29, 37, 255), 4.1)):
        y = lambda x: base + amp*math.sin(x/W_*math.tau*2 + ph) + amp*.4*math.sin(x/W_*math.tau*5 + ph*2)
        for x in range(0, W_, 3): d.rectangle([x, int(y(x)/2)*2, x + 2, H_], fill=col)
        if base < 310:
            for x in (90, 260, 520) if base < 290 else (170, 420):
                branch(d, x, y(x) + 3, -math.pi/2, 20, 3, tuple(max(0, c - 11) for c in col[:3]) + (255,), r)
    img.save(f'{OUT}/r3_far.png')

def tree():
    r = random.Random(47); img = new(400, 380); d = ImageDraw.Draw(img); col = (18, 13, 17, 255)
    d.polygon([(x + 40, y + 120) for x, y in [(0, 259), (10, 215), (26, 180), (34, 110), (48, 84), (62, 96), (60, 170), (76, 214), (98, 259)]], fill=col)
    for x, y, a, l, w in ((46, 120, -1.55, 70, 17), (52, 118, -.55, 100, 13), (58, 150, -.2, 86, 8), (40, 108, -2.35, 62, 9)):
        branch(d, x + 40, y + 120, a, l, w, col, r)
    for _ in range(90):
        x, y = r.randint(56, 116), r.randint(230, 370)
        if img.getpixel((x, y))[3]: d.line([x, y, x + r.randint(-2, 2), y + r.randint(5, 18)], fill=(36, 28, 33, 255))
    shrink(img.crop(img.getbbox())).save(f'{OUT}/r3_tree.png')

def cross():
    img = new(72, 150); d = ImageDraw.Draw(img); wood = (31, 22, 24, 255)
    d.line([(14, 149), (44, 4)], fill=wood, width=6); d.line([(13, 149), (43, 4)], fill=(58, 43, 42, 255))
    d.line([(18, 26), (68, 46)], fill=wood, width=6); d.line([(18, 24), (68, 44)], fill=(58, 43, 42, 255))
    img.alpha_composite(cloth(18, 74, lambda t: 1 + t*6, lambda t: .45 + .5*math.sin(t*2.6)), (38, 34))
    img.alpha_composite(cloth(10, 34, lambda t: 1, lambda t: .9 - .5*t), (20, 28))
    save(shrink(img), 'r3_cross', line=False)

def ground():
    r = random.Random(61); W_, H_ = 420, 90
    img = new(W_, H_); d = ImageDraw.Draw(img)
    top = lambda x: 12 + 4*math.sin(x/W_*math.tau*3) + 2*math.sin(x/W_*math.tau*9)
    for x in range(W_): d.line([x, int(top(x)), x, H_], fill=tuple(MUD[2]) + (255,))
    for _ in range(1500):
        x, y = r.randrange(W_), r.randint(14, H_ - 2)
        d.line([x, y, x + r.randint(1, 5), y], fill=tuple(MUD[r.choice([0, 1, 3, 3, 4])]) + (255,))
    for x in range(W_): d.point((x, int(top(x))), fill=tuple(MUD[5]) + (255,))
    for cx, cy, w in ((60, 50, 33), (170, 62, 22), (250, 70, 44), (372, 46, 20)):   # 빗물 웅덩이
        d.ellipse([cx - w, cy - 5, cx + w, cy + 5], fill=(42, 40, 50, 255), outline=INK)
        for _ in range(w//3):
            x, y = cx + r.randint(-w + 6, w - 14), cy + r.randint(-4, 4)
            d.line([x, y, x + r.randint(4, 11), y], fill=(78, 76, 90, 255))
    for _ in range(46):
        x = r.randrange(6, W_ - 6); y = r.randint(18, 84)
        for k in range(-2, 3): d.line([x + k, y, x + k*2, y - r.randint(2, 6)], fill=(72, 60, 46, 255))
    for x, h, lean in ((34, 30, 5), (130, 24, -3), (210, 27, -4), (330, 34, 4)):    # 부러진 말뚝
        y = 62
        d.line([x, y, x + lean, y - h], fill=(17, 12, 14, 255), width=5); d.line([x - 2, y, x + lean - 2, y - h], fill=(52, 39, 38, 255))
    img.save(f'{OUT}/r3_ground.png')

# ───────── 주인공 (1.5배, 맨몸 굵은 도트) ─────────
K = 4/3
#        hip      chest    head     knee1    foot1    knee2    foot2    elbow    hand
POSE = {
 'lie':   [(34,64),(47,64),(57,64),(24,66),(13,67),(26,67),(15,68),(52,67),(62,67)],
 'push':  [(32,61),(44,53),(52,49),(25,66),(13,67),(27,67),(16,68),(51,60),(53,67)],
 'crawl': [(33,54),(42,43),(49,39),(41,65),(27,66),(33,66),(18,67),(48,55),(52,66)],
 'kneel': [(35,53),(40,39),(45,29),(49,65),(32,67),(45,66),(28,67),(43,51),(50,57)],
 'pray':  [(35,53),(42,40),(48,30),(49,65),(32,67),(45,66),(28,67),(46,49),(53,42)],   # 상체를 살짝 기울인 기도
 'hit':   [(38,48),(33,34),(29,24),(50,54),(44,66),(40,60),(30,66),(46,34),(58,28),(24,42),(14,50)],
 'float': [(40,44),(35,29),(28,19),(49,54),(43,65),(37,58),(27,64),(47,23),(56,11),(23,35),(12,45)],
}
SEQ = [('lie',5),('push',5),('crawl',7),('kneel',6),('pray',0)]

def dark_hero():
    """변이한 모습: 같은 도트 몸에 검은 살갗, 가장자리에만 보랏빛"""
    old = hero2.SKIN, hero2.CLOTH, hero2.HAIR
    hero2.SKIN = ramp('05040a', '08070e', '0c0a14', '110f1b', '171423', '1e1a2d', '27213a', '322a49', '40355c')
    hero2.CLOTH = ramp('040307', '060509', '09080d', '0c0a11', '100e16', '14111b', '191521', '1f1a28', '262031')
    hero2.HAIR = ramp('030207', '050409', '07060c', '0a0810', '0e0b15', '120e1b', '171222', '1d172b', '251d36')
    try:
        img = frame([(39,45),(40,30),(42,19),(43,57),(45,67),(36,57),(33,67),(42,44),(43,56)], K)
    finally:
        hero2.SKIN, hero2.CLOTH, hero2.HAIR = old
    a = np.array(img)
    body = (a[..., 3] > 0) & ~(a[..., :3] == (9, 6, 11)).all(2)   # 윤곽선만 제외하고 전부 몸
    top_, left_ = np.zeros_like(body), np.zeros_like(body)
    top_[2:] = body[2:] & ~body[:-2]; left_[:, 2:] = body[:, 2:] & ~body[:, :-2]
    edge_ = top_ | left_
    a[edge_, :3] = (78, 62, 108)                                # 위·왼쪽에만 은은한 역광
    r = random.Random(5); ys, xs = np.nonzero(body & ~edge_)
    cx, cy = int(41*K), int(34*K)
    for _ in range(14):                                         # 가슴의 마른 핏줄
        x, y = cx + r.randrange(-4, 5, 2), cy + r.randrange(-6, 9, 2)
        if body[y, x]: a[y:y+2, x:x+2, :3] = (92, 20, 36)
    return Image.fromarray(a)

def hero_sheet():
    frames, at, n = [], {}, 0
    for i, (name, c) in enumerate(SEQ):
        at[name] = n; n += c
        if not c: frames.append(frame(POSE[name], K)); break
        a, b = POSE[name], POSE[SEQ[i + 1][0]]
        for k in range(c):
            t = k/c; t = t*t*(3 - 2*t)
            frames.append(frame([(p[0] + (q[0]-p[0])*t, p[1] + (q[1]-p[1])*t) for p, q in zip(a, b)], K))
    for name in ('hit', 'float'):
        at[name] = len(frames); frames.append(frame(POSE[name], K))
    at['dark'] = len(frames); frames.append(dark_hero())
    w, h = frames[0].size
    sheet = new(w*len(frames), h)
    for i, f in enumerate(frames): sheet.alpha_composite(f, (w*i, 0))
    sheet.save(f'{OUT}/r3_hero_sheet.png')
    pt = lambda n_, i: [POSE[n_][i][0]*K, POSE[n_][i][1]*K]
    mid = lambda n_: [(POSE[n_][0][0] + POSE[n_][1][0])/2*K, (POSE[n_][0][1] + POSE[n_][1][1])/2*K]
    # 촉수가 꿰뚫는 지점: 가슴, 배, 골반
    wounds = [pt('float', 1), mid('float'), pt('float', 0)]
    return dict(k=K, w=w, h=h, at=at, count=len(frames), wounds=wounds, pray=[pt('pray', 1), mid('pray'), pt('pray', 0)])

def cover():
    img = new(115, 40)
    for s, pos in ((BODIES[3], (0, 8)), (BODIES[8].transpose(Image.FLIP_LEFT_RIGHT), (50, 10))):
        img.alpha_composite(dim(s, .95).crop((0, 0, min(s.width, 115 - pos[0]), min(s.height, 40 - pos[1]))), pos)
    img.save(f'{OUT}/r3_cover.png')

def build():
    sky(); far(); tree(); cross(); hills(); eyes = rock(); ground(); cover()
    json.dump(dict(hero_sheet(), eyes=eyes), open(D + '/scene3.json', 'w'))

if __name__ == '__main__':
    build()
