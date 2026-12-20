// litho_geom.js  -  Lisa G Lithophane Builder geometry engine
// Everything here is plain maths (no browser bits), so it can be tested in node.
// Units are mm. Models come out in PRINT orientation, Z up:
//   flat panels lie flat (relief on top), everything else stands upright.

export const PRINTERS = [
  { name: "Bambu P2S", x: 256, y: 256, z: 256 },
  { name: "Bambu A1 mini", x: 180, y: 180, z: 180 },
  { name: "Kobra 3 Max", x: 420, y: 420, z: 500 },
];

export const PLA_DENSITY = 1.24; // g per cm3

// ---------------------------------------------------------------- polygons + distance
export function sdPoly(P, x, y) {
  const n = P.length >> 1;
  let dx = x - P[0], dy = y - P[1];
  let d = dx * dx + dy * dy, s = 1;
  for (let i = 0, j = n - 1; i < n; j = i, i++) {
    const ax = P[2 * i], ay = P[2 * i + 1];
    const ex = P[2 * j] - ax, ey = P[2 * j + 1] - ay;
    const wx = x - ax, wy = y - ay;
    let t = (wx * ex + wy * ey) / (ex * ex + ey * ey || 1e-12);
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const bx = wx - ex * t, by = wy - ey * t;
    const dd = bx * bx + by * by;
    if (dd < d) d = dd;
    const c1 = y >= ay, c2 = y < P[2 * j + 1], c3 = ex * wy > ey * wx;
    if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
  }
  return s * Math.sqrt(d);
}

function fitBox(pts, W, H, cx = 0, cy = 0) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (let i = 0; i < pts.length; i += 2) {
    x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]);
    y0 = Math.min(y0, pts[i + 1]); y1 = Math.max(y1, pts[i + 1]);
  }
  const sx = W / (x1 - x0), sy = H / (y1 - y0), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  const out = new Float64Array(pts.length);
  for (let i = 0; i < pts.length; i += 2) {
    out[i] = (pts[i] - mx) * sx + cx;
    out[i + 1] = (pts[i + 1] - my) * sy + cy;
  }
  return out;
}

function ccw(P) { // make sure the outline runs anticlockwise
  let a = 0;
  const n = P.length >> 1;
  for (let i = 0, j = n - 1; i < n; j = i, i++) a += (P[2 * j] * P[2 * i + 1] - P[2 * i] * P[2 * j + 1]);
  if (a >= 0) return P;
  const o = new Float64Array(P.length);
  for (let i = 0; i < n; i++) { o[2 * i] = P[2 * (n - 1 - i)]; o[2 * i + 1] = P[2 * (n - 1 - i) + 1]; }
  return o;
}

export function circlePoly(cx, cy, rx, ry = rx, n = 96) {
  const p = new Float64Array(n * 2);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    p[2 * i] = cx + rx * Math.cos(a);
    p[2 * i + 1] = cy + ry * Math.sin(a);
  }
  return p;
}

export const SHAPES = {
  rect: "Rectangle",
  rounded: "Rounded rectangle",
  circle: "Circle / oval",
  heart: "Heart",
  star: "Star",
  hexagon: "Hexagon",
  arch: "Arch window",
  cloud: "Cloud",
  custom: "My own shape (PNG / SVG silhouette)",
};

// Outline polygon for a built-in shape, filling a W x H box centred on 0,0.
export function shapePoly(kind, W, H, cornerR = 8) {
  const pts = [];
  if (kind === "rect") return ccw(new Float64Array([-W / 2, -H / 2, W / 2, -H / 2, W / 2, H / 2, -W / 2, H / 2]));
  if (kind === "rounded") {
    const r = Math.max(0.5, Math.min(cornerR, W / 2 - 0.01, H / 2 - 0.01));
    const cs = [[W / 2 - r, -H / 2 + r, -Math.PI / 2], [W / 2 - r, H / 2 - r, 0], [-W / 2 + r, H / 2 - r, Math.PI / 2], [-W / 2 + r, -H / 2 + r, Math.PI]];
    for (const [cx, cy, a0] of cs) for (let k = 0; k <= 16; k++) {
      const a = a0 + (k / 16) * Math.PI / 2;
      pts.push(cx + r * Math.cos(a), cy + r * Math.sin(a));
    }
    return ccw(new Float64Array(pts));
  }
  if (kind === "circle") return ccw(circlePoly(0, 0, W / 2, H / 2, 192));
  if (kind === "heart") {
    for (let k = 0; k < 240; k++) {
      const t = (k / 240) * Math.PI * 2;
      pts.push(16 * Math.sin(t) ** 3, 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    }
    return ccw(fitBox(pts, W, H));
  }
  if (kind === "star") {
    for (let k = 0; k < 10; k++) {
      const a = Math.PI / 2 + (k / 10) * Math.PI * 2, r = k % 2 ? 0.45 : 1;
      pts.push(r * Math.cos(a), r * Math.sin(a));
    }
    return ccw(fitBox(pts, W, H));
  }
  if (kind === "hexagon") {
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; pts.push(Math.cos(a), Math.sin(a)); }
    return ccw(fitBox(pts, W, H));
  }
  if (kind === "arch") {
    const r = W / 2, top = H / 2 - r;
    pts.push(-W / 2, -H / 2, W / 2, -H / 2);
    for (let k = 0; k <= 48; k++) { const a = (k / 48) * Math.PI; pts.push(r * Math.cos(a), top + r * Math.sin(a)); }
    return ccw(new Float64Array(pts));
  }
  if (kind === "cloud") {
    const bumps = [[-0.55, -0.1, 0.42], [-0.15, 0.25, 0.5], [0.35, 0.18, 0.45], [0.62, -0.12, 0.36], [0.05, -0.25, 0.45]];
    for (let k = 0; k < 360; k++) {
      const a = (k / 360) * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a);
      let best = 0; // furthest point along the ray that is inside any bump
      for (const [cx, cy, r] of bumps) {
        const b = cx * dx + cy * dy, c = cx * cx + cy * cy - r * r, disc = b * b - c;
        if (disc >= 0) best = Math.max(best, b + Math.sqrt(disc));
      }
      pts.push(dx * best, dy * best);
    }
    return ccw(fitBox(pts, W, H));
  }
  return ccw(new Float64Array([-W / 2, -H / 2, W / 2, -H / 2, W / 2, H / 2, -W / 2, H / 2]));
}

