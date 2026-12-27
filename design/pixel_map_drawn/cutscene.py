"""컷신용 그림: 주인공 동작 프레임, 솟아오르는 제단, 주인공을 덮은 시체"""
import math, random, json
from PIL import Image, ImageDraw
from draw import *
import room2
from hero2 import frame

FW, FH = 80, 72
# 관절: hip, chest, head, (앞)knee, foot, (뒤)knee, foot, elbow, hand
KEYS = {
 'lie':   [(34,64),(47,64),(57,64),(24,66),(13,67),(26,67),(15,68),(52,67),(62,67)],
 'push':  [(32,61),(44,53),(52,49),(25,66),(13,67),(27,67),(16,68),(51,60),(53,67)],
 'crawl': [(33,54),(42,43),(49,39),(41,65),(27,66),(33,66),(18,67),(48,55),(52,66)],
 'rise':  [(36,48),(39,33),(43,25),(48,53),(46,67),(33,65),(21,67),(42,44),(47,53)],
 'stand': [(39,44),(40,28),(42,17),(43,56),(44,67),(36,56),(34,67),(40,40),(42,51)],
 'sway':  [(39,45),(43,30),(48,21),(43,56),(44,67),(36,56),(34,67),(45,42),(47,53)],
 'kneel': [(35,53),(38,38),(41,28),(49,65),(32,67),(45,66),(28,67),(40,49),(46,52)],
 'pray':  [(34,54),(38,39),(44,31),(49,65),(32,67),(45,66),(28,67),(42,50),(49,41)],
}
# (자세, 다음 자세까지 만들 프레임 수)
SEQ = [('lie',5),('push',5),('crawl',6),('rise',6),('stand',4),('sway',4),('stand',7),('kneel',6),('pray',0)]

def hero_sheet():
    frames = []
    for i, (name, n) in enumerate(SEQ):
        if n == 0: frames.append(frame(KEYS[name])); break
        a, b = KEYS[name], KEYS[SEQ[i+1][0]]
        for k in range(n):
            t = k / n; t = t*t*(3 - 2*t)
            frames.append(frame([(p[0] + (q[0]-p[0])*t, p[1] + (q[1]-p[1])*t) for p, q in zip(a, b)]))
    sheet = new(FW*len(frames), FH)
    for i, f in enumerate(frames): sheet.alpha_composite(f, (FW*i, 0))
    sheet.save(f'{OUT}/r2_hero_sheet.png')
    starts, n = {}, 0
    for i, (name, c) in enumerate(SEQ):
        starts.setdefault(name if name not in starts else name + '2', n); n += c
    return dict(w=FW, h=FH, count=len(frames), at=starts)

def altar():
    random.seed(901)
    W_, H_ = 210, 196
    img = new(W_, H_); d = ImageDraw.Draw(img); cx = 105; flames = []
    # 뒤쪽 첨두 아치 판
    part(img, arch(48, 162, 82, 66, 146), base=3, bw=12, bh=7)
    d.polygon(arch(58, 152, 86, 54, 140), fill=STONE[1], outline=STONE[5])
    emblem(d, cx, 72, 17, 92)
    d.polygon([(cx-5, 18), (cx, 0), (cx+5, 18)], fill=STONE[5], outline=INK)
    for x in (32, 164):                                               # 양옆 첨탑 기둥
        shaft(img, x, x + 14, 66, 150, STONE, 3)
        part(img, rect(x - 4, 58, x + 18, 68), base=4, bw=9, bh=10)
        d.polygon([(x - 2, 58), (x + 7, 30), (x + 16, 58)], fill=STONE[3], outline=STONE[5])
    part(img, rect(20, 124, 190, 134), base=5, bw=26, bh=10)          # 상판
    part(img, rect(28, 135, 182, 172), base=3, bw=17, bh=9)
    for x in range(36, 170, 28):
        d.polygon(arch(x, x + 20, 150, 12, 170), fill=INK, outline=STONE[5])
        d.line([x + 3, 154, x + 3, 168], fill=PURP[1]); d.line([x + 4, 158, x + 4, 166], fill=PURP[2])
    part(img, rect(16, 172, 194, 181), base=4, bw=22, bh=9)
    part(img, rect(4, 182, 206, 195), base=3, bw=26, bh=7)
    img.alpha_composite(cloth(46, 52, lambda t: 1, lambda t: .62 + .35*math.sin(t*math.pi), (23, 20, 7, 30)), (cx - 24, 124))
    for x in (24, 32, 46, 56, 66, 142, 152, 164, 176, 184):
        h = random.randint(6, 17)
        d.rectangle([x, 123 - h, x + 2, 123], fill=GOLD[2], outline=None); d.line([x, 123 - h, x, 123], fill=GOLD[3])
        flames.append([x + 1, 121 - h])
    img = outline(img); img.save(f'{OUT}/r2_altar.png')
    random.shuffle(flames)
    return flames

def cover():
    """처음에 주인공을 덮고 있는 시체와 천"""
    img = new(96, 36)
    for spr, pos in ((room2.RAGS[1], (4, 12)), (room2.BODIES[5], (18, 4)), (room2.RAGS[4], (44, 14)), (room2.FACES[2], (66, 12))):
        img.alpha_composite(room2.dim(spr, .9).crop((0, 0, min(spr.width, 96 - pos[0]), min(spr.height, 36 - pos[1]))), pos)
    img.save(f'{OUT}/r2_cover.png')

def build():
    meta = dict(hero=hero_sheet(), flames=altar()); cover()
    json.dump(meta, open(D + '/cutscene.json', 'w'))

if __name__ == '__main__':
    build()
