// base_geom.js  -  lamp bases, stands, fit-test pieces and bauble toppers (uses Manifold for clean cut-outs)
// Every piece comes back as {name, pos, idx} in print orientation, sitting on z = 0.

function toMesh(man, name, colour = "#ececec") {
  const m = man.getMesh();
  const np = m.numProp, vp = m.vertProperties;
  const pos = new Float32Array((vp.length / np) * 3);
  for (let i = 0, k = 0; i < vp.length; i += np, k += 3) { pos[k] = vp[i]; pos[k + 1] = vp[i + 1]; pos[k + 2] = vp[i + 2]; }
  return { name, role: "base", colour, pos, idx: new Uint32Array(m.triVerts) };
}

function polyOutline(n, acrossFlats) {
  const rc = acrossFlats / 2 / Math.cos(Math.PI / n), pts = [];
  for (let k = 0; k < n; k++) {
    const a = -Math.PI / 2 - Math.PI / n + (k * 2 * Math.PI) / n;
    pts.push([rc * Math.cos(a), rc * Math.sin(a)]);
  }
  return pts;
}

function sectorPoly(R0, R1, a0, a1, seg = 120) {
  const pts = [];
  for (let k = 0; k <= seg; k++) { const a = a0 + ((a1 - a0) * k) / seg; pts.push([R1 * Math.cos(a), R1 * Math.sin(a)]); }
  for (let k = seg; k >= 0; k--) { const a = a0 + ((a1 - a0) * k) / seg; pts.push([R0 * Math.cos(a), R0 * Math.sin(a)]); }
  return pts;
}

// v1.9.6 (10 Dec 2026): RULE - every separate base is a push (pressure) fit or a snap fit, never a loose drop-in.
// The groove is now cut from the lamp's REAL bottom edge, measured from its own mesh, plus a small push-fit gap
// (s.fit, default 0.15 mm each side). Before this the groove was worked out from the settings and came out
// 0.5 mm too narrow each side for a globe's collar (Keva's 150 globe sat on top of its base and lifted off).
// parts: the lamp's meshes [{pos}] in print orientation with its axis at (0, 0).
// Returns {outer: [[x,y]..], inner: [[x,y]..] (full ring only), full, rInMin, rInAvg, rOutAvg} or null.
export function bottomFootprint(parts, bins = 720) {
  let zmin = Infinity;
  for (const p of parts) { const a = p.pos; for (let i = 2; i < a.length; i += 3) if (a[i] < zmin) zmin = a[i]; }
  if (!isFinite(zmin)) return null;
  const tol = 0.05, outB = new Array(bins).fill(null), inB = new Array(bins).fill(null);
  for (const p of parts) {
    const a = p.pos;
    for (let i = 0; i < a.length; i += 3) {
      if (a[i + 2] > zmin + tol) continue;
      const x = a[i], y = a[i + 1], r = Math.hypot(x, y);
      if (r < 1) continue;
      let k = Math.floor(((Math.atan2(y, x) + Math.PI) / (2 * Math.PI)) * bins);
      if (k >= bins) k = bins - 1;
      if (!outB[k] || r > outB[k][2]) outB[k] = [x, y, r];
      if (!inB[k] || r < inB[k][2]) inB[k] = [x, y, r];
    }
  }
  const used = [];
  for (let k = 0; k < bins; k++) if (outB[k]) used.push(k);
  if (used.length < 12) return null;
  // biggest run of empty bins: small = full ring, big = open arc (curved panel)
  let gap = 0, gapEnd = used[0];
  for (let j = 0; j < used.length; j++) {
    const a = used[j], b = j + 1 < used.length ? used[j + 1] : used[0] + bins;
    if (b - a - 1 > gap) { gap = b - a - 1; gapEnd = b % bins; }
  }
  const full = gap < bins / 36;                       // under 10 degrees missing = closed ring
  const order = [];
  for (let j = 0; j < bins; j++) { const k = (gapEnd + j) % bins; if (outB[k]) order.push(k); }
  if (full) order.sort((a, b) => a - b);
  // drop repeated points (two bins can pick the same vertex), they upset the offsets
  const dedup = (pts) => pts.filter((q, i) => { const r = pts[(i + pts.length - 1) % pts.length]; return i === 0 ? Math.hypot(q[0] - pts[pts.length - 1][0], q[1] - pts[pts.length - 1][1]) > 0.02 : Math.hypot(q[0] - r[0], q[1] - r[1]) > 0.02; });
  const outer = dedup(order.map((k) => [outB[k][0], outB[k][1]])), inner = dedup(order.map((k) => [inB[k][0], inB[k][1]]));
  let rInMin = Infinity, sIn = 0, sOut = 0;
  for (const k of order) { rInMin = Math.min(rInMin, inB[k][2]); sIn += inB[k][2]; sOut += outB[k][2]; }
  return full ? { full, outer, inner, rInMin, rInAvg: sIn / order.length, rOutAvg: sOut / order.length }
              : { full, outer: outer.concat(inner.slice().reverse()), inner: null, rInMin, rInAvg: sIn / order.length, rOutAvg: sOut / order.length };
}