// ---------------------------------------------------------------- distance field from a silhouette
function edt1d(f, n, d, v, z) {
  let k = 0;
  v[0] = 0; z[0] = -1e20; z[1] = 1e20;
  for (let q = 1; q < n; q++) {
    let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
    k++; v[k] = q; z[k] = s; z[k + 1] = 1e20;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    d[q] = (q - v[k]) * (q - v[k]) + f[v[k]];
  }
}
function edt2d(seed, w, h) { // seed: 1 where distance is 0
  const INF = 1e20, g = new Float64Array(w * h);
  for (let i = 0; i < w * h; i++) g[i] = seed[i] ? 0 : INF;
  const m = Math.max(w, h), f = new Float64Array(m), d = new Float64Array(m), v = new Int32Array(m), z = new Float64Array(m + 1);
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) f[y] = g[y * w + x];
    edt1d(f, h, d, v, z);
    for (let y = 0; y < h; y++) g[y * w + x] = d[y];
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) f[x] = g[y * w + x];
    edt1d(f, w, d, v, z);
    for (let x = 0; x < w; x++) g[y * w + x] = d[x];
  }
  return g;
}

// mask: Uint8Array (1 = inside), mw x mh, row 0 = TOP of the picture.
// Returns a distance function in mm for a shape stretched to W x H centred on 0,0.
export function maskSdf(mask, mw, mh, W, H) {
  const pad = 2, w = mw + pad * 2, h = mh + pad * 2;
  const inside = new Uint8Array(w * h), outside = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const mx = x - pad, my = y - pad;
    const v = mx >= 0 && my >= 0 && mx < mw && my < mh ? mask[my * mw + mx] : 0;
    inside[y * w + x] = v; outside[y * w + x] = v ? 0 : 1;
  }
  const dIn = edt2d(inside, w, h), dOut = edt2d(outside, w, h);
  const sd = new Float32Array(w * h);
  const px = Math.min(W / mw, H / mh), sx = W / mw, sy = H / mh;
  for (let i = 0; i < w * h; i++) sd[i] = inside[i] ? -(Math.sqrt(dOut[i]) - 0.5) : Math.sqrt(dIn[i]) - 0.5;
  return (x, y) => {
    const fx = (x + W / 2) / sx - 0.5 + pad, fy = (H / 2 - y) / sy - 0.5 + pad;
    if (fx < 0 || fy < 0 || fx > w - 1 || fy > h - 1) {
      const ox = Math.max(0, -fx, fx - (w - 1)), oy = Math.max(0, -fy, fy - (h - 1));
      return (Math.hypot(ox, oy) + pad) * px + 1;
    }
    const x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = Math.min(x0 + 1, w - 1), y1 = Math.min(y0 + 1, h - 1);
    const tx = fx - x0, ty = fy - y0;
    const a = sd[y0 * w + x0] * (1 - tx) + sd[y0 * w + x1] * tx;
    const b = sd[y1 * w + x0] * (1 - tx) + sd[y1 * w + x1] * tx;
    return (a * (1 - ty) + b * ty) * px;
  };
}

// ---------------------------------------------------------------- picture -> thickness
export function thicknessFromLight(L, p) {
  L = L < 0 ? 0 : L > 1 ? 1 : L;
  const span = p.tMax - p.tMin;
  if (p.mapping === "natural") {
    const k = p.lightK || 1.2;
    const Tr = Math.exp(-k * span);
    const T = Tr + (1 - Tr) * L;
    return p.tMin - Math.log(T) / k;
  }
  return p.tMin + span * (1 - L);
}

function litColour(t, p, c = 0, m = 0, y = 0) {
  const k = p.lightK || 1.2;
  let g = Math.exp(-k * Math.max(0, t - p.tMin));
  g = Math.min(1, 1.08 * Math.pow(g, 0.75));
  // v2.0.0: cool plain white is the default (Lisa's USB puck lights); warm white LED only if picked
  let r = 0.95 * g, gr = 0.98 * g, b = g;
  if (p.lightTone === "warm") { r = 1.0 * g; gr = 0.88 * g * g ** 0.15; b = 0.66 * g * g ** 0.35; }
  if (c || m || y) {
    const a = -Math.log(0.15) / Math.max(0.05, p.colourMax || 0.6);
    r *= Math.exp(-a * c); gr *= Math.exp(-a * m); b *= Math.exp(-a * y);
  }
  return [r, gr, b];
}

// ---------------------------------------------------------------- the one mesh builder
// A grid of cells (nx by ny). Each cell that is "in" becomes a little column between
// the lo and hi surfaces. Walls go round the edge of the in-cells, so the result is
// always closed (watertight). place(i, j, h) turns grid position + height into x,y,z.
export function buildSlab({ nx, ny, wrap = false, inCell, lo, hi, place }) {
  const NV = (nx + 1) * (ny + 1);
  const map = new Int32Array(NV * 2).fill(-1);
  const pos = [];
  const idx = [];
  const vgrid = [];
  const tmp = [0, 0, 0];
  const V = (i, j, layer) => {
    if (wrap && i === nx) i = 0;
    const g = j * (nx + 1) + i, key = g * 2 + layer;
    let id = map[key];
    if (id < 0) {
      id = pos.length / 3;
      map[key] = id;
      place(i, j, layer ? hi[g] : lo[g], tmp);
      pos.push(tmp[0], tmp[1], tmp[2]);
      vgrid.push(g);
    }
    return id;
  };
  const isIn = (i, j) => {
    if (wrap) i = (i + nx) % nx;
    if (i < 0 || j < 0 || i >= nx || j >= ny) return false;
    return inCell[j * nx + i] === 1;
  };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    if (inCell[j * nx + i] !== 1) continue;
    const a1 = V(i, j, 1), b1 = V(i + 1, j, 1), c1 = V(i + 1, j + 1, 1), d1 = V(i, j + 1, 1);
    const a0 = V(i, j, 0), b0 = V(i + 1, j, 0), c0 = V(i + 1, j + 1, 0), d0 = V(i, j + 1, 0);
    idx.push(a1, b1, c1, a1, c1, d1);          // top (hi)
    idx.push(a0, c0, b0, a0, d0, c0);          // bottom (lo)
    if (!isIn(i - 1, j)) idx.push(a0, a1, d1, a0, d1, d0);   // left wall
    if (!isIn(i + 1, j)) idx.push(b0, c1, b1, b0, c0, c1);   // right wall
    if (!isIn(i, j - 1)) idx.push(a0, b0, b1, a0, b1, a1);   // bottom-edge wall
    if (!isIn(i, j + 1)) idx.push(d0, c1, c0, d0, d1, c1);   // top-edge wall
  }
  return { pos: new Float32Array(pos), idx: new Uint32Array(idx), vgrid: new Int32Array(vgrid) };
}

