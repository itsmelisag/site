// word_geom.js  -  Lisa G Lithophane Builder: WORD LAMP (v1.8.0, 6 Dec 2026)
// A word in bubble letters (MUM, DAD, NAN, LOVE...) with a lit HEART window: type * where the heart goes.
// The heart is a hollow drum. The heart photo (a flat heart lithophane) drops in from the back and sits
// against a 3 mm front lip. A push-in back cover holds the light and clamps the photo with 3 posts:
//   puck:  59.5 x 8.3 mm puck light in a holder ring, cable out through the cover
//   bulb:  E27 screw-in bulb (e.g. Caldarax rechargeable, 60 x 110 mm) in a threaded boss, pointing at the photo
// Everything is built in "front view" coordinates: x right, y up, z = depth from the front face (z = 0).
// stand(): turns that into the lamp standing up (x right, y = depth, z up).
// Print: letters + heart lie FACE DOWN (no supports); the cover prints outer face down.
import * as opentype from "./vendor/opentype.mjs";
import { shapePoly } from "./litho_geom.js";

export const WORD_FONTS = { luckiest: ["Luckiest Guy (bubble)", "fonts/LuckiestGuy.woff"], fredoka: ["Fredoka Bold (rounded)", "fonts/FredokaBold.woff"], lilita: ["Lilita One (bold)", "fonts/LilitaOne.woff"] };
const fontCache = {};
export async function loadWordFont(key) {
  if (!fontCache[key]) {
    const url = (WORD_FONTS[key] || WORD_FONTS.luckiest)[1];
    const buf = await (await fetch(url)).arrayBuffer();
    fontCache[key] = opentype.parse(buf);
  }
  return fontCache[key];
}

// sizes that depend on the light
export function wordLayout(p) {
  const bulb = p.wordLight === "bulb";
  const Wp = Math.max(bulb ? 118 : 92, p.heartW || 0);   // heart PHOTO width (fits the light inside)
  const Hp = Wp * 0.9;
  const lipW = 3, lipT = 2, wall = 3, clear = 0.3, pT = 3.5;
  const gap = bulb ? 15 : 20;                              // light to photo
  const lightLen = bulb ? 82 : 8.7;                        // bulb sticks out 82 mm past the boss; puck 8.3 + 0.4
  const boss = bulb ? 18 : 0;                              // threaded boss inside the cover
  const D = Math.round(lipT + pT + gap + lightLen + boss);
  const Ld = bulb ? Math.max(30, p.wordDepth || 40) : D;   // letters depth (bulb: heart sticks out the back)
  const footW = Math.round(Wp * 0.25), footH = 5;          // the photo's little flat foot (so it prints standing up)
  const plinthH = 4;
  return { bulb, Wp, Hp, lipW, lipT, wall, clear, pT, D, Ld, coverT: 3, coverLip: 8, fit: 0.15, footW, footH, plinthH, tipY: 3 + 0.3 + wall };
}

