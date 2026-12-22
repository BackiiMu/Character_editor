// Four hand-coded, deterministic 1280 × 192 pixel maps. No image assets.
(() => {
  const W = 1280, H = 192;
  const MAPS = [
    { name: '무너진 성당', slug: 'fallen-cathedral', note: '부서진 아치와 제단 사이로 이어지는 돌길', gaps: [[296, 332], [616, 652], [952, 990]], floorY: [151, 147, 151, 146], platforms: [[266, 123, 54], [580, 116, 82], [913, 119, 80], [1053, 109, 56]] },
    { name: '잿빛 묘역', slug: 'ashen-graveyard', note: '묘비와 뒤틀린 나무를 지나 폐묘당으로', gaps: [[245, 282], [548, 587], [985, 1026]], floorY: [151, 155, 148, 151], platforms: [[227, 120, 62], [526, 116, 67], [969, 116, 68], [1115, 107, 70]] },
    { name: '저주받은 광산', slug: 'cursed-mine', note: '매달린 갱도와 수정 균열 아래의 길', gaps: [[308, 357], [713, 763], [1105, 1143]], floorY: [151, 144, 157, 148], platforms: [[282, 116, 79], [676, 109, 88], [1081, 112, 75], [922, 121, 62]] },
    { name: '핏빛 성채', slug: 'blood-fortress', note: '용암 균열과 붉은 깃발을 건너 성문까지', gaps: [[350, 389], [638, 685], [895, 940]], floorY: [151, 146, 151, 150], platforms: [[327, 120, 69], [606, 114, 84], [861, 116, 84], [1090, 104, 66]] },
  ];
  const P = [
    { sky: 0x11121e, haze: 0x24263a, far: 0x303247, mid: 0x3c4052, dark: 0x181923, stone: 0x4e4d59, face: 0x686572, edge: 0x9a9092, accent: 0x713e50, glow: 0xb48c8a },
    { sky: 0x121720, haze: 0x293440, far: 0x34454a, mid: 0x3d4b4b, dark: 0x192124, stone: 0x4c5351, face: 0x69716b, edge: 0x92968a, accent: 0x596d64, glow: 0xbac0a9 },
    { sky: 0x0e171c, haze: 0x1b2b31, far: 0x29393b, mid: 0x344346, dark: 0x101b20, stone: 0x3c4948, face: 0x566460, edge: 0x85968b, accent: 0x38766d, glow: 0x81b6a1 },
    { sky: 0x191118, haze: 0x39212a, far: 0x4a2a32, mid: 0x48343a, dark: 0x20181d, stone: 0x544046, face: 0x76555b, edge: 0x9c7779, accent: 0x8f3b3d, glow: 0xd28768 },
  ];
  const hash = (x, y, s = 0) => {
    let n = Math.imul((x | 0) + 1637, 374761393) ^ Math.imul((y | 0) + s + 941, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return (n ^ (n >>> 16)) >>> 0;
  };
  const mix = (a, b, t) => {
    const q = 1 - t;
    return ((q * (a >> 16) + t * (b >> 16)) << 16) |
      ((q * ((a >> 8) & 255) + t * ((b >> 8) & 255)) << 8) |
      (q * (a & 255) + t * (b & 255));
  };
  class Raster {
    constructor() { this.w = W; this.h = H; this.p = new Uint32Array(W * H); }
    px(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < H) this.p[y * W + x] = c; }
    rect(x, y, w, h, c) {
      const x0 = Math.max(0, Math.round(x)), x1 = Math.min(W, Math.round(x + w));
      const y0 = Math.max(0, Math.round(y)), y1 = Math.min(H, Math.round(y + h));
      for (let yy = y0; yy < y1; yy++) this.p.fill(c, yy * W + x0, yy * W + x1);
    }
    line(x, y, X, Y, c) {
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(X - x), Math.abs(Y - y))));
      for (let i = 0; i <= n; i++) this.px(x + (X - x) * i / n, y + (Y - y) * i / n, c);
    }
    poly(points, c) {
      const ys = points.filter((_, i) => i % 2), lo = Math.max(0, Math.floor(Math.min(...ys))), hi = Math.min(H - 1, Math.ceil(Math.max(...ys)));
      for (let y = lo; y <= hi; y++) {
        const xs = [];
        for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
          if ((points[i + 1] > y + .5) !== (points[j + 1] > y + .5))
            xs.push(points[i] + (points[j] - points[i]) * (y + .5 - points[i + 1]) / (points[j + 1] - points[i + 1]));
        }
        xs.sort((a, b) => a - b);
        for (let i = 0; i < xs.length; i += 2) this.rect(xs[i], y, xs[i + 1] - xs[i], 1, c);
      }
    }
    disc(x, y, rx, ry, c) {
      for (let yy = -ry; yy <= ry; yy++) {
        const half = rx * Math.sqrt(Math.max(0, 1 - yy * yy / (ry * ry)));
        this.rect(x - half, y + yy, half * 2 + 1, 1, c);
      }
    }
  }
  function sky(r, p, seed) {
    for (let y = 0; y < H; y++) {
      const t = Math.min(.84, Math.max(0, y / 160));
      r.rect(0, y, W, 1, mix(p.sky, p.haze, t));
    }
    for (let i = 0; i < 170; i++) {
      const x = hash(i, seed) % W, y = hash(i, seed + 7) % 108;
      if (hash(i, seed + 20) % 7 === 0) r.px(x, y, mix(p.haze, p.edge, .25));
    }
  }
  function mountains(r, p, seed, base, color, scale = 1) {
    let x = -24, y = base;
    while (x < W + 30) {
      const nx = x + 26 + hash(x, seed) % 42;
      const ny = base - (hash(x, seed + 12) % 24) * scale;
      r.poly([x, H, x, y, nx, ny, nx, H], color);
      x = nx; y = ny;
    }
  }
  function stoneTexture(r, p, x, y, w, h, seed) {
    for (let yy = y + 9, row = 0; yy < y + h; yy += 11, row++) {
      r.line(x, yy, x + w - 1, yy, p.dark);
      for (let xx = x + (row % 2 ? 11 : 0); xx < x + w; xx += 22) {
        r.line(xx, yy - 10, xx, yy - 1, p.dark);
        if (hash(xx, yy, seed) % 4 === 0) r.rect(xx + 3, yy - 7, 5, 1, p.edge);
      }
    }
  }
  function floor(r, p, seed, map, lava = false) {
    const cuts = [0, ...map.gaps.flat(), W];
    for (let i = 0; i < cuts.length - 1; i += 2) {
      const x = cuts[i], w = cuts[i + 1] - x, top = map.floorY[i / 2];
      r.rect(x, top + 3, w, H - top, p.dark);
      r.rect(x, top + 2, w, 4, p.stone);
      r.rect(x, top, w, 2, p.edge);
      r.rect(x, top + 6, w, 2, p.face);
      stoneTexture(r, p, x, top + 8, w, H - top - 8, seed);
      for (let xx = x + 13; xx < x + w; xx += 43) {
        if (hash(xx, seed) % 3 === 0) r.line(xx, top + 1, xx + 3, top - 3, p.edge);
      }
    }
    for (const [a, b] of map.gaps) {
      r.rect(a, 166, b - a, 26, lava ? p.accent : p.sky);
      if (lava) {
        r.rect(a + 2, 179, b - a - 4, 3, p.glow);
        for (let x = a + 5; x < b - 3; x += 7) r.px(x, 177 - hash(x, seed) % 4, p.glow);
      } else {
        for (let x = a + 5; x < b - 4; x += 8) r.line(x, 165, x + 2, 177, p.mid);
      }
      r.rect(a - 2, 149, 3, 14, p.edge); r.rect(b - 1, 149, 3, 14, p.edge);
    }
  }
  function platform(r, p, x, y, w, seed) {
    r.rect(x + 3, y + 5, w - 6, 6, p.dark);
    r.rect(x, y + 2, w, 5, p.stone);
    r.rect(x, y, w, 2, p.edge);
    for (let xx = x + 9; xx < x + w - 2; xx += 15) {
      r.line(xx, y + 3, xx, y + 7, p.dark);
      if (hash(xx, y, seed) % 3 === 0) r.rect(xx - 2, y - 2, 5, 1, p.face);
    }
    r.poly([x + 9, y + 7, x + 15, y + 7, x + 12, y + 14], p.face);
    r.poly([x + w - 16, y + 7, x + w - 10, y + 7, x + w - 13, y + 14], p.face);
  }
  function arch(r, p, x, base, w, h, broken = false) {
    const top = base - h, mid = x + w / 2;
    r.poly([x, base, x, top + 16, mid, top, x + w, top + 16, x + w, base], p.stone);
    r.poly([x + 8, base, x + 8, top + 23, mid, top + 10, x + w - 8, top + 23, x + w - 8, base], p.dark);
    r.line(x + 3, top + 17, mid, top + 3, p.face); r.line(mid, top + 3, x + w - 3, top + 17, p.face);
    r.rect(x + 1, base - 5, 7, 5, p.face); r.rect(x + w - 8, base - 5, 7, 5, p.face);
    if (broken) {
      r.poly([x + w - 23, top + 10, x + w + 3, top + 10, x + w + 3, top + 27, x + w - 14, top + 19], p.haze);
      r.rect(x + w - 14, top + 18, 5, 3, p.edge);
    }
  }
  function window(r, p, x, y, w, h, lit = false) {
    const mid = x + w / 2;
    r.poly([x, y + h, x, y + 9, mid, y, x + w, y + 9, x + w, y + h], p.face);
    r.poly([x + 3, y + h - 3, x + 3, y + 11, mid, y + 5, x + w - 3, y + 11, x + w - 3, y + h - 3], lit ? p.accent : p.dark);
    r.line(mid, y + 5, mid, y + h - 3, p.stone); r.line(x + 3, y + h / 2, x + w - 3, y + h / 2, p.stone);
    if (lit) { r.rect(mid - 1, y + 15, 2, 3, p.glow); r.rect(x + 6, y + h - 10, 3, 2, p.glow); }
  }
  function torch(r, p, x, y) {
    r.rect(x - 1, y + 4, 3, 9, p.dark); r.rect(x - 3, y + 3, 7, 2, p.edge);
    r.poly([x, y - 8, x - 3, y, x, y + 4, x + 3, y], p.glow);
    r.rect(x, y - 3, 2, 5, p.accent);
  }
  function gate(r, p, x, y, w = 37, h = 56) {
    r.poly([x, y, x, y - h + 12, x + w / 2, y - h, x + w, y - h + 12, x + w, y], p.face);
    r.poly([x + 5, y, x + 5, y - h + 15, x + w / 2, y - h + 7, x + w - 5, y - h + 15, x + w - 5, y], p.dark);
    for (let i = 8; i < w - 4; i += 6) r.line(x + i, y - h + 18, x + i, y, p.stone);
    r.rect(x + 5, y - 8, w - 10, 2, p.edge);
    r.rect(x + w / 2 - 1, y - h + 12, 3, 4, p.glow);
  }
  function cathedral(r, p) {
    sky(r, p, 11); r.disc(230, 39, 21, 21, mix(p.edge, p.haze, .4));
    mountains(r, p, 12, 131, p.far, 1.2);
    for (let x = -20; x < W; x += 155) {
      r.rect(x + 7, 62, 118, 94, p.mid);
      r.poly([x + 1, 69, x + 66, 32, x + 133, 69], p.mid);
      window(r, p, x + 49, 70, 28, 60, x % 3 === 0);
      r.rect(x + 3, 61, 7, 95, p.far); r.rect(x + 119, 61, 8, 95, p.far);
      r.rect(x + 50, 131, 29, 3, p.far);
    }
    for (const x of [112, 414, 760, 1080]) {
      arch(r, p, x, 151, 72, 101, x === 414 || x === 1080);
      r.rect(x - 4, 48, 6, 103, p.face); r.rect(x + 71, 48, 6, 103, p.face);
      for (let y = 56; y < 149; y += 19) { r.rect(x - 6, y, 10, 3, p.edge); r.rect(x + 70, y, 10, 3, p.edge); }
    }
    r.disc(533, 59, 31, 31, p.stone); r.disc(533, 59, 26, 26, p.dark);
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      r.line(533, 59, 533 + Math.cos(a) * 26, 59 + Math.sin(a) * 26, p.accent);
    }
    r.disc(533, 59, 5, 5, p.glow);
    for (const x of [68, 344, 570, 835, 1014, 1182]) {
      r.line(x, 17, x, 57, p.edge); r.rect(x - 8, 54, 16, 3, p.face);
      r.line(x - 8, 57, x - 13, 66, p.edge); r.line(x + 8, 57, x + 13, 66, p.edge);
      torch(r, p, x - 13, 65); torch(r, p, x + 13, 65);
    }
    floor(r, p, 26, MAPS[0]);
    for (const [x, y, w] of MAPS[0].platforms) platform(r, p, x, y, w, 22);
    for (const x of [43, 234, 459, 702, 881, 1098]) {
      r.rect(x, 139, 24, 10, p.stone); r.rect(x - 2, 137, 28, 3, p.edge);
      r.line(x + 5, 139, x + 12, 147, p.dark);
    }
    gate(r, p, 1220, 150, 43, 67); torch(r, p, 1212, 126);
  }
  function tree(r, p, x, y, s) {
    r.poly([x - 4 * s, y, x - 2 * s, y - 29 * s, x + 2 * s, y - 45 * s, x + 7 * s, y - 42 * s, x + 2 * s, y], p.dark);
    r.line(x, y - 42 * s, x - 17 * s, y - 59 * s, p.dark);
    r.line(x - 17 * s, y - 59 * s, x - 22 * s, y - 76 * s, p.dark);
    r.line(x - 14 * s, y - 56 * s, x - 29 * s, y - 57 * s, p.dark);
    r.line(x + 2 * s, y - 45 * s, x + 23 * s, y - 68 * s, p.dark);
    r.line(x + 23 * s, y - 68 * s, x + 28 * s, y - 79 * s, p.dark);
    r.line(x + 17 * s, y - 62 * s, x + 35 * s, y - 58 * s, p.dark);
    r.line(x - 3 * s, y - 22 * s, x - 21 * s, y - 30 * s, p.mid);
    for (let i = 0; i < 13; i++) {
      const xx = x + (hash(x, i) % 60 - 30) * s, yy = y - (hash(i, x) % 39 + 46) * s;
      if (hash(i, x + 4) % 2 === 0) r.rect(xx, yy, 4 * s, 2 * s, p.mid);
    }
  }
  function tomb(r, p, x, y, w = 10, h = 16) {
    r.rect(x - w / 2, y - h + 5, w, h - 5, p.stone);
    r.disc(x, y - h + 5, w / 2, 5, p.face);
    r.rect(x - w / 2 - 2, y - 2, w + 4, 2, p.edge);
    r.line(x, y - h + 7, x, y - h + 12, p.dark);
    r.line(x - 3, y - h + 10, x + 3, y - h + 10, p.dark);
  }
  function graveyard(r, p) {
    sky(r, p, 38); r.disc(937, 35, 24, 24, p.glow); r.disc(945, 31, 23, 23, p.haze);
    mountains(r, p, 42, 112, p.far, 1.8);
    for (let x = 10; x < W; x += 84) {
      const h = 22 + hash(x, 71) % 38;
      r.rect(x + 9, 116 - h, 17, h + 28, p.mid);
      r.poly([x + 5, 116 - h, x + 17, 100 - h, x + 29, 116 - h], p.mid);
      r.rect(x + 15, 115 - h, 4, 14, p.dark);
    }
    for (const x of [70, 245, 450, 714, 900, 1075]) tree(r, p, x, 151, x % 2 ? .8 : 1.05);
    for (let x = 24; x < W - 30; x += 29) {
      if (MAPS[1].gaps.some(([a, b]) => x > a - 8 && x < b + 8)) continue;
      const y = 148 - (hash(x, 80) % 7);
      tomb(r, p, x, y, 8 + hash(x, 3) % 5, 12 + hash(x, 17) % 14);
    }
    for (let x = 0; x < W; x += 11) {
      const y = 129 + hash(x, 55) % 19;
      if (hash(x, 32) % 5 === 0) r.rect(x, y, 27, 1, mix(p.haze, p.glow, .25));
    }
    floor(r, p, 86, MAPS[1]);
    for (const [x, y, w] of MAPS[1].platforms) platform(r, p, x, y, w, 88);
    for (const x of [175, 520, 817, 1025]) {
      r.rect(x - 14, 142, 28, 8, p.face); r.rect(x - 16, 139, 32, 3, p.edge);
      r.poly([x - 16, 139, x, 123, x + 16, 139], p.stone);
      r.rect(x - 3, 136, 6, 10, p.dark);
    }
    gate(r, p, 1215, 151, 41, 61);
  }
  function crystal(r, p, x, y, s = 1) {
    r.poly([x - 5 * s, y, x - 3 * s, y - 13 * s, x, y - 21 * s, x + 4 * s, y - 10 * s, x + 5 * s, y], p.accent);
    r.poly([x, y - 21 * s, x + 4 * s, y - 10 * s, x + 5 * s, y, x + 1 * s, y - 2 * s], p.glow);
    r.line(x, y - 20 * s, x, y - 4 * s, p.edge);
    r.poly([x - 10 * s, y, x - 8 * s, y - 8 * s, x - 5 * s, y - 11 * s, x - 3 * s, y], p.face);
  }
  function mine(r, p) {
    sky(r, p, 120); mountains(r, p, 121, 127, p.far, 1.6);
    for (let x = 0; x < W; x += 18) {
      const len = 8 + hash(x, 124) % 27;
      r.poly([x - 7, 0, x + 9, 0, x + 2, len], p.dark);
      if (hash(x, 62) % 4 === 0) r.line(x + 2, len, x + 2, len + 5, p.face);
    }
    for (let x = 20; x < W; x += 150) {
      r.rect(x, 36, 8, 115, p.stone); r.rect(x + 101, 36, 8, 115, p.stone);
      r.rect(x - 4, 35, 116, 8, p.face); r.rect(x - 5, 42, 118, 2, p.edge);
      r.line(x + 5, 45, x + 105, 105, p.dark); r.line(x + 106, 45, x + 4, 105, p.dark);
      for (let y = 47; y < 143; y += 24) { r.rect(x + 2, y, 4, 2, p.edge); r.rect(x + 103, y, 4, 2, p.edge); }
    }
    for (const x of [126, 374, 567, 814, 1033, 1180]) {
      r.line(x, 4, x, 87, p.edge); r.rect(x - 6, 87, 13, 4, p.stone);
      r.rect(x - 3, 91, 7, 7, p.glow); r.rect(x - 2, 92, 5, 5, p.accent);
    }
    for (const x of [76, 233, 427, 741, 878, 1121]) crystal(r, p, x, 151, .8 + (x % 3) * .12);
    for (const x of [352, 686, 973]) crystal(r, p, x, 117, .8);
    floor(r, p, 155, MAPS[2]);
    for (const [x, y, w] of MAPS[2].platforms) platform(r, p, x, y, w, 151);
    for (const x of [186, 493, 823, 1074]) {
      r.rect(x, 138, 22, 10, p.face); r.rect(x - 2, 136, 26, 3, p.edge);
      r.disc(x + 4, 149, 3, 3, p.dark); r.disc(x + 18, 149, 3, 3, p.dark);
      for (let xx = x - 7; xx < x + 36; xx += 5) r.px(xx, 151, p.edge);
    }
    gate(r, p, 1216, 151, 40, 59);
  }
  function spire(r, p, x, h, w) {
    r.rect(x, 151 - h, w, h, p.mid);
    r.poly([x - 5, 151 - h, x + w / 2, 151 - h - 28, x + w + 5, 151 - h], p.far);
    r.rect(x + w / 2 - 1, 151 - h - 42, 3, 17, p.edge);
    window(r, p, x + w / 2 - 6, 151 - h + 16, 12, 29, true);
    for (let y = 151 - h + 49; y < 143; y += 26) r.rect(x - 2, y, w + 4, 3, p.dark);
  }
  function fortress(r, p) {
    sky(r, p, 190); r.disc(915, 48, 32, 32, p.accent); r.disc(915, 48, 26, 26, p.haze);
    mountains(r, p, 199, 145, p.far, 1.3);
    for (let x = 0; x < W; x += 155) spire(r, p, x + 20, 74 + hash(x, 2) % 28, 47);
    for (let x = 0; x < W; x += 155) {
      r.rect(x + 59, 98, 95, 53, p.mid);
      for (let xx = x + 60; xx < x + 153; xx += 18) {
        r.rect(xx, 91, 9, 11, p.mid); r.rect(xx + 3, 104, 4, 14, p.dark);
      }
      stoneTexture(r, p, x + 59, 118, 95, 32, 220);
    }
    for (const x of [101, 385, 699, 1050]) {
      r.line(x, 17, x, 59, p.edge);
      r.poly([x, 57, x + 17, 61, x + 14, 85, x + 3, 79], p.accent);
      r.line(x + 3, 62, x + 12, 65, p.glow);
      r.poly([x + 14, 85, x + 9, 79, x + 3, 79], p.dark);
    }
    for (const x of [182, 501, 828, 1165]) { torch(r, p, x, 127); r.rect(x - 4, 137, 9, 3, p.dark); }
    floor(r, p, 233, MAPS[3], true);
    for (const [x, y, w] of MAPS[3].platforms) platform(r, p, x, y, w, 232);
    for (const [a, b] of MAPS[3].gaps) {
      r.line(a, 154, b, 164, p.edge); r.line(a, 160, b, 170, p.edge);
      for (let x = a + 5; x < b; x += 7) r.line(x, 155 + (x - a) * .27, x, 163 + (x - a) * .27, p.face);
    }
    gate(r, p, 1203, 150, 57, 81);
    r.rect(1229, 100, 4, 27, p.accent); r.rect(1228, 100, 6, 3, p.glow);
  }
  const painters = [cathedral, graveyard, mine, fortress];
  function renderMap(index) {
    if (!Number.isInteger(index) || index < 0 || index >= MAPS.length) throw new RangeError('Unknown map');
    const r = new Raster(); painters[index](r, P[index]);
    return { ...MAPS[index], width: W, height: H, pixels: r.p };
  }
  globalThis.DarkFantasyMaps = { MAPS, renderMap, width: W, height: H };
})();
