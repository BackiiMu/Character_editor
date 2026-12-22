// Foreground collision surfaces for the cathedral run demonstration.
(() => {
  const WIDTH = 1600, HEIGHT = 320, VIEW_W = 480, VIEW_H = 320;
  const ground = [
    { x: 0, y: 282, w: 210 }, { x: 250, y: 280, w: 245 },
    { x: 520, y: 286, w: 215 }, { x: 765, y: 282, w: 205 },
    { x: 1010, y: 270, w: 215 }, { x: 1260, y: 282, w: 340 },
  ];
  const shelves = [
    { x: 174, y: 244, w: 82 }, { x: 330, y: 216, w: 130 },
    { x: 612, y: 238, w: 125 }, { x: 742, y: 205, w: 87 },
    { x: 900, y: 223, w: 136 }, { x: 1106, y: 200, w: 124 },
    { x: 1295, y: 224, w: 159 },
  ];
  const solids = [...ground, ...shelves];
  const route = [
    { x: 40, y: 282, kind: 'walk' }, { x: 155, y: 282, kind: 'jump', arc: 30 },
    { x: 220, y: 244, kind: 'walk' }, { x: 243, y: 244, kind: 'jump', arc: 39 },
    { x: 365, y: 216, kind: 'walk' }, { x: 435, y: 216, kind: 'jump', arc: 30 },
    { x: 550, y: 286, kind: 'walk' }, { x: 585, y: 286, kind: 'jump', arc: 39 },
    { x: 663, y: 238, kind: 'walk' }, { x: 712, y: 238, kind: 'jump', arc: 38 },
    { x: 770, y: 205, kind: 'walk' }, { x: 812, y: 205, kind: 'jump', arc: 35 },
    { x: 926, y: 223, kind: 'walk' }, { x: 1000, y: 223, kind: 'jump', arc: 35 },
    { x: 1133, y: 200, kind: 'walk' }, { x: 1202, y: 200, kind: 'jump', arc: 35 },
    { x: 1320, y: 224, kind: 'walk' }, { x: 1417, y: 224, kind: 'jump', arc: 25 },
    { x: 1510, y: 282, kind: 'walk' }, { x: 1550, y: 282, kind: 'end' },
  ];
  const lengths = [], speed = 145;
  let duration = 0;
  for (let i = 0; i < route.length - 1; i++) {
    const a = route[i], b = route[i + 1];
    const seconds = Math.max(.25, (b.x - a.x) / speed);
    lengths.push(seconds); duration += seconds;
  }
  function autoPose(time) {
    let t = ((time % duration) + duration) % duration;
    for (let i = 0; i < lengths.length; i++) {
      if (t <= lengths[i] || i === lengths.length - 1) {
        const a = route[i], b = route[i + 1], u = Math.min(1, t / lengths[i]);
        const jumping = a.kind === 'jump';
        return {
          x: a.x + (b.x - a.x) * u,
          y: a.y + (b.y - a.y) * u - (jumping ? Math.sin(Math.PI * u) * a.arc : 0),
          jumping,
        };
      }
      t -= lengths[i];
    }
    return { x: route[0].x, y: route[0].y, jumping: false };
  }
  function hash(x, y, seed = 0) {
    let n = Math.imul(x + 451, 374761393) ^ Math.imul(y + 973 + seed * 31, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return (n ^ (n >>> 16)) >>> 0;
  }
  function render() {
    const pixels = new Uint32Array(WIDTH * HEIGHT), alpha = new Uint8Array(WIDTH * HEIGHT);
    function pixel(x, y, c, a = 255) {
      x = Math.round(x); y = Math.round(y);
      if (x < 0 || x >= WIDTH || y < 0 || y >= HEIGHT) return;
      const i = y * WIDTH + x; pixels[i] = c; alpha[i] = a;
    }
    function rect(x, y, w, h, c, a = 255) {
      const x0 = Math.max(0, Math.round(x)), x1 = Math.min(WIDTH, Math.round(x + w));
      const y0 = Math.max(0, Math.round(y)), y1 = Math.min(HEIGHT, Math.round(y + h));
      for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) pixel(xx, yy, c, a);
    }
    function line(x, y, X, Y, c, a = 255) {
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(X - x), Math.abs(Y - y))));
      for (let i = 0; i <= n; i++) pixel(x + (X - x) * i / n, y + (Y - y) * i / n, c, a);
    }
    function poly(points, c, a = 255) {
      const ys = points.filter((_, i) => i & 1);
      for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(HEIGHT - 1, Math.ceil(Math.max(...ys))); y++) {
        const xs = [];
        for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2)
          if ((points[i + 1] > y + .5) !== (points[j + 1] > y + .5))
            xs.push(points[i] + (points[j] - points[i]) * (y + .5 - points[i + 1]) / (points[j + 1] - points[i + 1]));
        xs.sort((a, b) => a - b);
        for (let i = 0; i < xs.length; i += 2) rect(xs[i], y, xs[i + 1] - xs[i], 1, c, a);
      }
    }
    function brickwork(x, y, w, h, seed) {
      rect(x, y, w, h, 0x30293a);
      let row = 0;
      for (let yy = y + 2; yy < y + h; yy += 9, row++) {
        let xx = x - 11 + (row & 1 ? 13 : 0);
        while (xx < x + w) {
          const bw = 20 + hash(xx, yy, seed) % 13;
          const left = Math.max(x + 1, xx), right = Math.min(x + w - 1, xx + bw - 2);
          if (right > left) {
            const tone = [0x393142, 0x403647, 0x352d3e, 0x3b3244][hash(xx, yy, seed + 3) % 4];
            rect(left, yy, right - left, 7, tone);
            rect(left + 2, yy, Math.max(0, right - left - 5), 1, 0x574b60, 150);
            rect(left, yy + 7, right - left + 1, 1, 0x211b2b);
            rect(right, yy + 1, 1, 6, 0x211b2b);
            const grain = hash(xx, yy, seed + 8);
            if (grain % 3 === 0) rect(left + 5, yy + 3, 3, 1, 0x5d5165, 135);
            if (grain % 5 === 0) {
              line(right - 5, yy + 2, right - 8, yy + 4, 0x211b2a, 185);
              pixel(right - 9, yy + 5, 0x211b2a, 185);
            }
            if (grain % 7 === 0) rect(left + 2, yy + 5, 5, 1, 0x251e30);
          }
          xx += bw;
        }
      }
    }
    function stoneTop(x, y, w, seed) {
      rect(x, y + 1, w, 4, 0x66596e);
      let tx = x;
      while (tx < x + w) {
        const width = Math.min(x + w - tx, 13 + hash(tx, y, seed) % 11);
        const chip = hash(tx, y, seed + 7);
        const tone = [0x807286, 0x897b90, 0x796d82][chip % 3];
        rect(tx + 1, y, Math.max(1, width - 2), 3, tone);
        rect(tx + 2, y - 1, Math.max(1, width - 5), 1, 0x9e91a4, 220);
        if (chip % 4 === 0) rect(tx + 2, y - 1, 3, 1, 0x5f5368);
        if (chip % 5 === 0) rect(tx + width - 5, y, 2, 1, 0x4a4056);
        rect(tx + width - 1, y + 1, 1, 4, 0x2b2437);
        if (width > 15 && chip % 3 === 0) pixel(tx + 8, y + 2, 0xb2a5b4, 180);
        tx += width;
      }
      rect(x, y + 5, w, 1, 0x3e354a);
    }
    for (const { x, y, w } of ground) {
      rect(x, y + 4, w, HEIGHT - y, 0x201b29);
      rect(x + 2, y + 8, w - 4, HEIGHT - y - 8, 0x292232);
      brickwork(x + 2, y + 8, w - 4, 12, 42);
      rect(x + 2, y + 20, w - 4, 2, 0x493d52);
      rect(x + 2, y + 22, w - 4, 2, 0x17121f);
      for (let ax = x + 11; ax < x + w - 18; ax += 31 + hash(ax, y, 45) % 10) {
        const aw = 17 + hash(ax, y, 46) % 6;
        const ah = 8 + hash(ax, y, 47) % 5;
        const ay = y + 27;
        rect(ax + 3, ay - 3, aw - 6, ah + 3, 0x16121f);
        rect(ax + 1, ay - 1, aw - 2, ah + 1, 0x1c1726);
        rect(ax, ay + 2, aw, Math.max(0, HEIGHT - ay - 2), 0x1d1828);
        rect(ax, ay + 2, 2, Math.max(0, HEIGHT - ay - 2), 0x4c4055);
        rect(ax + aw - 2, ay + 2, 2, Math.max(0, HEIGHT - ay - 2), 0x100e18);
        rect(ax + 3, ay - 3, aw - 6, 1, 0x67586b, 160);
        rect(ax + 1, ay - 1, 2, 3, 0x51445a);
        rect(ax + aw - 3, ay - 1, 2, 3, 0x3d324c);
        if (hash(ax, y, 48) % 3 === 0) {
          line(ax + aw + 4, ay + 2, ax + aw + 1, ay + 5, 0x54475e, 170);
          pixel(ax + aw, ay + 6, 0x54475e, 150);
        }
      }
      stoneTop(x, y, w, 15);
      rect(x, y + 6, w, 2, 0x211b2c);
      rect(x, y + 6, 2, HEIGHT - y, 0x62546c, 180);
      rect(x + w - 3, y + 6, 3, HEIGHT - y, 0x17131f, 235);
      for (let yy = y + 11; yy < HEIGHT; yy += 13) {
        if (hash(x, yy, 18) % 3 === 0) rect(x + 2, yy, 3, 2, 0x221b2d);
        if (hash(x + w, yy, 18) % 3 === 0) rect(x + w - 5, yy, 2, 3, 0x4c4055);
      }
    }
    for (const { x, y, w } of shelves) {
      poly([x, y + 5, x + 3, y + 3, x + w - 4, y + 3, x + w, y + 6,
        x + w - 2, y + 12, x + w - 8, y + 15, x + 8, y + 15, x + 2, y + 12], 0x211a2c);
      rect(x + 3, y + 5, w - 6, 8, 0x473c51);
      for (let xx = x + 5; xx < x + w - 4;) {
        const width = Math.min(16 + hash(xx, y, 9) % 12, x + w - 4 - xx);
        const tone = hash(xx, y, 11) % 2 ? 0x51455b : 0x493e53;
        rect(xx + 1, y + 6, Math.max(1, width - 2), 5, tone);
        rect(xx + width - 1, y + 6, 1, 6, 0x2b2437);
        if (hash(xx, y, 13) % 3 === 0) rect(xx + 4, y + 8, 4, 1, 0x706176, 135);
        if (hash(xx, y, 17) % 4 === 0) line(xx + width - 5, y + 7, xx + width - 8, y + 10, 0x2c2438);
        xx += width;
      }
      stoneTop(x, y, w, 33);
      rect(x + 5, y + 12, w - 10, 1, 0x695a70, 185);
      rect(x + 8, y + 14, w - 16, 2, 0x1d1728);
      // Narrow corbels leave the open space beneath each ledge visible.
      for (const bx of [x + 16, x + w - 23]) {
        rect(bx, y + 15, 7, 3, 0x453a50);
        rect(bx + 1, y + 18, 5, 3, 0x392f44);
        rect(bx + 2, y + 21, 3, 3, 0x2d2539);
        rect(bx, y + 16, 1, 4, 0x74657b, 155);
      }
      for (const cx of [x + 9, x + w - 11]) {
        for (let yy = y + 16; yy < y + 28; yy += 4)
          rect(cx + ((yy - y) / 4 & 1), yy, 1, 2, 0x716179, 150);
      }
    }
    for (const [a, b] of [[210, 250], [495, 520], [735, 765], [970, 1010], [1225, 1260]]) {
      rect(a + 2, 313, b - a - 4, 7, 0x241827, 230);
      for (let xx = a + 8; xx < b - 5; xx += 10) poly([xx, 319, xx + 3, 306, xx + 6, 319], 0x4d3a50, 195);
    }
    return { width: WIDTH, height: HEIGHT, pixels, alpha };
  }
  globalThis.CathedralPlatforms = { WIDTH, HEIGHT, VIEW_W, VIEW_H, solids, ground, shelves, render, autoPose, duration };
})();
