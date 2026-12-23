// node tools/mkrooms.mjs
// game/rooms/*.json (방 틀) 을 펼쳐서 검증하고 game/rooms/rooms_bundle.js 로 묶는다.
// 검증: 문/몹 자리/상자가 서 있을 수 있는 곳인지, 그리고 입구에서 걸어가고 뛰어서 닿을 수 있는지(게임과 같은 점프 값으로 시뮬레이션).
// game/rules/*.json 도 서로 참조가 맞는지 같이 검사한다.
import fs from "fs";

const RD = "game/rooms/", UD = "game/rules/";
const T = 8, SCW = 40, SCH = 23;
const files = fs.readdirSync(RD).filter(f => /^[A-Z]\d+\.json$/.test(f)).sort();
const tpls = files.map(f => JSON.parse(fs.readFileSync(RD + f, "utf8")));
let errors = 0;
const err = (id, m) => { errors++; console.log("  ✗ " + id + ": " + m); };

/* ---------- 격자 펼치기 ---------- */
function expand(t, on) {
  const cols = t.size[0] * SCW, rows = t.size[1] * SCH, rf = rows - 3;
  const g = Array.from({ length: rows }, () => Array(cols).fill("."));
  const R = (c, x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (x >= 0 && y >= 0 && x < cols && y < rows) g[y][x] = c; };
  R("#", 0, 0, cols - 1, 1); R("#", 0, 0, 1, rows - 1); R("#", cols - 2, 0, cols - 1, rows - 1); R("#", 0, rf, cols - 1, rows - 1);
  for (const op of t.ops) { if (op[5] && !on.has(op[5])) continue; R(op[0], op[1], op[2], op[3], op[4]); }
  for (const d of t.doors) {
    const y = d.y ?? rf - 5, h = d.h ?? 5;
    if (d.side === "L") R(".", 0, y, 1, y + h - 1);
    else if (d.side === "R") R(".", cols - 2, y, cols - 1, y + h - 1);
    else if (d.side === "U") R(".", d.x, 0, d.x + d.w - 1, 1);
    else if (d.side === "D") R(".", d.x, rf, d.x + d.w - 1, rows - 1);
  }
  return { g, cols, rows, rf };
}
const groupsOf = t => [...new Set(t.ops.filter(o => o[5]).map(o => o[5]).concat(t.hazards.filter(h => h.opt).map(h => h.opt)))];