// The lamp PUSHES into a groove round the top (push fit, see the rule above); the puck light presses into a
// pocket in the middle; a slot at the back lets the cable out (push the cable in from the side, no threading).
// s: {kind:'round'|'polygon'|'arc', D, Wf, sides, R, A, tOut, foot (bottomFootprint), fit, puckD, puckH, clear, cableW, grooveDepth, floor, rim}
export function lampBase(wasm, s) {
  const { CrossSection, Manifold } = wasm;
  const clear = s.clear ?? 0.3, rim = s.rim ?? 2.4, gd = s.grooveDepth ?? 5, floor = s.floor ?? 2;
  const fit = s.fit ?? 0.15;                          // push-fit gap each side of the lamp's wall
  const pocketH = s.puckH + 0.4, pocketR = s.puckD / 2 + clear;
  const Htop = Math.max(floor + pocketH, gd + 2);
  let groove, outer, wall = null, puckY = 0, warn = "";
  if (s.foot && s.foot.full) {
    // measured closed ring (cylinder lamp, globe collar, polygon lamp)
    const O = new CrossSection([s.foot.outer], "Positive").simplify(0.01), I = new CrossSection([s.foot.inner], "Positive").simplify(0.01);
    wall = O.subtract(I);
    groove = O.offset(fit, "Round", 2, 32).subtract(I.offset(-fit, "Round", 2, 32));
    outer = O.offset(fit + rim, "Round", 2, 96);
    if (pocketR + 1 > s.foot.rInMin) warn = "The light is wider than the inside of the lamp. Make the lamp bigger or the light smaller.";
  } else if (s.foot && !s.foot.full && s.kind === "arc") {
    // measured open arc (curved panel)
    wall = new CrossSection([s.foot.outer], "Positive").simplify(0.01);
    groove = wall.offset(fit, "Round", 2, 32);
    puckY = -(s.R - pocketR - 6);
    if (puckY > 0) puckY = 0;
    const puck = CrossSection.circle(pocketR, 96).translate([0, puckY]);
    outer = CrossSection.hull([groove, puck]).offset(rim, "Round", 2, 64);
  } else if (s.kind === "arc") {
    const a0 = -Math.PI / 2 - s.A / 2, a1 = -Math.PI / 2 + s.A / 2, ex = (clear + 0.5) / s.R;
    const ring = new CrossSection([sectorPoly(s.R - clear, s.R + s.tOut + clear, a0 - ex, a1 + ex)], "Positive");
    puckY = -(s.R - pocketR - 6);
    if (puckY > 0) puckY = 0;
    const puck = CrossSection.circle(pocketR, 96).translate([0, puckY]);
    outer = CrossSection.hull([ring, puck]).offset(rim, "Round", 2, 64);
    groove = ring;
  } else {
    let O;
    if (s.kind === "polygon") O = new CrossSection([polyOutline(s.sides, s.Wf)], "Positive");
    else O = CrossSection.circle(s.D / 2, 192);
    // fallback (lamp couldn't be measured): worked out from the settings, still a push fit
    const I = O.offset(-s.tOut, "Miter", 4);
    wall = O.subtract(I);
    groove = O.offset(fit, "Miter", 4).subtract(I.offset(-fit, "Miter", 4));
    outer = O.offset(fit + rim, "Round", 2, 96);
    const innerSize = s.kind === "polygon" ? s.Wf / 2 - s.tOut : s.D / 2 - s.tOut;
    if (pocketR + 1 > innerSize) warn = "The light is wider than the inside of the lamp. Make the lamp bigger or the light smaller.";
  }
  let base = outer.extrude(Htop);
  base = base.subtract(groove.extrude(gd + 1).translate([0, 0, Htop - gd]));   // cutters poke 1 mm out of the top (no paper-thin slivers)
  // small lead-in at the top of the groove so the lamp starts in easily, then grips
  base = base.subtract(groove.offset(0.4, "Round", 2, 32).extrude(1.6).translate([0, 0, Htop - 0.6]));
  base = base.subtract(Manifold.cylinder(pocketH + 1, pocketR, pocketR, 128).translate([0, puckY, Htop - pocketH]));
  const backY = 400;
  const slot = Manifold.cube([s.cableW || 6, backY, Htop + 2]).translate([-(s.cableW || 6) / 2, puckY, -1]);
  base = base.subtract(slot);
  // fit tests: the top band of the base (groove only) + a ring the exact shape of the lamp's bottom edge
  const tz = Math.max(0, Htop - gd - 1.5);
  const band = base.intersect(Manifold.cube([1000, 1000, Htop - tz + 1]).translate([-500, -500, tz])).translate([0, 0, -tz]);
  const tests = [toMesh(band, "Base groove fit test (push the lamp ring test into this)")];
  if (wall) tests.push(toMesh(wall.extrude(gd + 3), "Lamp bottom fit test (same shape as the lamp's bottom edge)"));
  return { piece: toMesh(base, "Light base"), Htop, warn, sitsAt: Htop - gd, tests, fit };
}

// Slot stand (and light-box stand) for flat panels. The panel's flat bottom drops into the slot.
// s: {panelW, panelT, clear, slotDepth, light, puckD, puckH, cableW}
export function flatStand(wasm, s) {
  const { Manifold } = wasm;
  // v1.9.6: push fit on the panel (s.fit each side), so the picture stays put in its stand
  const clear = s.clear ?? 0.3, fit = s.fit ?? 0.15, slotW = s.panelT + 2 * fit, slotL = s.panelW + 2 * fit + 0.6;
  const depth = s.slotDepth ?? 8, plateH = 3, blockW = slotW + 8;
  const L = slotL + 12;
  if (!s.light) {
    const plateD = Math.max(36, blockW + 20);
    let m = Manifold.cube([L, plateD, plateH]).translate([-L / 2, -plateD / 2, 0]);
    m = m.add(Manifold.cube([L, blockW, plateH + depth]).translate([-L / 2, -blockW / 2, 0]));
    m = m.subtract(Manifold.cube([slotL, slotW, depth + 1]).translate([-slotL / 2, -slotW / 2, plateH]));
    return { piece: toMesh(m, "Stand") };
  }
  // light box: slot at the front, puck pocket behind it shining up the back of the panel
  const pocketR = s.puckD / 2 + clear, pocketH = s.puckH + 0.4;
  const H = Math.max(plateH + depth, 2 + pocketH);
  const D = blockW + pocketR * 2 + 14;
  const Lb = Math.max(L, pocketR * 2 + 12);
  let m = Manifold.cube([Lb, D, H]).translate([-Lb / 2, -blockW / 2 - 2, 0]);
  m = m.subtract(Manifold.cube([slotL, slotW, depth + 1]).translate([-slotL / 2, -slotW / 2, H - depth]));
  const py = slotW / 2 + 3 + pocketR;
  m = m.subtract(Manifold.cylinder(pocketH + 0.01, pocketR, pocketR, 128).translate([0, py, H - pocketH]));
  const cw = s.cableW || 6;
  m = m.subtract(Manifold.cube([cw, 400, H + 2]).translate([-cw / 2, py, -1]));
  return { piece: toMesh(m, "Light box stand") };
}