// close up cells that only touch at a corner (makes the edges clean and manifold)
function fixPinches(inCell, nx, ny, score, remove = false) {
  for (let pass = 0; pass < 20; pass++) {
    let changed = 0;
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = inCell[j * nx + i], b = inCell[j * nx + i + 1], c = inCell[(j + 1) * nx + i], d = inCell[(j + 1) * nx + i + 1];
      if (remove && ((a && d && !b && !c) || (b && c && !a && !d))) {
        inCell[a ? j * nx + i : j * nx + i + 1] = 0; changed++;
      } else if (a && d && !b && !c) {
        const kb = j * nx + i + 1, kc = (j + 1) * nx + i;
        inCell[score[kb] <= score[kc] ? kb : kc] = 1; changed++;
      } else if (b && c && !a && !d) {
        const ka = j * nx + i, kd = (j + 1) * nx + i + 1;
        inCell[score[ka] <= score[kd] ? ka : kd] = 1; changed++;
      }
    }
    if (!changed) break;
  }
}

// distance on a grid, exact near the edge, interpolated far from it (fast for long outlines)
function sdfOnGrid(fn, x0, y0, cell, nx, ny) {
  const W = nx + 1, H = ny + 1, out = new Float32Array(W * H);
  const step = 4, cw = Math.ceil(nx / step) + 1, ch = Math.ceil(ny / step) + 1;
  const coarse = new Float32Array(cw * ch);
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) coarse[j * cw + i] = fn(x0 + i * step * cell, y0 + j * step * cell);
  const near = step * cell * 1.6;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const ci = i / step, cj = j / step, i0 = Math.min(Math.floor(ci), cw - 2), j0 = Math.min(Math.floor(cj), ch - 2);
    const tx = ci - i0, ty = cj - j0;
    const a = coarse[j0 * cw + i0] * (1 - tx) + coarse[j0 * cw + i0 + 1] * tx;
    const b = coarse[(j0 + 1) * cw + i0] * (1 - tx) + coarse[(j0 + 1) * cw + i0 + 1] * tx;
    const est = a * (1 - ty) + b * ty;
    out[j * W + i] = Math.abs(est) > near ? est : fn(x0 + i * cell, y0 + j * cell);
  }
  return out;
}

// ---------------------------------------------------------------- FLAT panels
// p: {W, H, shape, cornerR, frameW, frameT, tMin, tMax, mapping, holes ('none'|'one'|'two'),
//     holeD, tab, tabD, foot, footH, mirror, colour, colourMax, layerH, cell}
// pic: {light(slot,u,v) -> 0..1, rgb(slot,u,v) -> [r,g,b]}; customSdf: fn for 'custom' shape
export function flatLayout(p) {
  const fw = Math.max(0, p.frameW || 0);
  return { slots: [{ w: Math.max(1, p.W - 2 * fw), h: Math.max(1, p.H - 2 * fw) }] };
}

