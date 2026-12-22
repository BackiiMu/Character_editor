// node tools/check.mjs  — checks every example preset: feet below the floor, parts outside the canvas,
// hands that can't reach, hit frames whose swing can't be fitted, weapon length against body height.
import vm from "node:vm";
import fs from "node:fs";
const ctx = { console }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync("rig.bundle.js", "utf8") + ";this.PFX=PFX", ctx);
const { posed, posedParts, skeleton, shortfall, STAND, fitSwing, setWeapon } = ctx.PFX;
const app = fs.readFileSync("app.js", "utf8");
const a = app.indexOf("const R0="), b = app.indexOf("const PRESETS={"), c = app.indexOf(";\n", b);
const code = app.slice(a, c + 1).replace(/const /g, "var ");
const ta = app.indexOf("const TPL={"), tb = app.indexOf("\nlet WSEL");
const TPL = new Function(app.slice(ta, tb).replace("const TPL=", "return ") + "")();
for (const [n, k] of Object.entries({ "양날창": "glaive", "장창": "pole", "대검": "great", "소총": "rifle", "활": "bow" })) setWeapon(n, TPL[k]);
const LEGACY = new Set(["run", "run_fixed", "sword", "spear", "punch", "cleave"]); // from the original pixelfx poses: reported, not counted
const READY = { crouch: 3, fx: 11, fy: -21, bx: 9, by: -21, ffx: 7, fbx: -7 };
const PRESETS = new Function("STAND", "READY", "clone", code + ";return PRESETS")(STAND, READY, (o) => JSON.parse(JSON.stringify(o)));
const CANVAS = { x0: -90, x1: 80, y0: -94, y1: 16 }; // OX=900, OY=940 on a 1700x1100 canvas at 10px per pixel
const full = (p) => ({ ...STAND, thick: 0.72, ...p });
let bad = 0;
let legacy = false;
const say = (m) => { if (legacy) { console.log("  ~ " + m); return; } bad++; console.log("  ! " + m); };
for (const [name, frames] of Object.entries(PRESETS)) {
  legacy = LEGACY.has(name);
  console.log(`${name} (${frames.length} frames)${legacy ? " [legacy]" : ""}`);
  frames.forEach((f, i) => {
    const p = full(f), x = p.x || 0, y = p.y || 0;
    let low = -1e9, wlow = -1e9, minX = 1e9, maxX = -1e9, minY = 1e9;
    for (const pt of posedParts(p)) for (let n = 0; n < pt.n; n++) {
      const yy = pt.ys[n] + y, xx = pt.xs[n] + x;
      if (pt.name === "weapon" || pt.name === "offWeapon") wlow = Math.max(wlow, yy); else low = Math.max(low, yy);
      minX = Math.min(minX, xx); maxX = Math.max(maxX, xx); minY = Math.min(minY, yy);
    }
    if (low > 0) say(`frame ${i}: body below the floor by ${low}px`);
    if (wlow > 6) say(`frame ${i}: weapon below the floor by ${wlow}px`);
    if (minX < CANVAS.x0 || maxX > CANVAS.x1 || minY < CANVAS.y0) say(`frame ${i}: outside the canvas (x ${minX}..${maxX}, top ${minY})`);
    const sf = shortfall(p);
    if (sf > 1.5) say(`frame ${i}: hands ${sf.toFixed(1)}px short`);
  });
  const hand = (f) => skeleton(full(f)).joints.handN;
  frames.forEach((f, h) => {
    if (!f.hit || !f.weapon) return;
    const tip = (t) => { const j = Math.min(frames.length - 1, Math.floor(t + 1e-9)), u = t - j, A = full(frames[j]), B = full(frames[Math.min(frames.length - 1, j + 1)]); return A && [j, u, B]; };
    if (f.hit === "slash" || f.hit === "rise") {
      const tipAt = (t) => {
        const j = Math.min(frames.length - 1, Math.floor(t + 1e-9)), u = Math.min(1, t - j), A = full(frames[j]), B = full(frames[Math.min(frames.length - 1, j + 1)]);
        const P = { ...A }; for (const k of Object.keys(B)) if (typeof B[k] === "number" && typeof A[k] === "number") P[k] = A[k] + (B[k] - A[k]) * u;
        const hd = skeleton(P).joints.handN; let far = 0, tx = 0, ty = 0;
        for (const pt of posedParts(P)) if (pt.name === "weapon") for (let n = 0; n < pt.n; n++) { const d = Math.hypot(pt.xs[n] - hd[0], pt.ys[n] - hd[1]); if (d > far) { far = d; tx = pt.xs[n]; ty = pt.ys[n]; } }
        return [tx + (P.x || 0), ty + (P.y || 0)];
      };
      let fit = null;
      for (const back of [4, 3, 2, 1.5]) {
        const pts = []; for (let t = h; t >= Math.max(0, h - back) - 1e-9; t -= 0.25) pts.unshift(tipAt(t));
        let s = 0; for (let k = pts.length - 1; k > 0; k--) if (Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]) < 1.2) { s = k; break; }
        const ft = fitSwing(pts.slice(s)); if (ft && ft.err < 7) { fit = ft; break; }
      }
      if (!fit) say(`frame ${h}: hit "${f.hit}" has no swing arc that fits the blade tip within 7px (uses a fixed crescent instead)`);
    }
  });
}
// weapon length against body height (38px): a sanity range, not a rule
for (const w of ["sword", "greatsword", "dagger", "spear", "hammer", "scythe", "bow", "pistol", "launcher"]) {
  const q = { ...STAND, weapon: w, fx: 11, fy: -21, sa: 0, thick: 0.72 }, hd = skeleton(q).joints.handN; let m = 0;
  for (const pt of posedParts(q)) if (pt.name === "weapon") for (let n = 0; n < pt.n; n++) m = Math.max(m, Math.hypot(pt.xs[n] - hd[0], pt.ys[n] - hd[1]));
  console.log(`weapon ${w}: ${m.toFixed(0)}px = ${(m / 38 * 100).toFixed(0)}% of body height`);
}
console.log(bad ? `${bad} problem(s)` : "all clear");
process.exit(bad ? 1 : 0);