// Quick prints to check the fit before the big print.
// Lip under a lamp lid: a thin ring that drops inside the top of the lamp so the lid can't slide off.
// Built pointing UP (the lid prints picture-side up, lip up; it's flipped over to fit).
// s: {kind:'round'|'polygon', D, Wf, sides, tOut, clear, z0, h}
export function lidLip(wasm, s) {
  const { CrossSection } = wasm;
  const O = s.kind === "polygon" ? new CrossSection([polyOutline(s.sides, s.Wf)], "Positive") : s.kind === "rounded" ? roundedRect(wasm, s.W, s.Dp, s.r) : CrossSection.circle(s.D / 2, 192);
  const outer = O.offset(-(s.tOut + s.clear), "Miter", 4), inner = outer.offset(-1.6, "Miter", 4);
  const ring = outer.subtract(inner).extrude(s.h).translate([0, 0, s.z0]);
  return toMesh(ring, "Lid lip", "#f5f5f3");
}

export function roundedRect(wasm, W, Dp, r) {
  const { CrossSection } = wasm;
  r = Math.max(0.5, Math.min(r, W / 2 - 0.1, Dp / 2 - 0.1));
  return new CrossSection([[[-W / 2 + r, -Dp / 2 + r], [W / 2 - r, -Dp / 2 + r], [W / 2 - r, Dp / 2 - r], [-W / 2 + r, Dp / 2 - r]]], "Positive").offset(r, "Round", 2, 64);
}

export function lidOutline(kind, sides, Wf, D) {
  if (kind !== "polygon") return null;
  return polyOutline(sides, Wf).flat();
}

export function fitTests(wasm, s) {
  const { Manifold } = wasm;
  const out = [];
  if (s.puckD) {
    const r = s.puckD / 2 + (s.clear ?? 0.3);
    const ring = Manifold.cylinder(s.puckH + 1.4, r + 2.4, r + 2.4, 128)
      .subtract(Manifold.cylinder(s.puckH + 3, r, r, 128).translate([0, 0, 1]))
      .subtract(Manifold.cube([s.cableW || 6, 400, 40]).translate([-(s.cableW || 6) / 2, 0, -1]));
    out.push(toMesh(ring, "Light fit test"));
  }
  if (s.panelT) {
    const w = s.panelT + (s.clear ?? 0.3);
    let b = Manifold.cube([30, w + 8, 10]).subtract(Manifold.cube([24, w, 9]).translate([-12 + 15, 4, 2]));
    b = b.translate([-15, -(w + 8) / 2, 0]);
    out.push(toMesh(b, "Slot fit test"));
  }
  return out;
}

// Hanging loop + plug for the top of a bauble (joined to the globe as one object).
export function baubleTopper(wasm, { topZ, ventR, loopR = 5, wire = 1.6 }) {
  const { Manifold, CrossSection } = wasm;
  const plugR = ventR + 2.5;
  const plug = Manifold.cylinder(4, plugR, plugR * 0.8, 64).translate([0, 0, topZ - 1.6]);
  const torus = CrossSection.circle(wire, 32).translate([loopR, 0]).revolve(64)
    .rotate([90, 0, 0]).translate([0, 0, topZ + 2 + loopR]);
  return toMesh(plug.add(torus), "Hanging loop", "#f5f5f3");
}

