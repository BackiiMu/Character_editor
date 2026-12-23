// node tools/mkgame.mjs — extracts the weapon templates and the motion presets from app.js into game/game_data.js
import fs from "node:fs";
import vm from "node:vm";
const ctx = { console }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync("rig.bundle.js", "utf8") + ";this.PFX=PFX", ctx);
const { STAND } = ctx.PFX;
const app = fs.readFileSync("app.js", "utf8");
const a = app.indexOf("const R0="), b = app.indexOf("const PRESETS={"), c = app.indexOf(";\n", b);
const code = app.slice(a, c + 1).replace(/const /g, "var ");
const ta = app.indexOf("const TPL={"), tb = app.indexOf("\nlet WSEL");
const TPL = new Function(app.slice(ta, tb).replace("const TPL=", "return "))();
const READY = { crouch: 3, fx: 11, fy: -21, bx: 9, by: -21, ffx: 7, fbx: -7 };
const P = new Function("STAND", "READY", "clone", code + ";return PRESETS")(STAND, READY, (o) => JSON.parse(JSON.stringify(o)));
const keep = ["run_fixed", "sword", "spear", "punch", "pole", "great", "gcharge", "sdash", "gdash", "scharge", "rifle", "bow"];
const out = { TPL, READY, STAND, PRESETS: Object.fromEntries(keep.map((k) => [k, P[k]])) };
fs.writeFileSync("game/game_data.js", "window.GAME_DATA=" + JSON.stringify(out) + ";\n");
console.log("game/game_data.js", fs.statSync("game/game_data.js").size, "bytes");
