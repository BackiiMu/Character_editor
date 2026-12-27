"""스킬창 3안: 맵 위에 얇게 얹는 화면. 해진 깃발, 검은 가시, 잿빛과 마른 피."""
import math, random, json, base64, os, re
import numpy as np
from PIL import Image, ImageDraw
from draw import D, new, cloth, outline
from hero2 import Figure, ramp, V
import skillui

D3 = D + '/assets_ui3'
GAME = skillui.GAME
IRON = ramp('050407', '0b090e', '121016', '1a171f', '242029', '302b35', '3e3844', '4f4856', '655d6b', '827988')

def scene():
    """게임 화면: 맵의 원래 색 그대로"""
    A = lambda n: Image.open(f'{D}/assets/{n}.png').convert('RGBA')
    im = new(836, 470)
    for n in ('r3_sky', 'r3_far'):
        s = A(n)
        for x in range(0, 836, s.width): im.alpha_composite(s.crop((0, 0, min(s.width, 836 - x), 470)), (x, 0))
    t = A('r3_tree'); im.alpha_composite(t, (0, 330 - t.height))
    im.alpha_composite(A('r3_hill_back'), (0, 180)); im.alpha_composite(A('r3_rock'), (612, 232)); im.alpha_composite(A('r3_hill_front'), (0, 180))
    s = A('r3_ground')
    for x in range(0, 836, s.width): im.alpha_composite(s.crop((0, 0, min(s.width, 836 - x), s.height)), (x, 388))
    im.crop((196, 100, 836, 460)).convert('RGB').save(f'{D3}/scene.png')

def banner():
    """오른쪽에 걸리는 설명 깃발: 맵의 깃발과 같은 천"""
    w, h = 178, 286
    img = new(194, 300)
    c = cloth(w, h, lambda t: 1, lambda t: .9 + .06*math.sin(t*23) + .04*math.sin(t*61), None)
    a = np.array(c).astype(float); a[..., :3] *= .62
    img.alpha_composite(outline(Image.fromarray(a.astype(np.uint8))), (8, 8))
    d = ImageDraw.Draw(img)
    for x in (16, 24, 170, 178): d.line([x, 14, x, 240 + (x % 7)*3], fill=(12, 5, 9, 255))     # 양옆 박음선
    for x in (19, 173): d.line([x, 14, x, 232], fill=(104, 46, 52, 255))
    f = Figure(194, 22)
    f.add(IRON, lambda c_: c_.tube(V(3, 10), V(191, 10), 3.4, 3.4, 3, 4))
    f.add(IRON, lambda c_: [c_.tube(V(x, 10), V(x, 10), 0.1, 0.1, 1, 1) if False else c_.blob([V(x - 4, 10), V(x, 3), V(x + 4, 10), V(x, 17)], 8, 4, 4, soft=False) for x in (6, 188)])
    f.add(IRON, lambda c_: [c_.tube(V(x, 4), V(x, 17), 3, 3, 10, 3) for x in (34, 97, 160)])
    img.alpha_composite(outline(Image.fromarray(np.dstack([f.rgb, f.a*255]).astype(np.uint8))), (0, 0))
    img.save(f'{D3}/banner.png')

def thorns(w, seed, name):
    """뒤틀린 가시 줄기 (구분선)"""
    r = random.Random(seed)
    f = Figure(w, 15)
    for phase, z in ((0, 2), (math.pi, 5)):
        def vine(c):
            pts = [V(x, 7.5 + math.sin(x*.16 + phase)*2.4*min(1, x/20, (w - x)/20)) for x in range(2, w - 1, 4)]
            for i, (p, q) in enumerate(zip(pts, pts[1:])):
                taper = min(1, (i + 1)/8, (len(pts) - i)/8)
                c.tube(p, q, .5 + taper, .5 + taper, z, 2)
                if i % 3 == 1 and taper > .5:
                    s = r.choice((-1, 1))
                    c.tube(p, p + V(r.uniform(-3, 3), s*r.uniform(4, 6.5)), 1.2, .15, z, 2)
        f.add(IRON, vine)
    outline(Image.fromarray(np.dstack([f.rgb, f.a*255]).astype(np.uint8))).save(f'{D3}/{name}.png')

def build():
    scene(); banner(); thorns(250, 3, 'thorn'); thorns(130, 9, 'thorn_s')
    skillui.D2 = D3
    for n in ('great', 'short', 'bow', 'hammer', 'axe', 'spear', 'sword', 'punch', 'glaive', 'rise'):
        for s in (22, 36, 48): skillui.icon(n, s)
    src = open(f'{GAME}/skill_ui_mock.html').read()
    sheets = re.search(r'const SHEETS = (\{.*?\});\n', src).group(1)
    uri = {f[:-4]: 'data:image/png;base64,' + base64.b64encode(open(f'{D3}/{f}', 'rb').read()).decode() for f in sorted(os.listdir(D3)) if f.endswith('.png')}
    logic = src[src.index('// ───────────────────────── 조작'):src.index('// ───────────────────────── 실행')]
    logic = logic.replace('* 480', '* 640').replace('* 270', '* 360')
    head = src[src.index('// ───────────────────────── 기술'):src.index('// ───────────────────────── 아이콘')]
    html = open(f'{D}/skillui3_template.html').read()
    html = html.replace('__HEAD__', head).replace('__LOGIC__', logic).replace('__SHEETS__', sheets).replace('__ART__', json.dumps(uri))
    open(f'{GAME}/skill_ui_remake.html', 'w').write(html)

if __name__ == '__main__':
    build()