// Push-in plug for the bottom of a bauble that holds a mini LED balloon light (14 mm x 35 mm type).
// Flange covers the opening, a ring pushes up inside the collar, a tube in the middle holds the light
// upright. The floor has a hole so the light's hanging loop pokes through: push it up to take it out.
// s: {rr (inside radius of the collar), tOut, collarH, fit, ledD, ledClear, tubeH, holeD}
export function ledPlug(wasm, s) {
  const { Manifold } = wasm;
  const fit = s.fit ?? 0.15, floor = 2, flangeR = s.rr + s.tOut + 0.5;
  const snap = s.snap !== false && (s.collarH || 0) >= 3;
  const ringOut = s.rr - fit, ringIn = Math.max(2, ringOut - (snap ? 1.2 : 1.6)), ringH = (s.collarH || 0) + 3;
  const boreR = s.ledD / 2 + (s.ledClear ?? 0.2), tubeOut = boreR + 1.6;
  if (tubeOut + 1 > ringIn) throw new Error("The light is too wide for the bauble's opening. Make the opening bigger.");
  let m = Manifold.cylinder(floor, flangeR, flangeR, 128);
  m = m.add(Manifold.cylinder(ringH, ringOut, ringOut, 128).subtract(Manifold.cylinder(ringH + 1, ringIn, ringIn, 128)).translate([0, 0, floor]));
  m = m.add(Manifold.cylinder(s.tubeH, tubeOut, tubeOut, 96).translate([0, 0, floor]));
  m = m.subtract(Manifold.cylinder(s.tubeH + 1, boreR, boreR, 96).translate([0, 0, floor]));
  m = m.subtract(Manifold.cylinder(floor + 2, s.holeD / 2, s.holeD / 2, 64).translate([0, 0, -1]));
  // snap catch (4 Dec 2026): the plain ring had no grip. The ring is split into 6 springy fingers, each
  // with a small hook just above the neck. The hook has a sloped top so it pushes in, then clicks over the
  // top edge of the neck hole (where the bauble opens out) and holds. Squeeze the fingers to take it out.
  if (snap) {
    const hookOut = 0.5, hz = floor + s.collarH + 0.2, hFlat = 1.0, hTaper = 1.2;
    const ring = Manifold.cylinder(hFlat, ringOut + hookOut, ringOut + hookOut, 128).translate([0, 0, hz])
      .add(Manifold.cylinder(hTaper, ringOut + hookOut, ringOut, 128).translate([0, 0, hz + hFlat]))
      .subtract(Manifold.cylinder(hFlat + hTaper + 2, ringIn, ringIn, 128).translate([0, 0, hz - 1]));
    m = m.add(ring);
    const slitW = 1.5, slitBot = floor + 0.5, slitH = ringH + hTaper + 3;
    for (let k = 0; k < 6; k++) {
      const a = k * 60;
      m = m.subtract(Manifold.cube([slitW, ringOut + 3 - ringIn + 2, slitH]).translate([-slitW / 2, ringIn - 1, slitBot]).rotate([0, 0, a + 30]));
    }
  }
  // two finger notches in the flange edge so it pulls out easily
  for (const x of [-1, 1]) m = m.subtract(Manifold.cylinder(floor + 2, 4, 4, 32).translate([x * (flangeR + 1.5), 0, -1]));
  return { piece: toMesh(m, "LED plug"), sitsAt: floor };
}

// v1.9.2 (7 Dec 2026): SNAP-ON PUCK BASE for globes / baubles. The USB puck light lies in a pocket in the base,
// shining up through the globe's opening. The globe's straight collar sits on the base and pushes down over a ring of
// 6 springy fingers; a small hook on each finger clicks over the top edge of the neck (where the ball opens out),
// same catch as the bauble LED plug. Cable: open channel from the pocket out of the back (puck cables come out of
// the side), so the plug never has to be threaded through. Prints flat, no supports.
// s: {rr (inside radius of the collar), R (inside radius of the ball), tOut, collarH, fit, puckD, puckH, clear, cableW}
export function puckSnapBase(wasm, s) {
  const { Manifold } = wasm;
  const fit = s.fit ?? 0.15, clear = s.clear ?? 0.3, floor = 2, cableW = s.cableW || 6;
  const pocketR = s.puckD / 2 + clear, pocketH = s.puckH + 0.4;
  const Hb = floor + pocketH;                                   // base height: globe sits on top of this
  const outerR = s.rr + s.tOut + 2.5, ch = 1.2;                 // base a little wider than the collar, soft edges
  const ringOut = s.rr - fit, ringIn = ringOut - 1.2, ringH = (s.collarH || 0) + 3;
  if ((s.collarH || 0) < 3) throw new Error("The snap-on base needs a straight collar of at least 3 mm at the bottom of the ball.");
  if (pocketR + 1.5 > ringIn) throw new Error(`The ${s.puckD} mm puck is too wide for the ball's opening. Make the opening at the bottom at least ${Math.ceil(2 * (pocketR + 1.5 + 1.2 + fit))} mm.`);
  let m = Manifold.cylinder(ch, outerR - ch, outerR, 192)
    .add(Manifold.cylinder(Hb - 2 * ch + 0.2, outerR, outerR, 192).translate([0, 0, ch - 0.1]))
    .add(Manifold.cylinder(ch, outerR, outerR - ch, 192).translate([0, 0, Hb - ch]));
  // finger ring + hook
  m = m.add(Manifold.cylinder(ringH + 0.5, ringOut, ringOut, 160).subtract(Manifold.cylinder(ringH + 2, ringIn, ringIn, 160).translate([0, 0, -0.5])).translate([0, 0, Hb - 0.5]));
  // hook sits just above the neck, high enough that the ball's inside (which flares out from the neck) clears it by 0.1 mm
  const hookOut = 0.5, hFlat = 1.0, hTaper = 1.2;
  let lift = 0.2;
  if (s.R) {
    const sinB = -Math.sqrt(Math.max(0, 1 - (s.rr / s.R) ** 2));
    for (; lift < 4; lift += 0.05) { const sl = sinB + lift / s.R; if (s.R * Math.sqrt(Math.max(0, 1 - sl * sl)) >= s.rr + hookOut + 0.1) break; }
  }
  const hz = Hb + s.collarH + lift;
  // underside is a 45 degree bevel (prints without a flat overhang, and a firm pull lets the ball off to change the light)
  m = m.add(Manifold.cylinder(hookOut, ringOut, ringOut + hookOut, 160).translate([0, 0, hz - hookOut])
    .add(Manifold.cylinder(hFlat, ringOut + hookOut, ringOut + hookOut, 160).translate([0, 0, hz]))
    .add(Manifold.cylinder(hTaper, ringOut + hookOut, ringOut, 160).translate([0, 0, hz + hFlat]))
    .subtract(Manifold.cylinder(hFlat + hTaper + 3, ringIn, ringIn, 160).translate([0, 0, hz - 1.5])));
  // 6 slits make the fingers springy; one slit lines up with the cable channel (back, +y)
  const slitW = 1.5, slitBot = Hb + 0.5, slitH = ringH + hTaper + 3;
  for (let k = 0; k < 6; k++)
    m = m.subtract(Manifold.cube([slitW, ringOut + 3 - ringIn + 2, slitH]).translate([-slitW / 2, ringIn - 1, slitBot]).rotate([0, 0, k * 60]));
  // puck pocket (light faces up)
  m = m.subtract(Manifold.cylinder(pocketH + 0.01, pocketR, pocketR, 160).translate([0, 0, floor]));
  // cable channel out of the back, open on top, from the pocket floor up; cut through the finger ring there too
  m = m.subtract(Manifold.cube([cableW, outerR + 5, Hb + ringH + 5]).translate([-cableW / 2, 0, floor]));
  // two finger notches in the outer edge (lift the globe off / grip)
  for (const x of [-1, 1]) m = m.subtract(Manifold.cylinder(Hb + 2, 3.5, 3.5, 32).translate([x * (outerR + 1.2), 0, -1]));
  // fit tests: the snap band on its own (top of the base with the fingers) + a collar ring to push it into
  const tz = Hb - 3;
  const band = m.intersect(Manifold.cylinder(ringH + 6, outerR + 5, outerR + 5, 64).translate([0, 0, tz])).translate([0, 0, -tz]);
  const collar = Manifold.cylinder(s.collarH, s.rr + s.tOut, s.rr + s.tOut, 160).subtract(Manifold.cylinder(s.collarH + 2, s.rr, s.rr, 160).translate([0, 0, -1]));
  return { piece: toMesh(m, "Snap-on puck base"), sitsAt: Hb, Hb, outerR, hookLift: lift,
    tests: [toMesh(band, "Snap fit test (base top + fingers)"), toMesh(collar, "Collar fit test (push the snap test into this)")] };
}