function flatten(path, tol) {
  const polys = []; let cur = null, x0 = 0, y0 = 0;
  const push = (x, y) => { cur.push([x, -y]); x0 = x; y0 = y; };
  for (const c of path.commands) {
    if (c.type === "M") { if (cur && cur.length > 2) polys.push(cur); cur = []; push(c.x, c.y); }
    else if (c.type === "L") push(c.x, c.y);
    else if (c.type === "Q") { const n = Math.max(2, Math.ceil(Math.hypot(c.x - x0, c.y - y0) / tol)); const sx = x0, sy = y0; for (let k = 1; k <= n; k++) { const t = k / n, u = 1 - t; push(u * u * sx + 2 * u * t * c.x1 + t * t * c.x, u * u * sy + 2 * u * t * c.y1 + t * t * c.y); } }
    else if (c.type === "C") { const n = Math.max(3, Math.ceil(Math.hypot(c.x - x0, c.y - y0) / tol)); const sx = x0, sy = y0; for (let k = 1; k <= n; k++) { const t = k / n, u = 1 - t; push(u * u * u * sx + 3 * u * u * t * c.x1 + 3 * u * t * t * c.x2 + t * t * t * c.x, u * u * u * sy + 3 * u * u * t * c.y1 + 3 * u * t * t * c.y2 + t * t * t * c.y); } }
    else if (c.type === "Z") { if (cur && cur.length > 2) polys.push(cur); cur = null; }
  }
  if (cur && cur.length > 2) polys.push(cur);
  return polys;
}
function heartCS(wasm, W, H, cx, by) {
  const P = shapePoly("heart", W, H), pts = [];
  for (let i = 0; i < P.length; i += 2) pts.push([P[i] + cx, P[i + 1] + H / 2 + by]);
  return new wasm.CrossSection([pts], "Positive");
}
function toMesh(man, name) {
  const m = man.getMesh(), np = m.numProp, vp = m.vertProperties;
  const pos = new Float32Array((vp.length / np) * 3);
  for (let i = 0, k = 0; i < vp.length; i += np, k += 3) { pos[k] = vp[i]; pos[k + 1] = vp[i + 1]; pos[k + 2] = vp[i + 2]; }
  return { name, role: "base", colour: "#ececec", pos, idx: new Uint32Array(m.triVerts) };
}
// E27 female thread (bulb cap 26.45 / 24.26 mm, pitch 3.629), 0.35 mm clearance: a closed solid to cut away
function threadHole(wasm, L, Dmaj = 27.15, Dmin = 24.96, P = 3.629) {
  const rm = (Dmaj + Dmin) / 4, A = (Dmaj - Dmin) / 4, nth = 120, nz = Math.ceil(L / 0.2) + 1;
  const V = new Float32Array((nth * nz + 2) * 3), T = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nth; i++) {
    const th = (i / nth) * 2 * Math.PI, z = (j / (nz - 1)) * L, r = rm + A * Math.cos(2 * Math.PI * (z / P - th / (2 * Math.PI)));
    const q = 3 * (j * nth + i); V[q] = r * Math.cos(th); V[q + 1] = r * Math.sin(th); V[q + 2] = z;
  }
  const cb = nth * nz, ct = cb + 1; V[3 * ct + 2] = L;
  const id = (j, i) => j * nth + (i % nth);
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nth; i++) { const a = id(j, i), b = id(j, i + 1), c = id(j + 1, i + 1), d = id(j + 1, i); T.push(a, c, b, a, d, c); }
  for (let i = 0; i < nth; i++) { T.push(cb, id(0, i), id(0, i + 1)); T.push(ct, id(nz - 1, i + 1), id(nz - 1, i)); }
  let m = new wasm.Manifold(new wasm.Mesh({ numProp: 3, vertProperties: V, triVerts: new Uint32Array(T) }));
  if (m.volume() < 0 || m.isEmpty()) { for (let k = 0; k < T.length; k += 3) { const t = T[k + 1]; T[k + 1] = T[k + 2]; T[k + 2] = t; } m = new wasm.Manifold(new wasm.Mesh({ numProp: 3, vertProperties: V, triVerts: new Uint32Array(T) })); }
  // v1.8.9: front-view coords are a mirror image of the real part, so the thread is built LEFT-handed here;
  // the print/assembly mirror then makes it a normal RIGHT-hand E27 thread (before this it came out left-handed and jammed)
  return m.mirror([1, 0, 0]);
}

