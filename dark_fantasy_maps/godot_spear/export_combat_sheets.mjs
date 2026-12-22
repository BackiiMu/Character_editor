import { readFileSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { posed } from "../../src/entry.js";
import { createFrame, createFx, composite, slash, thrust, sweep } from "../../src/fxentry.js";
import * as hitSpark from "../../src/pixelfx/fx/impacts/hit-spark.js";

const root = new URL("./", import.meta.url);
const app = readFileSync(new URL("../../app.js", import.meta.url), "utf8");
const match = app.match(/const RUN_FIXED=(\[[\s\S]*?\]);\nconst GS=/);
if (!match) throw new Error("Could not find the editor's RUN_FIXED preset");
const runFixed = JSON.parse(match[1]);

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const name = Buffer.from(type), body = Buffer.concat([name, data]), out = Buffer.alloc(data.length + 12);
  out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc32(body), data.length + 8);
  return out;
}
const CELL = 64, RUN_FRAMES = runFixed.length;
function samplePose(pose) {
  const pixels = Buffer.alloc(CELL * CELL * 4), art = posed(pose);
  for (let i = 0; i < art.n; i++) {
    const x = 32 + Math.round(art.xs[i]), y = 56 + Math.round(art.ys[i]);
    if (x < 0 || y < 0 || x >= CELL || y >= CELL) continue;
    const at = (y * CELL + x) * 4;
    pixels[at] = 12; pixels[at + 1] = 12; pixels[at + 2] = 16; pixels[at + 3] = 255;
  }
  return pixels;
}
function writeActorSheet(name, poses) {
  const sheet = Buffer.alloc(CELL * poses.length * CELL * 4);
  poses.forEach((pose, frame) => {
    const rgba = samplePose({ ...pose, weapon: "spear", two: true, wg: 0, wk: 0, thick: runFixed[0].thick });
    for (let y = 0; y < CELL; y++) rgba.copy(sheet, (y * CELL * poses.length + frame * CELL) * 4, y * CELL * 4, (y + 1) * CELL * 4);
  });
  writePng(name, CELL * poses.length, CELL, sheet);
}

writeActorSheet("run-fixed.png", runFixed.map((pose) => ({ ...pose, sa: -0.22 })));

function parsePoseList(constName, nextConst) {
  const found = app.match(new RegExp(`const ${constName}=(\\[[\\s\\S]*?\\]);\\nconst ${nextConst}=`));
  if (!found) throw new Error(`Could not find editor preset ${constName}`);
  return JSON.parse(found[1]);
}
function interpolate(a, b, amount) {
  const pose = {};
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const left = a[key], right = b[key];
    pose[key] = typeof left === "number" && typeof right === "number" ? left + (right - left) * amount : (amount < 0.5 ? left : right);
  }
  return pose;
}
function resample(poses, count) {
  return Array.from({ length: count }, (_, frame) => {
    const at = (frame / (count - 1)) * (poses.length - 1), first = Math.floor(at), second = Math.min(poses.length - 1, first + 1);
    return interpolate(poses[first], poses[second], at - first);
  });
}
const poleCombo = parsePoseList("POLE", "GW").map((pose) => ({ ...pose, weapon: "spear" }));
const ready = { ...runFixed[1], weapon: "spear", two: true, sa: -1.42, fx: 11, fy: -21, bx: 7, by: -16, ffx: 7, fbx: -7 };
const basicKeys = [
  ready,
  { ...ready, crouch: 4, fx: 14, fy: -22, sa: -0.7 },
  { ...ready, yaw: 2.5, crouch: 6, lean: 2, fx: 15, fy: -17, sa: 0.05, ffx: 9, fbx: -8 },
  { ...ready, yaw: 1.3, x: 1, crouch: 6, lean: 6, fx: 20, fy: -15, sa: 0.04, ffx: 12, fbx: -10, toeB: true },
  { ...ready, x: 2, crouch: 6, lean: 6, fx: 20, fy: -15, sa: 0.04, ffx: 12, fbx: -10, toeB: true },
];
const dashBase = { ...ready, crouch: 6, lean: 6, fx: 21, fy: -20, sa: 0, ffx: 12, fbx: -11, toeB: true };
const dashKeys = [
  { ...dashBase, x: -50, crouch: 8, wg: -6 }, { ...dashBase, x: -26, ghost: true },
  { ...dashBase, x: -1, ghost: true }, { ...dashBase, x: 20, crouch: 7, lean: 7, wg: 8, ghost: true },
  { ...dashBase, x: 21, crouch: 7, lean: 6, wg: 8 }, { ...dashBase, x: 20, crouch: 5, lean: 3, fx: 15, wg: 2, toeB: false },
];
const riseKeys = [
  { ...ready, x: -3, crouch: 7, lean: -4, fx: -2, fy: -24, sa: -1.0 },
  { ...ready, x: 0, crouch: 4, lean: 4, fx: 14, fy: -34, sa: -0.72, ffx: 11, fbx: -10 },
  { ...ready, x: 4, y: -9, crouch: 3, lean: 7, fx: 20, fy: -31, sa: -0.35, ffx: 12, fbx: -11, toeB: true },
  { ...ready, x: 6, y: -13, crouch: 2, lean: 3, fx: 17, fy: -27, sa: -0.2, ffx: 8, fbx: -7 },
];
const slamKeys = [
  { ...ready, crouch: 4, lean: -2, fx: 2, fy: -30, sa: -1.55, ffx: 8, fbx: -8 },
  { ...ready, y: -8, crouch: 2, lean: 0, fx: 13, fy: -35, sa: -1.1, ffx: 11, fbx: -11, toeB: true },
  { ...ready, y: -4, crouch: 11, lean: 9, fx: 19, fy: -8, sa: 0.8, ffx: 13, fbx: -11, toeB: true },
  { ...ready, crouch: 8, lean: 5, fx: 12, fy: -11, sa: 0.35, ffx: 8, fbx: -8 },
];
writeActorSheet("player-basic.png", resample(basicKeys, 12));
writeActorSheet("player-combo.png", poleCombo);
writeActorSheet("player-dash.png", resample(dashKeys, 12));
writeActorSheet("player-rise.png", resample(riseKeys, 12));
writeActorSheet("player-slam.png", resample(slamKeys, 12));