// Quick prints for the LED plug: the socket on its own, and a collar ring to test the push fit.
export function ledPlugTests(wasm, s) {
  const { Manifold } = wasm;
  const boreR = s.ledD / 2 + (s.ledClear ?? 0.2), tubeOut = boreR + 1.6, floor = 2;
  let sock = Manifold.cylinder(floor + s.tubeH, tubeOut, tubeOut, 96)
    .add(Manifold.cylinder(floor, tubeOut + 3, tubeOut + 3, 96))
    .subtract(Manifold.cylinder(s.tubeH + 1, boreR, boreR, 96).translate([0, 0, floor]))
    .subtract(Manifold.cylinder(floor + 2, s.holeD / 2, s.holeD / 2, 64).translate([0, 0, -1]));
  const h = (s.collarH || 0) + 3;
  const ring = Manifold.cylinder(h, s.rr + s.tOut, s.rr + s.tOut, 128).subtract(Manifold.cylinder(h + 2, s.rr, s.rr, 128).translate([0, 0, -1]));
  return [toMesh(sock, "LED socket fit test"), toMesh(ring, "Collar fit test (plug pushes into this)")];
}

// ---------------------------------------------------------------- LIGHT BOX (frame + slide-in panels)
// Same idea as lithophanemaker's light box: a base with 4 corner posts, 4 flat panels that slide down
// into slots, a cap with matching slots + pins, and a top panel that drops into the cap.
// Every piece comes back in PRINT orientation, plus where it sits when put together.
// s: {Pw, Ph, Tp, clear, Ps, d, o, gb, gc, puckD, puckH, cableW, light}
export function lightBoxLayout(s) {
  const clear = s.clear ?? 0.3, Ps = s.Ps ?? 12, d = s.d ?? 3, o = s.o ?? 1;
  const slotW = s.Tp + 2 * clear;
  const span = s.Pw - 2 * d + 2 * clear;          // gap between posts
  const Wo = span + 2 * Ps;                       // outside size
  const gb = s.gb ?? 3, gc = s.gc ?? 3;
  const floor = s.floor ?? 3;                     // solid floor under the puck (was 2, 4 Dec 2026)
  const pocketH = s.light ? s.puckH + 0.4 : 0;
  const hb = Math.max(gb + 4, s.light ? floor + pocketH : 6);   // base height
  const postTop = hb - gb + s.Ph - gc + clear;
  // top panel: a size you already have (s.top), or worked out from the box
  const ledge = s.top ? 2.5 : 2;
  const topSize = s.top ? s.top : span - 2 * clear;
  const open = topSize + 2 * clear - 2 * ledge;   // light hole through the cap
  // Top tile pocket. v1.6.7 (4 Dec 2026): the pocket is deeper than the tile so 4 snap clips can sit
  // above it and hold it in (before this the top tile just lifted out). snapH = clip band above the tile.
  const snapH = s.snap === false ? 0 : 1.6, snapGap = 0.15;
  const recess = s.Tp + (snapH ? snapGap + snapH : 0), capSolid = 3;   // solid band between the slots and the recess (was 2)
  const capH = gc + capSolid + recess;
  return { clear, Ps, d, o, slotW, span, Wo, gb, gc, hb, postTop, capH, ledge, recess, open, topSize, pocketH, floor, snapH, snapGap };
}

