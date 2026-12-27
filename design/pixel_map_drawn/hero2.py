"""주인공: 부위별 높이맵에 같은 조명을 적용해 재질별로 쌓는다."""
import math, random
import numpy as np, cv2
from PIL import Image
import relief
from room2 import ramp

FW, FH = 80, 72
COAT  = ramp('08070b', '0f0d13', '17141d', '201c28', '2a2534', '353041', '423c4f', '514a5e', '615a6f')
PANTS = ramp('08070a', '0e0c11', '151218', '1c1921', '25212b', '2f2a36', '3a3442', '473f4f', '554c5d')
LEATH = ramp('0a0708', '120d0e', '1b1415', '261c1d', '322526', '3f2f30', '4e3b3b', '5f4a48', '715a56')
CLOAK = ramp('0e0509', '1a0810', '280c18', '381020', '4a1529', '5d1b32', '71243c', '853048', '9a4256')
SKIN  = ramp('2a1a1d', '46292b', '633c3b', '80524d', '9b6a61', 'b48177', 'c8988b', 'd9ae9f', 'e8c4b4')
HAIR  = ramp('050409', '09070e', '0e0b14', '14101c', '1c1726', '262032', '332b41', '453b55', '5a4f6c')
CLOTH = ramp('08070a', '100c11', '191319', '231b22', '2e242b', '3a2e35', '483940', '58464c', '6a555a')
IRON  = ramp('121116', '1e1d24', '2e2c36', '42404c', '575463', '6f6b7b', '898594', 'a5a1ae', 'c2bfca')
L = np.array([-.35, -.72, .6]); L /= np.linalg.norm(L)