/* ---------- 게임과 같은 이동 값으로 도달 가능성 검사 ---------- */
const GRAV = 760, JUMP = -245, RUN = 86, PW = 10, PH = 34;
function makeWorld(E) {
  const { g, cols, rows } = E;
  const ch = (x, y) => (x < 0 || x >= cols || y < 0) ? "#" : y >= rows ? "." : g[y][x];
  const solid = (x, y) => { const c = ch(x, y); return c === "#" || c === "~"; };
  const spot = (tx, ty) => {
    const c = ch(tx, ty); if (!(c === "#" || c === "~" || c === "-")) return false;
    for (let k = 1; k <= 5; k++) { if (solid(tx, ty - k)) return false; if (ch(tx, ty - k) === "^") return false; }
    return true;
  };
  return { ch, solid, spot, cols, rows };
}
function sim(W, tx0, ty0, o) {
  const { ch, solid, rows } = W;
  let x = tx0 * T + 4, y = ty0 * T, vy = 0, on = true, jumps = 2, leftAt = null, sj = false, dropT = 0, air = 0;
  if (o.drop) { y += 2; on = false; dropT = .25; leftAt = 0; }
  if (o.mode === "A") { vy = JUMP; on = false; jumps = 1; leftAt = 0; }
  for (let step = 0; step < 260; step++) {
    const t = step / 60, dirNow = (o.cut != null && t >= o.cut) ? 0 : o.d;
    if (on) {
      const cl = Math.floor((x - PW / 2 + .1) / T), cr = Math.floor((x + PW / 2 - .1) / T), row = Math.floor((y + .5) / T);
      let sup = false; for (let c = cl; c <= cr; c++) { const k = ch(c, row); if (k === "#" || k === "~" || k === "-") sup = true; }
      if (!sup) { on = false; leftAt = t; if (o.mode === "B") { vy = JUMP; jumps = 1; } }
    }
    if (!on && o.j2 != null && leftAt != null && !sj && jumps > 0 && t >= leftAt + o.j2 - 1e-9) { vy = JUMP; jumps--; sj = true; }
    // 가로
    const vx = dirNow * RUN;
    if (vx) {
      x += vx / 60;
      const side = vx > 0 ? x + PW / 2 : x - PW / 2, tx = Math.floor(side / T);
      for (let ty = Math.floor((y - PH + .01) / T); ty <= Math.floor((y - .01) / T); ty++) if (solid(tx, ty)) { x = vx > 0 ? tx * T - PW / 2 - .001 : (tx + 1) * T + PW / 2 + .001; break; }
    }
    if (!on) {
      air++;
      const py = y; vy += GRAV / 60; y += vy / 60; if (dropT > 0) dropT -= 1 / 60;
      const cl = Math.floor((x - PW / 2 + .1) / T), cr = Math.floor((x + PW / 2 - .1) / T);
      if (vy >= 0) {
        for (let ty = Math.ceil((py - 1e-6) / T); ty <= Math.floor(y / T); ty++) {
          let hit = false;
          for (let c = cl; c <= cr; c++) { const k = ch(c, ty); if (k === "#" || k === "~" || (k === "-" && dropT <= 0)) hit = true; }
          if (hit && ty * T >= py - 1e-6) { y = ty * T; vy = 0; on = true; jumps = 2; return air > 1 ? { tx: Math.floor(x / T), ty } : null; }
        }
      } else {
        const ty = Math.floor((y - PH) / T);
        for (let c = cl; c <= cr; c++) if (solid(c, ty)) { y = (ty + 1) * T + PH + .001; vy = 0; break; }
      }
      if (y > rows * T + 40) return { out: true };
    }
    // 가시
    for (let ty = Math.floor((y - PH + 1) / T); ty <= Math.floor((y - .5) / T); ty++) for (let c = Math.floor((x - 4) / T); c <= Math.floor((x + 4) / T); c++) if (ch(c, ty) === "^") return { dead: true };
  }
  return null;
}
function reach(E, start) {
  const W = makeWorld(E), key = (a, b) => a + "," + b, seen = new Set(), q = [];
  const push = (tx, ty) => { if (!W.spot(tx, ty)) return; const k = key(tx, ty); if (!seen.has(k)) { seen.add(k); q.push([tx, ty]); } };
  push(start[0], start[1]);
  const opts = [];
  for (const d of [-1, 0, 1]) for (const j2 of [null, .25, .4, .55]) for (const cut of [null, .4]) opts.push({ mode: "A", d, j2, cut });
  for (const d of [-1, 1]) for (const j2 of [null, .25, .4, .55]) for (const cut of [null, .4]) opts.push({ mode: "B", d, j2, cut });
  for (const d of [-1, 1]) for (const j2 of [null, .2, .4]) opts.push({ mode: "C", d, j2, cut: null });
  const drops = []; for (const d of [-1, 0, 1]) drops.push({ mode: "C", d, drop: true, cut: null });
  while (q.length) {
    const [tx, ty] = q.pop();
    push(tx - 1, ty); push(tx + 1, ty);
    const edge = !W.spot(tx - 1, ty) || !W.spot(tx + 1, ty);
    for (const o of opts) { if ((o.mode === "B" || o.mode === "C") && !edge) continue; const r = sim(W, tx, ty, o); if (r && r.tx != null) push(r.tx, r.ty); }
    if (W.ch(tx, ty) === "-") for (const o of drops) { const r = sim(W, tx, ty, o); if (r && r.tx != null) push(r.tx, r.ty); }
  }
  return { seen, W };
}