// p: {wordText, wordFont(font object), letterH, wordDepth, wordLight, heartW, puckD, puckH}
export function buildWordLamp(wasm, font, p) {
  const { Manifold, CrossSection } = wasm;
  const L = wordLayout(p);
  const capH = (font.tables.os2 && font.tables.os2.sCapHeight) || font.unitsPerEm * 0.7;
  const size = (p.letterH * font.unitsPerEm) / capH;
  const track = -0.05 * p.letterH;            // letters overlap a little so the word is one piece
  const text = (p.wordText || "MUM*").toUpperCase().slice(0, 12);
  let x = 0, heartX = null;
  const letterCS = [];
  for (const ch of text) {
    if (ch === "*") { heartX = x + L.Wp / 2 + L.clear + L.wall - 4; x = heartX + L.Wp / 2 + L.clear + L.wall - 4; continue; }
    if (ch === " ") { x += p.letterH * 0.3; continue; }
    const g = font.charToGlyph(ch), path = g.getPath(x, 0, size);
    const polys = flatten(path, 0.6);
    if (polys.length) letterCS.push(new CrossSection(polys, "NonZero"));
    x += (g.advanceWidth * size) / font.unitsPerEm + track;
  }
  const width = x - track;
  if (heartX === null) { heartX = width + L.Wp / 2 + L.clear + L.wall - 4; }
  const xs = -(Math.max(width, heartX + L.Wp / 2 + L.clear + L.wall)) / 2;   // centre the word
  const by = L.tipY;                                                          // heart raised so its foot pocket sits on the plinth
  const pan = heartCS(wasm, L.Wp, L.Hp, heartX, by);
  // pocket for the photo's foot (below the heart's point), with a wall round it
  const fw = L.footW / 2 + L.clear;
  const footPocket = new CrossSection([[[heartX - fw, by - 3 - L.clear], [heartX + fw, by - 3 - L.clear], [heartX + fw, by + 6], [heartX - fw, by + 6]]], "Positive");
  const outer = pan.offset(L.clear + L.wall, "Round", 2, 48).add(footPocket.offset(L.wall, "Round", 2, 24));
  const cavity = pan.offset(L.clear, "Round", 2, 48);
  const windowCS = pan.offset(-L.lipW, "Round", 2, 48);
  // letters + plinth (a slim base under the whole word: steady, and it joins every letter to the heart)
  let body = letterCS.length ? CrossSection.union(letterCS).extrude(L.Ld) : null;
  const ob = outer.bounds();
  const b0 = letterCS.length ? CrossSection.union(letterCS).bounds() : ob;
  const px0 = Math.min(b0.min[0], ob.min[0]) - 1, px1 = Math.max(b0.max[0], ob.max[0]) + 1;
  const rr = (x0, x1, y0, y1) => new CrossSection([[[x0, y0], [x1, y0], [x1, y1], [x0, y1]]], "Positive").offset(-1.5, "Round").offset(1.5, "Round", 2, 16);
  const topY = Math.max(0.6, ...letterCS.map((c) => c.bounds().min[1] + 1.2));   // reach up to every letter (fonts sit some letters a little high)
  let plinth = rr(px0, px1, -L.plinthH, topY).extrude(L.Ld);
  if (L.D > L.Ld) plinth = plinth.add(rr(ob.min[0] + 4, ob.max[0] - 4, -L.plinthH, Math.min(topY, L.tipY - 3)).extrude(L.D));   // under the deep heart too
  let drum = outer.extrude(L.D);
  body = (body ? body.add(drum) : drum).add(plinth);
  body = body.subtract(cavity.add(footPocket).extrude(L.D + 2).translate([0, 0, L.lipT]));
  body = body.subtract(windowCS.extrude(L.lipT + 2).translate([0, 0, -1]));
  const bb = body.boundingBox();
  // ---- back cover (built in place: plate at z = D .. D+coverT, lip pointing forward)
  const plate = outer.extrude(L.coverT).translate([0, 0, L.D]);
  const lipO = pan.offset(L.clear - L.fit, "Round", 2, 48), lipI = pan.offset(L.clear - L.fit - 1.8, "Round", 2, 48);
  let cover = plate.add(lipO.subtract(lipI).extrude(L.coverLip).translate([0, 0, L.D - L.coverLip]));
  const lcx = heartX, lcy = by + L.Hp * 0.5;   // light centre
  if (L.bulb) {
    const bossL = 18, zb = L.D - bossL;
    cover = cover.add(Manifold.cylinder(bossL + 0.01, 17, 17, 96).translate([lcx, lcy, zb]));
    cover = cover.subtract(threadHole(wasm, bossL + L.coverT + 2).translate([lcx, lcy, zb - 1]));
    cover = cover.subtract(Manifold.cylinder(2.2, 13.6, 15, 96).translate([lcx, lcy, zb - 0.01]));   // lead-in
  } else {
    const pr = (p.puckD || 59.5) / 2 + 0.3, ph = (p.puckH || 8.3) + 0.4;
    cover = cover.add(Manifold.cylinder(ph, pr + 1.6, pr + 1.6, 128).translate([lcx, lcy, L.D - ph]));
    cover = cover.subtract(Manifold.cylinder(ph + 1, pr, pr, 128).translate([lcx, lcy, L.D - ph - 0.5]));
    cover = cover.subtract(Manifold.cube([8, 6, L.coverT + 2]).translate([lcx - 4, lcy - pr - 3, L.D - 1]));  // cable out the back
  }
  // 3 posts that press the photo against the front lip (they land on the photo's frame edge)
  const ring = pan.offset(-1.6, "Round", 2, 48).toPolygons()[0];
  let lt = null, rt = null, bt = null;
  for (const [px, py] of ring) {
    if (px < lcx - 8 && (!lt || py > lt[1])) lt = [px, py];
    if (px > lcx + 8 && (!rt || py > rt[1])) rt = [px, py];
    if (!bt || py < bt[1]) bt = [px, py];
  }
  bt = [bt[0], bt[1] + 6];
  const postZ0 = L.lipT + L.pT + 0.1, postL = L.D - postZ0;
  for (const [px, py] of [lt, rt, bt]) cover = cover.add(Manifold.cylinder(postL + 0.01, 2.2, 2.2, 24).translate([px, py, postZ0]));
  // fit test: the back 10 mm of the heart drum (tests the cover push-fit and the light)
  const fitTest = body.intersect(outer.extrude(10).translate([0, 0, L.D - 10]));
  const shift = (m) => m.translate([xs, 0, 0]);
  return {
    L, xs, heartX: heartX + xs, lcx: lcx + xs, lcy,
    body: shift(body), cover: shift(cover), fitTest: shift(fitTest), width: bb.max[0] - bb.min[0], height: bb.max[1] - bb.min[1],
  };
}