export function buildFlat(p, pic, customSdf) {
  const W = p.W, H = p.H, fw = Math.max(0, p.frameW || 0);
  const tMax = p.tMax, frameT = Math.max(p.frameT || tMax, p.tMin);
  const cell = p.cell;
  const outline = p.outlinePoly ? ccw(new Float64Array(p.outlinePoly)) : p.shape === "custom" && customSdf ? null : shapePoly(p.shape, W, H, p.cornerR);
  const shapeD = outline ? (x, y) => sdPoly(outline, x, y) : customSdf;

  // extras: holes, keyring tab, flat foot
  const holes = [];
  const holeR = (p.holeD || 4) / 2, ring = Math.max(1.6, fw / 2);
  const findTop = (x) => { // walk down from the top until we're well inside
    for (let y = H / 2 + 1; y > -H / 2; y -= 0.25) if (shapeD(x, y) < -(holeR + ring)) return y;
    return null;
  };
  let tab = null;
  if (p.tab) {
    const r = (p.tabD || 14) / 2;
    let top = H / 2;
    for (let y = H / 2 + 1; y > -H / 2; y -= 0.25) if (shapeD(0, y) < 0) { top = y; break; }
    tab = { x: 0, y: top + r * 0.55, r };
    holes.push({ x: 0, y: tab.y + r * 0.1, r: Math.min(holeR, r - 2) });
  } else if (p.holes === "one") {
    const y = findTop(0); if (y !== null) holes.push({ x: 0, y, r: holeR });
  } else if (p.holes === "two") {
    for (const x of [-W * 0.3, W * 0.3]) { const y = findTop(x); if (y !== null) holes.push({ x, y, r: holeR }); }
  }
  let foot = null;
  if (p.foot) {
    // flat bottom so it stands in a slot: a strip under the lowest point
    let low = -H / 2;
    for (let y = -H / 2 - 1; y < H / 2; y += 0.25) if (shapeD(0, y) < 0) { low = y; break; }
    const fwid = Math.max(10, (p.footW || 0.5) * W), fh = p.footH || 6;
    foot = { x0: -fwid / 2, x1: fwid / 2, y0: low - fh + 2, y1: low + Math.max(4, fh) };
    // v1.8.4: snap-off foot - a block just under the point, joined by a short 6 mm neck. Print standing on it,
    // then snip the neck with flush cutters and sand the point. Nothing has to hide a foot in the lamp.
    if (p.footSnap) { foot = { x0: -fwid / 2, x1: fwid / 2, y0: low - fh - 1.2, y1: low - 1.2, neck: { x0: -3, x1: 3, y0: low - 1.4, y1: low + 1.6 } }; }
  }
  const outerD = (x, y) => {
    let d = shapeD(x, y);
    if (tab) d = Math.min(d, Math.hypot(x - tab.x, y - tab.y) - tab.r);
    if (foot) {
      const box = (b) => { const dx = Math.max(b.x0 - x, x - b.x1), dy = Math.max(b.y0 - y, y - b.y1); return dx > 0 && dy > 0 ? Math.hypot(dx, dy) : Math.max(dx, dy); };
      d = Math.min(d, box(foot));
      if (foot.neck) d = Math.min(d, box(foot.neck));
    }
    for (const h of holes) d = Math.max(d, -(Math.hypot(x - h.x, y - h.y) - h.r));
    return d;
  };

  // grid covering everything
  let bx0 = -W / 2, bx1 = W / 2, by0 = -H / 2, by1 = H / 2;
  if (tab) by1 = Math.max(by1, tab.y + tab.r);
  if (foot) by0 = Math.min(by0, foot.y0);
  bx0 -= cell * 2; bx1 += cell * 2; by0 -= cell * 2; by1 += cell * 2;
  const nx = Math.ceil((bx1 - bx0) / cell), ny = Math.ceil((by1 - by0) / cell);
  const NV = (nx + 1) * (ny + 1);
  const dV = sdfOnGrid(outerD, bx0, by0, cell, nx, ny);
  const dS = sdfOnGrid(shapeD, bx0, by0, cell, nx, ny);

  const inCell = new Uint8Array(nx * ny), score = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const g = j * (nx + 1) + i;
    const s = (dV[g] + dV[g + 1] + dV[g + nx + 1] + dV[g + nx + 2]) / 4;
    score[j * nx + i] = s;
    inCell[j * nx + i] = s < 0 ? 1 : 0;
  }
  fixPinches(inCell, nx, ny, score);

  // smooth the outline: nudge edge points onto the true outline
  const X = new Float32Array(NV), Y = new Float32Array(NV);
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { X[j * (nx + 1) + i] = bx0 + i * cell; Y[j * (nx + 1) + i] = by0 + j * cell; }
  const cellIn = (i, j) => i >= 0 && j >= 0 && i < nx && j < ny && inCell[j * nx + i] === 1;
  const lim = cell * 0.45, e = cell * 0.05;
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const a = cellIn(i - 1, j - 1), b = cellIn(i, j - 1), c = cellIn(i - 1, j), d = cellIn(i, j);
    const n = a + b + c + d;
    if (n === 0 || n === 4) continue;
    const g = j * (nx + 1) + i;
    let x = X[g], y = Y[g];
    for (let it = 0; it < 2; it++) {
      const f = outerD(x, y);
      const gx = (outerD(x + e, y) - outerD(x - e, y)) / (2 * e), gy = (outerD(x, y + e) - outerD(x, y - e)) / (2 * e);
      const gg = gx * gx + gy * gy;
      if (gg < 1e-6) break;
      x -= f * gx / gg; y -= f * gy / gg;
    }
    let mx = x - X[g], my = y - Y[g];
    const ml = Math.hypot(mx, my);
    if (ml > lim) { mx *= lim / ml; my *= lim / ml; }
    X[g] += mx; Y[g] += my;
  }

  // thickness per grid point
  const lx0 = -W / 2 + fw, ly0 = -H / 2 + fw, lw = Math.max(1, W - 2 * fw), lh = Math.max(1, H - 2 * fw);
  const T = new Float32Array(NV), C = p.colour ? new Float32Array(NV) : null,
    M = p.colour ? new Float32Array(NV) : null, Yc = p.colour ? new Float32Array(NV) : null;
  const q = p.layerH || 0.08, cMax = p.colourMax || 0.6;
  const isLitho = p.flatTopSlope ? new Uint8Array(NV) : null;
  for (let g = 0; g < NV; g++) {
    const x = X[g], y = Y[g];
    let litho = dS[g] + fw < 0;
    if (litho) for (const h of holes) if (Math.hypot(x - h.x, y - h.y) < h.r + ring) { litho = false; break; }
    if (!litho) { T[g] = frameT; continue; }
    let u = (x - lx0) / lw, v = (y - ly0) / lh;
    if (p.mirror) u = 1 - u;
    T[g] = thicknessFromLight(pic.light(0, u, v), p);
    if (isLitho) isLitho[g] = 1;
    if (C) {
      const [r, gg, b] = pic.rgb(0, u, v);
      let c = 1 - r, m = 1 - gg, yy = 1 - b;
      const k = Math.min(c, m, yy);
      c -= k; m -= k; yy -= k;
      C[g] = Math.round((c * cMax) / q) * q; M[g] = Math.round((m * cMax) / q) * q; Yc[g] = Math.round((yy * cMax) / q) * q;
    }
  }

  // v2.2.2: panels that print standing up (+Y is up on the printer): picture just under any border slopes up
  // to the border at 45 degrees, so the border is never a flat overhang (it printed stringy on Lisa's cube).
  // Works for any shape. The border itself, and so the slot fit, is unchanged.
  if (isLitho) for (let i = 0; i <= nx; i++) {
    let edgeY = null;
    for (let j = ny; j >= 0; j--) {
      const g = j * (nx + 1) + i;
      if (!isLitho[g]) { edgeY = Y[g]; continue; }
      if (edgeY === null) continue;
      const d = edgeY - Y[g];
      if (d < frameT) T[g] = Math.max(T[g], frameT - Math.max(0, d)); else edgeY = null;
    }
  }
  const place = (i, j, h, o) => { const g = j * (nx + 1) + i; o[0] = X[g]; o[1] = Y[g]; o[2] = h; };
  const parts = [];
  const lit = (mesh, tFn) => {
    const col = new Float32Array(mesh.vgrid.length * 3);
    for (let k = 0; k < mesh.vgrid.length; k++) {
      const g = mesh.vgrid[k];
      const rgb = tFn(g);
      col[3 * k] = rgb[0]; col[3 * k + 1] = rgb[1]; col[3 * k + 2] = rgb[2];
    }
    mesh.lit = col;
    return mesh;
  };
  if (!C) {
    const lo = new Float32Array(NV), hi = T;
    const mesh = buildSlab({ nx, ny, inCell, lo, hi, place });
    parts.push({ name: "Lithophane", role: "litho", colour: "#f5f5f3", ...lit(mesh, (g) => litColour(T[g], p)) });
  } else {
    const z1 = new Float32Array(NV), z2 = new Float32Array(NV), z3 = new Float32Array(NV), z4 = new Float32Array(NV), z0 = new Float32Array(NV);
    for (let g = 0; g < NV; g++) { z1[g] = C[g]; z2[g] = z1[g] + M[g]; z3[g] = z2[g] + Yc[g]; z4[g] = z3[g] + T[g]; }
    const layers = [["Cyan", "#00a8d6", z0, z1], ["Magenta", "#d6006e", z1, z2], ["Yellow", "#f2d200", z2, z3]];
    for (const [nm, colr, lo, hi] of layers) {
      const ic = new Uint8Array(nx * ny);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        if (!inCell[j * nx + i]) continue;
        const g = j * (nx + 1) + i;
        const t = Math.min(hi[g] - lo[g], hi[g + 1] - lo[g + 1], hi[g + nx + 1] - lo[g + nx + 1], hi[g + nx + 2] - lo[g + nx + 2]);
        if (t > 1e-4) ic[j * nx + i] = 1;
      }
      fixPinches(ic, nx, ny, null, true);
      const mesh = buildSlab({ nx, ny, inCell: ic, lo, hi, place });
      if (mesh.idx.length) parts.push({ name: nm, role: "colour", colour: colr, ...lit(mesh, (g) => litColour(T[g], p, C[g], M[g], Yc[g])) });
    }
    const mesh = buildSlab({ nx, ny, inCell, lo: z3, hi: z4, place });
    parts.unshift({ name: "White", role: "litho", colour: "#f5f5f3", ...lit(mesh, (g) => litColour(T[g], p, C[g], M[g], Yc[g])) });
  }
  // lowest point of the outline (for stands)
  let minY = Infinity, maxY = -Infinity, minX = Infinity, maxX = -Infinity;
  for (const pt of parts) for (let k = 0; k < pt.pos.length; k += 3) {
    minX = Math.min(minX, pt.pos[k]); maxX = Math.max(maxX, pt.pos[k]);
    minY = Math.min(minY, pt.pos[k + 1]); maxY = Math.max(maxY, pt.pos[k + 1]);
  }
  return { parts, orient: "flat", info: { frameT, minX, maxX, minY, maxY, holes, foot, tab } };
}