export function lightBox(wasm, s) {
  const { Manifold } = wasm;
  const L = lightBoxLayout(s);
  const { Wo, Ps, o, slotW, hb, postTop, gb, gc, capH, recess, open, clear } = L;
  const half = Wo / 2, slotLen = s.Pw + 2 * clear;
  const pinR = 1.6, pinH = 2.5, pinGap = 0.35, pinAt = half - Ps + Math.max(3.2, (Ps - L.d) / 2);
  const pinXY = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [a * pinAt, b * pinAt]);
  // slots for the 4 panels (a long thin box on each face)
  const slotBox = (z0, h) => {
    const out = [];
    const f = Manifold.cube([slotLen, slotW, h]).translate([-slotLen / 2, -half + o, z0]);
    for (let k = 0; k < 4; k++) out.push(f.rotate([0, 0, 90 * k]));
    return Manifold.union(out);
  };
  // base + posts
  let frame = Manifold.cube([Wo, Wo, hb]).translate([-half, -half, 0]);
  const posts = [];
  for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]])
    posts.push(Manifold.cube([Ps, Ps, postTop - hb + 0.01]).translate([sx > 0 ? half - Ps : -half, sy > 0 ? half - Ps : -half, hb - 0.01]));
  frame = frame.add(Manifold.union(posts));
  for (const [x, y] of pinXY) frame = frame.add(Manifold.cylinder(pinH, pinR, pinR * 0.8, 32).translate([x, y, postTop - 0.01]));
  frame = frame.subtract(slotBox(hb - gb, postTop - hb + gb + 1));
  if (s.light) {
    const pr = s.puckD / 2 + clear;
    frame = frame.subtract(Manifold.cylinder(L.pocketH + 0.01, pr, pr, 128).translate([0, 0, hb - L.pocketH]));
    // cable: a slot through the back wall, from the top of the floor up. The puck cable comes out of
    // the side of the puck, so it lies straight in this slot and presses in from above (no threading).
    // The 3 mm floor runs on under the slot, so the base stays a closed ring (strength).
    // (v1.6.3 had a channel under the floor instead; the side-exit cable could not reach it. Fixed 4 Dec 2026.)
    const cw = s.cableW || 7;
    frame = frame.subtract(Manifold.cube([cw, half + 5, hb + 1]).translate([-cw / 2, 0, L.floor]));
  } else {
    frame = frame.subtract(Manifold.cube([L.span - 4, L.span - 4, hb + 2]).translate([-(L.span - 4) / 2, -(L.span - 4) / 2, -1]));
  }
  // cap (prints as it sits: slots underneath, top panel recess on top)
  let cap = Manifold.cube([Wo, Wo, capH]).translate([-half, -half, 0]);
  cap = cap.subtract(slotBox(-1, gc + 1));
  for (const [x, y] of pinXY) cap = cap.subtract(Manifold.cylinder(pinH + 0.8, pinR + pinGap, pinR + pinGap, 32).translate([x, y, -0.5]));
  cap = cap.subtract(Manifold.cube([open, open, capH + 2]).translate([-open / 2, -open / 2, -1]));
  const rs = L.topSize + 2 * clear;
  cap = cap.subtract(Manifold.cube([rs, rs, recess + 1]).translate([-rs / 2, -rs / 2, capH - recess]));
  if (L.snapH) {
    // 4 snap clips, one in the middle of each side of the top tile pocket. Each clip is a springy tab
    // (cut free on 3 sides) with a 45/45 nub on top: the tile pushes past, clicks under the nubs,
    // and comes out again by pushing it up from inside (cap off) through the light hole.
    const { CrossSection } = wasm;
    const tabL = Math.min(30, rs * 0.3), tabT = 1.2, cut = 1.0, nubOut = clear + 0.4;   // nub reaches 0.4 mm over the tile edge
    const zTop = capH, zTile = capH - recess + s.Tp + L.snapGap, zTab = gc + 1;
    const nub = new CrossSection([[[0, zTile], [nubOut, zTile + L.snapH / 2], [0, zTop], [-0.01, zTop], [-0.01, zTile]]], "Positive")
      .extrude(tabL - 4).translate([0, 0, -(tabL - 4) / 2]);       // profile in X-Z after the rotate below
    for (let k = 0; k < 4; k++) {
      const rot = (m) => m.rotate([0, 0, 90 * k]);
      // back slot + two end slits free the tab on 3 sides (open at the top)
      const back = Manifold.cube([tabL + 2 * cut, cut, capH]).translate([-(tabL + 2 * cut) / 2, rs / 2 + tabT, zTab]);
      const ends = [-1, 1].map(sx => Manifold.cube([cut, tabT + 0.6, capH]).translate([sx * (tabL / 2 + cut / 2) - cut / 2, rs / 2 - 0.3, zTab]));
      cap = cap.subtract(rot(Manifold.union([back, ...ends])));
      // nub: X-Z profile, extruded along X, sat on the pocket wall pointing inward (-Y)
      const n = nub.rotate([90, 0, 0]).rotate([0, 0, -90]).translate([0, rs / 2, 0]);
      cap = cap.add(rot(n));
    }
  }
  if (rs / 2 > half - 2.5) throw new Error("The top panel is too big for the cap. Make the corner posts bigger.");
  if (open / 2 > half - o - slotW - 2) throw new Error("The light hole in the cap would cut into the slots. Make the corner posts bigger.");
  // quick fit test: just the top band of the cap (pocket + clips), so a top tile can be tried before the full cap
  let snapTest = null;
  if (L.snapH) {
    const z0 = gc + 0.5;
    snapTest = toMesh(cap.intersect(Manifold.cube([Wo + 2, Wo + 2, capH]).translate([-half - 1, -half - 1, z0])).translate([0, 0, -z0]), "Top tile clip fit test");
  }
  return { frame: toMesh(frame, "Frame (base + posts)"), cap: toMesh(cap, "Cap"), snapTest, L };
}