def shade(c, pal, down=None):
    SS = relief.SS
    h = cv2.GaussianBlur(c.h, (0, 0), SS*.4)
    gy, gx = np.gradient(h * SS * .95)
    n = np.dstack([-gx, -gy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    tone = 1.3 + np.clip(n @ L, -.2, 1) * 6.0 - c.ink * 3.5
    size = (h.shape[1]//(down or SS), h.shape[0]//(down or SS))
    small = cv2.resize(tone, size, interpolation=cv2.INTER_AREA)
    a = cv2.resize((c.h > .3).astype(np.float32), size, interpolation=cv2.INTER_AREA) > .42
    return pal[np.clip(np.rint(small), 0, len(pal)-1).astype(int)], a

class Figure:
    def __init__(s, w=FW, h=FH, k=1):
        s.w, s.h, s.k = w, h, k
        s.W, s.H = int(w*k), int(h*k)
        s.rgb = np.zeros((s.H, s.W, 3), np.float32); s.a = np.zeros((s.H, s.W), bool)
    def add(s, pal, draw, back=0.0, cast=True):
        old = relief.SS; relief.SS = int(round(6*s.k))
        try:
            c = relief.Carving(s.w, s.h); draw(c)
            col, a = shade(c, pal, 6)
        finally:
            relief.SS = old
        col = col.astype(np.float32) * (1 - back)
        if cast:                                        # 위에 얹힌 부위가 아래에 그림자를 만든다
            for dx, dy, k in ((0, 1, .55), (1, 1, .7), (1, 2, .82), (-1, 0, .72)):
                sh = np.zeros_like(a); sh[max(dy,0):, max(dx,0):s.W + min(dx,0)] = a[:s.H-dy, max(-dx,0):s.W - max(dx,0)]
                s.rgb[sh & ~a & s.a] *= k
        s.rgb[a] = col[a]; s.a |= a
    def image(s):
        """2x2 블록으로 뭉갠 굵은 도트"""
        H2, W2 = s.H//2, s.W//2
        n = s.a.reshape(H2, 2, W2, 2).sum((1, 3))
        rgb = (s.rgb * s.a[..., None]).reshape(H2, 2, W2, 2, 3).sum((1, 3)) / np.maximum(n, 1)[..., None]
        a = n >= 2
        pal = np.concatenate([SKIN, CLOTH, HAIR]).astype(float)
        rgb = pal[((rgb[:, :, None] - pal)**2).sum(3).argmin(2)]
        g = np.zeros_like(a)
        g[1:] |= a[:-1]; g[:-1] |= a[1:]; g[:, 1:] |= a[:, :-1]; g[:, :-1] |= a[:, 1:]
        out = np.dstack([rgb, a*255]).astype(np.uint8)
        out[g & ~a] = (9, 6, 11, 255)
        return Image.fromarray(out).resize((s.W, s.H), Image.NEAREST)

V = lambda *p: np.array(p, float)
def unit(v): return v / (np.linalg.norm(v) or 1)
def front(u): return V(-u[1], u[0])

def frame(J, k=1):
    hip, ch, head, k1, f1, k2, f2, el, ha = (V(*p) for p in J[:9])
    u = unit(ch - hip); v = front(u)                    # 몸통 위쪽 / 앞쪽
    hu = unit(unit(head - ch) + V(0, -.9)); hf = front(hu)
    T = lambda f, up: ch + v*f + u*up
    P = lambda f, up: hip + v*f + u*up
    Hd = lambda f, up: head + hf*f + hu*up
    fig = Figure(k=k)

    def leg(knee, foot, off, back):
        start = hip + v*off
        fig.add(SKIN, lambda c: (c.tube(start, knee, 4.2, 2.9, 2, 4), c.tube(knee, foot, 3.0, 1.9, 2.5, 3)), back)
        d = unit(foot - knee); toe = front(-d)
        if toe[0] < 0: toe = -toe
        fig.add(SKIN, lambda c: c.tube(foot, foot + toe*4.5, 2.2, 1.6, 4, 2.5), back)
        mid = start + (knee - start)*.78                # 해진 바지
        fig.add(CLOTH, lambda c: c.tube(start, mid, 4.8, 3.7, 6, 4), back)

    def arm(shoulder, elbow, hand, back):
        fig.add(SKIN, lambda c: (c.tube(shoulder, elbow, 3.4, 2.4, 5, 3.6), c.tube(elbow, hand, 2.5, 1.6, 5.5, 3),
                                 c.tube(hand, hand + unit(hand - elbow)*3, 2.0, 1.4, 9, 2.4)), back)

    leg(k2, f2, -2.2, .34)                              # 뒤쪽 팔다리
    arm(T(-2.5, -1), *((V(*J[9]), V(*J[10])) if len(J) > 9 else (el - v*3.5 + u*.5, ha - v*1.5 + u*.8)), .34)
    def torso(c):                                       # 맨 상체
        c.blob([P(-4, -1), P(4, -1), T(3.4, -9), T(6.3, -3), T(4.8, 2.5), T(0, 4.5), T(-5, 2), T(-6, -5), P(-4, 5)], 4, 6, 6)
        c.groove([T(5.5, -6), T(1, -5.5), T(-.5, -2)], 1.4, .9)
        c.groove([T(-3, -1), T(-4, -8), P(-2.5, 3)], 1.0, .9)
    fig.add(SKIN, torso)
    fig.add(CLOTH, lambda c: c.blob([P(-5, -1), P(5, -1), P(5.5, 4), P(-5, 4.5)], 5, 4, 4, soft=False))
    leg(k1, f1, 2.0, 0)
    fig.add(SKIN, lambda c: c.tube(T(1, 1), Hd(-.3, -3), 2.6, 2.6, 3, 2.5), .18)
    fig.add(SKIN, lambda c: c.blob([Hd(-4.5, 3), Hd(1, 5.5), Hd(5, 2.5), Hd(5.8, -1.5), Hd(4.8, -5), Hd(1.5, -6), Hd(-2, -4), Hd(-4.5, -1)], 5, 4.5, 4.5))
    def hair(c):
        c.blob([Hd(-6, -1), Hd(-6, 4), Hd(-2.5, 7), Hd(2, 7), Hd(6, 4), Hd(5, 1.8), Hd(1.5, 2.6), Hd(0, .5), Hd(-1.5, -2), Hd(-4, -4.5), Hd(-6, -4)], 8, 3.6, 5)
        for a_, b_, w in (((1.5, 5), (7, 1), 1.8), ((-3, 5), (-8, 3), 2), ((-4, 1), (-7, -4.5), 1.8), ((-1, 6), (-4, 9), 1.5)):
            c.tube(Hd(*a_), Hd(*b_), w, .5, 10, 1.6)
    fig.add(HAIR, hair, cast=False)
    arm(T(.5, -.5), el, ha, 0)
    return fig.image()
