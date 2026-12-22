// Pixel-painted sky from the first cathedral concept. No architecture or terrain.
(() => {
  const W = 960, H = 480;
  let pixels = new Uint32Array(W * H), opacity = null;
  const clamp = x => Math.max(0, Math.min(1, x));
  function mix(a, b, t) {
    t = clamp(t); const u = 1 - t;
    return ((u * (a >> 16) + t * (b >> 16)) << 16) |
      ((u * ((a >> 8) & 255) + t * ((b >> 8) & 255)) << 8) |
      (u * (a & 255) + t * (b & 255));
  }
  function put(x, y, color, alpha = 1) {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = y * W + x;
    alpha = clamp(alpha);
    if (!opacity) { pixels[i] = alpha >= 1 ? color : mix(pixels[i], color, alpha); return; }
    const behind = opacity[i] / 255, combined = alpha + behind * (1 - alpha);
    if (combined <= 0) return;
    pixels[i] = behind ? mix(pixels[i], color, alpha / combined) : color;
    opacity[i] = Math.round(combined * 255);
  }
  function block(x, y, w, h, color, alpha = 1) {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) put(xx, yy, color, alpha);
  }
  function hash(x, y, seed = 0) {
    let n = Math.imul(x + 1013, 374761393) ^ Math.imul(y + 379 + seed * 101, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  function noise(x, y, scale, seed) {
    x /= scale; y /= scale;
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = hash(ix, iy, seed), b = hash(ix + 1, iy, seed);
    const c = hash(ix, iy + 1, seed), d = hash(ix + 1, iy + 1, seed);
    return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
  }
  function fbm(x, y, seed) {
    return noise(x, y, 128, seed) * .48 + noise(x, y, 53, seed + 1) * .33 + noise(x, y, 19, seed + 2) * .19;
  }
  function gradient() {
    const stops = [[0, 0x161321], [95, 0x211a32], [210, 0x30263f], [320, 0x3e324f], [479, 0x51445f]];
    const bayer = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
    for (let y = 0; y < H; y++) {
      let j = 1; while (j < stops.length - 1 && y > stops[j][0]) j++;
      const [a, c0] = stops[j - 1], [b, c1] = stops[j];
      for (let x = 0; x < W; x++) {
        const dither = (bayer[y & 3][x & 3] - 7.5) / 180;
        const t = clamp((y - a) / (b - a) + dither);
        pixels[y * W + x] = mix(c0, c1, t);
      }
    }
  }
  function stars() {
    for (let i = 0; i < 180; i++) {
      const x = Math.floor(hash(i, 5, 17) * W), y = Math.floor(hash(i, 21, 3) * 235);
      const n = hash(i, 74, 11);
      put(x, y, n > .88 ? 0xb2a7c6 : 0x77718e, n > .88 ? .72 : .38);
      if (n > .965) { put(x - 1, y, 0x9b8ea9, .32); put(x + 1, y, 0x9b8ea9, .32); put(x, y - 1, 0x9b8ea9, .32); }
    }
  }
  function moon() {
    const cx = 602, cy = 69, radius = 36;
    // Low contrast halo behind the disk.
    for (let y = cy - 115; y <= cy + 115; y += 2) for (let x = cx - 115; x <= cx + 115; x += 2) {
      const d = Math.hypot(x - cx, y - cy), t = clamp((115 - d) / 87);
      if (t > 0) block(x, y, 2, 2, 0x9284ac, t * t * .18);
    }
    for (let y = cy - radius - 2; y <= cy + radius + 2; y++) for (let x = cx - radius - 2; x <= cx + radius + 2; x++) {
      const dx = x - cx, dy = y - cy;
      const irregular = (noise(x, y, 11, 31) - .5) * 2.2;
      const d = Math.hypot(dx, dy);
      if (d > radius + irregular) continue;
      let light = clamp(.54 - dx / (radius * 2.9) - dy / (radius * 5));
      let color = mix(0x9e91ac, 0xddd2d9, light);
      const grain = fbm(x, y, 44);
      if (grain < .40) color = mix(color, 0x877e98, (.40 - grain) * 1.3);
      const craters = [[-16, -12, 9, 5], [14, -20, 6, 4], [18, 14, 11, 6], [-12, 20, 7, 4], [3, 2, 5, 3]];
      for (const [px, py, rx, ry] of craters) {
        const dd = ((dx - px) / rx) ** 2 + ((dy - py) / ry) ** 2;
        if (dd < 1) color = mix(color, 0x8f849e, (1 - dd) * .38);
      }
      if (d > radius - 2) color = mix(color, 0xe5dae1, .35);
      put(x, y, color);
    }
  }
  function cloudBank(groups, base, highlight, opacity, seed, blockSize = 3) {
    const y0 = Math.max(0, Math.floor(Math.min(...groups.map(g => g[1] - g[3])) / blockSize) * blockSize);
    const y1 = Math.min(H, Math.ceil(Math.max(...groups.map(g => g[1] + g[3])) / blockSize) * blockSize);
    for (let y = y0; y < y1; y += blockSize) for (let x = 0; x < W; x += blockSize) {
      let shape = -1;
      for (const [cx, cy, rx, ry] of groups) {
        const dx = (x - cx) / rx, dy = (y - cy) / ry;
        shape = Math.max(shape, 1 - dx * dx - dy * dy);
      }
      const n = fbm(x, y, seed), edge = shape + (n - .5) * 1.22;
      if (edge <= .03) continue;
      const alpha = clamp(edge * 1.65) * opacity;
      const color = mix(base, highlight, clamp((.55 - n) * .9 + .28));
      block(x, y, blockSize, blockSize, color, alpha);
    }
  }
  function mist() {
    for (let i = 0; i < 95; i++) {
      const x = Math.floor(hash(i, 13, 90) * W), y = 246 + Math.floor(hash(i, 22, 92) * 226);
      const length = 12 + Math.floor(hash(i, 31, 94) * 96);
      const color = i % 3 ? 0xaaa0b4 : 0x685d7a;
      for (let xx = x; xx < x + length; xx++) put(xx, y, color, .10 + hash(i, 7, 96) * .10);
    }
  }
  function renderLayers() {
    const base = new Uint32Array(W * H);
    pixels = base; opacity = null;
    gradient(); stars();
    const moonLayer = { pixels: new Uint32Array(W * H), alpha: new Uint8Array(W * H) };
    pixels = moonLayer.pixels; opacity = moonLayer.alpha;
    moon();
    const cloudLayer = { pixels: new Uint32Array(W * H), alpha: new Uint8Array(W * H) };
    pixels = cloudLayer.pixels; opacity = cloudLayer.alpha;
    // Behind the moon and across the upper sky.
    cloudBank([[49, 165, 205, 36], [271, 143, 158, 29], [448, 151, 160, 28], [760, 134, 161, 35], [947, 171, 159, 39]],
      0x352d48, 0x5a5068, .63, 4, 2);
    // Two translucent veils pass across the moon instead of stopping below it.
    cloudBank([[501, 83, 102, 18], [610, 73, 112, 18], [738, 90, 91, 19]],
      0x40364f, 0x86788f, .68, 18, 2);
    cloudBank([[557, 58, 87, 9], [688, 55, 99, 11]],
      0x62546f, 0xb2a4bd, .27, 24, 2);
    cloudBank([[5, 268, 190, 56], [190, 255, 154, 49], [411, 279, 175, 61], [620, 245, 153, 53], [847, 266, 187, 62], [1030, 265, 149, 50]],
      0x352d49, 0x665a76, .69, 38, 3);
    cloudBank([[16, 350, 205, 72], [240, 377, 184, 68], [492, 348, 205, 69], [731, 387, 206, 78], [973, 358, 183, 81]],
      0x473b5a, 0x70617d, .76, 66, 3);
    cloudBank([[42, 475, 265, 99], [327, 464, 251, 87], [636, 460, 253, 96], [942, 468, 281, 104]],
      0x51445f, 0x81738d, .64, 84, 4);
    mist();
    opacity = null;
    return { width: W, height: H, base, moon: moonLayer, clouds: cloudLayer };
  }
  function render() {
    const layers = renderLayers(), out = layers.base.slice();
    for (const layer of [layers.moon, layers.clouds]) for (let i = 0; i < out.length; i++)
      if (layer.alpha[i]) out[i] = mix(out[i], layer.pixels[i], layer.alpha[i] / 255);
    return { width: W, height: H, pixels: out };
  }
  globalThis.PurpleSky = { render, renderLayers };
})();
