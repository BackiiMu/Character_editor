"""수녀 부조: 4배 해상도 높이맵을 만들고 왼쪽 위 조명으로 음영을 계산한 뒤 픽셀로 내린다."""
import numpy as np, cv2
from PIL import Image

SS = 4
W, Ht = 100, 140                       # 벽감 크기(픽셀)
RAMP = np.array([[int(c[i:i+2], 16) for i in (0, 2, 4)] for c in
    ('17121a', '201a23', '2b242e', '372e39', '443944', '52454f', '62535c', '736269', '857277', '998488', 'ad9799')])

def S(pts, ox, oy): return np.array([((x + ox) * SS, (y + oy) * SS) for x, y in pts], np.int32)

def smooth(pts, n=8):                  # Catmull-Rom 닫힌 곡선
    out = []; L = len(pts)
    for i in range(L):
        p0, p1, p2, p3 = (np.array(pts[(i + k - 1) % L], float) for k in range(4))
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(.5 * (2*p1 + (p2-p0)*t + (2*p0-5*p1+4*p2-p3)*t*t + (3*p1-p0-3*p2+p3)*t**3))
    return out

class Carving:
    def __init__(s, w=W, ht=Ht):
        s.h = np.zeros((ht*SS, w*SS), np.float32)      # 높이
        s.ink = np.zeros_like(s.h)                      # 새김선
        s.ox = s.oy = 0
    def _mask(s, pts, soft=True):
        m = np.zeros(s.h.shape, np.uint8)
        cv2.fillPoly(m, [S(smooth(pts) if soft else pts, s.ox, s.oy)], 1)
        return m
    def blob(s, pts, base, bulge, round_=7, soft=True):
        """둥글게 부푼 덩어리. base: 바닥 높이, bulge: 가운데가 솟는 정도"""
        m = s._mask(pts, soft)
        d = cv2.distanceTransform(m, cv2.DIST_L2, 5) / (round_ * SS)
        z = base + bulge * np.sqrt(np.clip(d * (2 - np.clip(d, 0, 1)), 0, 1))
        s.h = np.where(m > 0, np.maximum(s.h, z), s.h)
        s.ink[m > 0] = 0
    def tube(s, a, b, r0, r1, base, bulge):
        a, b = np.array(a, float), np.array(b, float); u = (b - a) / np.linalg.norm(b - a); v = np.array([-u[1], u[0]])
        s.blob([a + v*r0, b + v*r1, b + u*r1*.6, b - v*r1, a - v*r0, a - u*r0*.6], base, bulge, max(r0, r1))
    def groove(s, pts, depth=1.6, width=1.4):
        """옷 주름: 파인 골 + 옆의 능선"""
        pts = S(pts, s.ox, s.oy)
        for off, dz, w in ((0, -depth, width), (int(width*SS*1.2), depth*.6, width)):
            g = np.zeros_like(s.h)
            cv2.polylines(g, [pts + (off, 0)], False, 1.0, int(w*SS), cv2.LINE_8)
            g = cv2.GaussianBlur(g, (0, 0), SS*.55)
            s.h += g * dz * (s.h > .5)
    def line(s, pts, strength=1.0, width=1.0):
        cv2.polylines(s.ink, [S(pts, s.ox, s.oy)], False, strength, max(1, int(width*SS)))