// ---------------------------------------------------------------- E27 BULB SHADE RING (v1.7.1, 6 Dec 2026)
// For a screw-in bulb (e.g. Caldarax rechargeable E27, 60 x 110 mm) in a lamp base like the LOVE lamp.
// A flat plate with a hole for the bulb's screw cap: the bulb screws through it and clamps it to the base.
// A raised ring on top locates the shade, which lifts off so you can reach the bulb's USB-C port.
// s: {D, tOut, clear, capHole, plateT, lipH}
// v1.8.6: E27 stem. Male E27 thread at the bottom screws into the base's bulb hole, a collar sits on the base,
// the bulb screws into a female E27 thread in the top. Prints standing up, no supports.
function e27Helix(wasm, L, Dmaj, Dmin, P = 3.629) {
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
  return m;
}
// s: {stemH (visible, above the base), stemD, screwL (into the base), sockL (bulb thread depth)}
export function e27Stem(wasm, s) {
  const { Manifold } = wasm;
  const H = s.stemH || 50, R = (s.stemD || 36) / 2, sl = s.screwL || 18, kl = s.sockL || 22, cR = R + 5, cH = 4;
  // male thread: a bulb cap is 26.45 / 24.26 mm; print it a touch smaller so it screws into the base's 27.15 / 24.96 hole
  let m = e27Helix(wasm, sl, 26.2, 24.0).translate([0, 0, -sl]);
  m = m.subtract(Manifold.cylinder(sl + 1, 9, 9, 64).translate([0, 0, -sl - 0.5]));             // hollow screw (less plastic, cable-free)
  m = m.add(Manifold.cylinder(cH, cR, R + 1, 128));                                             // collar on the base, sloped up to the stem
  m = m.add(Manifold.cylinder(H, R, R, 128));
  m = m.subtract(e27Helix(wasm, kl + 1, 27.15, 24.96).translate([0, 0, H - kl]));             // bulb socket
  m = m.subtract(Manifold.cylinder(2, 14.2, 13.2, 96).translate([0, 0, H - 1]));               // lead-in chamfer
  m = m.subtract(Manifold.cylinder(H - kl + 2, 6, 6, 48).translate([0, 0, -1]));              // light, saves plastic
  return { piece: toMesh(m, "E27 stem"), top: H };
}

export function shadeRing(wasm, s) {
  const { Manifold } = wasm;
  const plateT = s.plateT || 2.4, lipH = s.lipH || 4, capR = (s.capHole || 27.0) / 2;
  const Ro = s.D / 2 + 1.5;                         // plate edge, just past the shade
  const lipO = s.D / 2 - s.tOut - (s.clear ?? 0.3); // fits inside the shade
  const lipI = lipO - 1.8;
  let m;
  if (s.kind === "oval") {   // v1.8.6: oval shade on a stem; spokes so light spills down onto the base
    const { CrossSection } = wasm;
    const O = CrossSection.circle(0.5, 256).scale([s.W, s.Dp]);
    const lo = O.offset(-(s.tOut + (s.clear ?? 0.3)), "Round", 2, 48), li = lo.offset(-1.8, "Round", 2, 48);
    const rim = O.offset(1.5, "Round", 2, 48).subtract(li.offset(-4, "Round", 2, 48));
    const hubR = capR + 6, sw = 7;
    let flat = rim.add(CrossSection.circle(hubR, 96));
    for (const ang of [0, 90, 180, 270]) flat = flat.add(CrossSection.square([s.W, sw], true).translate([s.W / 2, 0]).rotate(ang).intersect(O));
    m = flat.extrude(plateT).add(lo.subtract(li).extrude(lipH + plateT));
  } else if (s.kind === "rounded") {   // v1.8.3: rounded-rectangle shade
    const O = roundedRect(wasm, s.W, s.Dp, s.r);
    const lo = O.offset(-(s.tOut + (s.clear ?? 0.3)), "Round", 2, 48), li = lo.offset(-1.8, "Round", 2, 48);
    m = O.offset(1.5, "Round", 2, 48).extrude(plateT).add(lo.subtract(li).extrude(lipH + plateT));
  } else {
    m = Manifold.cylinder(plateT, Ro, Ro, 160);
    m = m.add(Manifold.cylinder(lipH + plateT, lipO, lipO, 160).subtract(Manifold.cylinder(lipH + plateT + 2, lipI, lipI, 160).translate([0, 0, -1])));
  }
  m = m.subtract(Manifold.cylinder(plateT + 2, capR, capR, 96).translate([0, 0, -1]));
  return { piece: toMesh(m, "E27 shade ring"), sitsAt: plateT };
}