/* ---------- 틀 검증 ---------- */
const bundle = [];
const VALID = { doors: ["L", "R", "U", "D"], spawn: ["g", "a", "e", "b"] };
console.log("방 틀", tpls.length, "개");
for (const t of tpls) {
  const id = t.id, groups = groupsOf(t), before = errors;
  if (!["combat", "hazard", "elite", "memory", "shop", "rest", "boss"].includes(t.type)) err(id, "type 이상: " + t.type);
  if (!t.doors.length) err(id, "문이 없다");
  const variants = [new Set(), new Set(groups)];
  for (const [vi, on] of variants.entries()) {
    const tag = on.size ? "[변주 전부 켬]" : "[기본]";
    const E = expand(t, on), { g, cols, rows, rf } = E;
    // 문 위치
    for (const d of t.doors) {
      if (!VALID.doors.includes(d.side)) err(id, "문 side 이상");
      if ((d.side === "U" || d.side === "D") && (d.x == null || d.w == null)) err(id, "U/D 문은 x, w 필요");
      if (d.side === "L" || d.side === "R") { const y = d.y ?? rf - 5, h = d.h ?? 5; if (y < 2 || y + h > rf + (0)) { /* 바닥 위 */ } }
    }
    // 입구
    const d0 = t.doors[0]; let start = null; const W0 = makeWorld(E);
    if (d0.side === "L" || d0.side === "R") {
      const y = d0.y ?? rf - 5, h = d0.h ?? 5, sx = d0.side === "L" ? [2, 3, 4] : [cols - 3, cols - 4, cols - 5];
      for (const x of sx) if (W0.spot(x, y + h)) { start = [x, y + h]; break; }
    }
    if (!start) { err(id, tag + " 입구 문 앞에 설 자리가 없다"); continue; }
    const { seen, W } = reach(E, start);
    const has = (tx, ty) => seen.has(tx + "," + ty);
    // 문 도달
    for (const d of t.doors) {
      let ok = false;
      if (d.side === "L" || d.side === "R") { const y = (d.y ?? rf - 5) + (d.h ?? 5), xs = d.side === "L" ? [2, 3, 4] : [cols - 3, cols - 4, cols - 5]; ok = xs.some(x => has(x, y)); }
      else if (d.side === "U") { for (const k of seen) { const [x, y] = k.split(",").map(Number); if (y <= 9 && x >= d.x - 4 && x <= d.x + d.w + 3) ok = true; } }
      else if (d.side === "D") { for (const k of seen) { const [x, y] = k.split(",").map(Number); if (y === rf && x >= d.x - 3 && x <= d.x + d.w + 2) ok = true; } }
      if (!ok) err(id, tag + " 문 " + d.side + " 에 닿을 수 없다");
    }
    // 몹 자리, 소품
    for (const s of t.spawns) {
      if (!VALID.spawn.includes(s.k)) { err(id, "spawn k 이상"); continue; }
      if (s.k === "a") { if (W.ch(s.x, s.y) !== "." || W.solid(s.x, s.y - 1) || W.solid(s.x, s.y + 1)) err(id, tag + " 공중 자리 (" + s.x + "," + s.y + ") 가 막혔다"); continue; }
      if (!W.spot(s.x, s.y)) err(id, tag + " 몹 자리 (" + s.x + "," + s.y + ") 가 서 있을 수 없는 곳");
      else if (!has(s.x, s.y)) err(id, tag + " 몹 자리 (" + s.x + "," + s.y + ") 에 닿을 수 없다");
    }
    for (const p of t.props) {
      if (p.hidden) continue;
      if (!W.spot(p.x, p.y)) err(id, tag + " 소품 " + p.k + " (" + p.x + "," + p.y + ") 가 서 있을 수 없는 곳");
      else if (!has(p.x, p.y) && ![-1, 0, 1].some(dx => has(p.x + dx, p.y))) err(id, tag + " 소품 " + p.k + " 에 닿을 수 없다");
    }
    if (!on.size) {
      // 문이 바닥 위 높이에 있는지
      for (const d of t.doors) if (d.side === "L" || d.side === "R") { const y = d.y ?? rf - 5, h = d.h ?? 5; if (!W.solid(d.side === "L" ? 2 : cols - 3, y + h) && W.ch(d.side === "L" ? 2 : cols - 3, y + h) !== "-") err(id, "문 아래가 바닥이 아니다"); }
    }
    if (vi === 0) {
      const E0 = E;
      const opt = {}; for (const gname of groups) opt[gname] = t.ops.filter(o => o[5] === gname).map(o => [o[0], o[1], o[2], o[3], o[4]]);
      bundle.push({ id, type: t.type, name: t.name, size: t.size, cols, rows, rf, tags: t.tags, mirror: t.mirror, notes: t.notes,
        doors: t.doors, grid: E0.g.map(r => r.join("")), opt, spawns: t.spawns, props: t.props, hazards: t.hazards });
    }
  }
  console.log((errors === before ? "  ✓ " : "  ✗ ") + id + " " + t.name + " (" + t.size.join("x") + ", " + t.type + ", 변주그룹 " + (groups.join(",") || "없음") + ")");
}