// ---------------------------------------------------------------- BAND shapes (curved, cylinder, polygon, globe)
// Works out sizes, then where each photo slot sits.
export function bandLayout(p) {
  const tOut = Math.max(p.tMax, p.rimT || p.tMax);
  const nPh = Math.max(1, p.mode === "polygon" ? p.sides : (p.photos || 1));
  let R = 0, Lu = 0, Lv = p.H, A = 0, a = 0, side = 0, latB = 0, latT = 0, Hc = 0;
  if (p.mode === "cylinder") { R = Math.max(5, p.D / 2 - tOut); Lu = 2 * Math.PI * R; }
  if (p.mode === "polygon") {
    a = Math.max(5, p.Wf / 2 - tOut);
    side = 2 * a * Math.tan(Math.PI / p.sides);
    Lu = side * p.sides;
  }
  if (p.mode === "curved") {
    A = (Math.max(10, Math.min(359, p.angle)) * Math.PI) / 180;
    Lu = p.W; R = Lu / A;
  }
  if (p.mode === "roundrect") {   // v1.8.3: rounded-rectangle shade (follows a word lamp's shape)
    a = Math.max(10, p.W / 2 - tOut);
    side = Math.max(10, (p.Dp || 80) / 2 - tOut);          // reused: half-depth of the inner path
    R = Math.max(1, Math.min((p.cornerRR || 20) - tOut, a - 0.5, side - 0.5));
    Lu = 4 * (a - R) + 4 * (side - R) + 2 * Math.PI * R;
  }
  let ovT = null;
  if (p.mode === "oval") {   // v1.8.6: oval (elliptical) drum shade; a/side = inner half-width/half-depth
    a = Math.max(10, p.W / 2 - tOut);
    side = Math.max(10, Math.min(a, (p.Dp || 80) / 2 - tOut));
    const n = 2048; ovT = new Float64Array(n + 1);
    for (let k = 1; k <= n; k++) {
      const t0 = -Math.PI / 2 + ((k - 1) / n) * 2 * Math.PI, t1 = -Math.PI / 2 + (k / n) * 2 * Math.PI;
      ovT[k] = ovT[k - 1] + Math.hypot(a * (Math.cos(t1) - Math.cos(t0)), side * (Math.sin(t1) - Math.sin(t0)));
    }
    Lu = ovT[n];
  }
  if (p.mode === "globe") {
    R = Math.max(10, p.D / 2 - tOut);
    const ro = Math.min(R * 0.98, Math.max(2, (p.openD || 60) / 2));
    const rv = Math.min(R * 0.9, Math.max(0.6, (p.ventD || 0) / 2));
    latB = -Math.acos(ro / R); latT = Math.acos(rv / R);
    Hc = Math.max(0, p.collarH || 0);
    Lu = 2 * Math.PI * R;
    Lv = Hc + R * (latT - latB);
  }
  const rimB = p.mode === "globe" ? Hc + (p.rimBottom || 0) : (p.rimBottom || 0);
  const rimT = p.rimTop || 0;
  const div = Math.max(0, p.mode === "polygon" ? p.corner || 0 : p.divider || 0);
  const sideRim = p.mode === "curved" ? Math.max(0, p.sideRim || 0) : 0;
  const slots = [];
  if (p.mode === "curved") {
    const sw = (Lu - 2 * sideRim - (nPh - 1) * div) / nPh;
    for (let k = 0; k < nPh; k++) { const u0 = sideRim + k * (sw + div); slots.push({ u0, u1: u0 + sw }); }
  } else {
    const per = Lu / nPh;
    for (let k = 0; k < nPh; k++) slots.push({ u0: k * per + div / 2, u1: (k + 1) * per - div / 2 });
  }
  const v0 = rimB, v1 = Lv - rimT;
  const ph = Math.max(1, v1 - v0);
  return {
    tOut, R, Lu, Lv, A, a, side, latB, latT, Hc, v0, v1, nPh, ovT,
    slots: slots.map((s) => ({ ...s, w: Math.max(1, s.u1 - s.u0), h: ph })),
  };
}