// front-view coords -> standing lamp (x right, y depth from the front, z up)
export const stand = (pos) => { const o = new Float32Array(pos.length); for (let i = 0; i < o.length; i += 3) { o[i] = pos[i]; o[i + 1] = pos[i + 2]; o[i + 2] = pos[i + 1]; } return o; };
export function wordParts(wasm, r) {
  // print layouts: body face down (mirrored front view = correct object lying on its face); cover outer face down
  const body = r.body.mirror([1, 0, 0]);
  const zc = r.zBack ?? r.L.D + r.L.coverT;
  const cover = r.cover ? r.cover.translate([0, 0, -zc]).mirror([0, 0, 1]) : null;   // turned over (a rotation of the real part)
  const fit = r.fitFront ? r.fitTest.mirror([1, 0, 0]) : r.fitTest.translate([0, 0, -r.L.D]).mirror([0, 0, 1]);
  const fz = fit.boundingBox().min[2];
  return {
    body: toMesh(body, "Word lamp (letters + heart)"),
    cover: cover ? toMesh(cover, r.L.bulb ? "Back cover (E27 bulb)" : "Back cover (puck light)") : null,
    fit: toMesh(fit.translate([0, 0, -fz]), r.style === "block" ? (r.L.bulb ? "Fit test: bulb thread" : "Fit test: photo clips (front of the heart)") : "Fit test: back of the heart"),
    // undo the print layouts for the assembled view
    bodyAsm: (pos) => { const o = new Float32Array(pos.length); for (let i = 0; i < o.length; i += 3) { o[i] = -pos[i]; o[i + 1] = pos[i + 2]; o[i + 2] = pos[i + 1]; } return o; },
    coverAsm: (pos) => { const o = new Float32Array(pos.length); for (let i = 0; i < o.length; i += 3) { o[i] = pos[i]; o[i + 1] = zc - pos[i + 2]; o[i + 2] = pos[i + 1]; } return o; },
  };
}

// ================================================================ BLOCK STYLE (v1.8.2, 6 Dec 2026)
// Lisa's DAD lamp look: the letters merge into one rounded block.
//  puck: the heart is cut straight through. The heart photo CLICKS INTO THE FRONT (4 springy clips, push it
//        out from behind to swap). The puck CLICKS INTO THE BACK (3 springy catches), cable out of a notch
//        at the bottom that doubles as a finger slot. No cover.
//  bulb: a solid block with a flat top and an E27 thread straight down into it; a drum photo shade sits on
//        top on the shade ring (like the LOVE lamp). The heart is a shallow recess on the front.
export function blockLayout(p) {
  const bulb = p.wordLight === "bulb";
  const H = p.letterH;
  const Ww = Math.max(36, p.heartW || H * 0.8), Hw = Ww * 0.9;   // heart WINDOW (what you see lit)
  const frame = 3, clear = 0.3, pT = 3.5, recess = 1.0, wall = 3;
  const puckR = (p.puckD || 59.5) / 2 + 0.3, puckH = (p.puckH || 8.3) + 0.4;
  const front = recess + pT;
  const D = bulb ? Math.max(55, p.shadeShape === "drum" ? (p.wordDepth || 60) : (p.shadeDp || 80)) : Math.max(Math.ceil(front + 15 + puckH + 1), p.wordDepth || 50);
  return { bulb, H, Ww, Hw, frame, clear, pT, recess, wall, puckR, puckH, D, front, Wp: Ww + 2 * frame, Hp: Hw + 2 * frame * 0.9,
    footW: Math.round((Ww + 2 * frame) * 0.25), footH: 5 };
}
function blockPhotoCS(wasm, L, cx, by) { return heartCS(wasm, L.Ww, L.Hw, cx, by).offset(L.frame, "Round", 2, 48); }
// the photo's exact outline (window + 3 mm frame), centred on its own box, so it fits its pocket exactly
export function blockPhotoPoly(wasm, p) {
  const L = blockLayout(p);
  const ph = blockPhotoCS(wasm, L, 0, 0);
  const b = ph.bounds(), cx = (b.min[0] + b.max[0]) / 2, cy = (b.min[1] + b.max[1]) / 2;
  const ring = ph.toPolygons()[0], out = new Float64Array(ring.length * 2);
  ring.forEach((q, i) => { out[2 * i] = q[0] - cx; out[2 * i + 1] = q[1] - cy; });
  return { poly: out, W: b.max[0] - b.min[0], H: b.max[1] - b.min[1] };
}
const wedgeAt = (wasm, deg, arc) => new wasm.CrossSection([[[0, 0], [200 * Math.cos(((deg - arc / 2) * Math.PI) / 180), 200 * Math.sin(((deg - arc / 2) * Math.PI) / 180)], [200 * Math.cos(((deg + arc / 2) * Math.PI) / 180), 200 * Math.sin(((deg + arc / 2) * Math.PI) / 180)]]], "Positive").extrude(60).translate([0, 0, -30]);