/* ---------- 규칙 파일 검증 ---------- */
function loadRules() { const o = {}; if (!fs.existsSync(UD)) return o; for (const f of fs.readdirSync(UD).filter(f => f.endsWith(".json"))) o[f.replace(".json", "")] = JSON.parse(fs.readFileSync(UD + f, "utf8")); return o; }
const rules = loadRules();
if (Object.keys(rules).length) {
  console.log("규칙 파일", Object.keys(rules).join(", "));
  const ids = new Set(tpls.map(t => t.id)), types = new Set(tpls.map(t => t.type));
  const ICONS = new Set(["sword", "chest", "coin", "memory", "skull", "unknown", "heart"]);
  const R2 = (cond, m) => { if (!cond) err("규칙", m); };
  const mods = new Set((rules.modifiers?.modifiers || []).map(m => m.id)), affx = new Set((rules.elite_affixes?.affixes || []).map(m => m.id));
  const mobs = new Set(Object.keys(rules.encounters?.mobs || {})), kinds = new Set((rules.rewards?.rewards || []).map(r => r.id));
  for (const [ty, pool] of Object.entries(rules.template_pool?.pools || {})) {
    R2(types.has(ty), "template_pool: 알 수 없는 방 종류 " + ty);
    for (const p of pool) R2(ids.has(p.id), "template_pool: 없는 틀 " + p.id);
  }
  for (const m of rules.modifiers?.modifiers || []) { for (const x of m.exclude || []) R2(mods.has(x), "modifiers: " + m.id + " 의 exclude " + x + " 없음"); for (const ty of m.types || []) R2(types.has(ty), "modifiers: " + m.id + " 방 종류 " + ty + " 없음"); R2(m.weight > 0, "modifiers: " + m.id + " weight"); }
  for (const a of rules.elite_affixes?.affixes || []) for (const x of a.exclude || []) R2(affx.has(x), "elite_affixes: " + a.id + " 의 exclude " + x + " 없음");
  for (const [mid, m] of Object.entries(rules.encounters?.mobs || {})) R2(m.cost > 0 && ["g", "a"].includes(m.slot), "encounters: " + mid + " cost/slot");
  for (const w of rules.encounters?.waves || []) for (const mid of w.mix || []) R2(mobs.has(mid), "encounters: waves mix " + mid + " 없음");
  for (const r of rules.rewards?.rewards || []) R2(ICONS.has(r.icon), "rewards: " + r.id + " icon " + r.icon + " 없음");
  for (const [ty, w] of Object.entries(rules.rewards?.by_room || {})) { R2(types.has(ty), "rewards.by_room: 방 종류 " + ty); for (const k of Object.keys(w)) R2(kinds.has(k), "rewards.by_room: " + ty + " 보상 " + k + " 없음"); }
  for (const [ty, n] of Object.entries(rules.chapter_graph?.counts || {})) R2(types.has(ty), "chapter_graph.counts: " + ty);
  const byId = Object.fromEntries(tpls.map(t => [t.id, t]));
  const g = rules.chapter_graph || {};
  if (g.entry_template) R2(byId[g.entry_template.id], "chapter_graph: entry_template " + g.entry_template.id + " 없음");
  for (const id of g.layout?.fork_templates || []) { R2(byId[id], "chapter_graph: fork_templates " + id + " 없음"); if (byId[id]) R2(byId[id].doors.length >= 3, "chapter_graph: 갈림길 틀 " + id + " 는 문이 3개 이상이어야 한다"); }
  for (const c of g.constraints || []) { for (const ty of c.types || (c.type ? [c.type] : [])) R2(types.has(ty), "chapter_graph.constraints: " + ty); }
  const pooled = new Set(); for (const pool of Object.values(rules.template_pool?.pools || {})) for (const p of pool) { pooled.add(p.id); R2(p.min_depth <= p.max_depth, "template_pool: " + p.id + " 깊이 범위"); }
  for (const t of tpls) R2(pooled.has(t.id), "template_pool: 틀 " + t.id + " 가 어느 풀에도 없다");
  for (const ty of types) R2((rules.template_pool?.pools || {})[ty], "template_pool: 종류 " + ty + " 풀 없음");
  for (const a of rules.elite_affixes?.affixes || []) for (const m of a.applies_to || []) R2(mobs.has(m), "elite_affixes: " + a.id + " applies_to " + m + " 없음");
  for (const [ty, ic] of Object.entries(rules.rewards?.door_icons?.by_room_type || {})) { R2(types.has(ty), "rewards.door_icons: " + ty); R2(ICONS.has(ic), "rewards.door_icons: " + ic); }
  for (const ty of Object.keys(rules.modifiers?.chance?.by_room_type || {})) R2(types.has(ty), "modifiers.chance: " + ty);
  const c2 = rules.chapter2_living_dungeon;
  if (c2) {
    const lm = new Set((c2.modifiers || []).map(m => m.id)), lr = new Set((c2.living_rules || []).map(m => m.id));
    for (const m of c2.modifiers || []) { for (const x of m.exclude || []) R2(lm.has(x), "chapter2: " + m.id + " 의 exclude " + x + " 없음"); for (const ty of m.types || []) R2(types.has(ty), "chapter2: " + m.id + " 방 종류 " + ty); R2(m.weight > 0, "chapter2: " + m.id + " weight"); }
    for (const [mid, m] of Object.entries(c2.mobs || {})) R2(m.cost > 0 && ["g", "a", "w", "c"].includes(m.slot), "chapter2: 몹 " + mid + " cost/slot");
    const tr = c2.template_reuse || {};
    for (const k of ["pit_templates", "peristalsis_best", "vertical_templates", "memory_rooms"]) for (const id of tr[k] || []) R2(byId[id], "chapter2.template_reuse." + k + " 의 " + id + " 없음");
    if (tr.shop) R2(byId[tr.shop], "chapter2.template_reuse.shop " + tr.shop + " 없음");
    for (const id of tr.all_rooms || []) R2(lr.has(id), "chapter2.template_reuse.all_rooms: living_rules 에 " + id + " 없음");
    if (c2.boss) { R2(byId[c2.boss.template], "chapter2.boss.template " + c2.boss.template + " 없음"); R2((c2.boss.phases || []).length >= 2, "chapter2.boss: 단계가 2개 이상이어야 한다"); R2(Math.abs((c2.boss.phases || []).reduce((a, p) => a + p.hp_share, 0) - 1) < 1e-6, "chapter2.boss: hp_share 합이 1이 아니다"); }
    for (const [ty, n] of Object.entries(c2.graph_overrides?.counts || {})) R2(types.has(ty), "chapter2.graph_overrides.counts: " + ty);
  }
  const sumShare = (rules.encounters?.waves || []).reduce((a, w) => a + w.share, 0); R2(Math.abs(sumShare - 1) < 1e-6, "encounters: waves share 합이 1이 아니다(" + sumShare + ")");
}

fs.writeFileSync(RD + "rooms_bundle.js", "/* tools/mkrooms.mjs 가 만든다. 직접 고치지 말 것. */\nwindow.ROOM_TEMPLATES=" + JSON.stringify(bundle) + ";\n");
console.log("rooms_bundle.js", fs.statSync(RD + "rooms_bundle.js").size, "bytes");
if (errors) { console.log("\n오류 " + errors + "개"); process.exit(1); }
console.log("\n모두 통과");
