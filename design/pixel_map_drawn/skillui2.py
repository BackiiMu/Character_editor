"""스킬창: 낡은 금장 제단화 양식 (검은 바탕, 금박 조각, 검붉은 천, 상아색 글씨)"""
import math, random, json, base64, os, re
import numpy as np
from PIL import Image, ImageDraw
from draw import D, new, emblem
from hero2 import Figure, ramp, V
import skillui

D2 = D + '/assets_ui2'
GAME = skillui.GAME
GOLD = ramp('100a07', '1f130a', '33200d', '4b3011', '664316', '845c1f', 'a47a2b', 'c39a40', 'dfbc63', 'f3e0a0')
GOLDHI = ramp('1c1108', '33200d', '503413', '704b19', '946a24', 'b68a32', 'd3aa4a', 'e9c86c', 'f8e295', 'fff6cc')
OLD = ramp('0c0807', '17100b', '231910', '302215', '3e2d1a', '4e3920', '604727', '735630', '87683b', '9d7c49')
RED = ramp('0d0305', '17050a', '24080e', '330b13', '441018', '57141d', '6c1a22', '832228', '9c2e30', 'b5423c')
WAX = ramp('2a1f18', '46362a', '63503e', '826b54', 'a0886c', 'bba386', 'd0ba9c', 'e0ceb0', 'ecdfc4', 'f7eed8')
INK = (8, 5, 5, 255)

def ink(img):
    a = np.array(img); op = a[..., 3] > 0
    g = np.zeros_like(op)
    g[1:] |= op[:-1]; g[:-1] |= op[1:]; g[:, 1:] |= op[:, :-1]; g[:, :-1] |= op[:, 1:]
    a[g & ~op] = INK
    return Image.fromarray(a)

def done(f):
    return ink(Image.fromarray(np.dstack([f.rgb, f.a*255]).astype(np.uint8)))

def path(c, pts, r, z=4, b=4):
    for a, bb in zip(pts, pts[1:]):
        if math.dist(a, bb) > .2: c.tube(V(*a), V(*bb), r, r, z, b)

def ring(cx, cy, r, a0=0, a1=math.tau, n=28):
    return [(cx + math.cos(a0 + (a1 - a0)*i/n)*r, cy + math.sin(a0 + (a1 - a0)*i/n)*r) for i in range(n + 1)]

def bead(c, x, y, r, z=8): c.blob([V(x + math.cos(i*math.pi/4)*r, y + math.sin(i*math.pi/4)*r) for i in range(8)], z, 4, r)

def spiral(x, y, r, turn, dirn, n=18):
    return [(x + math.cos(turn + dirn*i/n*math.tau*1.25)*r*(1 - .7*i/n), y + math.sin(turn + dirn*i/n*math.tau*1.25)*r*(1 - .7*i/n)) for i in range(n + 1)]

def arch_pts(x0, x1, spring, apex, n=12):
    """첨두 아치: 왼쪽 기점 → 꼭대기 → 오른쪽 기점"""
    cx = (x0 + x1)/2
    def side(a, t): return (a + (cx - a)*(1 - math.cos(t*math.pi/2))**1.0, spring + (apex - spring)*math.sin(t*math.pi/2)**.9)
    left = [side(x0, i/n) for i in range(n + 1)]
    return left + [(2*cx - x, y) for x, y in reversed(left)][1:]

def column(h=318):
    f = Figure(30, h)
    f.add(OLD, lambda c: c.tube(V(15, 24), V(15, h - 26), 8, 8, 1, 4))
    def twist(c):
        for y in range(30, h - 40, 15): path(c, [(7, y + 13), (13, y + 9), (18, y + 4), (23, y)], 4.6, 3, 6)
    f.add(GOLD, twist)
    f.add(GOLDHI, lambda c: [bead(c, 15, y, 1.5, 12) for y in range(36, h - 36, 15)])
    for y, sgn in ((14, 1), (h - 14, -1)):
        f.add(GOLD, lambda c: (c.blob([V(2, y - 11*sgn), V(28, y - 11*sgn), V(27, y - 6*sgn), V(3, y - 6*sgn)], 6, 4, 3, soft=False),
                               c.blob([V(4, y - 5*sgn), V(26, y - 5*sgn), V(22, y + 6*sgn), V(8, y + 6*sgn)], 4, 7, 6),
                               path(c, [(5, y + 9*sgn), (25, y + 9*sgn)], 2.6, 9, 4)))
        f.add(GOLDHI, lambda c: (path(c, spiral(9, y - 1*sgn, 4.5, math.pi, sgn), 1.1, 14, 3), path(c, spiral(21, y - 1*sgn, 4.5, 0, -sgn), 1.1, 14, 3)))
    return done(f)