def nun(c, ox, oy, z, tilt):
    c.ox, c.oy = ox, oy
    t = tilt
    # 등 뒤로 흘러내리는 베일
    c.blob([(14, 1), (24, -1), (27, 8), (18, 18), (16, 34), (17, 52), (8, 62), (1, 58), (3, 38), (5, 20), (8, 8)], z, 4, 8)
    # 몸통 옷
    c.blob([(10, 24), (19, 20), (27, 27), (28, 44), (27, 62), (32, 114), (16, 116), (0, 114), (3, 62), (5, 38)], z+.5, 5, 11)
    for g in ([(9, 44), (8, 66), (4, 112)], [(15, 52), (15, 72), (13, 113)], [(21, 56), (21, 76), (24, 113)], [(25, 60), (27, 80), (30, 112)]):
        c.groove(g, 1.7, 1.5)
    for g in ([(7, 18), (6, 34), (4, 56)], [(12, 17), (11, 32), (12, 50)]):
        c.groove(g, 1.5, 1.3)
    # 목
    c.tube((21, 17), (20, 26), 3.2, 3.6, z+3, 2)
    # 얼굴 (숙인 옆 얼굴)
    face = [(18, 6+t), (25, 4+t), (30, 8+t), (30.5, 12+t), (33.5, 17+t), (30.5, 18.5+t), (31, 20.5+t), (30, 22+t), (30, 24.5+t), (26.5, 26+t), (21, 22+t), (17, 14+t)]
    c.blob(face, z+6, 4.2, 6)
    c.blob([(20, 14+t), (26, 15+t), (26, 21+t), (22, 21+t)], z+9, 1.6, 3)       # 광대
    c.line([(25.5, 11.5+t), (30, 12+t)], .55, .8)                                # 눈썹
    c.line([(25.5, 14+t), (27, 15+t), (29.5, 14.6+t)], .95, .9)                  # 감은 눈
    c.line([(30, 18.6+t), (31.6, 18.4+t)], .8, .8)                               # 콧방울
    c.line([(27.8, 21.6+t), (30.4, 21.4+t)], .9, .8)                             # 입
    # 이마를 덮는 베일 앞자락
    c.blob([(10, 6), (16, -1+t*.3), (25, -1+t), (31, 5+t), (31.5, 9+t), (27, 7+t), (21, 8+t), (18, 13+t), (17, 22), (19, 31), (13, 36), (9, 24), (8, 13)], z+8, 4, 5)
    c.groove([(24, 2+t), (16, 5+t), (13, 14), (13, 30)], 1.5, 1.1)
    c.line([(19, 8+t), (25, 5.5+t), (31, 8+t)], .5, .8)                          # 두건 테
    # 팔: 어깨-팔꿈치-손목, 늘어진 소매
    c.blob([(14, 45), (24, 44), (20, 58), (17, 70), (13, 60), (12, 50)], z+5.5, 3, 5)
    c.groove([(18, 50), (16, 66)], 1.4, 1.1)
    c.tube((13, 29), (16, 47), 5.2, 4.6, z+5, 4.5)
    c.tube((16, 47), (30, 37), 4.8, 2.8, z+11, 4)
    c.line([(28, 34), (31.5, 40.5)], .8, 1)                                      # 소맷부리
    # 합장한 손
    c.blob([(28.5, 37), (29, 31), (32.5, 25), (35.5, 20.5), (37.5, 21), (37, 27), (36, 33), (32.5, 39)], z+15, 3.4, 3.4)
    c.line([(36, 22), (33.5, 29), (31.5, 36)], .8, .8)                           # 두 손의 경계
    c.line([(34, 25), (32.5, 26.5)], .45, .6); c.line([(36.5, 28), (34, 32)], .45, .6)
    c.line([(30.5, 33), (33, 31)], .7, .8)                                       # 엄지

def render():
    c = Carving()
    rng = np.random.default_rng(3)
    for ox, oy, z, t in ((1, 23, 2.0, 0), (31, 36, 3.5, 1), (60, 49, 5.0, 2)):
        nun(c, ox, oy, z, t)
    h = c.h.copy()
    h = cv2.GaussianBlur(h, (0, 0), SS*.45)
    gy, gx = np.gradient(h * SS * .9)
    n = np.dstack([-gx, -gy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    L = np.array([-.6, -.62, .5]); L /= np.linalg.norm(L)
    lit = n @ L
    # 왼쪽 위에서 드리우는 그림자
    shadow = np.zeros_like(h)
    for k in range(1, 7):
        d = k * SS
        sh = np.zeros_like(h); sh[d:, d:] = h[:-d, :-d]
        shadow = np.maximum(shadow, np.clip((sh - h - k*1.1) / 2.5, 0, 1))
    tone = 3.4 + lit * 5.0 + np.clip(h, 0, 20) * .09 - shadow * 2.8
    bg = h < .6
    tone = np.where(bg, 2.3 - shadow * 1.8, tone)
    tone -= c.ink * 4.2
    small = cv2.resize(tone, (W, Ht), interpolation=cv2.INTER_AREA)
    hs = cv2.resize(h, (W, Ht), interpolation=cv2.INTER_AREA)
    # 높이가 급변하는 곳의 아래쪽에 윤곽선
    ridge = np.zeros_like(hs, bool)
    ridge[:, :-1] |= hs[:, 1:] - hs[:, :-1] > 2.6
    ridge[:-1] |= hs[1:] - hs[:-1] > 2.6
    ridge[:, 1:] |= hs[:, :-1] - hs[:, 1:] > 2.6
    small[ridge] -= 2.2
    small += rng.choice([-.75, 0, 0, 0, 0, 0, .6], small.shape)      # 돌 질감
    idx = np.clip(np.rint(small), 0, len(RAMP)-1).astype(int)
    return Image.fromarray(np.dstack([RAMP[idx], np.full((Ht, W), 255)]).astype(np.uint8), 'RGBA')
