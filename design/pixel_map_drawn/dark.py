"""검게 변한 주인공의 동작 프레임: 걷기 6, 서기, 낙하, 엎어짐, 짚기, 웅크림"""
import math, random, json
import numpy as np
from PIL import Image
from draw import OUT, D, new
import hero2
from hero2 import frame, ramp

def walk(i):
    p = i/6*math.tau; bob = -abs(math.sin(p))*1.2
    leg = lambda q: ((39 + 6*math.sin(q) + 3, 56 - max(0, math.cos(q))*3 + bob*.3), (39 + 10*math.sin(q), 67 - max(0, math.cos(q))*5))
    k1, f1 = leg(p); k2, f2 = leg(p + math.pi)
    s = math.sin(p)
    return [(39, 45+bob), (41, 30+bob), (43, 19+bob), k1, f1, k2, f2, (41-4*s, 43+bob), (43-8*s, 54+bob-abs(s)*2), (39+4*s, 43+bob), (40+8*s, 54+bob-abs(s)*2)]

POSES = [walk(i) for i in range(6)] + [
    [(39,45),(40,30),(42,19),(43,57),(45,67),(36,57),(33,67),(42,44),(43,56)],                         # 6 서기
    [(40,42),(37,28),(38,17),(50,48),(46,60),(36,54),(27,60),(47,22),(55,13),(27,22),(19,13)],         # 7 낙하
    [(34,64),(47,64),(57,64),(24,66),(13,67),(26,67),(15,68),(52,67),(62,67)],                         # 8 엎어짐
    [(32,61),(44,53),(52,49),(25,66),(13,67),(27,67),(16,68),(51,60),(53,67)],                         # 9 짚기
    [(33,54),(42,43),(49,39),(41,65),(27,66),(33,66),(18,67),(48,55),(52,66)],                         # 10 웅크림
]

def darken(J, k):
    img = frame(J, k)
    a = np.array(img)
    body = (a[..., 3] > 0) & ~(a[..., :3] == (9, 6, 11)).all(2)
    top_, left_ = np.zeros_like(body), np.zeros_like(body)
    top_[2:] = body[2:] & ~body[:-2]; left_[:, 2:] = body[:, 2:] & ~body[:, :-2]
    edge_ = top_ | left_
    a[edge_, :3] = (78, 62, 108)
    r = random.Random(5)
    cx, cy = J[1][0]*k + 1, J[1][1]*k + 5
    for _ in range(14):
        x, y = int(cx) + r.randrange(-4, 5, 2), int(cy) + r.randrange(-6, 9, 2)
        if 0 <= y < a.shape[0]-1 and 0 <= x < a.shape[1]-1 and body[y, x] and not edge_[y, x]:
            a[y:y+2, x:x+2, :3] = (92, 20, 36)
    return Image.fromarray(a)

def build():
    old = hero2.SKIN, hero2.CLOTH, hero2.HAIR
    hero2.SKIN = ramp('05040a', '08070e', '0c0a14', '110f1b', '171423', '1e1a2d', '27213a', '322a49', '40355c')
    hero2.CLOTH = ramp('040307', '060509', '09080d', '0c0a11', '100e16', '14111b', '191521', '1f1a28', '262031')
    hero2.HAIR = ramp('030207', '050409', '07060c', '0a0810', '0e0b15', '120e1b', '171222', '1d172b', '251d36')
    meta = {}
    try:
        for name, k in (('dark3', 4/3), ('dark2', 1)):
            frames = [darken(p, k) for p in POSES]
            w, h = frames[0].size
            sheet = new(w*len(frames), h)
            for i, f in enumerate(frames): sheet.alpha_composite(f, (w*i, 0))
            sheet.save(f'{OUT}/{name}_sheet.png')
            meta[name] = dict(w=w, h=h, k=k)
    finally:
        hero2.SKIN, hero2.CLOTH, hero2.HAIR = old
    json.dump(meta, open(D + '/dark.json', 'w'))

if __name__ == '__main__':
    build()
