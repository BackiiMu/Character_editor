// Gothic ruins behind the playfield. This layer has no floor or walkable platforms.
(() => {
  const W = 960, H = 480;
  const color = new Uint32Array(W * H), alpha = new Uint8Array(W * H);
  const ink = {
    far: 0x222235, farEdge: 0x38364b,
    wall: 0x272334, wallLight: 0x695d78, lip: 0xa08da9,
    opening: 0x14111e, glass: 0x694676, glassLight: 0xba97c7,
    glint: 0xe3c2e7,
  };
  const clamp = x => Math.max(0, Math.min(1, x));
  function mix(a, b, t) {
    t = clamp(t); const q = 1 - t;
    return ((q * (a >> 16) + t * (b >> 16)) << 16) |
      ((q * ((a >> 8) & 255) + t * ((b >> 8) & 255)) << 8) |
      (q * (a & 255) + t * (b & 255));
  }
  function pixel(x, y, c, a = 255) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || x >= W || y < 0 || y >= H) return;
    const i = y * W + x; color[i] = c; alpha[i] = a;
  }
  function rect(x, y, w, h, c, a = 255) {
    const x0 = Math.max(0, Math.round(x)), x1 = Math.min(W, Math.round(x + w));
    const y0 = Math.max(0, Math.round(y)), y1 = Math.min(H, Math.round(y + h));
    for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) pixel(xx, yy, c, a);
  }
  function line(x, y, X, Y, c, a = 255, thickness = 1) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(X - x), Math.abs(Y - y))));
    for (let i = 0; i <= n; i++) {
      const xx = x + (X - x) * i / n, yy = y + (Y - y) * i / n;
      rect(xx - thickness / 2, yy - thickness / 2, thickness, thickness, c, a);
    }
  }
  function poly(points, c, a = 255) {
    const ys = points.filter((_, i) => i & 1), lo = Math.max(0, Math.floor(Math.min(...ys))), hi = Math.min(H - 1, Math.ceil(Math.max(...ys)));
    for (let y = lo; y <= hi; y++) {
      const xs = [];
      for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2)
        if ((points[i + 1] > y + .5) !== (points[j + 1] > y + .5))
          xs.push(points[i] + (points[j] - points[i]) * (y + .5 - points[i + 1]) / (points[j + 1] - points[i + 1]));
      xs.sort((a, b) => a - b);
      for (let i = 0; i < xs.length; i += 2) rect(xs[i], y, xs[i + 1] - xs[i], 1, c, a);
    }
  }
  function disc(cx, cy, r, c, a = 255) {
    for (let y = -r; y <= r; y++) {
      const half = Math.sqrt(Math.max(0, r * r - y * y));
      rect(cx - half, cy + y, half * 2 + 1, 1, c, a);
    }
  }
  function ring(cx, cy, outer, inner, c, a = 255) {
    for (let y = -outer; y <= outer; y++) for (let x = -outer; x <= outer; x++) {
      const d = x * x + y * y;
      if (d <= outer * outer && d >= inner * inner) pixel(cx + x, cy + y, c, a);
    }
  }
  function hash(x, y, s = 0) {
    let n = Math.imul(x + 613, 374761393) ^ Math.imul(y + 947 + s * 17, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return (n ^ (n >>> 16)) >>> 0;
  }
  function pointed(x, bottom, w, h, c, a = 255) {
    const top = bottom - h, cx = x + w / 2;
    poly([x, bottom, x, top + 27, cx, top, x + w, top + 27, x + w, bottom], c, a);
  }
  function narrowWindow(x, bottom, w, h, glow = false, a = 215) {
    pointed(x - 2, bottom + 2, w + 4, h + 5, ink.opening, 230);
    pointed(x, bottom, w, h, ink.lip, a);
    pointed(x + 3, bottom - 3, w - 6, h - 7, ink.wallLight, a);
    pointed(x + 6, bottom - 5, w - 12, h - 13, glow ? ink.glass : ink.opening, a);
    const cx = x + w / 2, top = bottom - h;
    line(cx, top + 12, cx, bottom - 5, ink.wallLight, a, 2);
    line(x + 6, bottom - h * .42, x + w - 6, bottom - h * .42, ink.wallLight, a, 2);
    line(x + 6, bottom - h * .72, x + w - 6, bottom - h * .72, ink.wallLight, a, 2);
    rect(x - 3, bottom - 1, w + 6, 4, ink.wallLight, a);
    rect(x - 3, bottom - 2, w + 6, 1, ink.lip, a);
    if (glow) {
      for (let yy = top + 28; yy < bottom - 10; yy += 13) {
        rect(x + 7, yy, 3, 5, yy % 2 ? ink.glassLight : ink.glass, 210);
        rect(x + w - 11, yy + 4, 3, 5, ink.glassLight, 195);
        pixel(x + 11, yy + 3, ink.glint, 165);
      }
    }
  }
  function clearArch(x, bottom, w, h) {
    pointed(x + 7, bottom + 4, w - 14, h - 11, 0, 0);
    const top = bottom - h, cx = x + w / 2;
    // A second, darker arch recedes behind the cut-out.
    pointed(x + 13, bottom + 2, w - 26, h - 26, ink.far, 68);
    line(x + 3, bottom, x + 3, top + 28, ink.opening, 210, 8);
    line(x + 8, bottom, x + 8, top + 30, ink.wallLight, 225, 5);
    line(x + w - 4, bottom, x + w - 4, top + 28, ink.opening, 210, 8);
    line(x + w - 8, bottom, x + w - 8, top + 30, ink.wallLight, 225, 5);
    line(x + 3, top + 28, cx, top + 2, ink.opening, 230, 11);
    line(cx, top + 2, x + w - 4, top + 28, ink.opening, 230, 11);
    line(x + 3, top + 26, cx, top + 1, ink.lip, 235, 5);
    line(cx, top + 1, x + w - 4, top + 26, ink.lip, 235, 5);
    line(x + 11, top + 31, cx, top + 12, ink.wallLight, 225, 2);
    line(cx, top + 12, x + w - 11, top + 31, ink.wallLight, 225, 2);
    for (let i = 1; i < 7; i++) {
      const t = i / 7, xx = x + 3 + (cx - x - 3) * t, yy = top + 28 + (top + 2 - top - 28) * t;
      line(xx - 3, yy + 3, xx + 2, yy + 7, ink.opening, 210, 2);
      const mirror = x + w - (xx - x);
      line(mirror + 3, yy + 3, mirror - 2, yy + 7, ink.opening, 210, 2);
    }
  }
  function farSpire(x, top, w) {
    rect(x, top + 29, w, H - top, ink.far, 105);
    poly([x - 4, top + 30, x + w / 2, top, x + w + 4, top + 30], ink.far, 112);
    rect(x + w / 2 - 1, top - 13, 3, 15, ink.farEdge, 120);
    rect(x + w / 2 - 4, top + 45, 8, 21, ink.opening, 80);
    line(x - 1, top + 35, x + w + 1, top + 35, ink.farEdge, 118, 2);
  }
  function backSilhouette() {
    for (const [x, y, w] of [[-12, 173, 34], [62, 210, 32], [128, 165, 35], [192, 198, 38], [292, 142, 39], [503, 196, 29], [675, 157, 37], [769, 181, 34], [876, 132, 43], [948, 171, 35]]) farSpire(x, y, w);
    poly([0, H, 0, 311, 57, 304, 85, 323, 141, 293, 203, 300, 245, 288, 284, 298, 328, 281, 370, 296, 430, 284, 500, 308, 552, 291, 610, 315, 666, 299, 716, 320, 760, 292, 817, 307, 870, 278, 924, 294, 960, 276, 960, H], ink.far, 105);
    for (let x = 22; x < W; x += 37) {
      const y = 310 + hash(x, 0, 1) % 35;
      pointed(x, y + 35, 14, 27, ink.opening, 72);
    }
  }
  function mainFacade() {
    // Broken nave wall; the negative spaces of the arches still show the sky.
    poly([0, H, 0, 249, 28, 238, 33, 221, 49, 227, 60, 197, 78, 210, 91, 193, 102, 202,
      131, 182, 158, 190, 174, 165, 192, 177, 209, 151, 237, 160, 246, 139, 262, 145,
      279, 112, 308, 125, 343, 111, 357, 124, 383, 107, 404, 133, 434, 121, 450, 147,
      479, 151, 496, 179, 525, 180, 543, 204, 560, 206, 560, H], ink.wall, 230);
    // Gaps between tall ribs are not gameplay platforms.
    for (const [x, w, h] of [[22, 84, 183], [119, 91, 204], [224, 87, 211], [326, 88, 197], [430, 88, 168]])
      clearArch(x, 443, w, h);
    for (const x of [13, 110, 216, 318, 421, 524]) {
      rect(x - 2, 228, 13, H - 228, ink.opening, 228);
      rect(x, 227, 10, H - 227, ink.wallLight, 234);
      rect(x + 2, 226, 3, H - 226, ink.lip, 195);
      rect(x + 7, 231, 2, H - 231, ink.opening, 175);
      for (let y = 258; y < H; y += 39) {
        rect(x - 4, y, 18, 5, ink.opening, 200);
        rect(x - 5, y - 2, 18, 3, ink.lip, 200);
        rect(x - 2, y + 5, 14, 2, ink.wallLight, 230);
      }
      for (let y = 282; y < H; y += 29) {
        rect(x + 1, y, 2, 18, ink.lip, 120);
        rect(x + 5, y + 5, 1, 15, ink.opening, 160);
      }
    }
    narrowWindow(183, 293, 27, 86, true, 200);
    narrowWindow(459, 297, 29, 92, true, 200);
    // Flying ribs and broken jagged roof line.
    line(15, 215, 111, 149, ink.wallLight, 195, 5);
    line(111, 149, 213, 169, ink.wallLight, 195, 4);
    line(213, 169, 310, 116, ink.wallLight, 205, 5);
    line(310, 116, 432, 133, ink.wallLight, 205, 4);
    line(432, 133, 560, 205, ink.wallLight, 175, 4);
    for (const [x, y] of [[27, 203], [130, 182], [236, 153], [353, 116], [474, 151]]) {
      rect(x, y - 19, 5, 23, ink.wallLight, 195);
      poly([x - 2, y - 18, x + 2, y - 31, x + 7, y - 18], ink.lip, 160);
    }
  }
  function roseWindow() {
    const cx = 344, cy = 186, outer = 57;
    disc(cx, cy, outer, ink.wallLight, 230);
    disc(cx, cy, outer - 7, ink.opening, 235);
    disc(cx, cy, outer - 14, ink.glass, 211);
    const panes = [0x553962, 0x724b80, 0x8a6394, 0x6b4b76, 0xa17ba9];
    for (let dy = -42; dy <= 42; dy++) for (let dx = -42; dx <= 42; dx++) {
      const d = Math.hypot(dx, dy);
      if (d >= 42 || d < 8) continue;
      const angle = (Math.atan2(dy, dx) + Math.PI * 2) % (Math.PI * 2);
      const sector = Math.floor(angle / (Math.PI / 8));
      const shade = panes[(sector + (d > 27 ? 2 : 0)) % panes.length];
      pixel(cx + dx, cy + dy, shade, 205);
      if (hash(cx + dx, cy + dy, 16) % 89 === 0) pixel(cx + dx, cy + dy, ink.glint, 185);
    }
    for (let i = 0; i < 16; i++) {
      const angle = i * Math.PI / 8;
      const x = cx + Math.cos(angle) * (outer - 9), y = cy + Math.sin(angle) * (outer - 9);
      line(cx, cy, x, y, ink.wallLight, 235, i % 2 ? 2 : 3);
      if (i % 2 === 0) {
        const x2 = cx + Math.cos(angle + Math.PI / 16) * 32;
        const y2 = cy + Math.sin(angle + Math.PI / 16) * 32;
        rect(x2 - 2, y2 - 2, 5, 5, ink.glassLight, 135);
      }
    }
    ring(cx, cy, 25, 21, ink.wallLight, 230);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      ring(Math.round(cx + Math.cos(a) * 32), Math.round(cy + Math.sin(a) * 32), 8, 5, ink.wallLight, 225);
    }
    ring(cx, cy, 55, 50, ink.lip, 225);
    ring(cx, cy, 59, 57, ink.opening, 210);
    disc(cx, cy, 7, ink.glassLight, 205);
    disc(cx, cy, 3, ink.glint, 180);
    // Lost masonry along the upper right rim.
    poly([380, 135, 408, 125, 415, 149, 394, 146], 0, 0);
    rect(402, 151, 9, 5, ink.wallLight, 175);
    line(319, 204, 342, 185, ink.opening, 190, 2);
    line(342, 185, 365, 199, ink.opening, 190, 2);
    line(365, 199, 377, 218, ink.opening, 190, 2);
  }
  function rightRuins() {
    poly([686, H, 686, 292, 699, 290, 706, 264, 721, 273, 739, 246, 751, 257,
      769, 213, 791, 232, 808, 203, 827, 217, 843, 184, 860, 199, 887, 171,
      904, 184, 925, 159, 945, 170, 960, 152, 960, H], ink.wall, 218);
    for (const [x, bottom, w, h] of [[709, 410, 40, 113], [770, 408, 39, 132], [832, 407, 41, 154], [895, 406, 42, 168]])
      narrowWindow(x, bottom, w, h, x === 832 || x === 895, 190);
    for (const x of [688, 752, 813, 878, 943]) {
      rect(x, 254, 10, H - 254, ink.wallLight, 214);
      for (let y = 284; y < H; y += 45) rect(x - 3, y, 17, 4, ink.lip, 130);
    }
    line(688, 293, 761, 237, ink.lip, 170, 4);
    line(761, 237, 842, 194, ink.lip, 170, 4);
    line(842, 194, 960, 154, ink.lip, 170, 4);
    for (const [x, y] of [[735, 247], [793, 209], [861, 185], [922, 163]]) {
      rect(x, y - 22, 5, 25, ink.wallLight, 195);
      poly([x - 2, y - 21, x + 2, y - 36, x + 7, y - 21], ink.lip, 175);
    }
  }
  function fracturedSpan() {
    // A collapsed roof rib crosses the empty nave without forming a floor.
    line(554, 207, 592, 197, ink.opening, 180, 12);
    line(554, 202, 592, 192, ink.lip, 211, 4);
    line(592, 197, 621, 216, ink.opening, 197, 11);
    line(592, 191, 621, 209, ink.wallLight, 225, 4);
    poly([617, 205, 635, 210, 630, 227, 620, 224], ink.wallLight, 205);
    rect(626, 227, 5, 4, ink.lip, 170);
    line(686, 291, 652, 275, ink.opening, 190, 11);
    line(686, 285, 652, 270, ink.wallLight, 211, 4);
    poly([645, 263, 655, 268, 658, 279, 642, 278], ink.wall, 205);
    // A surviving narrow buttress is partly lost in the distance haze.
    poly([606, H, 606, 324, 613, 311, 621, 316, 626, 296, 635, 305, 634, H], ink.far, 130);
    rect(611, 331, 6, H - 331, ink.farEdge, 115);
    for (let y = 342; y < H; y += 27) rect(603, y, 33, 3, ink.farEdge, 115);
    for (const [x, y] of [[633, 236], [641, 245], [653, 284], [618, 296]]) {
      rect(x, y, 4, 3, ink.wallLight, 162);
      pixel(x + 5, y + 4, ink.lip, 122);
    }
  }
  function interiorDepth() {
    const opening = new Uint8Array(alpha.length);
    for (let i = 0; i < alpha.length; i++) if (alpha[i] < 95) opening[i] = 1;
    function openPixel(x, y, c, a) {
      x = Math.round(x); y = Math.round(y);
      if (x < 0 || x >= W || y < 0 || y >= H) return;
      if (opening[y * W + x]) pixel(x, y, c, a);
    }
    function openLine(x, y, X, Y, c, a, width = 1) {
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(X - x), Math.abs(Y - y))));
      for (let i = 0; i <= n; i++) for (let offset = 0; offset < width; offset++)
        openPixel(x + (X - x) * i / n + offset, y + (Y - y) * i / n, c, a);
    }
    const bays = [[22, 84], [119, 91], [224, 87], [326, 88], [430, 88]];
    for (let k = 0; k < bays.length; k++) {
      const [x, w] = bays[k], cx = x + w / 2, top = 329 + (k % 2) * 13;
      for (let yy = top + 30; yy < H; yy++) for (let xx = x + 13; xx < x + w - 13; xx++) {
        const grain = hash(xx >> 2, yy >> 2, 120 + k) % 7;
        openPixel(xx, yy, grain === 0 ? ink.farEdge : ink.far, grain === 0 ? 112 : 106);
      }
      for (let yy = top + 42; yy < H; yy += 17) for (let xx = x + 15; xx < x + w - 13; xx += 18)
        for (let d = 0; d < 12; d++) openPixel(xx + d, yy, ink.farEdge, 93);
      openLine(x + 22, H, x + 22, top + 18, ink.far, 142, 5);
      openLine(x + w - 24, H, x + w - 24, top + 18, ink.far, 142, 5);
      openLine(x + 22, top + 18, cx, top, ink.farEdge, 147, 3);
      openLine(cx, top, x + w - 24, top + 18, ink.farEdge, 147, 3);
      openLine(x + 25, top + 20, cx, top + 7, ink.far, 130, 2);
      openLine(cx, top + 7, x + w - 27, top + 20, ink.far, 130, 2);
      for (let yy = top + 25; yy < H; yy += 37) {
        openLine(x + 18, yy, x + 27, yy, ink.farEdge, 105, 2);
        openLine(x + w - 28, yy, x + w - 19, yy, ink.farEdge, 105, 2);
      }
      // Glimpses of a second gallery through the ruined opening.
      if (k === 1 || k === 3) {
        for (let yy = top + 24; yy < top + 91; yy++) for (let xx = cx - 8; xx <= cx + 8; xx++)
          if (yy > top + 25 + Math.abs(xx - cx) * 1.3) openPixel(xx, yy, ink.glass, 137);
        openLine(cx - 9, top + 38, cx, top + 20, ink.farEdge, 168, 2);
        openLine(cx, top + 20, cx + 9, top + 38, ink.farEdge, 168, 2);
        openLine(cx - 9, top + 38, cx - 9, top + 93, ink.farEdge, 168, 2);
        openLine(cx + 9, top + 38, cx + 9, top + 93, ink.farEdge, 168, 2);
        openLine(cx, top + 21, cx, top + 91, ink.farEdge, 165, 2);
        openLine(cx - 8, top + 59, cx + 8, top + 59, ink.farEdge, 158, 2);
        openPixel(cx + 4, top + 47, ink.glassLight, 172);
      }
    }
  }
  function roofDamage() {
    for (const shape of [
      [69, 181, 76, 176, 82, 184, 79, 197, 69, 197],
      [180, 155, 189, 150, 197, 158, 194, 169, 181, 166],
      [446, 137, 457, 133, 466, 145, 459, 155, 446, 150],
      [917, 163, 929, 154, 938, 162, 932, 174, 917, 174],
    ]) poly(shape, 0, 0);
    for (const [x, y] of [[65, 200], [80, 187], [184, 174], [195, 159], [449, 158], [465, 146], [915, 178], [941, 162]]) {
      rect(x, y, 7, 4, ink.wallLight, 190);
      rect(x + 2, y - 2, 3, 2, ink.lip, 177);
      pixel(x + 10, y + 5, ink.wallLight, 129);
    }
    for (const [x, y] of [[47, 221], [253, 153], [477, 174], [884, 180]]) {
      line(x, y, x + 14, y + 12, ink.opening, 180, 2);
      line(x + 14, y + 12, x + 10, y + 26, ink.opening, 160, 2);
    }
  }
  function ruinAccents() {
    // The side windows catch a little of the purple light from the rose.
    narrowWindow(258, 257, 19, 91, true, 216);
    narrowWindow(496, 284, 17, 65, false, 197);
    // One bay has fallen inward. These fragments sit behind the playfield.
    poly([342, 451, 355, 422, 366, 430, 382, 404, 390, 415, 403, 397, 417, 437, 417, H, 342, H], ink.far, 134);
    line(356, 421, 369, 432, ink.wallLight, 154, 3);
    line(382, 404, 391, 417, ink.lip, 145, 2);
    for (const [x, y, w, h] of [[345, 441, 13, 9], [376, 427, 16, 7], [398, 419, 12, 9], [405, 449, 17, 11]]) {
      poly([x, y + h, x + 2, y + 2, x + w - 4, y, x + w, y + h - 3, x + w - 1, y + h], ink.wallLight, 166);
      line(x + 3, y + 3, x + w - 5, y + 2, ink.lip, 118);
    }
    // Thin roots and dead vines break up the straight geometry.
    for (const [x, y, length, bend] of [[82, 193, 59, -13], [239, 149, 47, 10], [455, 149, 65, -15], [713, 270, 41, 13], [875, 180, 55, -11]]) {
      line(x, y, x + bend * .3, y + length * .35, ink.opening, 158, 2);
      line(x + bend * .3, y + length * .35, x + bend, y + length, ink.opening, 158, 2);
      for (let i = 1; i < 5; i++) {
        const xx = x + bend * i / 5, yy = y + length * i / 5;
        line(xx, yy, xx + (i % 2 ? -7 : 7), yy + 8, ink.farEdge, 112);
      }
    }
    for (const [x, y] of [[123, 186], [275, 129], [478, 160], [840, 191], [930, 162]]) {
      rect(x - 5, y - 2, 12, 3, ink.lip, 175);
      poly([x - 3, y - 2, x + 1, y - 11, x + 5, y - 2], ink.wallLight, 190);
      pixel(x + 1, y - 6, ink.glint, 90);
    }
  }
  function sconces() {
    for (const [x, y] of [[112, 286], [524, 304], [691, 321], [943, 295]]) {
      for (let dy = -18; dy <= 18; dy += 2) for (let dx = -18; dx <= 18; dx += 2) {
        const d = Math.hypot(dx, dy), strength = clamp((18 - d) / 18) * .24;
        if (strength > 0) rect(x + dx, y + dy, 2, 2, 0xb88283, Math.round(strength * 255));
      }
      rect(x - 3, y + 4, 7, 2, ink.lip, 225);
      rect(x - 1, y + 6, 3, 7, ink.opening, 210);
      poly([x, y - 9, x - 3, y + 1, x, y + 5, x + 3, y + 1], 0xd3a589, 245);
      rect(x, y - 2, 2, 5, 0xf2d0a2, 240);
    }
  }
  function masonry() {
    // Mortar stays inside surviving stone, so the open arches remain open sky.
    const wallMask = new Uint8Array(alpha.length);
    for (let i = 0; i < alpha.length; i++) if (color[i] === ink.wall && alpha[i] >= 185) wallMask[i] = 1;
    function mark(x, y, c, a) {
      x = Math.round(x); y = Math.round(y);
      if (x < 0 || x >= W || y < 0 || y >= H) return;
      const at = y * W + x;
      if (wallMask[at]) pixel(x, y, c, a);
    }
    const mortar = mix(ink.wall, ink.wallLight, .38);
    for (let y = 177, row = 0; y < H; y += 14, row++) {
      for (let x = (row & 1) * 13; x < W; x += 27) {
        const tone = hash(x, y, 96) % 5;
        if (tone < 4) {
          const face = mix(ink.wall, ink.wallLight, .12 + tone * .075);
          for (let dy = 2; dy < 12; dy++) for (let dx = 1; dx < 21; dx++)
            if (hash(x + dx, y + dy, 108) % 41 !== 0) mark(x + dx, y + dy, face, 225);
        }
        for (let dx = 0; dx < 21; dx++) mark(x + dx, y, mortar, 198);
        for (let dy = 2; dy < 12; dy++) mark(x + 22, y + dy, ink.opening, 160);
        if (tone < 3) for (let dx = 2; dx < 19; dx++) mark(x + dx, y + 2, ink.lip, 102);
        if (tone === 2) for (let dx = 2; dx < 19; dx++) mark(x + dx, y + 11, ink.opening, 115);
      }
    }
    // Broken stone highlights are sparse so the architecture reads as a distant layer.
    for (let i = 0; i < 280; i++) {
      const x = hash(i, 11, 5) % W, y = 170 + hash(i, 19, 8) % (H - 170), at = y * W + x;
      if (!alpha[at] || alpha[at] < 150 || hash(i, 28, 4) % 4 === 0) continue;
      rect(x, y, 3 + hash(i, 34, 3) % 6, 1, ink.wallLight, 105);
      if (hash(i, 71, 7) % 5 === 0) line(x + 4, y + 1, x + 1, y + 8, ink.opening, 150);
    }
    for (const [x, y, end] of [[79, 190, 275], [249, 143, 214], [544, 204, 289], [838, 190, 258]]) {
      for (let yy = y; yy < end; yy += 7) {
        rect(x, yy, 2, 3, ink.opening, 175);
        rect(x + 1, yy + 3, 2, 3, ink.wallLight, 145);
      }
      rect(x - 3, end - 1, 8, 3, ink.wallLight, 162);
    }
  }
  function render() {
    color.fill(0); alpha.fill(0);
    backSilhouette(); mainFacade(); roseWindow(); rightRuins(); fracturedSpan(); masonry(); interiorDepth(); roofDamage(); ruinAccents(); sconces();
    return { width: W, height: H, color, alpha };
  }
  function compose(skyPixels) {
    const out = skyPixels.slice();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (alpha[i]) out[i] = mix(out[i], color[i], alpha[i] / 255);
      // The lower masonry disappears into the purple distance fog.
      const haze = clamp((y - 300) / 195) * (.07 + (hash(x >> 3, y >> 3, 71) % 5) * .009);
      if (haze > 0) out[i] = mix(out[i], 0x675a76, haze);
    }
    return { width: W, height: H, pixels: out };
  }
  globalThis.CathedralArchitecture = { render, compose };
})();