function writePng(name, width, height, pixels) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) pixels.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0); header.writeUInt32BE(height, 4); header[8] = 8; header[9] = 6;
  writeFileSync(new URL(`assets/${name}`, root), Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", header), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0)),
  ]));
}

function exportFx(name, module, options, frames = 18) {
  const size = 96, cols = 6, rows = Math.ceil(frames / cols), sheet = Buffer.alloc(size * cols * size * rows * 4);
  for (let index = 0; index < frames; index++) {
    const frame = createFrame(size, size, -48, -48);
    const fx = createFx(module, { seed: 7, ...options });
    const target = (index / (frames - 1)) * (module.meta.duration ?? 0.5);
    for (let t = 0; t < target - 1e-9; t += 1 / 30) fx.update(Math.min(1 / 30, target - t));
    fx.draw(frame);
    const rgba = Buffer.from(composite(frame, new Uint8ClampedArray(size * size * 4)));
    const col = index % cols, row = Math.floor(index / cols);
    for (let y = 0; y < size; y++) rgba.copy(sheet, ((row * size + y) * size * cols + col * size) * 4, y * size * 4, (y + 1) * size * 4);
  }
  writePng(name, size * cols, size * rows, sheet);
}

const cool = ["#20162d", "#443256", "#725884", "#a78bb5", "#d3c5d8", "#eee8f3", "#ffffff"];
const ember = ["#35191b", "#6d2a2b", "#a43b3d", "#d4644b", "#e8a26f", "#f3d09a", "#fff1cc"];
exportFx("player-slash-fx.png", slash, { radius: 31, a0: -2.65, a1: 0.82, sy: 0.75, W: 9, palette: cool, sparks: ["#ffffff", "#d9d0e9", "#a78bb5", "#725884"] });
exportFx("player-thrust-fx.png", thrust, { reach: 51, palette: cool, sparks: ["#ffffff", "#eee8f3", "#a78bb5", "#725884"] });
exportFx("player-sweep-fx.png", sweep, { palette: cool, sparks: ["#ffffff", "#eee8f3", "#a78bb5", "#725884"], stone: "#655772" });
exportFx("player-rise-fx.png", slash, { radius: 30, a0: -2.55, a1: 0.85, sy: 0.7, W: 9, angle: -0.72, palette: cool, sparks: ["#ffffff", "#eee8f3", "#a78bb5", "#725884"] });
exportFx("player-slam-fx.png", slash, { radius: 27, a0: -2.55, a1: 0.85, sy: 0.7, W: 10, angle: 1.05, palette: cool, sparks: ["#ffffff", "#eee8f3", "#a78bb5", "#725884"] });
exportFx("enemy-slash-fx.png", slash, { radius: 27, a0: -2.55, a1: 0.9, sy: 0.72, W: 8, palette: ember, sparks: ["#fff1cc", "#f3d09a", "#e8a26f", "#d4644b"] });
exportFx("impact-fx.png", hitSpark, { palette: ember, sparks: ["#fff1cc", "#f3d09a", "#e8a26f", "#d4644b"] });

console.log(`Exported ${RUN_FRAMES}-frame run_fixed, PixelFX editor spear combo, basic/dash/rise/slam poses, swipes, thrust, sweep and impact sheets.`);