def niche(on):
    w, h = 54, 60
    img = new(w, h); d = ImageDraw.Draw(img)
    inner = [(6, 54)] + arch_pts(6, 48, 24, 6) + [(48, 54)]
    d.polygon(inner, fill=(46, 8, 14, 255) if on else (17, 11, 10, 255))
    for x in range(8, 48, 8): d.line([x, 26, x, 53], fill=(62, 13, 20, 255) if on else (23, 15, 13, 255), width=2)
    pal = GOLDHI if on else OLD
    f = Figure(w, h)
    f.add(pal, lambda c: path(c, [(5, 54)] + arch_pts(5, 49, 23, 5) + [(49, 54)], 2.4, 3, 4))
    f.add(pal, lambda c: (path(c, [(3, 55.5), (51, 55.5)], 2.6, 8, 4), bead(c, 27, 4, 2.6), bead(c, 5, 24, 2.2), bead(c, 49, 24, 2.2)))
    img.alpha_composite(done(f))
    return img

def medal(size, thorn=False):
    c_, r = size/2, size/2 - (7 if thorn else 3)
    img = new(size, size); d = ImageDraw.Draw(img)
    d.ellipse([c_ - r, c_ - r, c_ + r, c_ + r], fill=(16, 9, 9, 255))
    d.ellipse([c_ - r + 4, c_ - r + 4, c_ + r - 4, c_ + r - 4], fill=(22, 12, 12, 255))
    f = Figure(size, size)
    if thorn:
        def thorns(c):
            for i in range(14):
                a = i/14*math.tau + .1
                c.tube(V(c_ + math.cos(a)*r, c_ + math.sin(a)*r), V(c_ + math.cos(a + .28)*(r + 6), c_ + math.sin(a + .28)*(r + 6)), 1.8, .2, 2, 3)
            path(c, ring(c_, c_, r + 1.5), 1.2, 3, 3)
        f.add(OLD, thorns)
    f.add(GOLD, lambda c: path(c, ring(c_, c_, r), 2.3, 4, 4))
    f.add(GOLDHI, lambda c: [bead(c, c_ + dx*r, c_ + dy*r, 1.7, 12) for dx, dy in ((0, -1), (0, 1), (-1, 0), (1, 0))])
    img.alpha_composite(done(f))
    return img

def retablo():
    w, h = 204, 250
    img = new(w, h); d = ImageDraw.Draw(img)
    inner = [(20, 232)] + arch_pts(20, 184, 92, 26) + [(184, 232)]
    m = Image.new('L', (w, h)); ImageDraw.Draw(m).polygon(inner, fill=255)
    yy, xx = np.mgrid[0:h, 0:w].astype(float)
    fold = np.sin(xx*.21 + np.sin(yy*.018)*1.6)*1.3 + np.sin(xx*.53)*.4
    light = 1.6 - np.hypot(xx - 102, (yy - 100)*.8)/70
    idx = np.clip(np.rint(2.2 + fold + light - np.clip((yy - 160)/30, 0, 2)), 0, 9).astype(int)
    img.paste(Image.fromarray(np.asarray(RED)[idx].astype(np.uint8)).convert('RGBA'), (0, 0), m)
    f = Figure(w, h)
    f.add(OLD, lambda c: path(c, [(13, 234)] + arch_pts(13, 191, 92, 17) + [(191, 234)], 6, 2, 5))
    f.add(GOLD, lambda c: (path(c, [(19, 233)] + arch_pts(19, 185, 93, 25) + [(185, 233)], 2.2, 7, 4),
                           path(c, [(7, 234)] + arch_pts(7, 197, 91, 10) + [(197, 234)], 2.6, 7, 4)))
    f.add(GOLDHI, lambda c: [bead(c, x, y, 1.8, 14) for x, y in arch_pts(13, 191, 92, 17, 9)[1:-1]] + [bead(c, x, y, 1.8, 14) for x in (13, 191) for y in range(104, 224, 16)])
    for x in (7, 197):                                         # 첨탑
        f.add(GOLD, lambda c: (c.tube(V(x, 92), V(x, 34), 4, .6, 6, 5), bead(c, x, 64, 5, 8), bead(c, x, 30, 2.4, 10),
                               path(c, spiral(x + (7 if x < 100 else -7), 92, 6, -1.5, 1 if x < 100 else -1), 1.4, 9, 3)))
    f.add(GOLD, lambda c: (c.blob([V(1, 232), V(203, 232), V(200, 239), V(4, 239)], 6, 4, 3, soft=False),
                           c.blob([V(6, 240), V(198, 240), V(192, 248), V(12, 248)], 3, 5, 4, soft=False),
                           [path(c, spiral(102 + s*(14 + i*24), 243.5, 3.6, 0, s), .9, 12, 3) for s in (-1, 1) for i in range(4)],
                           bead(c, 102, 243.5, 4, 14)))
    f.add(GOLDHI, lambda c: (path(c, spiral(88, 17, 9, 0, -1), 1.6, 9, 3), path(c, spiral(116, 17, 9, math.pi, 1), 1.6, 9, 3), bead(c, 102, 13, 5.5, 10)))
    img.alpha_composite(done(f))
    emblem(ImageDraw.Draw(img), 102, 13, 9, 30)
    return img