export function buildWordBlock(wasm, font, p) {
  const { Manifold, CrossSection } = wasm;
  const L = blockLayout(p);
  const capH = (font.tables.os2 && font.tables.os2.sCapHeight) || font.unitsPerEm * 0.7;
  const size = (L.H * font.unitsPerEm) / capH;
  const track = -0.05 * L.H;
  const text = (p.wordText || "D*D").toUpperCase().slice(0, 12);
  const heartSpan = L.Wp + 2 * (L.clear + L.wall + 1.5);
  let x = 0, heartX = null, minBottom = Infinity;
  const letterCS = [];
  for (const ch of text) {
    if (ch === "*") { heartX = x + heartSpan / 2 - 3; x = heartX + heartSpan / 2 - 3; continue; }
    if (ch === " ") { x += L.H * 0.3; continue; }
    const g = font.charToGlyph(ch), polys = flatten(g.getPath(x, 0, size), 0.6);
    if (polys.length) { const c = new CrossSection(polys, "NonZero"); letterCS.push(c); minBottom = Math.min(minBottom, c.bounds().min[1]); }
    x += (g.advanceWidth * size) / font.unitsPerEm + track;
  }
  if (heartX === null) heartX = x - track + heartSpan / 2 - 3;
  if (!isFinite(minBottom)) minBottom = 0;
  const base = Math.max(0, minBottom);
  const by = base + 4 + L.frame + 3;                               // window's lowest point
  const winCS = heartCS(wasm, L.Ww, L.Hw, heartX, by);
  const photoCS = blockPhotoCS(wasm, L, heartX, by);
  const pocketCS = photoCS.offset(L.clear, "Round", 2, 48);
  const pcy = by + L.Hw * 0.5;                                      // light centre (middle of the heart)
  const fw = L.footW / 2 + L.clear, pb = photoCS.bounds().min[1];
  const footCS = new CrossSection([[[heartX - fw, pb - 3 - L.clear], [heartX + fw, pb - 3 - L.clear], [heartX + fw, pb + 6], [heartX - fw, pb + 6]]], "Positive");
  const parts = [...letterCS, pocketCS.offset(L.wall, "Round", 2, 48)];   // v1.8.4: snap-off foot, no foot pocket
  if (!L.bulb) parts.push(CrossSection.circle(L.puckR + 2.3 + 2.5, 96).translate([heartX, pcy]));   // room for the puck + catches
  let blk = CrossSection.union(parts).offset(4, "Round", 2, 32).offset(-4, "Round", 2, 32).offset(-1.5, "Round", 2, 16).offset(1.5, "Round", 2, 16);
  const b2 = blk.bounds();
  const topCut = L.bulb ? Math.min(b2.max[1], Math.max(...letterCS.map((c) => c.bounds().max[1]), b2.min[1] + 20) - 2) : b2.max[1] + 5;   // bulb: flat top for the shade ring
  blk = blk.intersect(new CrossSection([[[b2.min[0] - 5, base], [b2.max[0] + 5, base], [b2.max[0] + 5, topCut], [b2.min[0] - 5, topCut]]], "Positive"));
  let body = blk.extrude(L.D);
  let fitTest;
  if (!L.bulb) {
    // front: photo pocket (1 mm back from the face) + foot pocket, then the heart tunnel through to the puck
    const R = L.puckR, PH = L.puckH, catchH = 1.0, zP = L.D - PH - catchH;
    body = body.subtract(pocketCS.extrude(L.front + 0.01).translate([0, 0, -0.01]));
    body = body.subtract(winCS.extrude(zP - L.front + 1).translate([0, 0, L.front - 0.5]));
    // 4 photo clips: springy tab (slit behind) + a small catch over the photo's front edge
    const ring = photoCS.toPolygons()[0];
    let cx0 = 0, cy0 = 0; for (const q of ring) { cx0 += q[0]; cy0 += q[1]; } cx0 /= ring.length; cy0 /= ring.length;
    for (const a of [150, 30, 215, 325]) {
      const ang = (a * Math.PI) / 180; let best = 0, bd = 1e9;
      for (let i = 0; i < ring.length; i++) { const t = Math.atan2(ring[i][1] - cy0, ring[i][0] - cx0) - ang, d = Math.abs(Math.atan2(Math.sin(t), Math.cos(t))); if (d < bd) { bd = d; best = i; } }
      const a1 = ring[(best + ring.length - 3) % ring.length], a2 = ring[(best + 3) % ring.length];
      const tx = a2[0] - a1[0], ty = a2[1] - a1[1], tl = Math.hypot(tx, ty) || 1;
      let nx = ty / tl, ny = -tx / tl;
      if ((ring[best][0] - cx0) * nx + (ring[best][1] - cy0) * ny < 0) { nx = -nx; ny = -ny; }
      const deg = (Math.atan2(ny, nx) * 180) / Math.PI, P0 = ring[best];
      const tabL = 9, slitW = 0.9, tabT = 1.3, slitD = 11;
      const slit = Manifold.cube([slitW, tabL + 2, slitD]).translate([L.clear + tabT, -(tabL + 2) / 2, -0.01]);
      const ends = [-1, 1].map((sg) => Manifold.cube([L.clear + tabT + slitW, 0.8, slitD]).translate([0, sg * (tabL / 2 + 0.6) - 0.4, -0.01]));
      body = body.subtract(Manifold.union([slit, ...ends]).rotate([0, 0, deg]).translate([P0[0], P0[1], 0]));
      let wedge = new CrossSection([[[L.clear + 0.01, 0], [L.clear + 0.01, L.recess], [-0.55, L.recess]]], "Positive");
      if (wedge.area() <= 0) wedge = new CrossSection([[[L.clear + 0.01, 0], [-0.55, L.recess], [L.clear + 0.01, L.recess]]], "Positive");
      body = body.add(wedge.extrude(tabL - 2).rotate([90, 0, 0]).translate([0, (tabL - 2) / 2, 0]).rotate([0, 0, deg]).translate([P0[0], P0[1], 0]));
    }
    // back: the puck clicks in (3 springy catches), notch at the bottom for the cable / your finger
    body = body.subtract(Manifold.cylinder(PH + catchH + 1, R, R, 160).translate([heartX, pcy, zP]));
    for (const deg of [0, 120, 240]) {
      const slit = Manifold.cylinder(11, R + 2.3, R + 2.3, 160).subtract(Manifold.cylinder(13, R + 1.4, R + 1.4, 160).translate([0, 0, -1])).intersect(wedgeAt(wasm, deg, 30));
      const ends = [-1, 1].map((sg) => Manifold.cube([2.9, 0.8, 11]).translate([R - 0.3, -0.4, 0]).rotate([0, 0, deg + sg * 15]));
      body = body.subtract(Manifold.union([slit, ...ends]).translate([heartX, pcy, L.D - 10.5]));
      const lip = Manifold.cylinder(catchH, R + 0.1, R + 0.1, 160).subtract(Manifold.cylinder(catchH, R, R - 0.55, 160)).intersect(wedgeAt(wasm, deg, 24));
      body = body.add(lip.translate([heartX, pcy, L.D - catchH]));
    }
    body = body.subtract(Manifold.cube([8, pcy - base + 5, PH + catchH + 1]).translate([heartX - 4, base - 5, zP]));
    fitTest = body.intersect(pocketCS.offset(L.wall + 6, "Round").extrude(8));
  } else {
    // bulb: shallow heart on the front, E27 thread straight down from the flat top (teardrop roof toward the back for printing face down)
    body = body.subtract(winCS.extrude(1.6).translate([0, 0, -0.01]));
    const depth = 29, hz = L.D / 2;
    const th = threadHole(wasm, depth + 2).rotate([90, 0, 0]).translate([heartX, topCut + 1, hz]);   // axis down -y
    const ch = Manifold.cylinder(2.2, 13.6, 15, 96).rotate([-90, 0, 0]).translate([heartX, topCut - 2.2 + 0.01, hz]);
    const r = 13.6, sq = Math.SQRT2 * r;
    let roof = new CrossSection([[[-r * 0.7071, r * 0.7071], [r * 0.7071, r * 0.7071], [0, sq]]], "Positive");
    roof = roof.extrude(depth).rotate([90, 0, 0]);                   // profile in x/z, runs down y
    roof = roof.translate([heartX, topCut + 0.5, hz]);
    const rb = roof.boundingBox(); if (rb.max[2] < hz + 1) roof = roof.mirror([0, 0, 1]).translate([0, 0, 2 * hz]);
    body = body.subtract(th).subtract(ch).subtract(roof);
    fitTest = body.intersect(Manifold.cube([40, 14, L.D]).translate([heartX - 20, topCut - 12, 0]));
  }
  const bb = body.boundingBox(), xs = -(bb.min[0] + bb.max[0]) / 2;
  const shift = (m) => m.translate([xs, 0, 0]);
  const phb = photoCS.bounds();
  return { style: "block", L: { ...L, lipT: L.recess }, noCover: true, fitFront: true, xs,
    heartX: (phb.min[0] + phb.max[0]) / 2 + xs, photoCY: (phb.min[1] + phb.max[1]) / 2, holeX: heartX + xs, topY: topCut, depth: L.D,
    body: shift(body), cover: null, fitTest: shift(fitTest), width: bb.max[0] - bb.min[0], height: bb.max[1] - bb.min[1] };
}