export function buildBand(p, pic) {
  const L = bandLayout(p);
  const cell = p.cell;
  let nx = Math.max(12, Math.round(L.Lu / cell));
  if (p.mode === "polygon") nx = Math.max(p.sides * 4, Math.round(nx / p.sides) * p.sides); // corners land on grid points
  let ny, rowS;
  if (p.mode === "globe") {
    const nc = L.Hc > 0 ? Math.max(1, Math.round(L.Hc / cell)) : 0;
    const ns = Math.max(8, Math.round((L.Lv - L.Hc) / cell));
    ny = nc + ns;
    rowS = (j) => (j <= nc ? (nc ? (j / nc) * L.Hc : 0) : L.Hc + ((j - nc) / ns) * (L.Lv - L.Hc));
  } else {
    ny = Math.max(4, Math.round(L.Lv / cell));
    rowS = (j) => (j / ny) * L.Lv;
  }
  const wrap = p.mode !== "curved";
  const W1 = nx + 1, NV = W1 * (ny + 1);
  const lo = new Float32Array(NV), hi = new Float32Array(NV), Tt = new Float32Array(NV);
  for (let j = 0; j <= ny; j++) {
    const s = rowS(j);
    for (let i = 0; i <= nx; i++) {
      const u = (i / nx) * L.Lu;
      let t = p.rimT || L.tOut;
      if (s >= L.v0 && s <= L.v1) {
        for (let k = 0; k < L.slots.length; k++) {
          const sl = L.slots[k];
          if (u >= sl.u0 && u <= sl.u1) {
            let uu = (u - sl.u0) / sl.w, vv = (s - L.v0) / (L.v1 - L.v0);
            if (p.mode === "globe" && p.globeMap === "world") {
              const lat = L.latB + (s - L.Hc) / L.R;
              vv = (lat + Math.PI / 2) / Math.PI;
              uu = i / nx;
            }
            if (p.mirror) uu = 1 - uu;
            t = thicknessFromLight(pic.light(p.mode === "polygon" ? k % (p.photoCount || 1) : k, uu, vv), p);
            break;
          }
        }
      }
      const g = j * W1 + i;
      Tt[g] = t;
      if (p.relief === "outside") { lo[g] = 0; hi[g] = t; } else { lo[g] = L.tOut - t; hi[g] = L.tOut; }
    }
  }
  // v2.2.0 (13 Dec 2026): 45 degree slope under the TOP rim. These shades print standing up, so where the
  // picture was thin the rim stuck out over thin air (up to 2.7 mm) and drooped/strung. Now the wall thickens
  // by at most 1 mm per 1 mm of height into the rim. Costs at most (rim - thinnest) mm at the top of the picture.
  if (p.mode !== "globe" && p.topSlope !== false) {
    const rimT = p.rimT || L.tOut;
    for (let j = 0; j <= ny; j++) {
      const s = rowS(j);
      if (s > L.v1 || s < L.v1 - rimT) continue;
      const need = rimT - (L.v1 - s);
      for (let i = 0; i <= nx; i++) {
        const g = j * W1 + i;
        if (Tt[g] >= need) continue;
        Tt[g] = need;
        if (p.relief === "outside") { lo[g] = 0; hi[g] = need; } else { lo[g] = L.tOut - need; hi[g] = L.tOut; }
      }
    }
  }
  // seam: make the last column match the first
  if (wrap) for (let j = 0; j <= ny; j++) { const g = j * W1; lo[g + nx] = lo[g]; hi[g + nx] = hi[g]; Tt[g + nx] = Tt[g]; }

  let place;
  if (p.mode === "cylinder" || p.mode === "curved") {
    const R = L.R, start = p.mode === "curved" ? -Math.PI / 2 - L.A / 2 : -Math.PI / 2 - Math.PI / L.nPh;
    const span = p.mode === "curved" ? L.A : Math.PI * 2;
    place = (i, j, h, o) => {
      const th = start + (i / nx) * span;
      o[0] = (R + h) * Math.cos(th); o[1] = (R + h) * Math.sin(th); o[2] = rowS(j);
    };
  } else if (p.mode === "roundrect") {
    // walk the inner path anticlockwise from the middle of the front; slot 0 is centred on the front
    const a = L.a, b = L.side, r = L.R, sa = a - r, sb = b - r, q = (Math.PI * r) / 2;
    const segs = [[sa, "L", [0, -b], [1, 0]], [q, "A", [sa, -sb], -Math.PI / 2], [2 * sb, "L", [a, -sb], [0, 1]], [q, "A", [sa, sb], 0],
      [2 * sa, "L", [sa, b], [-1, 0]], [q, "A", [-sa, sb], Math.PI / 2], [2 * sb, "L", [-a, sb], [0, -1]], [q, "A", [-sa, -sb], Math.PI], [sa, "L", [-sa, -b], [1, 0]]];
    const shift = L.Lu / (2 * L.nPh);
    place = (i, j, h, o) => {
      let u = ((i / nx) * L.Lu - shift + L.Lu) % L.Lu;
      for (const [len, kind, p0, d] of segs) {
        if (u <= len + 1e-9) {
          if (kind === "L") { const nxv = d[1], nyv = -d[0]; o[0] = p0[0] + d[0] * u + nxv * h; o[1] = p0[1] + d[1] * u + nyv * h; }
          else { const t = d + u / r; o[0] = p0[0] + (r + h) * Math.cos(t); o[1] = p0[1] + (r + h) * Math.sin(t); }
          break;
        }
        u -= len;
      }
      o[2] = rowS(j);
    };
  } else if (p.mode === "oval") {
    // walk the ellipse anticlockwise by arc length from the middle of the front; slot 0 is centred on the front
    const a = L.a, b = L.side, T = L.ovT, n = T.length - 1, shift = L.Lu / (2 * L.nPh);
    place = (i, j, h, o) => {
      const u = ((i / nx) * L.Lu - shift + L.Lu) % L.Lu;
      let lo = 0, hi = n;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T[m] <= u) lo = m; else hi = m; }
      const f = (u - T[lo]) / Math.max(1e-9, T[hi] - T[lo]);
      const t = -Math.PI / 2 + ((lo + f) / n) * 2 * Math.PI, c = Math.cos(t), sn = Math.sin(t);
      const nxv = b * c, nyv = a * sn, nl = Math.hypot(nxv, nyv);
      o[0] = a * c + (nxv / nl) * h; o[1] = b * sn + (nyv / nl) * h; o[2] = rowS(j);
    };
  } else if (p.mode === "polygon") {
    const n = p.sides, a = L.a, rc = a / Math.cos(Math.PI / n), k = nx / n;
    const ph0 = -Math.PI / 2 - Math.PI / n; // side 0 faces the front
    place = (i, j, h, o) => {
      const sIdx = Math.floor(i / k) % n, f = (i % k) / k;
      const a0 = ph0 + (sIdx * 2 * Math.PI) / n, a1 = a0 + (2 * Math.PI) / n;
      const r = rc + h / Math.cos(Math.PI / n);
      o[0] = r * Math.cos(a0) * (1 - f) + r * Math.cos(a1) * f;
      o[1] = r * Math.sin(a0) * (1 - f) + r * Math.sin(a1) * f;
      o[2] = rowS(j);
    };
  } else {
    const R = L.R, rr = R * Math.cos(L.latB);
    place = (i, j, h, o) => {
      const th = -Math.PI / 2 - Math.PI / L.nPh + (i / nx) * Math.PI * 2;
      const s = rowS(j);
      if (s <= L.Hc && L.Hc > 0) {
        o[0] = (rr + h) * Math.cos(th); o[1] = (rr + h) * Math.sin(th); o[2] = s;
      } else {
        const lat = L.latB + (s - L.Hc) / R;
        const cl = Math.cos(lat), sl = Math.sin(lat);
        o[0] = (R + h) * cl * Math.cos(th); o[1] = (R + h) * cl * Math.sin(th);
        o[2] = R * sl - R * Math.sin(L.latB) + L.Hc + h * sl;
      }
    };
  }
  const inCell = new Uint8Array(nx * ny).fill(1);
  const mesh = buildSlab({ nx, ny, wrap, inCell, lo, hi, place });
  // globes: lift so the lowest point sits on the bed
  let minZ = Infinity;
  for (let k = 2; k < mesh.pos.length; k += 3) minZ = Math.min(minZ, mesh.pos[k]);
  if (Math.abs(minZ) > 1e-6) for (let k = 2; k < mesh.pos.length; k += 3) mesh.pos[k] -= minZ;
  const col = new Float32Array(mesh.vgrid.length * 3);
  for (let k = 0; k < mesh.vgrid.length; k++) {
    const c = litColour(Tt[mesh.vgrid[k]], p);
    col[3 * k] = c[0]; col[3 * k + 1] = c[1]; col[3 * k + 2] = c[2];
  }
  const part = { name: "Lithophane", role: "litho", colour: "#f5f5f3", ...mesh, lit: col };
  return { parts: [part], orient: "upright", info: { layout: L, lift: -minZ } };
}

// ---------------------------------------------------------------- checks + numbers
export function meshStats(parts) {
  let vol = 0, tris = 0;
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  for (const pt of parts) {
    const P = pt.pos, I = pt.idx;
    tris += I.length / 3;
    for (let k = 0; k < I.length; k += 3) {
      const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3;
      vol += (P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) - P[a + 1] * (P[b] * P[c + 2] - P[b + 2] * P[c]) + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c])) / 6;
    }
    for (let k = 0; k < P.length; k += 3) {
      x0 = Math.min(x0, P[k]); x1 = Math.max(x1, P[k]);
      y0 = Math.min(y0, P[k + 1]); y1 = Math.max(y1, P[k + 1]);
      z0 = Math.min(z0, P[k + 2]); z1 = Math.max(z1, P[k + 2]);
    }
  }
  return { volume: vol, tris, size: [x1 - x0, y1 - y0, z1 - z0], min: [x0, y0, z0], max: [x1, y1, z1] };
}