// v1.9.9 (11 Dec 2026): BOX HOLDER for posting a cylinder lamp or globe in its gift box (17 x 17 cm cake box).
// Same design as the hand-made holders (10/11 Dec 2026): a thin square grid deck that lies on the box's raised
// bed, and a ring that fits round the base (pocket gap each side, base sits in it) then steps in at 45 degrees
// to hold the LAMP itself (lamp gap each side), following the lamp's real shape measured from its mesh
// (straight for a cylinder lamp, curving out with a globe). Inside never overhangs more than 45 degrees,
// outside never leans out more than 45 degrees, so it prints with no supports. No cable slot (packaging rule).
// s: {lampParts, lampZ (lamp bottom height above the base bottom), baseParts, box, H, gap, pocketGap, wall, deck,
//     border, corner, rib, pitch}
export function boxHolder(wasm, s) {
  const { CrossSection, Manifold } = wasm;
  const box = s.box ?? 164, gap = s.gap ?? 0.7, pg = s.pocketGap ?? 0.75, wall = s.wall ?? 2, deckT = s.deck ?? 2;
  const border = s.border ?? 5, corner = s.corner ?? 6, rib = s.rib ?? 1.6, pitch = s.pitch ?? 20;
  const dz = 0.25, top = Math.max(5, s.H ?? 30);
  // radius of the lamp and of the base at every height (whole height, not just the holder's)
  let zMax = 0;
  for (const p of s.lampParts) { const a = p.pos; for (let i = 2; i < a.length; i += 3) zMax = Math.max(zMax, a[i] + s.lampZ); }
  for (const p of s.baseParts || []) { const a = p.pos; for (let i = 2; i < a.length; i += 3) zMax = Math.max(zMax, a[i]); }
  const nz = Math.ceil(zMax / dz) + 2, lampR = new Float32Array(nz), baseR = new Float32Array(nz);
  const fill = (parts, dzOff, arr, spread) => {
    for (const p of parts) {
      const a = p.pos;
      for (let i = 0; i < a.length; i += 3) {
        const z = a[i + 2] + dzOff, r = Math.hypot(a[i], a[i + 1]);
        const k0 = Math.max(0, Math.floor((z - spread) / dz)), k1 = Math.min(nz - 1, Math.ceil((z + spread) / dz));
        for (let k = k0; k <= k1; k++) if (r > arr[k]) arr[k] = r;
      }
    }
  };
  fill(s.lampParts, s.lampZ, lampR, 1);            // 1 mm either way so thin rims and facets aren't missed
  fill(s.baseParts || [], 0, baseR, 0.3);
  let Rb = 0, Hb = 0, lampTop = 0;
  for (let k = 0; k < nz; k++) { if (baseR[k] > 0) { Rb = Math.max(Rb, baseR[k]); Hb = k * dz; } if (lampR[k] > 0) lampTop = k * dz; }
  const need = new Float32Array(nz);
  for (let k = 0; k < nz; k++) need[k] = Math.max(lampR[k] > 0 ? lampR[k] + gap : 0, baseR[k] > 0 ? baseR[k] + pg : 0);
  // Two ways to pack it, pick the one that holds the lamp closest:
  //  "drop in"  = lamp on its base lowered into the holder: every height must clear everything below it
  //  "slide on" = holder lowered over the lamp from the top: every height must clear everything above it
  const dropIn = new Float32Array(nz), slideOn = new Float32Array(nz);
  for (let k = 0, m = 0; k < nz; k++) { m = Math.max(m, need[k]); dropIn[k] = m; }
  for (let k = nz - 1, m = 0; k >= 0; k--) { m = Math.max(m, need[k]); slideOn[k] = m; }
  const warn = [];
  const H = Math.min(top, lampTop - 1);
  if (H < top - 0.01) warn.push(`Box holder cut to ${H.toFixed(1)} mm tall (the lamp is shorter than ${top} mm).`);
  const n = Math.round(H / dz) + 1;
  let sA = 0, sB = 0, cnt = 0;
  for (let k = 0; k < n; k++) if (lampR[k] > 0 && baseR[k] <= 0) { sA += dropIn[k] - lampR[k]; sB += slideOn[k] - lampR[k]; cnt++; }
  const how = cnt && sB < sA ? "slide" : "drop";
  const inner = new Float32Array(n), outer = new Float32Array(n);
  for (let k = 0; k < n; k++) inner[k] = (how === "slide" ? slideOn : dropIn)[k];
  for (let k = 1; k < n; k++) inner[k] = Math.max(inner[k], inner[k - 1] - dz);        // inside: 45 deg max overhang
  let grip = Infinity;
  for (let k = 0; k < n; k++) if (lampR[k] > 0 && baseR[k] <= 0) grip = Math.min(grip, inner[k] - lampR[k]);
  if (!isFinite(grip) || grip > 3) warn.push("The box holder only holds the base here, not the lamp (the lamp is narrower than the base all the way up the holder).");
  for (let k = 0; k < n; k++) outer[k] = inner[k] + wall;
  for (let k = n - 2; k >= 0; k--) outer[k] = Math.max(outer[k], outer[k + 1] - dz);    // outside: 45 deg max lean out
  const pts = [];
  // anticlockwise (outside up, inside down), or Manifold reads it as a hole and the ring comes out empty
  for (let k = 0; k < n; k++) pts.push([outer[k], k * dz]);
  for (let k = n - 1; k >= 0; k--) pts.push([inner[k], k * dz]);
  const ring = new CrossSection([pts], "Positive").simplify(0.01).revolve(256);
  // deck: rounded square, solid border, 45 degree grid, solid round the ring, hole for the base
  const sq = roundedRect(wasm, box, box, corner), innerSq = roundedRect(wasm, box - 2 * border, box - 2 * border, Math.max(0.5, corner - border));
  let grid = null;
  const span = box * 1.5;
  for (let x = -span / 2; x <= span / 2; x += pitch) {
    const bar = CrossSection.square([rib, span], true).translate([x, 0]);
    grid = grid ? grid.add(bar) : bar;
  }
  grid = grid.add(grid.rotate(90)).rotate(45).intersect(innerSq);
  const deck2d = sq.subtract(innerSq).add(grid).add(CrossSection.circle(outer[0] + 3, 192)).subtract(CrossSection.circle(inner[0], 192));
  const holder = ring.add(deck2d.extrude(deckT));
  if (outer[0] + 3 > box / 2 - border) warn.push("The lamp is too wide for this box: the holder ring runs into the deck's edge.");
  return { piece: toMesh(holder, "Box holder"), warn, how, info: { pocketD: 2 * inner[0], collarD: 2 * inner[n - 1], outerD: 2 * outer[0], H, Rb, Hb, grip } };
}
