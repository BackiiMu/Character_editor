/** Fit a circle to points [x, y] (Kasa least squares) and return the arc they trace: { cx, cy, R, a0, a1 } (angles unwrapped in the direction of travel), or null if they are nearly straight. */
export function fitSwing(pts) {
  const n = pts.length;
  if (n < 3) return null;
  let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, sz = 0, sxz = 0, syz = 0;
  for (const [x, y] of pts) {
    const z = x * x + y * y;
    sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y; sz += z; sxz += x * z; syz += y * z;
  }
  // solve [sxx sxy sx; sxy syy sy; sx sy n] [A B C]^T = -[sxz syz sz]^T
  const M = [[sxx, sxy, sx, -sxz], [sxy, syy, sy, -syz], [sx, sy, n, -sz]];
  for (let c = 0; c < 3; c++) {
    let p = c;
    for (let r = c + 1; r < 3; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-9) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < 3; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      for (let k = c; k < 4; k++) M[r][k] -= f * M[c][k];
    }
  }
  const A = M[0][3] / M[0][0], B = M[1][3] / M[1][1], C = M[2][3] / M[2][2];
  const cx = -A / 2, cy = -B / 2, r2 = cx * cx + cy * cy - C;
  if (!(r2 > 4)) return null;
  const R = Math.sqrt(r2);
  let a0 = Math.atan2(pts[0][1] - cy, pts[0][0] - cx), prev = a0, a1 = a0;
  for (let i = 1; i < n; i++) {
    let a = Math.atan2(pts[i][1] - cy, pts[i][0] - cx);
    while (a - prev > Math.PI) a -= 2 * Math.PI;
    while (a - prev < -Math.PI) a += 2 * Math.PI;
    prev = a; a1 = a;
  }
  if (Math.abs(a1 - a0) < 0.35 || Math.abs(a1 - a0) > 5 || R > 140) return null;
  let err = 0;
  for (const [x, y] of pts) err = Math.max(err, Math.abs(Math.hypot(x - cx, y - cy) - R));
  return { cx, cy, R, a0, a1, err };
}