def halo():
    s = 116; c_ = s/2
    f = Figure(s, s)
    def rays(c):
        for i in range(32):
            a = i/32*math.tau; L = 56 if i % 2 == 0 else 47
            c.tube(V(c_ + math.cos(a)*33, c_ + math.sin(a)*33), V(c_ + math.cos(a)*L, c_ + math.sin(a)*L), 2.6 if i % 2 == 0 else 1.6, .2, 2, 3)
    f.add(GOLD, rays)
    f.add(GOLD, lambda c: path(c, ring(c_, c_, 36, n=44), 3, 6, 5))
    f.add(GOLDHI, lambda c: [bead(c, c_ + math.cos(i/16*math.tau)*36, c_ + math.sin(i/16*math.tau)*36, 1.4, 14) for i in range(16)])
    img = done(f)
    d = ImageDraw.Draw(img)
    d.ellipse([c_ - 32, c_ - 32, c_ + 31, c_ + 31], fill=(19, 9, 9, 255), outline=INK)
    d.ellipse([c_ - 29, c_ - 29, c_ + 28, c_ + 28], outline=(84, 52, 24, 255))
    return img

def divider(w):
    h = 17; m = w/2
    f = Figure(w, h)
    for s in (-1, 1):
        f.add(OLD, lambda c: c.tube(V(m + s*16, 8.5), V(m + s*(m - 4), 8.5), 1.5, .2, 2, 3))
        f.add(GOLD, lambda c: (path(c, spiral(m + s*13, 8.5, 6, math.pi/2 - s*math.pi/2, s), 1.3, 6, 3), path(c, [(m + s*14, 8.5), (m + s*w*.27, 8.5)], 1.1, 5, 3),
                               bead(c, m + s*w*.29, 8.5, 1.8, 8)))
    f.add(GOLDHI, lambda c: c.blob([V(m, 1), V(m + 5, 8.5), V(m, 16), V(m - 5, 8.5)], 10, 5, 4, soft=False))
    return done(f)

def candles():
    img = new(62, 62); random.seed(4)
    f = Figure(62, 62)
    for x, top, r in ((12, 26, 4.5), (25, 12, 5), (38, 32, 4), (50, 20, 4.5)):
        f.add(WAX, lambda c: (c.tube(V(x, 54), V(x, top), r, r*.9, 3, 6),
                              [c.tube(V(x + dx, top), V(x + dx*1.05, top + random.uniform(6, 18)), 1.6, 1.3, 9, 3) for dx in (-r*.6, r*.55)]))
    f.add(GOLD, lambda c: (path(c, [(3, 55), (59, 55)], 3, 12, 4), c.tube(V(14, 60), V(48, 60), 2, 2, 8, 3)))
    img.alpha_composite(done(f))
    return img