// every edge used exactly twice, once each way = closed and the right way out
export function checkClosed(pos, idx) {
  const m = new Map();
  for (let k = 0; k < idx.length; k += 3) {
    for (let e = 0; e < 3; e++) {
      const a = idx[k + e], b = idx[k + ((e + 1) % 3)];
      const key = a < b ? a * 4294967296 + b : b * 4294967296 + a;
      m.set(key, (m.get(key) || 0) + (a < b ? 1 : 1000));
    }
  }
  let bad = 0;
  for (const v of m.values()) if (v !== 1001) bad++;
  return bad;
}

// ---------------------------------------------------------------- a moon surface, if there's no photo
export function moonHeight(w, h, seed = 7) {
  let s = seed >>> 0;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const img = new Float32Array(w * h).fill(0.62);
  // soft dark "seas"
  for (let k = 0; k < 9; k++) {
    const cx = rnd() * w, cy = h * (0.25 + rnd() * 0.5), r = w * (0.04 + rnd() * 0.08), dark = 0.18 + rnd() * 0.12;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let dx = Math.abs(x - cx); dx = Math.min(dx, w - dx);
      const d = Math.hypot(dx, (y - cy) * 1.0) / r;
      if (d < 1.6) img[y * w + x] -= dark * Math.max(0, 1 - d / 1.6) ** 1.5;
    }
  }
  // craters
  for (let k = 0; k < 420; k++) {
    const cx = rnd() * w, cy = rnd() * h, r = (w / 400) * (1.5 + Math.pow(rnd(), 3) * 26);
    const lat = Math.cos(((cy / h) - 0.5) * Math.PI), rx = r / Math.max(0.2, lat);
    for (let y = Math.max(0, Math.floor(cy - r * 1.5)); y < Math.min(h, cy + r * 1.5); y++) {
      for (let xx = Math.floor(cx - rx * 1.5); xx < cx + rx * 1.5; xx++) {
        const x = ((xx % w) + w) % w;
        const d = Math.hypot((xx - cx) / rx, (y - cy) / r);
        if (d > 1.5) continue;
        let v = 0;
        if (d < 1) v = -0.18 * (1 - d * d); else v = 0.12 * Math.max(0, 1 - (d - 1) / 0.5);
        img[y * w + x] += v * (0.5 + 0.5 * Math.min(1, r / (w / 60)));
      }
    }
  }
  for (let i = 0; i < img.length; i++) img[i] = Math.max(0, Math.min(1, img[i] + (rnd() - 0.5) * 0.04));
  return img;
}