// quick width of the word (no geometry), once its font has loaded; null until then
export function wordWidthSync(p) {
  const f = fontCache[p.wordFont] || fontCache.luckiest; if (!f) return null;
  const capH = (f.tables.os2 && f.tables.os2.sCapHeight) || f.unitsPerEm * 0.7, size = (p.letterH * f.unitsPerEm) / capH;
  let w = 0;
  for (const ch of (p.wordText || "").toUpperCase()) w += ch === "*" ? p.letterH * 1.05 : ch === " " ? p.letterH * 0.3 : (f.charToGlyph(ch).advanceWidth * size) / f.unitsPerEm - 0.05 * p.letterH;
  return w;
}

// v1.9.0: letters always join. Each letter slides left until it overlaps the one before by a solid amount
// (fixed tracking left gaps between letters with wide sides, e.g. D A). Words with a space get a bar along the bottom.
function stemWordProfile(wasm, font, text, H, size, inset = 1.5) {
  const { CrossSection } = wasm;
  const minOv = 0.015 * H * H, minHt = 0.12 * H, maxPull = 0.6 * H, step = 0.25;   // a solid joint, not a squash
  let x = 0, prev = null, afterSpace = false;
  const cs = [], bars = [];
  const rect = (x0, y0, x1, y1) => new CrossSection([[[x0, y0], [x1, y0], [x1, y1], [x0, y1]]], "Positive");
  for (const ch of text) {
    if (ch === " ") { x += H * 0.3; afterSpace = true; continue; }
    const g = font.charToGlyph(ch), polys = flatten(g.getPath(0, 0, size), 0.4);
    const adv = (g.advanceWidth * size) / font.unitsPerEm;
    if (!polys.length) { x += adv; continue; }
    const c0 = new CrossSection(polys, "NonZero");
    let c = c0.translate([x, 0]);
    if (prev && !afterSpace) {
      // v1.9.1: judge the join on the RAISED FACE (letters shrunk by the face inset + 0.6 mm), so the white faces merge too, like DAD
      const fi = inset + 0.6, prevF = prev.offset(-fi, "Round", 2, 24);
      const joined = (q) => { const i = q.offset(-fi, "Round", 2, 24).intersect(prevF); if (i.area() < minOv) return false; const ib = i.bounds(); return ib.max[1] - ib.min[1] >= minHt; };
      let pull = 0;
      while (!joined(c) && pull < maxPull) { pull += step; c = c0.translate([x - pull, 0]); }
      x -= pull;
    }
    if (prev && afterSpace) {   // join the two words with a low bar
      const pb = prev.bounds(), cb = c.bounds();
      bars.push(rect(pb.max[0] - H * 0.2, 0, cb.min[0] + H * 0.2, H * 0.22));
    }
    cs.push(c); prev = c; afterSpace = false;
    x += adv;
  }
  let prof = CrossSection.union([...cs, ...bars]).offset(1.2, "Round", 2, 32).offset(-1.2, "Round", 2, 32);   // smooth the joins, keep counters
  // safety net: if anything is still loose (e.g. the dot of "!"), add a bar along the bottom under the whole word
  const solid = (q) => q.decompose().filter((d) => d.area() > 1);
  if (solid(prof).length > 1) {
    const b = prof.bounds();
    prof = CrossSection.union([prof, rect(b.min[0] + H * 0.1, 0, b.max[0] - H * 0.1, H * 0.18)]);
  }
  return prof;
}