def background():
    yy, xx = np.mgrid[0:360, 0:640].astype(float)
    v = np.clip(1 - np.hypot((xx - 320)/380, (yy - 150)/240), 0, 1)
    img = Image.new('L', (640, 360), 0); d = ImageDraw.Draw(img)
    for x in range(-30, 660, 100):                    # 뒤편의 회랑
        d.polygon([(x + 12, 360)] + arch_pts(x + 12, x + 88, 120, 48) + [(x + 88, 360)], fill=1)
        d.line(arch_pts(x + 18, x + 82, 124, 60), fill=2, width=2)
        d.rectangle([x + 46, 90, x + 49, 360], fill=2)
    wall = np.array(img)
    base = np.array([[17, 11, 10], [9, 6, 7], [21, 14, 12]], float)[wall]
    base *= (.55 + v*1.15)[..., None]
    base = np.round(base/4)*4
    Image.fromarray(np.clip(base, 0, 255).astype(np.uint8)).save(f'{D2}/bg.png')
    A = Image.open(f'{D}/skillui_scene.png') if os.path.exists(f'{D}/skillui_scene.png') else None

def scene():
    """창을 닫았을 때 보이는 게임 화면"""
    skillui.D2 = D2; skillui.background()
    os.rename(f'{D2}/bg.png', f'{D2}/scene.png')
    A = lambda n: Image.open(f'{D}/assets/{n}.png').convert('RGBA')
    im = new(836, 470)
    for n in ('r3_sky', 'r3_far'):
        s = A(n)
        for x in range(0, 836, s.width): im.alpha_composite(s.crop((0, 0, min(s.width, 836 - x), 470)), (x, 0))
    t = A('r3_tree'); im.alpha_composite(t, (0, 330 - t.height))
    im.alpha_composite(A('r3_hill_back'), (0, 180)); im.alpha_composite(A('r3_rock'), (612, 232)); im.alpha_composite(A('r3_hill_front'), (0, 180))
    s = A('r3_ground')
    for x in range(0, 836, s.width): im.alpha_composite(s.crop((0, 0, min(s.width, 836 - x), s.height)), (x, 388))
    # 스킬창과 같은 색조: 밝기를 검갈색 → 검붉은색 → 청동 → 상아색에 대응시킨다
    a = np.array(im.crop((196, 100, 836, 460)).convert('RGB')).astype(float)
    lum = a @ [.3, .55, .15]
    stops = [0, 25, 55, 95, 150, 255]
    cols = [(7, 4, 4), (25, 11, 10), (60, 26, 20), (112, 66, 36), (176, 130, 74), (240, 222, 176)]
    warm = np.dstack([np.interp(lum, stops, [c[i] for c in cols]) for i in range(3)])
    Image.fromarray(np.clip(warm*.78 + a*[.3, .17, .13], 0, 255).astype(np.uint8)).save(f'{D2}/scene.png')

def build():
    scene(); background()
    column().save(f'{D2}/column.png')
    niche(0).save(f'{D2}/niche0.png'); niche(1).save(f'{D2}/niche1.png')
    medal(36).save(f'{D2}/medal.png'); medal(54, True).save(f'{D2}/medalX.png')
    retablo().save(f'{D2}/retablo.png'); halo().save(f'{D2}/halo.png')
    divider(170).save(f'{D2}/divider.png'); divider(330).save(f'{D2}/divider_w.png')
    candles().save(f'{D2}/candles.png')
    skillui.D2 = D2
    skillui.VIO = ramp('140406', '26070a', '3d0a0e', '5a0f12', '7c1716', 'a1261a', 'c23f20', 'da652a', 'ec9440', 'fac66a')
    for n in ('great', 'short', 'bow', 'hammer', 'axe', 'spear', 'sword', 'punch', 'glaive', 'rise'):
        for s in (24, 36, 48): skillui.icon(n, s)
    src = open(f'{GAME}/skill_ui_mock.html').read()
    sheets = re.search(r'const SHEETS = (\{.*?\});\n', src).group(1)
    uri = {f[:-4]: 'data:image/png;base64,' + base64.b64encode(open(f'{D2}/{f}', 'rb').read()).decode() for f in sorted(os.listdir(D2)) if f.endswith('.png')}
    logic = src[src.index('// ───────────────────────── 조작'):src.index('// ───────────────────────── 실행')]
    assert '* 480' in logic and '* 270' in logic
    logic = logic.replace('* 480', '* 640').replace('* 270', '* 360')
    head = src[src.index('// ───────────────────────── 기술'):src.index('// ───────────────────────── 아이콘')]
    html = open(f'{D}/skillui2_template.html').read()
    html = html.replace('__HEAD__', head).replace('__LOGIC__', logic).replace('__SHEETS__', sheets).replace('__ART__', json.dumps(uri))
    open(f'{GAME}/skill_ui_remake.html', 'w').write(html)

if __name__ == '__main__':
    build()