// ---------------------------------------------------------------- BALLOON HEART (puffy heart shell)
// v1.7.0 (6 Dec 2026). A heart that has been "blown up": smooth inside, photo raised on the OUTSIDE
// of the front, plain back. A round neck at the bottom (open, for the light) sits in a cup.
// Built like the globe: a grid round the vertical axis (wraps) x rows from the neck up to the top dip.
// The smooth inner surface is found by casting rays from a point inside the heart.
// p: {W, H, bDepth, neckD, neckH, tMin, tMax, rimT, mapping, mirror, cell}
export function balloonLayout(p) {
  const W = p.W, H = p.H;
  return { W, H, slots: [{ w: W, h: H }] };
}
export function buildBalloon(p, pic) {
  const W = p.W, H = p.H, D = p.bDepth || 40;
  const tB = Math.max(p.rimT || 2, 1.2);               // plain back + neck wall
  const rN = Math.max(6, (p.neckD || 30) / 2 - tB);     // bore of the neck (inner surface radius)
  const neckH = Math.max(3, p.neckH || 6);
  const Hd = Math.max(5, D / 2 - (p.tMax + tB) / 4);    // half-depth of the inner surface
  const poly = shapePoly("heart", W, H);
  // signed distance to the heart outline on a fine grid (x across, z up; heart from z=0 to z=H)
  const g = 0.4, gx0 = -W / 2 - 2, gz0 = -2, gw = Math.ceil((W + 4) / g) + 1, gh = Math.ceil((H + 4) / g) + 1;
  const sd = new Float32Array(gw * gh);
  let dmax = 0;
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
    const v = -sdPoly(poly, gx0 + i * g, gz0 + j * g - H / 2);
    sd[j * gw + i] = v; if (v > dmax) dmax = v;
  }
  const din = (x, z) => {
    const fx = (x - gx0) / g, fz = (z - gz0) / g;
    if (fx < 0 || fz < 0 || fx >= gw - 1 || fz >= gh - 1) return -10;
    const i = fx | 0, j = fz | 0, tx = fx - i, tz = fz - j;
    const a = sd[j * gw + i] * (1 - tx) + sd[j * gw + i + 1] * tx, b = sd[(j + 1) * gw + i] * (1 - tx) + sd[(j + 1) * gw + i + 1] * tx;
    return a * (1 - tz) + b * tz;
  };
  // puff it up like a balloon: solve "membrane under pressure" (Laplace u = -1, u = 0 on the edge).
  // This gives one smooth dome with no creases (distance-to-edge leaves ridges down the middle).
  const U = new Float32Array(gw * gh), inside = new Uint8Array(gw * gh);
  for (let q = 0; q < gw * gh; q++) inside[q] = sd[q] > 0 ? 1 : 0;
  for (let it = 0; it < 900; it++) {
    for (let j = 1; j < gh - 1; j++) for (let i = 1 + ((j + it) & 1); i < gw - 1; i += 2) {
      const q = j * gw + i; if (!inside[q]) continue;
      const nb = U[q - 1] + U[q + 1] + U[q - gw] + U[q + gw];
      U[q] += 1.9 * ((nb + g * g) / 4 - U[q]);
    }
  }
  let umax = 0; for (let q = 0; q < gw * gh; q++) if (U[q] > umax) umax = U[q];
  const uAt = (x, z) => {
    const fx = (x - gx0) / g, fz = (z - gz0) / g;
    if (fx < 0 || fz < 0 || fx >= gw - 1 || fz >= gh - 1) return 0;
    const i = fx | 0, j = fz | 0, tx = fx - i, tz = fz - j;
    const a = U[j * gw + i] * (1 - tx) + U[j * gw + i + 1] * tx, b = U[(j + 1) * gw + i] * (1 - tx) + U[(j + 1) * gw + i + 1] * tx;
    return (a * (1 - tz) + b * tz) / umax;
  };
  const neckTop = 0.22 * H, k = 4;
  const fHeart = (x, y, z) => {
    const d = din(x, z);
    if (d <= 0) return Math.abs(y) - d * 1.0;           // outside the outline: positive
    const h = Hd * Math.pow(Math.max(0, uAt(x, z)), 0.5);
    return Math.abs(y) - h;
  };
  const fNeck = (x, y, z) => Math.max(Math.hypot(x, y) - rN, z - neckTop);
  const f = (x, y, z) => { const a = fHeart(x, y, z), b = fNeck(x, y, z); const hh = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - hh * hh * k * 0.25; };
  const c = [0, 0, 0.45 * H];
  const zBot = -neckH;
  const latB = Math.atan2(zBot - c[2], rN), latT = (89.92 * Math.PI) / 180;
  const surf = (th, lat, o) => {
    const dx = Math.cos(lat) * Math.cos(th), dy = Math.cos(lat) * Math.sin(th), dz = Math.sin(lat);
    let t0 = 0, t1 = 2;
    while (f(c[0] + dx * t1, c[1] + dy * t1, c[2] + dz * t1) < 0 && t1 < 400) { t0 = t1; t1 += 2; }
    for (let it = 0; it < 30; it++) { const tm = (t0 + t1) / 2; if (f(c[0] + dx * tm, c[1] + dy * tm, c[2] + dz * tm) < 0) t0 = tm; else t1 = tm; }
    const t = (t0 + t1) / 2; o[0] = c[0] + dx * t; o[1] = c[1] + dy * t; o[2] = c[2] + dz * t;
  };
  // grid size from the biggest round-the-middle and bottom-to-top lengths
  const cell = p.cell;
  const nx = Math.max(64, Math.round((Math.PI * (W + D)) / 2 / cell));
  const ny = Math.max(32, Math.round((H * 1.6 + neckH) / cell));
  const W1 = nx + 1, NV = W1 * (ny + 1);
  const S = new Float32Array(NV * 3), N = new Float32Array(NV * 3);
  const tmp = [0, 0, 0];
  for (let j = 0; j <= ny; j++) {
    const lat = latB + ((latT - latB) * j) / ny;
    for (let i = 0; i <= nx; i++) {
      const th = -Math.PI / 2 + (i / nx) * Math.PI * 2;   // i = 0 faces the front (-y)
      if (i === nx) { const a = j * W1, b = a + nx; S[3 * b] = S[3 * a]; S[3 * b + 1] = S[3 * a + 1]; S[3 * b + 2] = S[3 * a + 2]; continue; }
      surf(th, lat, tmp); const q = 3 * (j * W1 + i); S[q] = tmp[0]; S[q + 1] = tmp[1]; S[q + 2] = tmp[2];
    }
  }
  // the bottom row is the round neck: flatten it exactly at zBot
  for (let i = 0; i <= nx; i++) S[3 * i + 2] = zBot;
  // normals from the grid (cross product of the two directions)
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const ip = (i + 1) % nx, im = (i - 1 + nx) % nx, jp = Math.min(ny, j + 1), jm = Math.max(0, j - 1);
    const A = 3 * (j * W1 + ip), Bq = 3 * (j * W1 + im), Cq = 3 * (jp * W1 + (i % nx)), Dq = 3 * (jm * W1 + (i % nx));
    const ux = S[A] - S[Bq], uy = S[A + 1] - S[Bq + 1], uz = S[A + 2] - S[Bq + 2];
    const vx = S[Cq] - S[Dq], vy = S[Cq + 1] - S[Dq + 1], vz = S[Cq + 2] - S[Dq + 2];
    let nxv = uy * vz - uz * vy, nyv = uz * vx - ux * vz, nzv = ux * vy - uy * vx;
    const L = Math.hypot(nxv, nyv, nzv) || 1; nxv /= L; nyv /= L; nzv /= L;
    const q = 3 * (j * W1 + i), ox = S[q] - c[0], oy = S[q + 1] - c[1], oz = S[q + 2] - c[2];
    if (nxv * ox + nyv * oy + nzv * oz < 0) { nxv = -nxv; nyv = -nyv; nzv = -nzv; }   // point outwards
    if (j === 0) { const r = Math.hypot(S[q], S[q + 1]) || 1; nxv = S[q] / r; nyv = S[q + 1] / r; nzv = 0; } // neck: straight out
    N[q] = nxv; N[q + 1] = nyv; N[q + 2] = nzv;
  }
  // thickness: photo on the front (projected straight on), plain elsewhere
  const lo = new Float32Array(NV), hi = new Float32Array(NV), Tt = new Float32Array(NV);
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let gI = 0; gI < NV; gI++) {
    const q = 3 * gI, x = S[q], z = S[q + 2], ny_ = N[q + 1];
    let t = tB;
    const w = ss(0.22, 0.5, -ny_) * ss(neckTop * 0.6, neckTop * 1.3, z);
    if (w > 0) {
      let uu = (x + W / 2) / W, vv = z / H;
      if (p.mirror) uu = 1 - uu;
      if (uu >= 0 && uu <= 1 && vv >= 0 && vv <= 1) t = tB + w * (thicknessFromLight(pic.light(0, uu, vv), p) - tB);
    }
    Tt[gI] = t; lo[gI] = 0; hi[gI] = t;
  }
  const place = (i, j, h, o) => {
    const q = 3 * (j * W1 + i);
    o[0] = S[q] + N[q] * h; o[1] = S[q + 1] + N[q + 1] * h; o[2] = S[q + 2] + N[q + 2] * h;
  };
  const inCell = new Uint8Array(nx * ny).fill(1);
  const mesh = buildSlab({ nx, ny, wrap: true, inCell, lo, hi, place });
  let minZ = Infinity, maxZ = -Infinity;
  for (let q = 2; q < mesh.pos.length; q += 3) { minZ = Math.min(minZ, mesh.pos[q]); maxZ = Math.max(maxZ, mesh.pos[q]); }
  for (let q = 2; q < mesh.pos.length; q += 3) mesh.pos[q] -= minZ;
  const col = new Float32Array(mesh.vgrid.length * 3);
  for (let q = 0; q < mesh.vgrid.length; q++) { const cc = litColour(Tt[mesh.vgrid[q]], p); col[3 * q] = cc[0]; col[3 * q + 1] = cc[1]; col[3 * q + 2] = cc[2]; }
  // top point (where the two lobes meet) for the little plug that closes the pin hole there
  const tq = 3 * (ny * W1);
  const top = [S[tq], S[tq + 1], S[tq + 2] - minZ];
  const part = { name: "Balloon heart", role: "litho", colour: "#f5f5f3", ...mesh, lit: col };
  return { parts: [part], orient: "upright", info: { layout: balloonLayout(p), lift: -minZ, top, neckOD: 2 * (rN + tB), height: maxZ - minZ } };
}