// ---------------------------------------------------------------- STEM WORD BASE (v1.8.8, 6 Dec 2026)
// Any word as a solid base for the oval stem lamp, all words to one standard size:
//  - letters at a fixed height and depth, joined, inside of letters (counters) cut straight through
//  - straight flat bottom and flat top (round letters trimmed to the same line)
//  - front face: the letters' inner offset (inset) raised, like Lisa's DAD/LOVE bases
//  - E27 thread straight down from the top for the stem, on solid letter near the middle (a pad is added if needed)
// Front-view coords: x right, y up, z = depth from the front face (z = 0 is the front of the raised face).
// p: {wordText, letterH, wordDepth, faceInset, faceRaise}
export { stemWordProfile };
export function buildStemWord(wasm, font, p) {
  const { Manifold, CrossSection } = wasm;
  const H = p.letterH || 60, D = p.wordDepth || 60, inset = p.faceInset ?? 1.5, raise = p.faceRaise ?? 1.5;
  const capH = (font.tables.os2 && font.tables.os2.sCapHeight) || font.unitsPerEm * 0.7;
  const size = (H * font.unitsPerEm) / capH;
  const text = (p.wordText || "LOVE").toUpperCase().replace(/[^A-Z0-9 &!]/g, "").slice(0, 12) || "LOVE";
  let prof = stemWordProfile(wasm, font, text, H, size, inset);
  const top = H - 0.8, bot = 0;                                                                    // straight edges: trim overshoot
  const b0 = prof.bounds();
  const band = (y0, y1) => new CrossSection([[[b0.min[0] - 20, y0], [b0.max[0] + 20, y0], [b0.max[0] + 20, y1], [b0.min[0] - 20, y1]]], "Positive");
  prof = prof.intersect(band(bot, top));
  const b = prof.bounds(), mid = (b.min[0] + b.max[0]) / 2;
  // find solid letter for the thread: 34 wide x 31 down from the top, as near the middle as possible
  const padW = 34, padH = 31, box = (cx) => new CrossSection([[[cx - padW / 2, top - padH], [cx + padW / 2, top - padH], [cx + padW / 2, top], [cx - padW / 2, top]]], "Positive");
  let holeX = null;
  for (let d = 0; d <= 18 && holeX === null; d += 0.5) for (const sg of [1, -1]) {
    const cx = mid + sg * d; if (prof.intersect(box(cx)).area() > padW * padH * 0.985) { holeX = cx; break; }
  }
  let padded = false, pad3 = null, padZ0 = 0;
  if (holeX === null) {   // no solid spot near the middle: a block BEHIND the letters (set back from the front) carries the thread
    holeX = mid; padded = true;
    const pw = padW + 12, ph = padH + 6; padZ0 = raise + 8;
    const z0 = padZ0;
    const pcs = new CrossSection([[[mid - pw / 2, top - ph], [mid + pw / 2, top - ph], [mid + pw / 2, top + 10], [mid - pw / 2, top + 10]]], "Positive")
      .offset(-5, "Round", 2, 32).offset(5, "Round", 2, 32).intersect(band(top - ph, top));
    pad3 = pcs.extrude(D - z0).translate([0, 0, z0]);
  }
  const face = prof.offset(-inset, "Round", 2, 32);
  let body = prof.extrude(D - raise).translate([0, 0, raise]).add(face.extrude(raise + 0.01));
  if (pad3) body = body.add(pad3);
  // E27 thread down from the top (axis -y), centred in the depth; teardrop roof toward the FRONT (prints back down, front up)
  const depth = 26, hz = Math.max(raise + (D - raise) / 2, padded ? padZ0 + 3 + Math.SQRT2 * 13.6 : 0);   // roof tip stays 3 mm inside the pad
  const th = threadHole(wasm, depth + 1).rotate([90, 0, 0]).translate([holeX, top + 1, hz]);
  const ch = Manifold.cylinder(2.2, 13.6, 15, 96).rotate([-90, 0, 0]).translate([holeX, top - 2.2 + 0.01, hz]);
  const r = 13.6, sq = Math.SQRT2 * r;
  let roof = new CrossSection([[[-r * 0.7071, r * 0.7071], [r * 0.7071, r * 0.7071], [0, sq]]], "Positive").extrude(depth).rotate([90, 0, 0]).translate([holeX, top + 0.5, hz]);
  const rb = roof.boundingBox(); if (rb.min[2] > hz - 1) roof = roof.mirror([0, 0, 1]).translate([0, 0, 2 * hz]);   // point toward z = 0 (the front, which is up when printing)
  body = body.subtract(th).subtract(ch).subtract(roof);
  const xs = -mid;
  body = body.translate([xs, 0, 0]);
  // print: back down, front up (no overhangs, the raised face is on top)
  // front-view coords are a mirror image (like the other word lamps); flipping z gives the real part lying back down, front up
  const print = body.mirror([0, 0, 1]).translate([0, 0, D]);
  const fit = body.intersect(Manifold.cube([44, 16, D]).translate([holeX + xs - 22, top - 14, 0])).mirror([0, 0, 1]).translate([0, 0, D]);
  return { text, H, D, top, holeX: holeX + xs, holeZ: hz, width: b.max[0] - b.min[0], padded,
    piece: toMesh(print, `${text} word base`), fit: toMesh(fit, `${text} thread fit test`) };
}
