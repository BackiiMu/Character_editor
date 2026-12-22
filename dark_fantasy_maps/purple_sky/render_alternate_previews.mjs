import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import vm from 'node:vm';
import { deflateSync } from 'node:zlib';

const here = dirname(fileURLToPath(import.meta.url));
const key = process.argv[2];
if (!['bell', 'thorn'].includes(key)) throw new Error('Use: node render_alternate_previews.mjs bell|thorn');
const context = vm.createContext({ Math, Uint32Array, Uint8Array, Int16Array, Float32Array, Map, Set });
for (const name of ['sky.js', 'alternate_scenes.js']) vm.runInContext(readFileSync(join(here, name), 'utf8'), context);
vm.runInContext(`var selected = AlternateScenes.create('${key}'); var CathedralArchitecture = selected.architecture; var CathedralPlatforms = selected.platforms;`, context);
vm.runInContext(readFileSync(join(here, '../../rig.bundle.js'), 'utf8'), context);
const poses = JSON.parse(readFileSync(join(here, '../../examples/user-run/run-6frames.json'), 'utf8'));
const sky = context.PurpleSky.renderLayers();
const architecture = context.CathedralArchitecture.render();
const foreground = context.CathedralPlatforms.render();
const world = context.CathedralPlatforms;
const W = 480, H = 320;
const crcTable = Array.from({ length: 256 }, (_, n) => {
  for (let i = 0; i < 8; i++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
function chunk(type, data) {
  const name = Buffer.from(type), length = Buffer.alloc(4), checksum = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  let crc = 0xffffffff;
  for (const b of Buffer.concat([name, data])) crc = crcTable[(crc ^ b) & 255] ^ (crc >>> 8);
  checksum.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
  return Buffer.concat([length, name, data, checksum]);
}
function png(pixels) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(W, 0); header.writeUInt32BE(H, 4); header[8] = 8; header[9] = 6;
  const rows = Buffer.alloc(H * (1 + W * 4));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = pixels[y * W + x], i = y * (1 + W * 4) + 1 + x * 4;
    rows[i] = (c >>> 16) & 255; rows[i + 1] = (c >>> 8) & 255; rows[i + 2] = c & 255; rows[i + 3] = 255;
  }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header), chunk('IDAT', deflateSync(rows, { level: 6 })), chunk('IEND', Buffer.alloc(0))]);
}
function render(t) {
  const player = world.autoPose(t), camera = Math.max(0, Math.min(world.WIDTH - W, Math.round(player.x - 180)));
  const skyX = Math.round(camera * .04), moonX = Math.round(camera * .07);
  const cloudX = Math.max(0, Math.min(240, Math.round(camera * .105 + 11 + Math.sin(t * .22) * 11)));
  const architectureX = Math.round(camera * 240 / (world.WIDTH - W));
  const pixels = new Uint32Array(W * H);
  function over(back, front, alpha) {
    if (alpha === 255) return front;
    if (alpha === 0) return back;
    const q = 1 - alpha / 255, u = alpha / 255;
    return ((q * (back >> 16) + u * (front >> 16)) << 16) |
      ((q * ((back >> 8) & 255) + u * ((front >> 8) & 255)) << 8) |
      (q * (back & 255) + u * (front & 255));
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const sx = Math.floor(x * 1.5), sy = Math.floor(y * 1.5);
    const i = y * W + x, fi = y * foreground.width + camera + x;
    const mi = sy * sky.width + moonX + sx, ci = sy * sky.width + cloudX + sx;
    const ai = sy * sky.width + architectureX + sx;
    let c = sky.base[sy * sky.width + skyX + sx];
    c = over(c, sky.moon.pixels[mi], sky.moon.alpha[mi]);
    c = over(c, sky.clouds.pixels[ci], sky.clouds.alpha[ci]);
    c = over(c, architecture.color[ai], architecture.alpha[ai]);
    pixels[i] = over(c, foreground.pixels[fi], foreground.alpha[fi]);
  }
  const frame = player.jumping ? 1 : Math.floor(t * 8) % poses.length;
  const r = context.PFX.posed({ ...context.PFX.STAND, ...poses[frame] });
  for (let i = 0; i < r.n; i++) {
    const x = Math.round(player.x - camera + r.xs[i]), y = Math.round(player.y + r.ys[i]);
    if (x < 0 || x >= W || y < 0 || y >= H) continue;
    const c = r.color[i];
    pixels[y * W + x] = ((c & 255) << 16) | (c & 0xff00) | ((c >>> 16) & 255);
  }
  return pixels;
}
const temp = mkdtempSync(join(tmpdir(), `${key}-run-`));
try {
  const count = 56;
  for (let i = 0; i < count; i++) {
    const image = png(render(i * world.duration / count));
    writeFileSync(join(temp, `frame_${String(i).padStart(3, '0')}.png`), image);
    if (i === 24) writeFileSync(join(here, `${key}_run_still.png`), image);
  }
  const result = spawnSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '8', '-i', join(temp, 'frame_%03d.png'),
    '-filter_complex', 'split[a][b];[a]palettegen=reserve_transparent=1[p];[b][p]paletteuse=alpha_threshold=128',
    '-loop', '0', join(here, `${key}_run_preview.gif`)], { encoding: 'utf8' });
  if (result.status !== 0) throw new Error(result.stderr || 'ffmpeg failed');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
