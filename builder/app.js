// Lithophane Builder - Lisa G Creative Studio
// The page: photo editing, live 3D preview, checks, and saving the print files.
import * as THREE from "three";
import { OrbitControls } from "three/addons/OrbitControls.js";
import * as G from "./litho_geom.js";
import * as B from "./base_geom.js";
import * as E from "./export.js";
import * as WL from "./word_geom.js";

const VERSION = "2.2.2";
const $ = (s) => document.querySelector(s);
const DETAIL = { draft: 0.4, standard: 0.25, fine: 0.18, max: 0.12 };
const FILAMENT_PER_KG = 15; // £, from the studio handbook

// ------------------------------------------------------------------ settings (everything the model needs)
const DEFAULTS = {
  mode: "flat", shape: "rect", W: 100, H: 75, cornerR: 8, frameW: 4, frameT: 4, holes: "two", holeD: 4,
  tab: false, tabD: 14, foot: false, footH: 6, footW: 0.5,
  D: 90, Wf: 90, sides: 4, sameAll: false, angle: 120, photos: 1,
  openD: 70, ventD: 6, collarH: 4, globeMap: "band",
  tMin: 0.8, tMax: 3.0, mapping: "linear", detail: "standard", flatView: "textured", bandView: "outside", relief: "outside",
  rimT: 3.5, rimBottom: 5, rimTop: 3, sideRim: 3, divider: 0, corner: 3,
  colour: false, colourMax: 0.6, layerH: 0.08,
  base: "none", topper: false, fitTests: false, puckD: 59.5, puckH: 8.3, clear: 0.3, cableW: 6, grooveDepth: 5, slotDepth: 8,
  printUpright: true, photoFit: "cover", lightTone: "cool", seamFade: true, blendWrap: false, blendW: 30, baseOnly: false, baseFor: "cyl", lid: "open", lidLip: 4, boxPw: 100, boxPh: 100, boxPs: 14, boxTop: 0, boxTiles: "new",
  ledD: 14, ledClear: 0.2, ledTube: 10, ledHole: 8, plugFit: 0.15, baseFit: 0.2, boxHolder: false, holderBox: 164, holderH: 30, holderGap: 0.7,
  bDepth: 40, neckD: 30, neckH: 6, statue: "none", capHole: 27.0, wordText: "MUM*", wordFont: "luckiest", letterH: 50, wordDepth: 40, wordLight: "puck", heartW: 0, wordStyle: "block", shadeShape: "roundrect", stemH: 50, faceInset: 1.5, faceRaise: 1.5, shadeAuto: true, shadeW: 0, shadeDp: 80, cornerRR: 20,
  saveStl: false, customSrc: null,
};
const P = { ...DEFAULTS };
// thelisag.co.uk maker mode: the page sets window.LISAG_MAKER (tool, preset, locked sizes, fields shown, pieces downloaded)
const MK = window.LISAG_MAKER || null;

const ICON = (inner) => `<svg viewBox="0 0 120 44" aria-hidden="true"><defs><radialGradient id="g" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#fff3d6"/><stop offset=".6" stop-color="#ffbf66"/><stop offset="1" stop-color="#d9731a"/></radialGradient></defs>${inner}</svg>`;
const PRESETS = [
  { id: "ah_curved", name: "Angel hands: curved photo", blurb: "Wings + hands lamp with a curved photo in the slot", icon: ICON('<path d="M24 30 Q18 12 34 4 Q44 12 50 26 Z" fill="#d8d2c8"/><path d="M96 30 Q102 12 86 4 Q76 12 70 26 Z" fill="#d8d2c8"/><path d="M34 34 Q60 46 86 34 L80 30 Q60 38 40 30 Z" fill="#e8dccb"/><rect x="38" y="36" width="44" height="7" rx="3" fill="#cbbfae"/><path d="M44 32 Q60 26 76 32 L76 12 Q60 6 44 12 Z" fill="url(#g)" stroke="#8a4a14" stroke-width="2"/>'),
    set: { mode: "curved", W: 109.69, angle: 119.6, H: 78.75, photos: 1, rimT: 3.5, rimBottom: 6, rimTop: 3, sideRim: 3, base: "none", statue: "angelhands" } },
  { id: "ah_flat", name: "Angel hands: flat heart", blurb: "Wings + hands lamp with a flat heart photo", icon: ICON('<path d="M24 30 Q18 12 34 4 Q44 12 50 26 Z" fill="#d8d2c8"/><path d="M96 30 Q102 12 86 4 Q76 12 70 26 Z" fill="#d8d2c8"/><path d="M34 34 Q60 46 86 34 L80 30 Q60 38 40 30 Z" fill="#e8dccb"/><rect x="38" y="36" width="44" height="7" rx="3" fill="#cbbfae"/><path d="M60 34 L47 22 A7 7 0 0 1 60 13 A7 7 0 0 1 73 22 Z" fill="url(#g)" stroke="#8a4a14" stroke-width="2"/>'),
    set: { mode: "flat", shape: "heart", W: 100, H: 90, frameW: 4, frameT: 4, holes: "none", foot: true, footW: 0.35, footH: 7.5, base: "none", flatView: "textured", statue: "angelhands" } },
  { id: "word", name: "Word lamp", blurb: "MUM, DAD, NAN, L*VE... with a glowing heart photo (* = heart)", icon: ICON('<rect x="14" y="38" width="92" height="4" rx="2" fill="#6b4a33"/><text x="16" y="36" font-family="Arial Black,Arial" font-weight="900" font-size="22" fill="#d8d2c8">MUM</text><path d="M92 37 C80 30 74 23 79 16 C83 11 89 13 92 18 C95 13 101 11 105 16 C110 23 104 30 92 37 Z" fill="url(#g)" stroke="#8a4a14" stroke-width="2"/>'),
    set: { mode: "word", wordText: "D*D", wordStyle: "block", letterH: 70, wordDepth: 50, wordLight: "puck", base: "none", tMax: 3.2, D: 80, H: 100, lid: "photo" } },
  { id: "cyl", name: "Cylinder lamp", blurb: "2 photos all the way round, on a base", icon: ICON('<rect x="38" y="36" width="44" height="7" rx="2" fill="#6b4a33"/><rect x="42" y="3" width="36" height="33" rx="4" fill="url(#g)" stroke="#8a4a14" stroke-width="2.5"/>'),
    set: { mode: "cylinder", D: 90, H: 120, photos: 2, base: "lamp", lid: "open" } },
  { id: "box", name: "Light box", blurb: "Frame + 4 slide-in panels + top (lithophanemaker style)", icon: ICON('<rect x="38" y="37" width="44" height="6" rx="1" fill="#6b4a33"/><rect x="40" y="9" width="40" height="28" fill="url(#g)"/><rect x="38" y="4" width="44" height="5" rx="1" fill="#6b4a33"/><rect x="38" y="9" width="5" height="28" fill="#6b4a33"/><rect x="77" y="9" width="5" height="28" fill="#6b4a33"/>'),
    set: { mode: "box", boxPw: 100, boxPh: 100, boxPs: 14, frameT: 4, frameW: 4, base: "lamp", lid: "photo", clear: 0.4 } },
  { id: "bauble", name: "Globe lamp", blurb: "Photo globe that clicks onto a USB puck light base, no hook", icon: ICON('<rect x="45" y="37" width="30" height="7" rx="2.5" fill="#b8322a"/><circle cx="60" cy="21" r="16" fill="url(#g)" stroke="#8a4a14" stroke-width="2.5"/>'),
    set: { mode: "globe", D: 140, openD: 98, ventD: 6, collarH: 6, rimBottom: 3, rimTop: 2, base: "snap", topper: false, photos: 2, sameAll: true, photoFit: "contain" } },
  { id: "baseonly", name: "Base only", blurb: "Just the base (no photo) for a lamp you've already printed", icon: ICON('<rect x="34" y="27" width="52" height="11" rx="3" fill="#6b4a33"/><ellipse cx="60" cy="27" rx="22" ry="4" fill="#4a3022"/><rect x="34" y="38" width="52" height="3" rx="1.5" fill="#8a6a50"/>'),
    set: { baseOnly: true, baseFor: "cyl" } },
];
// v2.1.0: "Base only" card. Pick which lamp the base is for; it uses that card's settings and saves just the base pieces.
const baseForPreset = (id) => PRESETS.find((p) => p.id === (id || "cyl") && p.id !== "baseonly") || PRESETS.find((p) => p.id === "cyl");
const baseOnlySet = (id) => ({ ...baseForPreset(id).set, baseOnly: true, baseFor: baseForPreset(id).id });
const BASE_KINDS = ["base", "cap", "test"];
let currentPreset = "ah_curved";

// ------------------------------------------------------------------ photos
const newSlot = () => ({ src: null, img: null, rot: 0, flip: false, zoom: 1, panX: 0, panY: 0, auto: true, bright: 0, contrast: 0,
  mid: 0, sharpen: 0, smooth: 0, invert: false, fade: 0, text: "", font: "Georgia", textSize: 10, textPos: "bottom", textDark: true, textBold: true, _id: 0 });
const slots = [newSlot()];
let curSlot = 0, slotSeq = 1;
const procCache = new Map();

let demoCanvas = null;
function demoImage() {
  if (demoCanvas) return demoCanvas;
  const c = document.createElement("canvas"); c.width = 1200; c.height = 900;
  const x = c.getContext("2d");
  const g = x.createLinearGradient(0, 0, 0, 900);
  g.addColorStop(0, "#1b2b4a"); g.addColorStop(0.55, "#f2b46a"); g.addColorStop(1, "#5a3218");
  x.fillStyle = g; x.fillRect(0, 0, 1200, 900);
  x.fillStyle = "#fff6dc"; x.beginPath(); x.arc(780, 380, 120, 0, 7); x.fill();
  x.fillStyle = "#2a1a10";
  x.beginPath(); x.moveTo(0, 700); x.quadraticCurveTo(300, 520, 620, 690); x.quadraticCurveTo(900, 560, 1200, 660); x.lineTo(1200, 900); x.lineTo(0, 900); x.fill();
  x.fillStyle = "#fff"; x.font = "bold 84px Georgia"; x.textAlign = "center"; x.fillText("Add your photo", 600, 200);
  demoCanvas = c;
  return c;
}

function slotCount() {
  if (P.mode === "word") return wordBulbBlock() && P.shadeShape !== "drum" && !P.sameAll ? 2 : 1;
  if (P.mode === "flat" || P.mode === "balloon") return 1;
  if (P.mode === "polygon") return P.sameAll ? 1 : P.sides;
  if (P.mode === "box") return P.sameAll ? 1 : 4;
  if (P.sameAll) return 1;
  return Math.max(1, Math.min(8, P.photos | 0));
}
const LID = 12; // the lid's photo lives in slot 12 (after the most sides a lamp can have)
const wordBulbBlock = () => P.mode === "word" && P.wordStyle === "block" && P.wordLight === "bulb";
// rounded-rectangle shade: as wide as the word (a little narrower), unless set by hand
function shadeWidth() { if (P.shadeW) return P.shadeW; const w = WL.wordWidthSync(P); return Math.round(Math.min(240, Math.max(P.shadeDp + 10, (w || 160) - 12))); }
const hasLid = () => (P.mode === "polygon" || P.mode === "cylinder" || P.mode === "box" || wordBulbBlock()) && P.lid !== "open";
const lidPhoto = () => hasLid() && P.lid === "photo";
function ensureSlots() {
  const n = slotCount();
  while (slots.length < n) slots.push(newSlot());
  if (lidPhoto()) while (slots.length <= LID) slots.push(newSlot());
  if (curSlot >= n && !(curSlot === LID && lidPhoto())) curSlot = 0;
}
function usedSlots() { const k = [...Array(slotCount()).keys()]; if (lidPhoto()) k.push(LID); return k; }

// The lid is a flat lithophane the shape of the lamp's top, with a lip that drops inside.
// It prints picture-side (bumpy) up with the lip up, then flips over: smooth side on top.
// Light box: each side is a flat framed panel; the border hides in the slots.
function boxPanelParams(cell) {
  return { ...P, cell, mode: "flat", shape: "rect", W: P.boxPw, H: P.boxPh, frameW: Math.max(P.frameW, 3.5), frameT: P.frameT,
    holes: "none", tab: false, foot: false, colour: false, base: "none", mirror: P.flatView === "smooth", outlinePoly: null, flatTopSlope: !!P.printUpright };
}
function boxLayout() {
  return B.lightBoxLayout({ Pw: P.boxPw, Ph: P.boxPh, Tp: P.frameT, clear: P.clear, Ps: P.boxPs, top: P.boxTop || 0, light: P.base === "lamp", puckD: P.puckD, puckH: P.puckH });
}
function boxTopParams(cell) {
  const L = boxLayout();
  return { ...P, cell, mode: "flat", shape: "rect", W: L.topSize, H: L.topSize, frameW: P.lid === "plain" ? L.topSize : L.ledge + 1.5,
    frameT: L.recess, holes: "none", tab: false, foot: false, colour: false, base: "none", mirror: P.flatView === "smooth", outlinePoly: null, flatTopSlope: !!P.printUpright };
}
function lidParams(cell) {
  if (P.mode === "box") return boxTopParams(cell);
  const L = G.bandLayout(geomParams(1));
  const rim = L.tOut + P.clear + 1.6 + 1;
  let outlinePoly = null, W = P.D, H = P.D, shape = "circle";
  if (wordBulbBlock() && P.shadeShape !== "drum") {
    W = shadeWidth(); H = P.shadeDp; shape = "rounded";
    outlinePoly = Array.from(G.shapePoly("rounded", W, H, P.cornerRR));
  } else if (P.mode === "polygon") {
    outlinePoly = B.lidOutline("polygon", P.sides, P.Wf);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < outlinePoly.length; i += 2) { x0 = Math.min(x0, outlinePoly[i]); x1 = Math.max(x1, outlinePoly[i]); y0 = Math.min(y0, outlinePoly[i + 1]); y1 = Math.max(y1, outlinePoly[i + 1]); }
    W = x1 - x0; H = y1 - y0; shape = "rect";
  }
  return { ...P, cell, mode: "flat", shape, outlinePoly, W, H, frameW: P.lid === "plain" ? Math.max(W, H) : rim, frameT: P.rimT,
    holes: "none", tab: false, foot: false, colour: false, mirror: true, base: "none", L };
}

function loadImageFile(file, k = curSlot) {
  if (!file || !file.type.startsWith("image/")) return toast("That isn't a picture file.", true);
  const r = new FileReader();
  r.onload = () => setSlotSrc(k, r.result, true);
  r.readAsDataURL(file);
}
function setSlotSrc(k, dataUrl, fresh) {
  const im = new Image();
  im.onload = () => {
    const m = Math.min(1, 1800 / Math.max(im.width, im.height));
    const c = document.createElement("canvas");
    c.width = Math.round(im.width * m); c.height = Math.round(im.height * m);
    c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
    const s = slots[k];
    s.img = c; s._id = slotSeq++;
    s.src = dataUrl.startsWith("data:image/png") ? c.toDataURL("image/png") : c.toDataURL("image/jpeg", 0.92);
    if (fresh) Object.assign(s, { rot: 0, flip: false, zoom: 1, panX: 0, panY: 0 });
    renderPhotos(); schedule();
  };
  im.onerror = () => toast("Couldn't open that picture.", true);
  im.src = dataUrl;
}

function boxBlur(a, w, h, r) {
  if (r < 1) return a;
  const t = new Float32Array(a.length), o = new Float32Array(a.length);
  for (let y = 0; y < h; y++) {
    let s = 0, n = 0;
    for (let x = -r; x <= r; x++) if (x >= 0 && x < w) { s += a[y * w + x]; n++; }
    for (let x = 0; x < w; x++) {
      t[y * w + x] = s / n;
      const xo = x - r, xi = x + r + 1;
      if (xo >= 0) { s -= a[y * w + xo]; n--; }
      if (xi < w) { s += a[y * w + xi]; n++; }
    }
  }
  for (let x = 0; x < w; x++) {
    let s = 0, n = 0;
    for (let y = -r; y <= r; y++) if (y >= 0 && y < h) { s += t[y * w + x]; n++; }
    for (let y = 0; y < h; y++) {
      o[y * w + x] = s / n;
      const yo = y - r, yi = y + r + 1;
      if (yo >= 0) { s -= t[yo * w + x]; n--; }
      if (yi < h) { s += t[yi * w + x]; n++; }
    }
  }
  return o;
}

// Crop, adjust and add text. Returns greyscale (0 black .. 1 white) and colour, row 0 at the top.
function processSlot(k, aspect, special) {
  const s = slots[k] || newSlot();
  const key = JSON.stringify([s._id, s.rot, s.flip, s.zoom, s.panX, s.panY, s.auto, s.bright, s.contrast, s.mid, s.sharpen, s.smooth, s.invert, s.fade,
    s.text, s.font, s.textSize, s.textPos, s.textDark, s.textBold, aspect.toFixed(3), special || "", P.mode !== "flat" ? P.photoFit : ""]);
  const hit = procCache.get(k);
  if (hit && hit.key === key) return hit.proc;
  const long = 1200;
  const w = aspect >= 1 ? long : Math.max(16, Math.round(long * aspect));
  const h = aspect >= 1 ? Math.max(16, Math.round(long / aspect)) : long;
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const x = c.getContext("2d", { willReadFrequently: true });
  x.fillStyle = "#fff"; x.fillRect(0, 0, w, h);
  const im = s.img || demoImage();
  const r = ((s.rot % 360) + 360) % 360;
  const rw = r % 180 ? im.height : im.width, rh = r % 180 ? im.width : im.height;
  // cover = fill the space (crops the edges); contain = show the whole picture (pads with white, which glows)
  const sc = (P.photoFit === "contain" && P.mode !== "flat" ? Math.min(w / rw, h / rh) : Math.max(w / rw, h / rh)) * s.zoom;
  const dw = rw * sc, dh = rh * sc;
  const cx = w / 2 + s.panX * Math.max(0, dw - w) / 2, cy = h / 2 + s.panY * Math.max(0, dh - h) / 2;
  x.save(); x.translate(cx, cy); x.rotate((r * Math.PI) / 180); x.scale(s.flip ? -1 : 1, 1);
  x.imageSmoothingQuality = "high";
  x.drawImage(im, (-im.width * sc) / 2, (-im.height * sc) / 2, im.width * sc, im.height * sc);
  x.restore();
  if (s.text && s.text.trim()) {
    const lines = s.text.split("\n");
    const px = Math.max(8, (s.textSize / 100) * h);
    x.font = `${s.textBold ? "bold " : ""}${px}px "${s.font}"`;
    x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round";
    const lh = px * 1.15, total = lh * lines.length;
    const mg = special === "shaped" ? 0.2 : 0.06; // hearts, stars, circles: keep words inside the shape
    let y0 = s.textPos === "top" ? h * mg + lh / 2 : s.textPos === "middle" ? h / 2 - total / 2 + lh / 2 : h - h * mg - total + lh / 2;
    x.lineWidth = Math.max(2, px * 0.14);
    x.strokeStyle = s.textDark ? "#fff" : "#000";
    x.fillStyle = s.textDark ? "#000" : "#fff";
    lines.forEach((ln, i) => { x.strokeText(ln, w / 2, y0 + i * lh); x.fillText(ln, w / 2, y0 + i * lh); });
  }
  const d = x.getImageData(0, 0, w, h).data;
  const N = w * h;
  let g = new Float32Array(N);
  const rgb = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const R = d[4 * i] / 255, Gc = d[4 * i + 1] / 255, Bc = d[4 * i + 2] / 255;
    rgb[3 * i] = R; rgb[3 * i + 1] = Gc; rgb[3 * i + 2] = Bc;
    g[i] = 0.299 * R + 0.587 * Gc + 0.114 * Bc;
  }
  if (s.auto) {
    const hist = new Uint32Array(256);
    for (let i = 0; i < N; i++) hist[Math.min(255, (g[i] * 255) | 0)]++;
    let lo = 0, hi = 255, acc = 0;
    for (let i = 0; i < 256; i++) { acc += hist[i]; if (acc > N * 0.005) { lo = i; break; } }
    acc = 0;
    for (let i = 255; i >= 0; i--) { acc += hist[i]; if (acc > N * 0.005) { hi = i; break; } }
    if (hi - lo > 10) for (let i = 0; i < N; i++) g[i] = (g[i] * 255 - lo) / (hi - lo);
  }
  if (s.smooth > 0) g = boxBlur(g, w, h, Math.round(s.smooth));
  if (s.sharpen > 0) {
    const bl = boxBlur(g, w, h, 2), a = s.sharpen / 50;
    for (let i = 0; i < N; i++) g[i] = g[i] + a * (g[i] - bl[i]);
  }
  const gam = Math.pow(2, -s.mid / 50), con = 1 + s.contrast / 50, br = s.bright / 100;
  for (let i = 0; i < N; i++) {
    let v = Math.min(1, Math.max(0, g[i]));
    v = (v - 0.5) * con + 0.5 + br;
    v = Math.min(1, Math.max(0, v));
    v = Math.pow(v, gam);
    if (s.invert) v = 1 - v;
    g[i] = v;
  }
  if (s.fade > 0) {
    const f = s.fade / 100;
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
      const e = Math.min(xx / w, (w - 1 - xx) / w, yy / h, (h - 1 - yy) / h) / Math.max(0.01, f / 2);
      if (e < 1) { const i = yy * w + xx; g[i] = g[i] * e + (1 - e); }
    }
  }
  const proc = { w, h, gray: g, rgb, hasImg: !!s.img };
  procCache.set(k, { key, proc });
  return proc;
}

function shapedSpecial() { if (P.mode === "word") return "shaped"; return P.mode === "flat" && !["rect", "rounded", "arch"].includes(P.shape) ? "shaped" : ""; }
function bil(pr, u, v) {
  u = u < 0 ? 0 : u > 1 ? 1 : u; v = v < 0 ? 0 : v > 1 ? 1 : v;
  const fx = u * (pr.w - 1), fy = (1 - v) * (pr.h - 1);
  const x0 = fx | 0, y0 = fy | 0, x1 = Math.min(x0 + 1, pr.w - 1), y1 = Math.min(y0 + 1, pr.h - 1), tx = fx - x0, ty = fy - y0, g = pr.gray, w = pr.w;
  return (g[y0 * w + x0] * (1 - tx) + g[y0 * w + x1] * tx) * (1 - ty) + (g[y1 * w + x0] * (1 - tx) + g[y1 * w + x1] * tx) * ty;
}
function bilRGB(pr, u, v) {
  u = u < 0 ? 0 : u > 1 ? 1 : u; v = v < 0 ? 0 : v > 1 ? 1 : v;
  const x = Math.round(u * (pr.w - 1)), y = Math.round((1 - v) * (pr.h - 1)), i = 3 * (y * pr.w + x);
  return [pr.rgb[i], pr.rgb[i + 1], pr.rgb[i + 2]];
}

// ------------------------------------------------------------------ own shape (silhouette)
let customMask = null; // {mask, mw, mh, aspect}
function loadCustomShape(dataUrl, setSize) {
  const im = new Image();
  im.onload = () => {
    const m = Math.min(1, 700 / Math.max(im.width, im.height));
    const w = Math.max(8, Math.round(im.width * m)), h = Math.max(8, Math.round(im.height * m));
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d", { willReadFrequently: true });
    x.drawImage(im, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data;
    let transparent = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] < 128) transparent++;
    const useAlpha = transparent > w * h * 0.02;
    const mask = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) {
      const lum = (d[4 * i] + d[4 * i + 1] + d[4 * i + 2]) / 765;
      mask[i] = useAlpha ? (d[4 * i + 3] >= 128 ? 1 : 0) : (lum < 0.5 && d[4 * i + 3] >= 128 ? 1 : 0);
    }
    // crop to the shape
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) if (mask[y * w + xx]) { x0 = Math.min(x0, xx); x1 = Math.max(x1, xx); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (x1 < 0) return toast("I couldn't find a shape in that picture. Use a dark shape on white, or a PNG with a see-through background.", true);
    const mw = x1 - x0 + 1, mh = y1 - y0 + 1, mm = new Uint8Array(mw * mh);
    for (let y = 0; y < mh; y++) for (let xx = 0; xx < mw; xx++) mm[y * mw + xx] = mask[(y + y0) * w + xx + x0];
    customMask = { mask: mm, mw, mh, aspect: mw / mh, sdfKey: "", sdf: null };
    P.customSrc = dataUrl;
    if (setSize) P.H = Math.round(P.W / customMask.aspect);
    syncInputs(); schedule();
  };
  im.src = dataUrl;
}
function customSdf(W, H) {
  if (!customMask) return null;
  const k = W + "x" + H;
  if (customMask.sdfKey !== k) { customMask.sdf = G.maskSdf(customMask.mask, customMask.mw, customMask.mh, W, H); customMask.sdfKey = k; }
  return customMask.sdf;
}

// ------------------------------------------------------------------ build the model
function geomParams(cell) {
  const g = { ...P, cell };
  g.mirror = P.mode === "flat" ? P.flatView === "smooth" : P.bandView === "inside";
  g.flatTopSlope = P.mode === "flat" && P.printUpright && !P.colour && P.frameW > 0 && uprightOK();   // v2.2.2: no overhang under the top border
  g.photoCount = P.mode === "polygon" ? (P.sameAll ? 1 : P.sides) : slotCount();
  if (P.mode === "flat" && P.shape === "custom" && !customMask) g.shape = "rect";
  if (P.mode === "flat" && (P.base === "stand" || P.base === "lightbox") && !["rect", "rounded"].includes(g.shape)) g.foot = true;
  if (P.mode !== "flat") g.colour = false;
  if (P.mode === "globe") g.H = 0;
  if (blendOn()) { g.photos = 1; g.divider = 0; }
  if (wordBulbBlock()) {   // v1.8.2: solid block + E27 bulb on top; the photo goes on a drum shade (like the LOVE lamp)
    if (P.shadeShape === "drum") Object.assign(g, { mode: "cylinder", photos: 1, sameAll: false, base: "ring", colour: false });
    else Object.assign(g, { mode: "roundrect", W: shadeWidth(), Dp: P.shadeDp, cornerRR: P.cornerRR, photos: 2, base: "ring", colour: false });
  } else if (P.mode === "word" && P.wordStyle === "block") {   // v1.8.1: photo clicks into the front of a heart cut through the block
    const Lb = WL.blockLayout(P), op = wasm ? WL.blockPhotoPoly(wasm, P) : null;
    Object.assign(g, { mode: "flat", shape: "heart", W: op ? op.W : Lb.Ww + 6, H: op ? op.H : Lb.Hw + 6, outlinePoly: op ? op.poly : null, frameW: Lb.frame, frameT: Lb.pT,
      tMax: Math.min(P.tMax, Lb.pT - 0.1), holes: "none", tab: false, foot: true, footSnap: true, footW: Lb.footW / (Lb.Ww + 6), footH: Lb.footH, mirror: false, colour: false, base: "none" });
  } else if (P.mode === "word") {   // v1.8.0: the heart photo for the word lamp is a flat heart with a little foot
    const Lw = WL.wordLayout(P);
    Object.assign(g, { mode: "flat", shape: "heart", W: Lw.Wp, H: Lw.Hp, frameW: 3, frameT: Lw.pT, tMax: Math.min(P.tMax, Lw.pT - 0.1), holes: "none", tab: false,
      foot: true, footW: Lw.footW / Lw.Wp, footH: Lw.footH, mirror: false, colour: false, base: "none", outlinePoly: null });
  }
  if (STEMLAMP() && P.mode === "oval") {   // v1.8.6: raised oval shade on a stem
    Object.assign(g, { photos: P.sameAll ? 1 : 2, base: "none", colour: false });
    if (P.statue === "wordstem" && P.shadeAuto) {   // v1.8.8: shade follows the word
      let ww = WL.wordWidthSync({ ...P, wordText: (P.wordText || "").replace(/\*/g, "") });
      if (ww == null) { WL.loadWordFont(P.wordFont).then(() => schedule(10)); ww = 140; }
      Object.assign(g, { W: Math.min(240, Math.max(140, Math.ceil((ww + 5) / 5) * 5)), Dp: Math.max(90, Math.ceil(((P.wordDepth || 60) + 35) / 5) * 5) });
    }
  }
  if (P.statue === "dadshade" && P.mode === "roundrect") {   // v1.8.5: shade sized to Lisa's DAD shade base (base + 1 mm all round)
    const Bs = BODIES.dadshade;
    Object.assign(g, { W: Bs.W, Dp: Bs.Dp, cornerRR: Bs.r, photos: P.sameAll ? 1 : 2, base: "none" });
  }
  if (P.statue === "dadlamp" && P.mode === "flat") {   // v1.8.2: photo cut to the heart in Lisa's DAD base
    const Bd = BODIES.dadlamp;
    Object.assign(g, { shape: "heart", outlinePoly: Bd.poly, W: Bd.W, H: Bd.H, frameW: Bd.frame, frameT: Bd.pT, tMax: Math.min(P.tMax, Bd.pT - 0.1),
      holes: "none", tab: false, foot: true, footSnap: true, footW: Bd.footW / Bd.W, footH: Bd.footH, mirror: false, colour: false, base: "none" });
  }
  if (P.statue === "angelhands") {   // v1.7.0: sizes locked so the photo part fits the hands lamp
    if (P.mode === "curved") { g.W = AH.curved.W; g.angle = AH.curved.angle; g.rimT = 3.5; g.tMax = Math.min(P.tMax, 3.5); g.photos = 1; g.sameAll = false; }
    if (P.mode === "flat") { g.foot = true; g.frameT = 4; g.frameW = Math.max(P.frameW, 3); g.footW = 35 / P.W; g.footH = 7.5; g.base = "none"; }
    if (P.mode === "balloon") g.neckD = 30;
  }
  return g;
}

function surfaceArea() {
  if (P.mode === "flat") return P.W * P.H;
  if (P.mode === "box") return P.boxPw * P.boxPh * 5;
  if (P.mode === "balloon") return P.W * P.H * 1.6;
  if (wordBulbBlock()) return P.shadeShape === "drum" ? Math.PI * P.D * P.H : 2 * (shadeWidth() + P.shadeDp) * P.H;
  if (P.mode === "word") { const Lw = P.wordStyle === "block" ? WL.blockLayout(P) : WL.wordLayout(P); return (Lw.Wp || Lw.Ww + 6) * (Lw.Hp || Lw.Hw + 6); }
  const L = G.bandLayout(geomParams(1));
  return L.Lu * L.Lv;
}

// ------------------------------------------------------------------ angel hands lamp (v1.7.0, 6 Dec 2026)
// The hands + wings body is a stored file (one per holder type), made from Lisa's 70% print with her fixes:
// 4.1 mm curved slot, smooth deck behind the photo, rounded thumbs, floor + 3.5 mm light ring + ribs, wings +15 mm.
// place() moves the photo part from its print position into the holder (for the "assembled" view).
const AH = {   // v1.9.5 (8 Dec 2026): 125% bases v2, 187.5 x 146.4 x 124.95 mm, flat bottom (prints flat) with a groove; a separate locating ring sits in the Light base disc groove and the hands groove.
  // Asset frame: base centred on its footprint (x - 93.75, y - 73.2), hands bottom at z 0. Ring asset placed as assembled (z -5.0 to 1.7).
  curved: { asset: "angelhands_curved", fitName: "curved channel", W: 109.69, angle: 119.6,
    note: "Angel hands lamp: the curved photo is locked to 120 degrees and a 3.5 mm edge to fit the channel (same panel as the online Photo Panel Maker). Height is up to you (78.75 mm matches the sample).",
    place: (pos) => { const o = new Float32Array(pos); for (let i = 0; i < o.length; i += 3) { o[i + 1] += 7.8; o[i + 2] += 11.1; } return o; } },
  flat: { asset: "angelhands_flatheart", fitName: "flat heart slot",
    note: "Angel hands lamp: the heart gets a 35 x 7.5 mm foot and a 4 mm edge to fit the slot (35.6 x 4.6 mm).",
    place: (pos, fr, minY) => { const o = new Float32Array(pos.length); for (let i = 0; i < o.length; i += 3) { o[i] = pos[i]; o[i + 1] = -pos[i + 2] - 41.5 + fr / 2; o[i + 2] = pos[i + 1] - minY + 7.3; } return o; } },
};
// Lisa's own lamp bases (v1.8.2): her model + click-in photo pocket + click-in puck, photo outline cut to her heart
// v1.9.9: box holder for posting cylinder lamps and globes in the gift box
// v2.0.0: what the photo really covers on the OUTSIDE of a cylinder lamp. The wall is built outwards
// from the inner radius, but you look at the outside (about the full diameter), so the space is a bit
// wider than the inner circumference. Using the outside keeps circles round (was ~8% stretched sideways).
function viewK(gp, L) {
  if (gp.mode !== "cylinder" || P.bandView === "inside" || !L || !L.R) return 1;
  return (L.R + L.tOut) / L.R;
}
// v2.0.0: "Blend into one wrap" for 3-4 photos on a cylinder lamp or globe band.
// Neighbouring photos melt into each other over the blend width, so it reads as one long picture.
const blendAvail = () => (P.mode === "cylinder" || (P.mode === "globe" && P.globeMap !== "world")) && !P.sameAll && P.photos >= 3 && P.photos <= 4;
const blendOn = () => !!P.blendWrap && blendAvail();
const blendFrac = () => Math.min(0.5, Math.max(0.1, (P.blendW || 30) / 100));
let blendMemo = null;
function blendWrap(parts, bw, W, H) {
  if (blendMemo && blendMemo.bw === bw && blendMemo.W === W && blendMemo.H === H && blendMemo.src.length === parts.length && blendMemo.src.every((p, i) => p === parts[i])) return blendMemo.out;
  const N = parts.length, hs = (1 + bw) / (2 * N), core = (1 - bw) / (2 * N);
  // per column: which photos show there, where in each photo, and how much of each
  const cols = [];
  for (let x = 0; x < W; x++) {
    const u = (x + 0.5) / W, list = [];
    for (let k = 0; k < N; k++) {
      const c = (0.5 + k / N) % 1;          // photo 1 is centred on the front, like the normal layout
      let d = u - c; d -= Math.round(d);     // wrap round the back
      const ad = Math.abs(d);
      if (ad > hs) continue;
      let wt = 1;
      if (ad > core) { const t = (ad - core) / Math.max(1e-6, hs - core); wt = 1 - t * t * (3 - 2 * t); }
      if (wt > 0) list.push([k, (d + hs) / (2 * hs), wt]);
    }
    const sum = list.reduce((a, e) => a + e[2], 0) || 1;
    for (const e of list) e[2] /= sum;
    cols.push(list);
  }
  const gray = new Float32Array(W * H), rgb = new Float32Array(W * H * 3);
  for (let y = 0; y < H; y++) {
    const v = H > 1 ? 1 - y / (H - 1) : 0.5;
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      let g = 0, r = 0, gg = 0, b = 0;
      for (const [k, uu, wt] of cols[x]) {
        const pr = parts[k];
        g += wt * bil(pr, uu, v);
        const c = bilRGB(pr, uu, v); r += wt * c[0]; gg += wt * c[1]; b += wt * c[2];
      }
      gray[i] = g; rgb[3 * i] = r; rgb[3 * i + 1] = gg; rgb[3 * i + 2] = b;
    }
  }
  const out = { w: W, h: H, gray, rgb, hasImg: parts.some((p) => p.hasImg) };
  blendMemo = { src: parts.slice(), bw, W, H, out };
  return out;
}
// shape of one blended photo (it's wider than its share because it overlaps its neighbours)
function blendPhotoAspect(gp) {
  const L = G.bandLayout(gp), s0 = L.slots[0];
  return ((s0.w / P.photos) * (1 + blendFrac()) / s0.h) * viewK(gp, L);
}
const holderOK = () => (P.mode === "cylinder" && P.base === "lamp") || (P.mode === "globe" && (P.base === "lamp" || P.base === "snap"));
function makeHolder(objects, sitsAt) {
  const lamp = objects.find((o) => o.kind === "litho"), base = objects.find((o) => o.kind === "base");
  if (!wasm || !lamp || !base || sitsAt === null || sitsAt === undefined) return null;
  const h = B.boxHolder(wasm, { lampParts: lamp.parts, lampZ: sitsAt, baseParts: base.parts, box: P.holderBox, H: P.holderH, gap: P.holderGap });
  return { name: "Box holder", parts: [h.piece], kind: "holder", how: h.how, info: h.info, warn: h.warn };
}
function holderNotes(h) {
  const i = h.info;
  return [`- Box holder (${P.holderBox} x ${P.holderBox} mm deck, ${i.H.toFixed(0)} mm tall): print deck side down, no supports, ironing OFF (it's packaging), 0.24 to 0.28 mm layers, 2 walls, 15% infill.`,
    `- Base pocket ${i.pocketD.toFixed(1)} mm across, ring holds the lamp at ${i.collarD.toFixed(1)} mm (${P.holderGap} mm gap).`,
    h.how === "slide" ? "- Packing: stand the lamp in its base in the box, then lower the holder over the top of the lamp until the base sits in the pocket. Tissue above the lamp so it can't lift."
                      : "- Packing: put the holder in the box, then lower the lamp (on its base) straight down into it."];
}
const STEMLAMP = () => P.statue === "dadstem" || P.statue === "lovestem" || P.statue === "wordstem";
const BODIES = {
  dadstem: { name: "DAD oval lamp (stem)", W: 175, Dp: 115, H: 125 },
  // v1.8.7: bases for the oval stem lamp. Print coords -> standing: X = x, Y = front - z, Z = y - ymin. Hole at (holeX, holeD); top = flat top height standing.
  stemBases: {
    dadstem: { asset: "dadshade", label: "DAD base", holeX: 0.479, holeD: 39.0, top: 79.32, ymin: 44.305, front: 78.0 },
    lovestem: { asset: "lovebase", label: "LOVE base", holeX: 0.0, holeD: 31.0, top: 59.632, ymin: -28.899, front: 61.0 },
  },
  dadshade: {"name":"DAD shade lamp (Lisa's base)","holeX":0.479,"holeD":39.000,"top":79.320,"ymin":44.305,"front":78.000,"W":157.2,"Dp":80.0,"r":8,"H":100},
  dadlamp: {"name":"DAD lamp (Lisa's base)","poly":[-19.191,-19.902,-18.367,-20.643,-18.338,-20.668,-18.125,-20.856,-17.271,-21.604,-17.244,-21.628,-17.023,-21.817,-16.138,-22.574,-16.112,-22.597,-15.883,-22.788,-14.967,-23.554,-14.942,-23.575,-14.705,-23.769,-13.757,-24.546,-13.733,-24.565,-13.487,-24.762,-12.505,-25.549,-12.483,-25.566,-12.229,-25.766,-11.212,-26.565,-11.191,-26.581,-10.929,-26.784,-10.225,-27.328,-10.219,-27.332,-9.873,-27.598,-9.861,-27.607,-9.498,-27.883,-9.377,-27.975,-9.343,-28.002,-9.334,-28.009,-9.22,-28.095,-8.763,-28.439,-8.756,-28.445,-8.634,-28.536,-8.145,-28.903,-8.139,-28.908,-8.011,-29.003,-7.499,-29.385,-7.491,-29.391,-7.227,-29.587,-6.171,-30.369,-6.164,-30.375,-6.033,-30.471,-5.507,-30.858,-5.503,-30.862,-5.375,-30.955,-4.864,-31.33,-4.859,-31.334,-4.737,-31.423,-4.25,-31.779,-4.245,-31.783,-4.131,-31.866,-3.677,-32.196,-3.67,-32.201,-3.567,-32.275,-3.156,-32.573,-3.149,-32.578,-3.102,-32.611,-2.915,-32.746,-2.91,-32.75,-2.867,-32.78,-2.694,-32.904,-2.687,-32.909,-2.648,-32.937,-2.49,-33.049,-2.482,-33.055,-2.447,-33.08,-2.306,-33.18,-2.294,-33.187,-2.263,-33.209,-2.14,-33.295,-2.124,-33.306,-2.098,-33.324,-1.993,-33.397,-1.969,-33.413,-1.947,-33.428,-1.863,-33.485,-1.819,-33.514,-1.803,-33.524,-1.74,-33.565,-1.641,-33.627,-1.631,-33.633,-1.59,-33.658,-1.36,-33.781,-1.355,-33.784,-1.169,-33.866,-1.154,-33.872,-0.95,-33.946,-0.948,-33.946,-0.561,-34.043,-0.561,-34.043,-0.25,-34.082,0.118,-34.086,0.407,-34.058,0.691,-34.001,0.932,-33.931,1.167,-33.84,1.393,-33.73,1.399,-33.727,1.524,-33.655,1.538,-33.647,1.593,-33.613,1.595,-33.612,1.603,-33.607,1.682,-33.555,1.695,-33.547,1.745,-33.512,1.784,-33.486,1.803,-33.472,1.878,-33.419,1.897,-33.406,1.921,-33.389,2.021,-33.318,2.031,-33.31,2.062,-33.289,2.183,-33.201,2.19,-33.196,2.226,-33.17,2.368,-33.068,2.373,-33.064,2.413,-33.035,2.574,-32.918,2.578,-32.915,2.622,-32.883,2.801,-32.753,2.804,-32.75,2.852,-32.715,3.047,-32.573,3.049,-32.571,3.101,-32.533,3.31,-32.38,3.313,-32.378,3.427,-32.294,3.881,-31.961,3.884,-31.958,4.007,-31.868,4.5,-31.505,4.503,-31.503,4.633,-31.407,5.152,-31.023,5.156,-31.021,5.423,-30.823,6.491,-30.032,6.495,-30.029,6.626,-29.931,7.15,-29.542,7.153,-29.54,7.278,-29.447,7.778,-29.074,7.782,-29.071,7.898,-28.984,8.363,-28.637,8.366,-28.634,8.42,-28.594,8.635,-28.432,8.638,-28.43,8.688,-28.392,8.89,-28.241,8.893,-28.238,8.94,-28.203,9.126,-28.063,9.13,-28.059,9.173,-28.027,9.342,-27.899,9.348,-27.895,9.386,-27.866,9.537,-27.751,9.545,-27.745,9.556,-27.737,9.709,-27.619,9.72,-27.611,10.448,-27.049,10.63,-26.908,10.644,-26.897,10.823,-26.758,11.536,-26.2,11.55,-26.188,11.725,-26.05,12.423,-25.497,12.438,-25.485,12.609,-25.348,13.292,-24.799,13.316,-24.78,13.646,-24.509,14.968,-23.425,15.002,-23.397,15.318,-23.13,16.582,-22.061,16.618,-22.031,16.92,-21.767,18.128,-20.714,18.166,-20.68,18.454,-20.42,19.607,-19.38,19.646,-19.344,19.921,-19.087,21.02,-18.059,21.062,-18.019,21.323,-17.765,22.37,-16.748,22.413,-16.704,22.662,-16.453,23.658,-15.445,23.703,-15.398,23.939,-15.148,24.885,-14.149,24.931,-14.098,25.156,-13.85,26.053,-12.857,26.1,-12.803,26.313,-12.556,27.163,-11.569,27.211,-11.511,27.412,-11.265,28.216,-10.282,28.266,-10.221,28.455,-9.976,29.215,-8.996,29.264,-8.93,29.443,-8.685,30.159,-7.707,30.208,-7.637,30.376,-7.394,30.737,-6.871,30.74,-6.867,31.052,-6.412,31.091,-6.355,31.42,-5.852,31.639,-5.516,31.676,-5.46,32.091,-4.792,32.195,-4.625,32.231,-4.565,32.624,-3.899,32.722,-3.733,32.759,-3.67,33.129,-3.007,33.221,-2.841,33.257,-2.775,33.692,-1.948,33.727,-1.878,34.052,-1.219,34.134,-1.054,34.168,-0.981,34.471,-0.322,34.547,-0.158,34.58,-0.082,34.861,0.576,34.931,0.74,34.964,0.819,35.223,1.476,35.287,1.641,35.318,1.722,35.555,2.379,35.614,2.543,35.643,2.627,35.859,3.284,35.913,3.449,35.939,3.535,36.133,4.193,36.182,4.357,36.206,4.445,36.379,5.103,36.422,5.268,36.444,5.358,36.595,6.017,36.633,6.182,36.652,6.273,36.782,6.934,36.815,7.099,36.831,7.191,36.845,7.274,36.968,8.019,36.981,8.109,37.006,8.295,37.014,8.357,37.017,8.374,37.025,8.444,37.032,8.503,37.057,8.736,37.063,8.793,37.069,8.856,37.092,9.107,37.096,9.155,37.101,9.222,37.121,9.489,37.125,9.549,37.132,9.691,37.163,10.259,37.166,10.328,37.171,10.477,37.19,11.071,37.191,11.136,37.193,11.285,37.198,11.881,37.198,11.951,37.196,12.095,37.189,12.669,37.186,12.753,37.181,12.885,37.159,13.415,37.154,13.495,37.15,13.555,37.134,13.796,37.128,13.865,37.127,13.883,37.103,14.14,37.094,14.228,37.029,14.76,36.986,15.115,36.97,15.226,36.86,15.92,36.832,16.093,36.812,16.208,36.677,16.884,36.643,17.054,36.617,17.172,36.457,17.832,36.417,17.997,36.385,18.118,36.201,18.762,36.155,18.923,36.117,19.045,35.908,19.673,35.856,19.83,35.811,19.954,35.577,20.567,35.519,20.72,35.468,20.843,35.209,21.441,35.144,21.59,35.088,21.712,34.803,22.295,34.732,22.441,34.669,22.561,34.359,23.129,34.282,23.271,34.214,23.389,33.878,23.942,33.795,24.08,33.722,24.194,33.361,24.734,33.27,24.868,33.193,24.978,32.806,25.503,32.71,25.635,32.629,25.739,32.216,26.251,32.113,26.379,32.03,26.478,31.591,26.976,31.481,27.101,31.396,27.193,31.338,27.254,30.815,27.8,30.726,27.889,30.271,28.326,30.158,28.435,30.071,28.515,29.838,28.722,29.488,29.032,29.396,29.11,29.158,29.305,28.799,29.598,28.703,29.674,28.458,29.858,28.091,30.134,27.99,30.207,27.74,30.379,27.364,30.637,27.259,30.707,27.003,30.868,26.619,31.109,26.51,31.174,26.248,31.323,25.856,31.547,25.743,31.608,25.075,31.953,24.96,32.009,24.687,32.135,24.277,32.324,24.16,32.376,23.881,32.49,23.463,32.662,23.344,32.708,23.06,32.811,22.633,32.966,22.514,33.007,22.224,33.098,21.788,33.236,21.669,33.271,21.373,33.351,20.929,33.471,20.811,33.501,20.509,33.569,20.057,33.673,19.939,33.697,19.632,33.754,19.171,33.84,19.108,33.851,19.095,33.853,19.044,33.861,18.561,33.932,18.555,33.932,18.268,33.974,18.143,33.989,18.003,34.004,17.987,34.005,17.899,34.013,17.822,34.018,17.707,34.027,17.649,34.03,17.561,34.035,17.428,34.042,17.386,34.044,17.287,34.048,17.139,34.054,17.092,34.055,16.873,34.06,16.544,34.068,16.495,34.069,16.26,34.07,15.906,34.073,15.863,34.073,15.627,34.071,15.273,34.069,15.226,34.068,15.006,34.063,14.676,34.055,14.63,34.054,14.531,34.05,14.382,34.044,14.341,34.042,14.252,34.037,14.118,34.03,14.061,34.027,13.984,34.021,13.868,34.013,13.781,34.005,13.765,34.004,13.623,33.989,13.497,33.974,12.996,33.902,12.663,33.853,12.548,33.835,11.9,33.715,11.738,33.685,11.619,33.661,10.988,33.518,10.83,33.482,10.707,33.451,10.092,33.284,9.939,33.243,9.813,33.206,9.214,33.014,9.064,32.966,8.937,32.923,8.351,32.707,8.204,32.653,8.079,32.603,7.504,32.362,7.361,32.301,7.238,32.247,7.168,32.213,6.533,31.912,6.422,31.857,5.972,31.62,5.86,31.561,5.759,31.505,5.536,31.377,5.203,31.185,5.108,31.128,4.888,30.991,4.559,30.785,4.469,30.726,4.253,30.58,3.93,30.36,3.844,30.3,3.632,30.146,3.315,29.914,3.232,29.852,3.025,29.69,2.715,29.446,2.636,29.382,2.434,29.213,2.132,28.959,2.055,28.892,1.86,28.716,1.566,28.452,1.492,28.383,1.303,28.201,1.019,27.928,0.946,27.856,0.764,27.668,0.491,27.386,0.42,27.31,0.245,27.118,-0.017,26.828,-0.087,26.748,-0.125,26.703,-0.317,26.926,-0.448,27.079,-0.555,27.196,-1.113,27.78,-1.252,27.925,-1.365,28.037,-1.953,28.59,-2.1,28.729,-2.218,28.835,-2.834,29.355,-2.987,29.485,-3.113,29.586,-3.193,29.646,-3.914,30.192,-4.067,30.301,-4.807,30.791,-4.992,30.914,-5.16,31.018,-5.355,31.129,-6.135,31.575,-6.303,31.664,-6.507,31.764,-7.32,32.163,-7.49,32.24,-7.7,32.327,-8.542,32.678,-8.714,32.743,-8.93,32.817,-9.795,33.117,-9.97,33.171,-10.19,33.233,-11.072,33.478,-11.252,33.523,-11.475,33.57,-12.369,33.761,-12.555,33.795,-12.78,33.828,-13.679,33.961,-13.838,33.98,-13.946,33.99,-13.961,33.992,-14.025,33.997,-14.119,34.004,-14.182,34.009,-14.221,34.011,-14.332,34.018,-14.406,34.022,-14.433,34.024,-14.558,34.03,-14.641,34.034,-14.671,34.035,-14.95,34.047,-15.136,34.054,-15.166,34.055,-15.465,34.064,-15.664,34.07,-15.691,34.071,-15.985,34.077,-16.181,34.081,-16.214,34.081,-16.479,34.084,-16.656,34.086,-16.691,34.086,-16.806,34.086,-16.882,34.086,-16.917,34.085,-17.015,34.084,-17.08,34.083,-17.136,34.082,-17.215,34.079,-17.267,34.078,-17.372,34.072,-17.383,34.072,-17.466,34.066,-17.545,34.06,-17.595,34.055,-17.604,34.054,-17.612,34.054,-17.661,34.049,-17.693,34.046,-17.697,34.045,-17.824,34.033,-17.91,34.025,-17.938,34.022,-17.955,34.02,-17.962,34.019,-17.973,34.018,-18.293,33.987,-18.433,33.974,-18.479,33.969,-18.857,33.927,-19.045,33.906,-19.148,33.892,-19.717,33.809,-19.865,33.783,-21.003,33.557,-21.191,33.513,-22.324,33.211,-22.502,33.157,-23.62,32.784,-23.793,32.72,-24.886,32.278,-25.056,32.203,-26.115,31.697,-26.284,31.609,-27.298,31.043,-27.425,30.967,-27.913,30.662,-27.999,30.606,-28.471,30.288,-28.571,30.217,-28.967,29.926,-29.231,29.732,-29.338,29.649,-29.843,29.241,-29.97,29.139,-30.074,29.051,-30.557,28.623,-30.677,28.517,-30.778,28.423,-31.238,27.977,-31.353,27.865,-31.45,27.766,-31.886,27.302,-31.995,27.186,-32.088,27.082,-32.5,26.6,-32.603,26.48,-32.692,26.372,-33.08,25.873,-33.177,25.748,-33.26,25.635,-33.623,25.121,-33.714,24.992,-33.793,24.875,-34.13,24.345,-34.215,24.212,-34.288,24.091,-34.6,23.546,-34.678,23.41,-34.746,23.285,-35.103,22.587,-35.165,22.458,-35.424,21.886,-35.489,21.743,-35.544,21.612,-35.776,21.027,-35.834,20.881,-35.884,20.747,-36.088,20.15,-36.139,20.001,-36.183,19.865,-36.359,19.257,-36.403,19.105,-36.44,18.967,-36.458,18.89,-36.625,18.194,-36.649,18.082,-36.718,17.735,-36.753,17.561,-36.768,17.48,-36.859,16.944,-36.876,16.832,-37.023,15.719,-37.038,15.582,-37.137,14.428,-37.145,14.299,-37.195,13.12,-37.197,12.995,-37.198,11.807,-37.196,11.682,-37.148,10.499,-37.14,10.37,-37.042,9.209,-37.027,9.07,-36.88,7.947,-36.858,7.806,-36.693,6.886,-36.651,6.657,-36.626,6.531,-36.574,6.3,-36.368,5.379,-36.338,5.257,-36.276,5.026,-36.028,4.103,-35.994,3.986,-35.632,2.829,-35.595,2.717,-35.512,2.485,-35.182,1.558,-35.141,1.45,-35.048,1.218,-34.676,0.29,-34.633,0.187,-34.53,-0.045,-34.117,-0.976,-34.072,-1.073,-33.958,-1.306,-33.504,-2.237,-33.457,-2.329,-33.333,-2.563,-32.838,-3.496,-32.79,-3.583,-32.656,-3.816,-32.12,-4.751,-32.071,-4.833,-31.926,-5.067,-31.349,-6.002,-31.299,-6.08,-31.145,-6.314,-30.526,-7.251,-30.477,-7.323,-30.312,-7.558,-29.652,-8.496,-29.603,-8.564,-29.427,-8.799,-28.727,-9.737,-28.677,-9.802,-28.492,-10.037,-27.75,-10.976,-27.702,-11.036,-27.506,-11.272,-26.723,-12.212,-26.682,-12.261,-26.065,-12.971,-25.911,-13.148,-25.877,-13.187,-25.717,-13.365,-25.077,-14.076,-25.043,-14.113,-24.877,-14.291,-24.214,-15.004,-24.181,-15.039,-24.009,-15.218,-23.321,-15.933,-23.288,-15.967,-23.11,-16.147,-22.396,-16.866,-22.364,-16.898,-22.179,-17.079,-21.44,-17.802,-21.408,-17.832,-21.217,-18.015,-20.45,-18.743,-20.42,-18.772,-20.221,-18.955,-19.426,-19.69,-19.397,-19.717],"W":74.39682808811055,"H":68.17188769891105,"footW":19,"footH":5,"frame":3.0,"pT":3.5,"recess":1.0,"photoX":-5.059836045193045,"photoZ":37.67420949010241,"front":60.0,"back":-17.0,"ymin":-128.7776641845703,"depth":77.0},
};
const assetCache = new Map();
async function loadAsset(name, label) {
  if (!assetCache.has(name)) {
    const buf = await (await fetch(new URL("assets/" + name + ".bin", import.meta.url))).arrayBuffer();
    const h = new Uint32Array(buf, 0, 2), nv = h[0], nt = h[1];
    assetCache.set(name, { pos: new Float32Array(buf, 8, nv * 3), idx: new Uint32Array(buf, 8 + nv * 12, nt * 3) });
  }
  const a = assetCache.get(name);
  return { name: label, role: "base", colour: "#ececec", pos: a.pos, idx: a.idx };
}

// v1.9.7: seam fade for cylinder lamps and globes with 2+ photos.
// Every photo's left and right edges fade, over the outer 10%, into ONE shared shade
// that follows the background from top to bottom (the median of all the edge strips, row by row,
// smoothed so sparkles and light rays don't count). The last 2% at each edge is that plain shade only,
// so sparkles and rays are gone before the photos meet and no line shows at the join.
const SEAM_FADE = 0.10, SEAM_PLAIN = 0.02;
let seamMemo = null;
function seamFade(procs) {
  const uniq = [...new Set(procs)];
  if (seamMemo && seamMemo.src.length === uniq.length && seamMemo.src.every((p, i) => p === uniq[i])) return procs.map((p) => seamMemo.out.get(p));
  const H = Math.max(...uniq.map((p) => p.h));
  // one median per row of each edge strip, resampled to H rows
  const profiles = [];
  for (const pr of uniq) {
    const sw = Math.max(2, Math.round(pr.w * SEAM_FADE)), buf = new Float32Array(sw);
    for (const left of [true, false]) {
      const raw = new Float32Array(pr.h);
      for (let y = 0; y < pr.h; y++) {
        const row = y * pr.w;
        for (let i = 0; i < sw; i++) buf[i] = pr.gray[row + (left ? i : pr.w - 1 - i)];
        buf.sort(); raw[y] = buf[sw >> 1];
      }
      const out = new Float32Array(H);
      for (let y = 0; y < H; y++) {
        const f = H > 1 ? (y * (pr.h - 1)) / (H - 1) : 0, y0 = f | 0, y1 = Math.min(pr.h - 1, y0 + 1), t = f - y0;
        out[y] = raw[y0] * (1 - t) + raw[y1] * t;
      }
      profiles.push(out);
    }
  }
  // shared target: average of every edge, then a soft top-to-bottom smooth
  let target = new Float32Array(H);
  for (let y = 0; y < H; y++) { let a = 0; for (const pf of profiles) a += pf[y]; target[y] = a / profiles.length; }
  target = boxBlur(target, 1, H, Math.max(2, Math.round(H / 25)));
  const out = new Map();
  for (const pr of uniq) {
    const { w, h } = pr, g = new Float32Array(pr.gray), rgb = new Float32Array(pr.rgb);
    for (let y = 0; y < h; y++) {
      const T = target[Math.min(H - 1, Math.round(h > 1 ? (y * (H - 1)) / (h - 1) : 0))];
      for (let x = 0; x < w; x++) {
        const d = Math.min(x, w - 1 - x) / Math.max(1, w - 1);
        if (d >= SEAM_FADE) continue;
        let t = d <= SEAM_PLAIN ? 1 : (SEAM_FADE - d) / (SEAM_FADE - SEAM_PLAIN);
        t = t * t * (3 - 2 * t);
        const i = y * w + x;
        g[i] += (T - g[i]) * t;
        for (let c = 0; c < 3; c++) rgb[3 * i + c] += (T - rgb[3 * i + c]) * t;
      }
    }
    out.set(pr, { ...pr, gray: g, rgb, seamTarget: target });
  }
  seamMemo = { src: uniq, out };
  return procs.map((p) => out.get(p));
}

async function buildModel(preview) {
  const warnings = [];
  const exportCell = DETAIL[P.detail] || 0.25;
  let cell = exportCell;
  if (preview) cell = Math.max(exportCell, Math.sqrt((surfaceArea() * 4) / 800000)); // sharper preview (was 240k triangles, blocky on small baubles)
  if (P.mode === "box") return buildBox(cell, warnings);
  const gp = geomParams(cell);
  const layout = gp.mode === "flat" ? G.flatLayout(gp) : gp.mode === "balloon" ? G.balloonLayout(gp) : G.bandLayout(gp);
  const vk = viewK(gp, layout);
  let procs = layout.slots.map((s, k) => {
    const idx = P.sameAll ? 0 : k;
    const aspect = gp.mode === "globe" && gp.globeMap === "world" ? 2 : (s.w / s.h) * vk;
    return processSlot(idx, aspect, shapedSpecial());
  });
  if (blendOn() && layout.slots.length === 1) {
    const s0 = layout.slots[0], a1 = blendPhotoAspect(gp);
    const parts = []; for (let k = 0; k < P.photos; k++) parts.push(processSlot(k, a1, ""));
    const H = Math.max(...parts.map((p) => p.h));
    const W = Math.min(6000, Math.max(64, Math.round(H * (s0.w / s0.h) * vk)));
    procs = [blendWrap(parts, blendFrac(), W, H)];
  }
  if (P.seamFade && (P.mode === "cylinder" || P.mode === "globe") && (gp.mode === "cylinder" || gp.mode === "globe") && gp.globeMap !== "world" && layout.slots.length >= 2) procs = seamFade(procs);
  const pic = { light: (k, u, v) => bil(procs[k % procs.length], u, v), rgb: (k, u, v) => bilRGB(procs[k % procs.length], u, v) };
  const res = gp.mode === "flat" ? G.buildFlat(gp, pic, customSdf(gp.W, gp.H)) : gp.mode === "balloon" ? G.buildBalloon(gp, pic) : G.buildBand(gp, pic);
  const name = (PRESETS.find((p) => p.id === currentPreset) || PRESETS[0]).name;
  const objects = [{ name, parts: res.parts, kind: "litho", upright: gp.mode === "flat" && (P.printUpright || P.mode === "word") && uprightOK() }];
  let sitsAt = null;

  if (hasLid()) {
    const lp = lidParams(Math.max(cell, 0.2));
    const ls = G.flatLayout(lp).slots[0];
    const lpr = processSlot(LID, ls.w / ls.h);
    const lpic = { light: (k, u, v) => bil(lpr, u, v), rgb: (k, u, v) => bilRGB(lpr, u, v) };
    const lr = G.buildFlat(lp, lpic);
    const parts = [...lr.parts];
    if (wasm) parts.push(B.lidLip(wasm, { kind: P.mode === "polygon" ? "polygon" : (wordBulbBlock() && P.shadeShape !== "drum") ? "rounded" : "round", W: shadeWidth(), Dp: P.shadeDp, r: P.cornerRR, sides: P.sides, Wf: P.Wf, D: P.D, tOut: lp.L.tOut, clear: P.clear, z0: lp.frameT - 0.4, h: P.lidLip + 0.4 }));
    objects.push({ name: P.lid === "photo" ? "Photo lid" : "Lid", parts, kind: "lid", frameT: lp.frameT });
  }
  if (wasm) {
    try {
      if (gp.mode === "flat" && (P.base === "stand" || P.base === "lightbox")) {
        const f = res.info.foot;
        const panelW = f ? f.x1 - f.x0 : res.info.maxX - res.info.minX;
        const panelT = P.frameW > 0 || f ? res.info.frameT : P.tMax;
        const st = B.flatStand(wasm, { panelW, panelT, clear: P.clear, fit: P.baseFit, slotDepth: P.slotDepth, light: P.base === "lightbox", puckD: P.puckD, puckH: P.puckH, cableW: P.cableW });
        objects.push({ name: st.piece.name, parts: [st.piece], kind: "base" });
      }
      if (gp.mode !== "flat" && P.base === "lamp") {
        const L = res.info.layout;
        let s;
        if (gp.mode === "cylinder") s = { kind: "round", D: P.D, tOut: L.tOut };
        else if (gp.mode === "polygon") s = { kind: "polygon", sides: P.sides, Wf: P.Wf, tOut: L.tOut };
        else if (gp.mode === "curved") s = { kind: "arc", R: L.R, A: L.A, tOut: L.tOut };
        else s = { kind: "round", D: 2 * (L.R * Math.cos(L.latB) + L.tOut), tOut: L.tOut };
        // v1.9.6: groove cut from the lamp's real bottom edge + push-fit gap (bases always push/snap fit)
        const foot = B.bottomFootprint(res.parts);
        if (!foot) warnings.push("Couldn't measure the lamp's bottom edge, so the base groove is worked out from the settings. Print the fit tests first.");
        const lb = B.lampBase(wasm, { ...s, foot, fit: P.baseFit, puckD: P.puckD, puckH: P.puckH, clear: P.clear, cableW: P.cableW, grooveDepth: P.grooveDepth });
        if (lb.warn) warnings.push(lb.warn);
        objects.push({ name: "Light base", parts: [lb.piece], kind: "base" });
        if (P.fitTests && lb.tests) for (const t of lb.tests) objects.push({ name: t.name, parts: [t], kind: "test" });
        sitsAt = lb.sitsAt;
      }
      if (gp.mode === "cylinder" && P.base === "ring") {
        const L = res.info.layout;
        const rg = B.shadeRing(wasm, { D: P.D, tOut: L.tOut, clear: P.clear, capHole: P.capHole });
        objects.push({ name: "E27 shade ring", parts: [rg.piece], kind: "base" });
        sitsAt = rg.sitsAt;
      }
      if (gp.mode === "globe" && P.base === "plug") {
        const L = res.info.layout;
        const lp = B.ledPlug(wasm, { rr: L.R * Math.cos(L.latB), tOut: L.tOut, collarH: P.collarH, fit: P.plugFit, ledD: P.ledD, ledClear: P.ledClear, tubeH: P.ledTube, holeD: P.ledHole });
        objects.push({ name: "LED plug", parts: [lp.piece], kind: "base" });
        sitsAt = lp.sitsAt;
        if (P.fitTests) for (const t of B.ledPlugTests(wasm, { rr: L.R * Math.cos(L.latB), tOut: L.tOut, collarH: P.collarH, ledD: P.ledD, ledClear: P.ledClear, tubeH: P.ledTube, holeD: P.ledHole }))
          objects.push({ name: t.name, parts: [t], kind: "test" });
      }
      if (gp.mode === "globe" && P.base === "snap") {   // v1.9.2: snap-on base with a USB puck light
        const L = res.info.layout;
        // v1.9.6: fingers sized from the collar's real inside edge (measured), not the worked-out size
        const foot = B.bottomFootprint(res.parts);
        const rrM = foot && foot.full ? foot.rInMin : L.R * Math.cos(L.latB);
        const tM = foot && foot.full ? Math.max(0.8, foot.rOutAvg - foot.rInAvg) : L.tOut;
        const sb = B.puckSnapBase(wasm, { rr: rrM, R: L.R, tOut: tM, collarH: P.collarH, fit: P.plugFit, puckD: P.puckD, puckH: P.puckH, clear: P.clear, cableW: P.cableW });
        objects.push({ name: "Snap-on puck base", parts: [sb.piece], kind: "base" });
        sitsAt = sb.sitsAt;
        if (P.fitTests) for (const t of sb.tests) objects.push({ name: t.name, parts: [t], kind: "test" });
      }
      if (gp.mode === "globe" && P.topper) {
        const st = G.meshStats(res.parts);
        const top = B.baubleTopper(wasm, { topZ: st.max[2], ventR: Math.max(0.6, P.ventD / 2) });
        objects[0].parts = [...res.parts, top];
      }
      if (P.fitTests && P.base !== "plug") {
        const needPuck = P.base === "lamp" || P.base === "lightbox" || P.base === "snap";
        const needSlot = P.base === "stand" || P.base === "lightbox";
        const panelT = P.mode === "flat" ? (P.frameW > 0 || gp.foot ? res.info.frameT : P.tMax) : 0;
        for (const t of B.fitTests(wasm, { puckD: needPuck ? P.puckD : 0, puckH: P.puckH, clear: P.clear, cableW: P.cableW, panelT: needSlot ? panelT : 0 }))
          objects.push({ name: t.name, parts: [t], kind: "test" });
      }
    } catch (e) {
      console.error(e);
      warnings.push("The stand/base couldn't be made with these sizes: " + (e.message || e));
    }
  } else if (P.base !== "none" || P.topper || P.fitTests) {
    warnings.push("Stands and bases are still loading...");
  }
  if (P.mode === "word") {
    if (!wasm) warnings.push("The letters are still loading...");
    else try {
      const font = await WL.loadWordFont(P.wordFont);
      const block = P.wordStyle === "block";
      const r = block ? WL.buildWordBlock(wasm, font, P) : WL.buildWordLamp(wasm, font, P), wp = WL.wordParts(wasm, r), Lw = r.L;
      const lith = objects[0];
      if (block && Lw.bulb) {
        // drum shade on the shade ring, on the flat top over the bulb
        lith.name = "Photo shade";
        const rg = B.shadeRing(wasm, { kind: P.shadeShape === "drum" ? "round" : "rounded", W: shadeWidth(), Dp: P.shadeDp, r: P.cornerRR, D: P.D, tOut: res.info.layout.tOut, clear: P.clear, capHole: P.capHole });
        const hx = r.holeX, hy = Lw.D / 2, top = r.topY, pl = rg.sitsAt;
        let shH = 0; for (const pt of lith.parts) for (let i = 2; i < pt.pos.length; i += 3) shH = Math.max(shH, pt.pos[i]);
        const mv = (dx, dy, dz, flip) => (pos) => { const o = new Float32Array(pos.length); for (let i = 0; i < o.length; i += 3) { o[i] = (flip ? -pos[i] : pos[i]) + dx; o[i + 1] = pos[i + 1] + dy; o[i + 2] = (flip ? -pos[i + 2] : pos[i + 2]) + dz; } return o; };
        lith.asm = mv(hx, hy, top + pl);
        objects.push({ name: "E27 shade ring", parts: [rg.piece], kind: "base", asm: mv(hx, hy, top) });
        const lid = objects.find((o) => o.kind === "lid");
        if (lid) lid.asm = mv(hx, hy, top + pl + shH + lid.frameT, true);
      } else {
        lith.name = "Heart photo";
        const cy = block ? r.photoCY : Lw.Hp / 2 + Lw.tipY, low = block ? -gp.H / 2 + 0.2 : -1e9;   // block: fold the snap-off foot away
        lith.asm = (pos) => { const o = new Float32Array(pos.length); for (let i = 0; i < o.length; i += 3) { o[i] = pos[i] + r.heartX; o[i + 1] = Lw.lipT + Lw.pT - pos[i + 2]; o[i + 2] = Math.max(pos[i + 1], low) + cy; } return o; };
      }
      objects.push({ name: wp.body.name, parts: [wp.body], kind: "base", asm: wp.bodyAsm });
      if (wp.cover) objects.push({ name: wp.cover.name, parts: [wp.cover], kind: "base", asm: wp.coverAsm });
      if (P.fitTests) objects.push({ name: wp.fit.name, parts: [wp.fit], kind: "test" });
      if (!/\*/.test(P.wordText)) warnings.push("No * in the word, so the heart goes on the end. Type * where you want it, e.g. M*M, MUM*, L*VE.");
      warnings.push(block ? (Lw.bulb ? `Word lamp (block + bulb): base ${r.width.toFixed(0)} x ${r.height.toFixed(0)} x ${Lw.D} mm, E27 thread in the flat top. Photo goes on the ${P.shadeShape === "drum" ? P.D + " mm round" : shadeWidth() + " x " + P.shadeDp + " mm rounded"} shade, ${P.H} mm tall; the bulb screws through the shade ring.`
          : `Word lamp (block): ${r.width.toFixed(0)} x ${r.height.toFixed(0)} x ${Lw.D} mm deep. Heart photo clicks into the front (push it out from behind to swap). Puck clicks into the back, cable out of the notch at the bottom.`)
        : `Word lamp: ${r.width.toFixed(0)} mm wide, ${r.height.toFixed(0)} mm tall. Heart photo ${Lw.Wp} x ${Lw.Hp.toFixed(0)} mm drops in from the back, the cover pushes in behind it.`);
      sitsAt = null;
    } catch (e) { console.error(e); warnings.push("The word lamp couldn't be made: " + (e.message || e)); }
  }
  if (STEMLAMP() && gp.mode === "oval") {   // v1.8.6 (v1.8.7: any base in BODIES.stemBases)
    let Bs = BODIES.stemBases[P.statue];
    try {
      let st, extra = null;
      if (P.statue === "wordstem") {   // v1.8.8: build the word base to the standard size
        const font = await WL.loadWordFont(P.wordFont);
        const wb = WL.buildStemWord(wasm, font, P);
        st = wb.piece; extra = wb;
        Bs = { label: `${wb.text} word base`, holeX: wb.holeX, holeD: wb.holeZ, top: wb.top, word: true, D: wb.D };
        if (wb.padded) warnings.push(`No solid letter in the middle of ${wb.text} for the bulb thread, so it goes in a block set back behind the letters at the top middle (you only see it through the gaps).`);
        if (P.fitTests) objects.push({ name: `Fit test: ${wb.text} base bulb thread`, parts: [wb.fit], kind: "test" });
      } else st = await loadAsset(Bs.asset, Bs.label);
      const L = res.info.layout;
      const stem = wasm ? B.e27Stem(wasm, { stemH: P.stemH }) : null;
      const rg = wasm ? B.shadeRing(wasm, { kind: "oval", W: gp.W, Dp: gp.Dp, tOut: L.tOut, clear: P.clear, capHole: P.capHole }) : null;
      const mv = (dx, dy, dz) => (pos) => { const o = new Float32Array(pos.length); for (let i = 0; i < o.length; i += 3) { o[i] = pos[i] + dx; o[i + 1] = pos[i + 1] + dy; o[i + 2] = pos[i + 2] + dz; } return o; };
      const sTop = Bs.top + (stem ? stem.top : P.stemH);
      objects[0].name = "Oval photo shade";
      objects[0].asm = mv(Bs.holeX, Bs.holeD, sTop + (rg ? rg.sitsAt : 2.4));
      if (rg) objects.push({ name: "Oval shade ring", parts: [rg.piece], kind: "base", asm: mv(Bs.holeX, Bs.holeD, sTop) });
      if (stem) objects.push({ name: "E27 stem", parts: [stem.piece], kind: "base", asm: mv(Bs.holeX, Bs.holeD, Bs.top) });
      objects.push({ name: Bs.label, parts: [st], kind: "base", asm: Bs.word
        ? (pos) => { const o = new Float32Array(pos.length); for (let i = 0; i < o.length; i += 3) { o[i] = pos[i]; o[i + 1] = Bs.D - pos[i + 2]; o[i + 2] = pos[i + 1]; } return o; }
        : (pos) => { const o = new Float32Array(pos.length); for (let i = 0; i < o.length; i += 3) { o[i] = pos[i]; o[i + 1] = Bs.front - pos[i + 2]; o[i + 2] = pos[i + 1] - Bs.ymin; } return o; } });
      warnings.push(`${P.statue === "lovestem" ? "LOVE" : P.statue === "wordstem" ? Bs.label.replace(" word base", "") : "DAD"} oval lamp: oval shade ${gp.W} x ${gp.Dp} mm, ${P.H} mm tall, raised ${P.stemH} mm on a stem. The stem screws into the base, the bulb screws into the stem through the ring.`);
      if (P.H < 118) warnings.push("The bulb is about 110 mm tall above the ring, so a shade under about 118 mm will show the top of the bulb.");
      if (gp.Dp > 2 * Bs.holeD + 45) warnings.push("The shade is much deeper than the base, so it will overhang the front a lot. Check it's not top-heavy.");
      sitsAt = null;
    } catch (e) { console.error(e); warnings.push(`The ${Bs.label} file couldn't be loaded: ` + (e.message || e)); }
  }
  if (P.statue === "dadshade" && gp.mode === "roundrect") {
    const Bs = BODIES.dadshade;
    try {
      const st = await loadAsset("dadshade", "DAD shade lamp base");
      const L = res.info.layout;
      const rg = wasm ? B.shadeRing(wasm, { kind: "rounded", W: Bs.W, Dp: Bs.Dp, r: Bs.r, tOut: L.tOut, clear: P.clear, capHole: P.capHole }) : null;
      const mv = (dx, dy, dz) => (pos) => { const o = new Float32Array(pos.length); for (let i = 0; i < o.length; i += 3) { o[i] = pos[i] + dx; o[i + 1] = pos[i + 1] + dy; o[i + 2] = pos[i + 2] + dz; } return o; };
      objects[0].name = "Photo shade (open top)";
      objects[0].asm = mv(Bs.holeX, Bs.holeD, Bs.top + (rg ? rg.sitsAt : 2.4));
      if (rg) objects.push({ name: "E27 shade ring", parts: [rg.piece], kind: "base", asm: mv(Bs.holeX, Bs.holeD, Bs.top) });
      objects.push({ name: "DAD shade lamp base", parts: [st], kind: "base", asm: (pos) => { const o = new Float32Array(pos.length); for (let i = 0; i < o.length; i += 3) { o[i] = pos[i]; o[i + 1] = Bs.front - pos[i + 2]; o[i + 2] = pos[i + 1] - Bs.ymin; } return o; } });
      warnings.push(`DAD shade lamp: open shade ${Bs.W.toFixed(0)} x ${Bs.Dp.toFixed(0)} mm (your base + 1 mm all round), ${P.H} mm tall. The bulb screws through the ring into the base; lift the shade off to charge the bulb.`);
      if (P.H < 92) warnings.push("The bulb sticks up about 82 mm above the base, so a shade under about 92 mm tall won't clear it.");
      sitsAt = null;
    } catch (e) { console.error(e); warnings.push("The DAD shade base file couldn't be loaded: " + (e.message || e)); }
  }
  if (P.statue === "dadlamp" && gp.mode === "flat") {
    const Bd = BODIES.dadlamp;
    try {
      const st = await loadAsset("dadlamp", "DAD lamp base");
      objects[0].name = "Heart photo";
      // (the snap-off foot is folded away in this view: it's snipped off before the photo goes in)
      objects[0].asm = (pos) => { const o = new Float32Array(pos.length); for (let i = 0; i < o.length; i += 3) { o[i] = pos[i] + Bd.photoX; o[i + 1] = Bd.recess + Bd.pT - pos[i + 2]; o[i + 2] = Math.max(pos[i + 1], -Bd.H / 2 + 0.2) + Bd.photoZ; } return o; };
      objects.push({ name: "DAD lamp base", parts: [st], kind: "base", asm: (pos) => { const o = new Float32Array(pos.length); for (let i = 0; i < o.length; i += 3) { o[i] = pos[i]; o[i + 1] = Bd.depth - pos[i + 2]; o[i + 2] = pos[i + 1] - Bd.ymin; } return o; } });
      warnings.push(`DAD lamp: the photo is cut to your base's heart (${Bd.W.toFixed(1)} x ${Bd.H.toFixed(1)} mm with a 3 mm frame and a ${Bd.footW} x ${Bd.footH} mm foot). It clicks into the front; the puck clicks into the back. Snip the photo's printing foot off before fitting it.`);
      sitsAt = null;
    } catch (e) { console.error(e); warnings.push("The DAD lamp base file couldn't be loaded: " + (e.message || e)); }
  }
  if (P.statue === "angelhands" && AH[gp.mode]) {
    const v = AH[gp.mode];
    try {
      const st = await loadAsset(v.asset, "Angel hands lamp");
      const lith = objects[0];
      const fr = gp.mode === "flat" ? res.info.frameT : 0;
      let minY = Infinity;
      if (gp.mode === "flat") for (const pt of lith.parts) for (let i = 1; i < pt.pos.length; i += 3) minY = Math.min(minY, pt.pos[i]);
      lith.asm = (pos) => v.place(pos, fr, minY);
      objects.push({ name: "Angel hands lamp", parts: [st], kind: "base", asm: (pos) => pos });
      const disc = await loadAsset("angelhands_lightbase", "Light base (puck disc)");
      objects.push({ name: "Light base (puck disc)", parts: [disc], kind: "base", asm: (pos) => pos });
      const ring = await loadAsset("angelhands_ring", "Locating ring");
      objects.push({ name: "Locating ring", parts: [ring], kind: "base", asm: (pos) => pos });
      if (P.fitTests) { const ft = await loadAsset(v.asset + "_fit", "Fit test: " + v.fitName); objects.push({ name: ft.name, parts: [ft], kind: "test" }); }
      warnings.push(v.note);
      sitsAt = null;
    } catch (e) {
      console.error(e);
      warnings.push("The angel hands lamp file couldn't be loaded: " + (e.message || e));
    }
  }
  if (P.boxHolder && holderOK()) {
    try {
      const h = makeHolder(objects, sitsAt);
      if (h) { objects.push(h); warnings.push(...h.warn); warnings.push(`Box holder: saved as its own file (not on the lamp's plate). Base pocket ${h.info.pocketD.toFixed(1)} mm, holds the lamp at ${h.info.collarD.toFixed(1)} mm. ${h.how === "slide" ? "Lower it over the lamp from the top." : "Drop the lamp in from the top."}`); }
    } catch (e) { console.error(e); warnings.push("The box holder couldn't be made: " + (e.message || e)); }
  }
  if (P.baseOnly) return baseOnlyModel({ objects, res, gp, layout, warnings, sitsAt, cell });
  return { objects, res, gp, layout, warnings, sitsAt, cell };
}

async function buildBox(cell, warnings) {
  const L = boxLayout();
  const objects = [];
  const pp = boxPanelParams(Math.max(cell, 0.18));
  const sl = G.flatLayout(pp).slots[0];
  const half = L.Wo / 2, faceY = -half + L.o + L.clear, z0 = L.hb - L.gb;
  let first = null;
  const haveTiles = P.boxTiles === "have";
  for (let k = 0; k < (haveTiles ? 0 : 4); k++) {
    const pr = processSlot(P.sameAll ? 0 : k, sl.w / sl.h);
    const r = G.buildFlat(pp, { light: (s, u, v) => bil(pr, u, v), rgb: (s, u, v) => bilRGB(pr, u, v) });
    if (!first) first = r;
    const ang = (k * Math.PI) / 2, c = Math.cos(ang), s = Math.sin(ang);
    // v2.2.1: the side that faces OUT is the side the picture reads right from (bumpy by default)
    const bumpyOut = P.flatView !== "smooth";
    let tz = 0; for (const pt of r.parts) for (let i = 2; i < pt.pos.length; i += 3) tz = Math.max(tz, pt.pos[i]);
    const asm = (pos) => {
      const o = new Float32Array(pos.length);
      for (let i = 0; i < pos.length; i += 3) {
        const X = bumpyOut ? pos[i] : -pos[i], Y = (bumpyOut ? tz - pos[i + 2] : pos[i + 2]) + faceY, Z = pos[i + 1] + P.boxPh / 2 + z0;
        o[i] = X * c - Y * s; o[i + 1] = X * s + Y * c; o[i + 2] = Z;
      }
      return o;
    };
    objects.push({ name: `Side ${k + 1}`, parts: r.parts, kind: "panel", asm, upright: P.printUpright });
  }
  if (hasLid() && !haveTiles) {
    const tp = boxTopParams(Math.max(cell, 0.18));
    const ts = G.flatLayout(tp).slots[0];
    const pr = processSlot(LID, ts.w / ts.h);
    const r = G.buildFlat(tp, { light: (s, u, v) => bil(pr, u, v), rgb: (s, u, v) => bilRGB(pr, u, v) });
    const top = L.postTop + L.capH;
    objects.push({ name: P.lid === "photo" ? "Top panel" : "Plain top", parts: r.parts, kind: "lid", upright: P.printUpright,
      asm: (() => {   // v2.2.1: bumpy side up when the picture reads from the bumpy side
        let tz = 0; for (const pt of r.parts) for (let i = 2; i < pt.pos.length; i += 3) tz = Math.max(tz, pt.pos[i]);
        return P.flatView !== "smooth"
          ? (pos) => { const o = new Float32Array(pos); for (let i = 2; i < o.length; i += 3) o[i] = top - tz + o[i]; return o; }
          : (pos) => { const o = new Float32Array(pos); for (let i = 0; i < o.length; i += 3) { o[i] = -o[i]; o[i + 2] = top - o[i + 2]; } return o; };
      })() });
  }
  if (wasm) {
    try {
      const b = B.lightBox(wasm, { Pw: P.boxPw, Ph: P.boxPh, Tp: P.frameT, clear: P.clear, Ps: P.boxPs, top: P.boxTop || 0, light: P.base === "lamp", puckD: P.puckD, puckH: P.puckH, cableW: P.cableW });
      objects.push({ name: "Frame", parts: [b.frame], kind: "base", asm: (pos) => pos });
      objects.push({ name: "Cap", parts: [b.cap], kind: "cap", asm: (pos) => { const o = new Float32Array(pos); for (let i = 2; i < o.length; i += 3) o[i] += L.postTop; return o; } });
      if (P.fitTests && b.snapTest) objects.push({ name: "Top tile clip fit test", parts: [b.snapTest], kind: "test" });
      if (P.fitTests && P.base === "lamp") for (const t of B.fitTests(wasm, { puckD: P.puckD, puckH: P.puckH, clear: P.clear, cableW: P.cableW, panelT: P.frameT }))
        objects.push({ name: t.name, parts: [t], kind: "test" });
    } catch (e) { warnings.push("The frame couldn't be made with these sizes: " + (e.message || e)); }
  } else warnings.push("The frame is still loading...");
  if (P.base === "lamp" && P.puckD / 2 + P.clear + 1 > L.span / 2) warnings.push("The puck light is wider than the inside of the box.");
  if (P.mode === "box") warnings.push("Top tile clicks into the cap (4 clips). To swap it: cap off, push the tile up from inside.");
  if (haveTiles) warnings.push("Frame and cap only: no tiles are saved. Fits tiles " + P.boxPw + " x " + P.boxPh + " x " + P.frameT + " mm" + (P.boxTop ? ", top tile " + P.boxTop + " mm" : "") + ".");
  const res = { parts: first ? first.parts : objects.length ? objects[0].parts : [], orient: "flat", info: { box: L } };
  objects.sort((a, b) => (a.kind === "base" ? -1 : b.kind === "base" ? 1 : 0));
  if (P.baseOnly) return baseOnlyModel({ objects, res, gp: P, layout: null, warnings, sitsAt: null, cell });
  return { objects, res, gp: P, layout: null, warnings, sitsAt: null, cell };
}

// v2.1.0: Base only keeps the base, cap and fit-test pieces (and the box holder if ticked)
function baseOnlyModel(m) {
  const keep = m.objects.filter((o) => BASE_KINDS.includes(o.kind) || o.kind === "holder");
  if (!keep.some((o) => o.kind !== "holder")) {
    m.warnings.push(`${baseForPreset(P.baseFor).name} has no separate base with these settings. Pick a base in the Light section.`);
    return m;
  }
  m.warnings.push(`Base only: just the base pieces for your ${baseForPreset(P.baseFor).name} (${P.mode === "box" ? P.boxPw + " x " + P.boxPh + " mm tiles" : P.D + " mm"}) are saved. No photo needed.`);
  return { ...m, objects: keep, sitsAt: null };
}

// Flat lithophanes print STANDING on their bottom edge. Laid flat, the picture becomes thousands of
// tiny peaks: stringy "straw" squares and, on Lisa's two printers, blobs of death (2 Dec 2026).
function uprightOK() {
  if (P.mode === "box") return true;
  if (P.mode === "word" || P.statue === "dadlamp") return true;
  return P.mode === "flat" && !P.colour && (["rect", "rounded", "arch"].includes(P.shape) || P.foot);
}
function printParts(o) {
  if (!o.upright) return o.parts;
  if (!o._pp) {
    // stand it on its bottom edge: picture-up becomes print-up. All parts turn together so they stay lined up.
    let minY = Infinity;
    for (const p of o.parts) for (let i = 1; i < p.pos.length; i += 3) minY = Math.min(minY, p.pos[i]);
    o._pp = o.parts.map((p) => {
      const r = new Float32Array(p.pos.length);
      for (let i = 0; i < r.length; i += 3) { r[i] = p.pos[i]; r[i + 1] = -p.pos[i + 2]; r[i + 2] = p.pos[i + 1] - minY; }
      return { ...p, pos: r };
    });
  }
  return o._pp;
}

// Lay pieces side by side for printing (or the lamp sitting in its base for the preview).
function arrange(objects, assembled, sitsAt, forPrint = false) {
  const boxes = objects.map((o) => G.meshStats(forPrint ? printParts(o) : o.parts));
  const offs = [];
  if (assembled && objects.some((o) => o.asm)) {
    let cursor = boxes.reduce((m, b, i) => (objects[i].asm ? Math.max(m, b.max[0], b.max[1]) : m), 0) + 15;
    objects.forEach((o, i) => {
      if (o.asm) offs.push([0, 0, 0]);
      else { offs.push([cursor - boxes[i].min[0], -(boxes[i].min[1] + boxes[i].max[1]) / 2, 0]); cursor += boxes[i].size[0] + 10; }
    });
    return offs;
  }
  if (objects.length > 3) { // several pieces: rows, like laying them out on the plate
    let x = 0, y = 0, rowH = 0, maxW = 0;
    const rowW = 250;
    boxes.forEach((b) => {
      if (x > 0 && x + b.size[0] > rowW) { y += rowH + 10; x = 0; rowH = 0; }
      offs.push([x - b.min[0], y - b.min[1], 0]);
      x += b.size[0] + 10; rowH = Math.max(rowH, b.size[1]); maxW = Math.max(maxW, x - 10);
    });
    const ty = y + rowH;
    offs.forEach((o) => { o[0] -= maxW / 2; o[1] -= ty / 2; });
    return offs;
  }
  const hasLidObj = objects.some((o) => o.kind === "lid");
  if (assembled && (sitsAt !== null || hasLidObj)) {
    sitsAt = sitsAt || 0;
    let cursor = null;
    objects.forEach((o, i) => {
      if (o.kind === "lid") { offs.push([0, 0, sitsAt + boxes[0].size[2] + o.frameT]); return; }
      if (o.kind === "litho") offs.push([0, 0, sitsAt]);
      else if (o.kind === "base" || o.kind === "holder") offs.push([0, 0, 0]);
      else {
        if (cursor === null) cursor = Math.max(boxes[0].max[0], boxes[1] ? boxes[1].max[0] : 0) + 12;
        offs.push([cursor - boxes[i].min[0], -(boxes[i].min[1] + boxes[i].max[1]) / 2, 0]);
        cursor += boxes[i].size[0] + 10;
      }
    });
    return offs;
  }
  let x = 0;
  boxes.forEach((b) => { offs.push([x - b.min[0], -(b.min[1] + b.max[1]) / 2, 0]); x += b.size[0] + 10; });
  const shift = (x - 10) / 2;
  offs.forEach((o) => (o[0] -= shift));
  return offs;
}

// ------------------------------------------------------------------ 3D view
const viewer = $("#viewer");
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
viewer.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color("#120d0a");
const camera = new THREE.PerspectiveCamera(35, 1, 1, 5000);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
const hemi = new THREE.HemisphereLight(0xfff4e6, 0x2a1d14, 1.2); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(-1, 2, 1.5); scene.add(sun);
const fill = new THREE.DirectionalLight(0xffe2c2, 0.6); fill.position.set(1.5, 0.5, -1); scene.add(fill);
const world = new THREE.Group(); world.rotation.x = -Math.PI / 2; scene.add(world);
const plate = new THREE.GridHelper(256, 16, 0x6b4a33, 0x3a2a20); plate.visible = false; scene.add(plate);
let viewMode = "lit", assembledView = true, lastFitKey = "";
let current = null;

function resize() {
  const r = viewer.getBoundingClientRect();
  renderer.setSize(r.width, r.height, false);
  camera.aspect = r.width / Math.max(1, r.height);
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(viewer);
(function loop() { requestAnimationFrame(loop); controls.update(); renderer.render(scene, camera); })();

function showModel(model) {
  for (const ch of [...world.children]) { world.remove(ch); ch.geometry?.dispose(); ch.material?.dispose(); }
  const usePrint = viewMode === "print";
  const offs = arrange(model.objects, assembledView, model.sitsAt, usePrint);
  const lit = viewMode === "lit";
  // flat pictures: the lit view looks at the smooth back (how it's seen on a window or stand)
  const backView = lit && P.mode === "flat" && P.flatView === "smooth";
  world.rotation.x = backView ? Math.PI / 2 : -Math.PI / 2;
  world.rotation.z = backView ? Math.PI : 0;
  scene.background = new THREE.Color(lit ? (P.lightTone === "warm" ? "#0d0b0a" : "#0b0c0e") : "#3a3d42");
  hemi.color.set(P.lightTone === "warm" ? 0xfff4e6 : 0xf6f8ff); fill.color.set(P.lightTone === "warm" ? 0xffe2c2 : 0xeef2ff);
  model.objects.forEach((o, i) => {
    const flip = o.kind === "lid" && assembledView && !o.asm;
    for (const part of o.parts) {
      let geo = new THREE.BufferGeometry();
      let pos = part.pos;
      if (assembledView && o.asm) pos = o.asm(part.pos);
      else if (usePrint && o.upright && !(assembledView && model.sitsAt !== null)) pos = printParts(o)[o.parts.indexOf(part)].pos;
      else if (flip) { pos = new Float32Array(part.pos); for (let k = 0; k < pos.length; k += 3) { pos[k] = -pos[k]; pos[k + 2] = -pos[k + 2]; } }
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.setIndex(new THREE.BufferAttribute(part.idx, 1));
      const sharp = o.kind === "base" || o.kind === "test" || o.kind === "cap";
      if (sharp) { const g2 = geo.toNonIndexed(); geo.dispose(); g2.computeVertexNormals(); geo = g2; } else geo.computeVertexNormals();
      let mat;
      if (lit && part.lit) {
        geo.setAttribute("color", new THREE.BufferAttribute(part.lit, 3));
        mat = new THREE.MeshBasicMaterial({ vertexColors: true });
      } else if (lit) {
        const coolL = P.lightTone !== "warm";
        mat = new THREE.MeshStandardMaterial({ color: o.kind === "litho" ? (coolL ? "#f4f7ff" : "#ffe2b0") : "#8a8580", roughness: 0.8, emissive: o.kind === "litho" ? (coolL ? "#8a8e96" : "#a86a2a") : "#000", flatShading: sharp });
      } else {
        mat = new THREE.MeshStandardMaterial({ color: part.colour || "#eeeeee", roughness: 0.55, metalness: 0, flatShading: sharp });
      }
      const m = new THREE.Mesh(geo, mat);
      m.position.set(offs[i][0], offs[i][1], offs[i][2]);
      world.add(m);
    }
  });
  const fitKey = P.mode + "|" + viewMode + "|" + (assembledView ? 1 : 0) + "|" + model.objects.length;
  if (fitKey !== lastFitKey) { frame(); lastFitKey = fitKey; }
}
  if (currentPreset === "angelheart" && (P.mode !== "curved" || Math.abs(P.W - 91) > 0.01 || Math.abs(P.angle - 120) > 0.01 || P.H > 63.01 || Math.max(P.tMax, P.rimT) > 3.5))
    w.push("Angel hands glow: the lamp's slot is cut for W 91, angle 120, no thicker than 3.5 mm, H 63 or less. These settings won't fit it. Pick the card again to reset.");
function frame() {
  const box = new THREE.Box3().setFromObject(world);
  if (box.isEmpty()) return;
  const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
  const r = Math.max(s.x, s.y, s.z);
  controls.target.copy(c);
  const flat = (P.mode === "flat" && !(P.statue !== "none" && assembledView)) || (P.mode === "box" && !assembledView) || (P.mode === "word" && !assembledView);
  const dir = flat ? new THREE.Vector3(0, 1.1, 0.75) : new THREE.Vector3(0.15, 0.35, 1);
  camera.position.copy(c).add(dir.normalize().multiplyScalar(r * 2.7));
  camera.near = r / 100; camera.far = r * 30; camera.updateProjectionMatrix();
  plate.position.y = 0;
}

// ------------------------------------------------------------------ stats, checks, tips
function fits(size, pr) {
  const [sx, sy, sz] = size;
  return ((sx <= pr.x && sy <= pr.y) || (sy <= pr.x && sx <= pr.y)) && sz <= pr.z;
}
// v2.0.0: compares the photo's shape with the space it fills. Returns the best size in pixels
// (kept at the photo's own height) and a warning if it's more than 6% off.
function photoShapeNote(k) {
  if (shapedSpecial() || (P.mode === "globe" && P.globeMap === "world") || (P.mode === "box" && P.boxTiles === "have")) return null;
  const s = slots[k];
  const want = slotAspect(k);
  if (!want || !isFinite(want)) return null;
  const hPx = s && s.img ? (((s.rot % 180) + 180) % 180 ? s.img.width : s.img.height) : 2000;
  const wPx = s && s.img ? (((s.rot % 180) + 180) % 180 ? s.img.height : s.img.width) : Math.round(2000 * want);
  const best = `${Math.round(hPx * want)} x ${hPx} px`;
  const have = wPx / hPx, off = s && s.img ? Math.abs(have / want - 1) > 0.06 : false;
  const nm = slotCount() > 1 || k === LID ? (k === LID ? (P.mode === "box" ? "Top photo" : "Lid photo") : (P.mode === "polygon" || P.mode === "box" ? `Side ${k + 1}` : `Photo ${k + 1}`)) : "Your photo";
  const fit = P.mode !== "flat" && P.photoFit === "contain";
  const how = have > want ? (fit ? "white glowing strips top and bottom" : "the left and right edges get cut off") : (fit ? "white glowing strips at the sides" : "the top and bottom get cut off");
  return { want, best, off, warn: `${nm} is the wrong shape for its space (${have.toFixed(2)} : 1, the space is ${want.toFixed(2)} : 1), so ${how}. Best size: ${best}.` };
}
function showStats(model) {
  if (MK) return makerStats(model);
  const lithoSt = G.meshStats(model.objects[0].parts);
  let grams = 0, rows = "";
  for (const o of model.objects) {
    const st = G.meshStats(printParts(o));
    const g = (st.volume / 1000) * G.PLA_DENSITY;
    grams += g;
    rows += `<li>${(o.kind === "litho" && MK.lithoName) || o.name}: ${st.size.map((v) => v.toFixed(0)).join(" x ")} mm, ${g.toFixed(0)} g</li>`;
  }
  let lithoTris = 0;
  for (const o of model.objects) if (["litho", "panel", "lid"].includes(o.kind)) lithoTris += G.meshStats(o.parts).tris;
  const exportTris = Math.round((lithoTris || lithoSt.tris) * (model.cell / (DETAIL[P.detail] || 0.25)) ** 2);
  $("#statCard").innerHTML = `<h3>This make</h3><div class="big">${grams.toFixed(0)} g &middot; £${((grams / 1000) * FILAMENT_PER_KG).toFixed(2)}</div>
    <ul>${rows}</ul><p class="muted" style="color:#c9b6a3">Filament if printed solid (with 7 walls + 15% infill it's a bit less). Saved file: about ${(exportTris / 1e6).toFixed(1)} million triangles.</p>`;
  let bed = "<h3>Fits my printers?</h3>";
  for (const pr of G.PRINTERS) {
    const ok = model.objects.every((o) => fits(G.meshStats(printParts(o)).size, pr));
    bed += `<div class="fit"><span>${pr.name}</span><b class="${ok ? "yes" : "no"}">${ok ? "Yes" : "Too big"}</b></div>`;
  }
  const up = model.objects.some((o) => o.upright);
  bed += `<p class="muted" style="color:#c9b6a3;margin:6px 0 0">Each piece checked on its own. ${up ? "Lithophanes print standing on their bottom edge." : model.res.orient === "flat" ? "Prints lying flat, picture side up." : "Prints standing up."}</p>`;
  $("#bedCard").innerHTML = bed;

  const w = [...model.warnings];
  if (isBand() && (P.relief === "inside" || P.bandView === "inside")) w.unshift("HEADS UP: this is set to bumpy side INSIDE or to read from the inside. Your standard is bumpy side out, reading from outside.");
  if ((P.mode === "flat" || P.mode === "box") && P.flatView === "smooth" && P.statue === "none") w.unshift("HEADS UP: this is set to read right from the SMOOTH side. Writing will be BACKWARDS from the bumpy side. Your standard is bumpy side out: change 'Picture reads right from' in step 3.");
  if (P.tMin < 0.6) w.push("Thinnest point under 0.6 mm can leave holes in the brightest areas.");
  if (P.tMax - P.tMin < 1.2) w.push("Less than 1.2 mm between thinnest and thickest gives a flat, low-contrast glow.");
  if (P.mode === "globe") {
    const L = model.res.info.layout;
    const deg = (-L.latB * 180) / Math.PI;
    if (deg > 47) w.push(`Ball shape: the underside curves in to the ${P.openD} mm neck. It prints neck-down without supports (the thick wall carries each layer), but the outside of the lowest curve will be a little rougher. A brim helps it grip.`);
    if (P.globeMap === "world" && !slots[0].img && !moonMade) w.push("World / whole-ball mapping wants a 2:1 picture (a world map or moon map). Press 'Moon surface' for the built-in moon.");
  }
  if (P.mode === "curved" && P.base === "none" && P.angle < 70) w.push("A curve under 70 degrees may not stand on its own. Add the base or curve it more.");
  if (P.mode === "flat" && (P.base === "stand" || P.base === "lightbox") && !["rect", "rounded"].includes(P.shape) && !P.foot) w.push("A flat foot has been added so the shape can stand in the slot.");
  if (P.mode === "flat" && P.printUpright && !P.colour && !uprightOK()) w.push("This shape has no flat bottom, so it's saved lying flat (the stringy, blob-prone way). Tick 'Flat foot' in section 5 so it can stand up to print.");
  if (P.mode === "flat" && !P.printUpright && !P.colour) w.push("Printing flat makes the picture stringy and can blob the nozzle. Standing up is better.");
  if (P.colour) w.push("Colour lithophane is a beta. It has to print flat (the colours are layers), so print slowly and watch the first one.");
  if (false) w.push("Colour lithophane is a beta. Print a small one first. Load the Cyan, Magenta, Yellow and White parts onto matching AMS filaments, and use the same layer height you set here.");
  if (exportTris > 3.5e6) w.push("That's a very big file at this detail. Standard detail will slice much faster and still look great.");
  for (const k of usedSlots()) {   // v2.0.0: photo the wrong shape for its space?
    const sh = P.baseOnly ? null : photoShapeNote(k);
    if (sh && sh.off) w.push(sh.warn);
  }
  const missing = usedSlots().filter((k) => !slots[k] || !slots[k].img).length;
  if (missing && !P.baseOnly && !(P.mode === "globe" && moonMade) && !(P.mode === "box" && P.boxTiles === "have")) w.push(missing === 1 && slotCount() === 1 ? "Still showing the sample picture. Add your photo in step 2." : `${missing} photo slot(s) still show the sample picture.`);
  const wc = $("#warnCard");
  wc.hidden = !w.length;
  wc.innerHTML = "<h3>Check these</h3><ul>" + w.map((x) => `<li>${x}</li>`).join("") + "</ul>";

  const curvedPrint = ["curved", "cylinder", "globe", "polygon", "balloon"].includes(P.mode);
  const tips = ["White PLA. 7 walls + 15% infill, line width 0.45 mm (American Filament's tested lithophane settings).",
    curvedPrint ? "Wall generator: Arachne (curved lithophane)." : "Wall generator: Classic (flat lithophane).",
    "Brim 10 mm (P2S), 15 mm on bed-slingers (A1 mini, Kobra 3 Max). Seam at the back.", "Ironing OFF: it would flatten the picture.",
    model.objects.some((o) => o.upright) ? "Lithophanes stand on their bottom edge: 5 to 8 mm brim, 0.12 mm layers, slow outer walls. Leave the gaps between pieces." : model.res.orient === "flat" ? "Lies flat, picture side up. 0.12 to 0.16 mm layers." : "Stands upright. 0.12 mm layers, slow outer walls, 5 mm brim on tall ones.",
    "Seam: put it at the back (aligned) so it hides.", "Try Draft detail as a quick test print first."];
  if (P.base === "snap") tips.push("Snap-on base: print flat as saved, no supports. Puck in the pocket (light up), cable in the channel out the back, then push the ball straight down until it clicks. Print the snap fit test first.");
  if (P.base === "lamp" || P.base === "lightbox" || P.base === "snap") tips.push(`Base expects a ${P.puckD} x ${P.puckH} mm puck light. Measure yours, or print the fit test.`);
  if (P.mode === "box") tips.push("Light box: panels print standing up. Frame and cap print as laid out, no supports. Slide the panels down the slots, cap on, top panel in.");
  else if (hasLid()) tips.push("Lid: print flat as saved (lip up), then flip it over so the smooth side is on top.");
  if (P.base === "plug") tips.push(`LED plug: print flat, flange down, no supports. Holds a ${P.ledD} mm light. Print the fit tests first (section 6).`);
  if (STEMLAMP()) tips.push((P.statue === "lovestem" ? "LOVE" : P.statue === "wordstem" ? "Word" : "DAD") + " oval lamp: base as saved (front up, no supports). Stem with the bulb end down on the bed and the screw end up, no supports. Ring flat. Shade standing up. Screw the stem into the base, ring on the stem, screw the bulb through the ring into the stem, sit the shade on the ring. To charge: unscrew the bulb, the ring and shade come off with it.");
  if (P.statue === "dadshade") tips.push("DAD shade lamp: print the base as saved (front up, no supports), the shade standing up, the ring flat. Ring on the top, screw the bulb through it into the base, drop the shade over the ring. Lift the shade off to charge the bulb.");
  if (P.statue === "dadlamp") tips.push("DAD lamp: print the base as saved (front up, no supports), the heart photo standing on its foot. Press the photo into the front until it clicks; click the puck into the back with the cable in the notch.");
  if (P.mode === "word" && P.wordStyle === "block") tips.push(wordBulbBlock() ? "Word lamp (bulb): print the block FACE DOWN as saved (no supports). Shade stands up, ring and lid flat. Ring on the top, bulb screws through it, shade drops over the ring, lid on top. Lift the shade off to charge the bulb."
    : "Word lamp: print the block FACE DOWN as saved (no supports). Heart photo stands on its foot. Press the photo into the front until it clicks; click the puck into the back pocket with the cable in the notch. Pop the puck out with a finger in the notch.");
  else if (P.mode === "word") tips.push(`Word lamp: print the letters FACE DOWN as saved (no supports). Cover prints outer face down. Heart photo stands on its foot. Put the photo in from the back, push the cover in behind it${P.wordLight === "bulb" ? " (screw the bulb into the cover first)" : " (puck in the cover, cable out through the slot)"}.`);
  if (P.base === "ring") tips.push(`Shade ring: print flat, lip up, no supports. Bulb screws through the ${P.capHole} mm hole into the base and clamps the ring. Shade drops over the lip; lift it off to charge the bulb (USB-C on the side).`);
  if (P.mode === "balloon") tips.push("Balloon heart: prints standing on its neck, as saved. Arachne walls, 0.12 mm layers, 5 mm brim. No supports needed.");
  if (P.statue === "angelhands") tips.push("Angel hands lamp: the base prints flat on its bottom, tree supports (auto) for the overhangs. Print the Light base disc and the locating ring as they open, no supports. Put the puck light in the disc with the cable out of the back slot, drop the ring into the disc groove (open side to the front, notch over the cable), sit the hands on top so the ring goes into the groove underneath, then put the photo panel in.");
  if (P.colour) tips.push(`Layer height ${P.layerH} mm in Bambu Studio (matches the colour steps).`);
  $("#tipsCard").innerHTML = "<h3>Print tips</h3><ul>" + tips.map((t) => `<li>${t}</li>`).join("") + "</ul>";
}

// ------------------------------------------------------------------ rebuild scheduling
let timer = null, building = false, again = false;
function schedule(delay = 180) {
  clearTimeout(timer);
  timer = setTimeout(rebuild, delay);
}
async function rebuild() {
  if (building) { again = true; return; }
  building = true;
  busy(true, "Building preview...");
  await new Promise((r) => setTimeout(r, 20));
  try {
    const model = await buildModel(true);
    current = model;
    showModel(model);
    showStats(model);
    renderPhotoCanvas();
    rememberLater();
  } catch (e) {
    console.error(e);
    toast("Couldn't build that: " + (e.message || e), true);
  }
  busy(false);
  building = false;
  if (again) { again = false; schedule(50); }
}
function busy(on, text) { $("#busy").hidden = !on; if (text) $("#busyText").textContent = text; }

let toastT = null;
function toast(msg, bad = false, action = null) {
  const t = $("#toast");
  t.innerHTML = "";
  t.classList.toggle("bad", bad);
  const sp = document.createElement("span"); sp.textContent = msg; t.appendChild(sp);
  if (action) { const b = document.createElement("button"); b.textContent = action.label; b.onclick = action.fn; t.appendChild(b); }
  t.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => (t.hidden = true), bad ? 9000 : 7000);
}

// ------------------------------------------------------------------ the controls
const isFlat = () => P.mode === "flat", isBand = () => P.mode !== "flat";
const FIELDS = {
  shape: [
    { k: "baseFor", l: "Base for which lamp?", t: "sel", o: PRESETS.filter((p) => p.id !== "baseonly").map((p) => [p.id, p.name]), s: () => P.baseOnly, h: "Uses that lamp's sizes. Change the diameter, height or puck size below if your lamp is different. Only the base pieces are saved." },
    { k: "shape", l: "Shape", t: "sel", o: Object.entries(G.SHAPES), s: isFlat },
    { k: "_custom", l: "", t: "custom", s: () => isFlat() && P.shape === "custom" },
    { k: "W", l: "Width (mm)", t: "num", min: 15, max: 400, step: 1, s: isFlat },
    { k: "W", l: "Width round the curve (mm)", t: "num", min: 30, max: 600, step: 1, s: () => P.mode === "curved" && P.statue === "none" },
    { k: "W", l: "Width (mm)", t: "num", min: 30, max: 200, step: 1, s: () => P.mode === "balloon" },
    { k: "wordText", l: "Word (* = the heart)", t: "txt", s: () => P.mode === "word", h: "e.g. MUM*, M*M, DAD*, NAN*, L*VE, *GRAN. Up to 12 letters. Capitals." },
    { k: "wordStyle", l: "Style", t: "sel", o: [["block", "Block: letters joined, heart cut through (photo clicks in the front)"], ["heart", "Big heart window next to the letters"]], s: () => P.mode === "word" },
    { k: "wordFont", l: "Letters", t: "sel", o: Object.entries(WL.WORD_FONTS).map(([k, v]) => [k, v[0]]), s: () => P.mode === "word" },
    { k: "letterH", l: "Letter height (mm)", t: "num", min: 25, max: 120, step: 1, s: () => P.mode === "word", h: "Block style: 70 for the puck, 80 for the bulb (the light has to fit behind the heart). Heart window style: 50 keeps 3 letters + heart on a P2S plate." },
    { k: "wordLight", l: "Light", t: "sel", o: [["puck", "Puck light (59.5 x 8.3 mm), slim"], ["bulb", "E27 screw-in bulb (60 x 110 mm), deep heart"]], s: () => P.mode === "word" },
    { k: "wordDepth", l: "Depth (mm)", t: "num", min: 20, max: 80, step: 1, s: () => P.mode === "word" && !(P.wordStyle !== "block" && P.wordLight !== "bulb"), h: "Block style: 50 (puck) or 55 to 80 (bulb, the shade ring sits on the top). Heart window style with the bulb: the letters only (the heart is 121 mm deep)." },
    { k: "heartW", l: "Heart photo width (mm, 0 = smallest that fits)", t: "num", min: 0, max: 200, step: 1, s: () => P.mode === "word" },
    { k: "bDepth", l: "Depth, front to back (mm)", t: "num", min: 20, max: 120, step: 1, s: () => P.mode === "balloon", h: "How puffy it is. About half the width looks like a balloon." },
    { k: "neckD", l: "Neck width (mm)", t: "num", min: 16, max: 80, step: 0.5, s: () => P.mode === "balloon" && P.statue === "none", h: "The round open neck at the bottom (light goes in here)." },
    { k: "neckH", l: "Neck height (mm)", t: "num", min: 3, max: 20, step: 0.5, s: () => P.mode === "balloon" },
    { k: "W", l: "Oval shade width (mm)", t: "num", min: 120, max: 260, step: 5, s: () => P.mode === "oval" && !(P.statue === "wordstem" && P.shadeAuto) },
    { k: "Dp", l: "Oval shade depth (mm)", t: "num", min: 80, max: 200, step: 5, s: () => P.mode === "oval" && !(P.statue === "wordstem" && P.shadeAuto) },
    { k: "H", l: "Height (mm)", t: "num", min: 15, max: 400, step: 1, s: () => P.mode !== "globe" && (P.mode !== "word" || wordBulbBlock()) },
    { k: "shadeShape", l: "Shade", t: "sel", o: [["roundrect", "Rounded rectangle (follows the word)"], ["drum", "Round drum"]], s: wordBulbBlock },
    { k: "shadeW", l: "Shade width (mm, 0 = to suit the word)", t: "num", min: 0, max: 250, step: 1, s: () => wordBulbBlock() && P.shadeShape !== "drum" },
    { k: "shadeDp", l: "Shade depth (mm)", t: "num", min: 72, max: 160, step: 1, s: () => wordBulbBlock() && P.shadeShape !== "drum", h: "80 gives the 60 mm bulb about 6 mm of room front and back. The block matches this depth." },
    { k: "cornerRR", l: "Shade corner radius (mm)", t: "num", min: 5, max: 40, step: 1, s: () => wordBulbBlock() && P.shadeShape !== "drum" },
    { k: "D", l: "Shade diameter (mm)", t: "num", min: 70, max: 200, step: 1, s: () => wordBulbBlock() && P.shadeShape === "drum", h: "80 gives the 60 mm bulb about 6 mm of room all round." },
    { k: "_match", l: "", t: "match", s: isFlat },
    { k: "cornerR", l: "Corner roundness (mm)", t: "num", min: 1, max: 60, step: 0.5, s: () => isFlat() && P.shape === "rounded" },
    { k: "D", l: "Diameter (mm)", t: "num", min: 30, max: 400, step: 1, s: () => P.mode === "cylinder" || P.mode === "globe" },
    { k: "Wf", l: "Width across the flat sides (mm)", t: "num", min: 30, max: 400, step: 1, s: () => P.mode === "polygon" },
    { k: "sides", l: "Number of sides", t: "num", min: 3, max: 12, step: 1, s: () => P.mode === "polygon", h: "4 = cube lamp, 6 = hexagon. Prints as one piece." },
    { k: "sameAll", l: "Same photo on every side", t: "chk", s: () => P.mode === "polygon" || P.mode === "box" },
    { k: "sameAll", l: "Same photo on the front and back of the shade", t: "chk", s: () => (wordBulbBlock() && P.shadeShape !== "drum") || P.mode === "roundrect" || P.mode === "oval" },
    { k: "wordText", l: "Word", t: "txt", s: () => P.statue === "wordstem", h: "Any word, up to 12 letters: MUM, NAN, GRANDAD, SIS, a name. Every word is the same height and depth; only the width changes." },
    { k: "wordFont", l: "Letters", t: "sel", o: Object.entries(WL.WORD_FONTS).map(([k, v]) => [k, v[0]]), s: () => P.statue === "wordstem" },
    { k: "letterH", l: "Letter height (mm)", t: "num", min: 40, max: 90, step: 1, s: () => P.statue === "wordstem", h: "Standard: 60. Keep the same for every word so they all match." },
    { k: "wordDepth", l: "Base depth (mm)", t: "num", min: 45, max: 90, step: 1, s: () => P.statue === "wordstem", h: "Standard: 60. The bulb thread needs at least 45." },
    { k: "faceInset", l: "Raised face: inset from the edge (mm)", t: "num", min: 0.8, max: 5, step: 0.1, s: () => P.statue === "wordstem" },
    { k: "faceRaise", l: "Raised face: height (mm)", t: "num", min: 0.4, max: 4, step: 0.1, s: () => P.statue === "wordstem" },
    { k: "shadeAuto", l: "Shade width follows the word", t: "chk", s: () => P.statue === "wordstem" },
    { k: "stemH", l: "Stem height above the base (mm)", t: "num", min: 25, max: 120, step: 5, s: () => STEMLAMP() },
    { k: "sameAll", l: "Same photo in every space", t: "chk", s: () => ["curved", "cylinder", "globe"].includes(P.mode) && P.photos > 1, h: "e.g. 2 spaces + same photo = your picture on the front and the back." },
    { k: "photoFit", l: "Photo fills its space", t: "sel", o: [["cover", "Fill the space (crops the edges)"], ["contain", "Show the whole photo (no cropping)"]], s: isBand },
    { k: "boxTiles", l: "Tiles", t: "sel", o: [["new", "Make new tiles from my photos"], ["have", "I already have tiles (frame and cap only)"]], s: () => P.mode === "box", h: "Pick the second one to print a new or stronger frame for tiles you've already printed. Put your tile sizes below." },
    { k: "boxPw", l: "Panel width (mm)", t: "num", min: 40, max: 230, step: 0.01, s: () => P.mode === "box", h: "Each side panel, including the edge that hides in the slots." },
    { k: "boxPh", l: "Panel height (mm)", t: "num", min: 40, max: 230, step: 0.01, s: () => P.mode === "box" },
    { k: "boxPs", l: "Corner post size (mm)", t: "num", min: 9, max: 25, step: 0.5, s: () => P.mode === "box", h: "14 is strong. Bigger posts = a stronger frame and cap." },
    { k: "boxTop", l: "Top tile size (mm, 0 = auto)", t: "num", min: 0, max: 240, step: 0.01, s: () => P.mode === "box", h: "Only if your top tile is already printed. lithophanemaker tiles: sides 100.67, top 103.89, 4 thick." },
    { k: "angle", l: "How much it curves (degrees)", t: "range", min: 30, max: 240, step: 5, s: () => P.mode === "curved" && P.statue === "none" },
    { k: "photos", l: "Photos side by side", t: "num", min: 1, max: 8, step: 1, s: () => ["curved", "cylinder", "globe"].includes(P.mode) },
    { k: "blendWrap", l: "Blend into one wrap (3-4 photos)", t: "chk", s: blendAvail, h: "The photos melt into each other so the lamp reads as one long picture with no joins. Works best when each photo has some plain background at its sides." },
    { k: "blendW", l: "Blend width (% of each photo)", t: "range", min: 10, max: 50, step: 5, s: blendOn, h: "How much of each photo's sides melts into the next one. 30 is a good start. Wider = softer, but you lose more of each photo's edges." },
    { k: "globeMap", l: "Picture covers", t: "sel", o: [["band", "The glowing band (photos)"], ["world", "The whole ball (world map, moon)"]], s: () => P.mode === "globe" },
    { k: "openD", l: "Opening at the bottom (mm)", t: "num", min: 10, max: 380, step: 1, s: () => P.mode === "globe", h: "About 0.7 x the diameter keeps the overhang at 45 degrees." },
    { k: "ventD", l: "Hole at the top (mm)", t: "num", min: 0, max: 60, step: 1, s: () => P.mode === "globe" },
    { k: "collarH", l: "Straight collar at the bottom (mm)", t: "num", min: 0, max: 20, step: 0.5, s: () => P.mode === "globe", h: "Gives a flat edge to print on and to sit in the base." },
  ],
  thick: [
    { k: "tMin", l: "Thinnest (brightest) mm", t: "range", min: 0.4, max: 2, step: 0.1 },
    { k: "tMax", l: "Thickest (darkest) mm", t: "range", min: 1.5, max: 6, step: 0.1 },
    { k: "mapping", l: "Light mapping", t: "sel", o: [["linear", "Standard (like most makers)"], ["natural", "Natural light (truer midtones)"]] },
    { k: "printUpright", l: "Print lithophanes standing up (recommended)", t: "chk", s: () => P.mode === "box" || (isFlat() && !P.colour), h: "Laid flat, the picture prints as thousands of tiny peaks: stringy, straw-like squares and blobs on the nozzle. Standing up, every layer is one clean line." },
    { k: "lightTone", l: "Lit preview light", t: "sel", o: [["cool", "Cool / plain white (default)"], ["warm", "Warm white LED"]], h: "Only changes the preview. The print is white filament either way." },
    { k: "detail", l: "Detail", t: "sel", o: [["draft", "Draft 0.4 mm (quick test)"], ["standard", "Standard 0.25 mm"], ["fine", "Fine 0.18 mm"], ["max", "Maximum 0.12 mm (big files)"]] },
    { k: "flatView", l: "Picture reads right from", t: "sel", o: [["textured", "The bumpy picture side (bumpy side out, Lisa's standard)"], ["smooth", "The smooth back (smooth side out)"]], s: () => isFlat() || P.mode === "box", h: "v2.2.1: bumpy side out is the default. Writing reads right from the side you pick." },
    { k: "bandView", l: "Picture reads right from", t: "sel", o: [["outside", "Outside (Lisa's standard)"], ["inside", "Inside"]], s: isBand },
    { k: "relief", l: "Bumpy side", t: "sel", o: [["outside", "Outside (Lisa's standard)"], ["inside", "Inside (smooth outside)"]], s: isBand },
  ],
  edges: [
    { k: "frameW", l: "Frame width (mm)", t: "num", min: 0, max: 30, step: 0.5, s: isFlat, h: "0 = no frame. The frame follows the shape." },
    { k: "frameW", l: "Panel edge width (mm)", t: "num", min: 3.5, max: 15, step: 0.5, s: () => P.mode === "box", h: "Hides in the slots (3 mm deep)." },
    { k: "frameT", l: "Panel edge thickness (mm)", t: "num", min: 2.5, max: 6, step: 0.1, s: () => P.mode === "box", h: "Slots are made this + 2 x fit gap." },
    { k: "frameT", l: "Frame thickness (mm)", t: "num", min: 1, max: 10, step: 0.1, s: isFlat },
    { k: "holes", l: "Hanging holes", t: "sel", o: [["none", "None"], ["one", "One at the top"], ["two", "Two at the top"]], s: () => isFlat() && !P.tab },
    { k: "holeD", l: "Hole size (mm)", t: "num", min: 2, max: 10, step: 0.5, s: () => isFlat() && (P.holes !== "none" || P.tab) },
    { k: "tab", l: "Keyring / hanging tab on top", t: "chk", s: isFlat },
    { k: "tabD", l: "Tab size (mm)", t: "num", min: 8, max: 30, step: 0.5, s: () => isFlat() && P.tab },
    { k: "foot", l: "Flat foot (so any shape stands in a slot)", t: "chk", s: isFlat },
    { k: "footH", l: "Foot height (mm)", t: "num", min: 3, max: 20, step: 0.5, s: () => isFlat() && P.foot },
    { k: "footW", l: "Foot width (share of the width)", t: "range", min: 0.15, max: 1, step: 0.05, s: () => isFlat() && P.foot },
    { k: "rimT", l: "Rim thickness (mm)", t: "num", min: 1.5, max: 8, step: 0.1, s: isBand },
    { k: "rimBottom", l: "Bottom rim (mm)", t: "num", min: 0, max: 30, step: 0.5, s: isBand },
    { k: "rimTop", l: "Top rim (mm)", t: "num", min: 0, max: 30, step: 0.5, s: isBand },
    { k: "sideRim", l: "Side edges (mm)", t: "num", min: 0, max: 20, step: 0.5, s: () => P.mode === "curved" },
    { k: "divider", l: "Solid strip between photos (mm)", t: "num", min: 0, max: 20, step: 0.5, s: () => ["curved", "cylinder", "globe"].includes(P.mode) && P.photos > 1 && !blendOn(), h: "0 = photos meet with no strip. A strip shows as a dark line when lit." },
    { k: "seamFade", l: "Fade the seams (no line where photos meet)", t: "chk", s: () => ["cylinder", "globe"].includes(P.mode) && P.photos > 1 && !blendOn() && !(P.mode === "globe" && P.globeMap === "world"), h: "Both edges of every photo fade over the outer 10% into one matching shade that follows the background top to bottom. Sparkles and rays fade out before the join." },
    { k: "corner", l: "Solid corner strips (mm)", t: "num", min: 0, max: 20, step: 0.5, s: () => P.mode === "polygon" },
  ],
  light: [
    { k: "base", l: "Stand", t: "sel", o: [["none", "None"], ["stand", "Slot stand"], ["lightbox", "Light-box stand (puck light behind)"]], s: () => isFlat() && P.statue === "none" },
    { k: "statue", l: "Lamp body", t: "sel", o: [["none", "None"], ["angelhands", "Angel hands + wings lamp (saved with it)"], ["dadlamp", "DAD lamp, your base (flat heart only)"]], s: () => ["curved", "flat", "balloon"].includes(P.mode), h: "Saves the hands lamp too, with the slot or cup made for this photo part. Sizes lock to fit. Puck light: 59.5 x 8.3 mm." },
    { k: "base", l: "Base", t: "sel", o: [["none", "None"], ["lamp", "Base with puck light pocket"]], s: () => isBand() && P.mode !== "globe" && P.mode !== "box" && P.mode !== "balloon" && P.mode !== "cylinder" && P.statue === "none" },
    { k: "base", l: "Base", t: "sel", o: [["none", "None"], ["lamp", "Base with puck light pocket"], ["ring", "E27 bulb shade ring (bulb screws through it)"]], s: () => P.mode === "cylinder", h: "Shade ring: for a screw-in bulb in a lamp base (LOVE lamp). The bulb clamps the ring down, the shade lifts off to charge the bulb." },
    { k: "capHole", l: "Bulb screw hole in the ring (mm)", t: "num", min: 20, max: 45, step: 0.1, s: () => P.mode === "cylinder" && P.base === "ring", h: "27.0 lets an E27 cap through (26.45 mm). The bulb body must be wider than this to clamp the ring." },
    { k: "base", l: "Base", t: "sel", o: [["lamp", "Puck light pocket in the base"], ["none", "Open base (light from below)"]], s: () => P.mode === "box" },
    { k: "base", l: "Light", t: "sel", o: [["none", "None"], ["snap", "Snap-on base with puck light (clicks on)"], ["lamp", "Base with puck light pocket (sits in a groove)"], ["plug", "Mini LED plug (balloon light)"]], s: () => P.mode === "globe", h: "Snap-on: needs an opening at the bottom of at least 66 mm for a 59.5 mm puck, and a straight collar of 3 mm or more." },
    { k: "ledD", l: "LED body width (mm)", t: "num", min: 6, max: 30, step: 0.1, s: () => P.base === "plug", h: "Yizhet balloon lights are listed as 1.4 cm wide x 3.5 cm tall. Measure the metal body below the white band." },
    { k: "ledTube", l: "Socket depth (mm)", t: "num", min: 4, max: 30, step: 0.5, s: () => P.base === "plug", h: "How much of the light sits in the holder. The white band rests on top if it's wider." },
    { k: "ledHole", l: "Hole for the hanging loop (mm)", t: "num", min: 3, max: 14, step: 0.5, s: () => P.base === "plug", h: "Loop pokes through. Push it up from below to take the light out." },
    { k: "ledClear", l: "LED fit gap (mm)", t: "num", min: 0, max: 1, step: 0.05, s: () => P.base === "plug" },
    { k: "plugFit", l: "Snap / plug push-fit gap (mm)", t: "num", min: 0, max: 0.6, step: 0.05, s: () => P.base === "plug" || P.base === "snap", h: "0.15 grips. Go up to 0.2 (your snap-fit gap) if it's too tight." },
    { k: "lid", l: "Top", t: "sel", o: [["open", "Open"], ["plain", "Plain lid"], ["photo", "Photo lid (its own picture)"]], s: () => P.mode === "polygon" || P.mode === "cylinder" || wordBulbBlock(), h: "The lid has a lip that drops inside the lamp. A photo lid glows too." },
    { k: "lid", l: "Top", t: "sel", o: [["photo", "Photo top panel"], ["plain", "Plain top panel"], ["open", "Open (cap only)"]], s: () => P.mode === "box", h: "The top panel drops into the cap." },
    { k: "lidLip", l: "Lid lip depth (mm)", t: "num", min: 2, max: 15, step: 0.5, s: () => hasLid() && P.mode !== "box" },
    { k: "topper", l: "Hanging loop on top (bauble)", t: "chk", s: () => P.mode === "globe" },
    { k: "puckD", l: "Puck light diameter (mm)", t: "num", min: 20, max: 150, step: 0.1, s: () => P.base === "lamp" || P.base === "lightbox" || P.base === "snap", h: "Default is Bambu Lamp Kit 001 (59.5 x 8.3 mm as listed). Measure yours." },
    { k: "puckH", l: "Puck light height (mm)", t: "num", min: 3, max: 40, step: 0.1, s: () => P.base === "lamp" || P.base === "lightbox" || P.base === "snap" },
    { k: "cableW", l: "Cable slot width (mm)", t: "num", min: 2, max: 15, step: 0.5, s: () => P.base === "lamp" || P.base === "lightbox" || P.base === "snap" },
    { k: "grooveDepth", l: "How deep the lamp sits in (mm)", t: "num", min: 2, max: 15, step: 0.5, s: () => P.base === "lamp" },
    { k: "slotDepth", l: "Slot depth (mm)", t: "num", min: 3, max: 20, step: 0.5, s: () => P.base === "stand" || P.base === "lightbox" },
    { k: "baseFit", l: "Base push-fit gap (mm each side)", t: "num", min: 0, max: 0.5, step: 0.05, s: () => P.base === "lamp" || P.base === "stand" || P.base === "lightbox", h: "Lamp/picture pushes into its base and stays on. 0.2 (default from v1.9.8, the cylinder lamp was too tight at 0.15). Go to 0.25 if it's still tight, 0.15 if it's loose." },
    { k: "clear", l: "Light pocket / slot gap (mm)", t: "num", min: 0, max: 1, step: 0.05, s: () => P.base !== "none" && P.base !== "plug", h: "Gap round the puck light (and light box slots / lid lip). 0.3 drops in easily. The lamp-to-base fit uses the push-fit gap above." },
    { k: "fitTests", l: "Add quick fit-test prints", t: "chk", s: () => P.base !== "none" || P.statue !== "none" || P.mode === "word" },
    { k: "boxHolder", l: "Box holder for posting (gift box insert)", t: "chk", s: holderOK, h: "Saved as its own file next to the lamp. Or press 'Box holder - print' at the top to save just the holder." },
    { k: "holderBox", l: "Box floor size (mm)", t: "num", min: 80, max: 300, step: 1, s: () => holderOK() && P.boxHolder, h: "164 fits the 17 x 17 cm cake box (sits on its raised bed)." },
    { k: "holderH", l: "Holder height (mm)", t: "num", min: 10, max: 80, step: 1, s: () => holderOK() && P.boxHolder },
    { k: "holderGap", l: "Gap round the lamp (mm)", t: "num", min: 0.3, max: 3, step: 0.1, s: () => holderOK() && P.boxHolder, h: "0.7 slides on easily and still stops it tipping." },
  ],
  colour: [
    { k: "colour", l: "Colour lithophane (Cyan, Magenta, Yellow + White parts)", t: "chk", s: isFlat },
    { k: "_colnote", l: "Colour works on flat pictures. Pick the Colour lithophane card or Flat picture.", t: "note", s: isBand },
    { k: "colourMax", l: "Thickest colour layer (mm)", t: "range", min: 0.2, max: 1.2, step: 0.04, s: () => isFlat() && P.colour },
    { k: "layerH", l: "Your layer height (mm)", t: "num", min: 0.04, max: 0.28, step: 0.02, s: () => isFlat() && P.colour, h: "Colour steps are rounded to this, so set the same in Bambu Studio." },
  ],
};

const inputs = []; // {def, el, row}
function makeField(def) {
  const row = document.createElement("div");
  if (def.t === "chk") {
    row.className = "chk";
    const el = document.createElement("input"); el.type = "checkbox"; el.id = "f_" + def.k + "_" + inputs.length;
    const lb = document.createElement("label"); lb.htmlFor = el.id; lb.textContent = def.l;
    row.append(el, lb);
    el.addEventListener("change", () => { P[def.k] = el.checked; changed(def.k); });
    inputs.push({ def, el, row });
    return row;
  }
  if (def.t === "note") { row.className = "muted"; row.textContent = def.l; inputs.push({ def, row }); return row; }
  if (def.t === "custom") {
    row.className = "row wide";
    row.innerHTML = `<div class="drop" id="shapeDrop">Drop a PNG or SVG silhouette here, or <button type="button" class="ghost" id="shapeBtn">choose a file</button><div class="muted">Black shape on white, or a see-through PNG.</div></div>`;
    row.querySelector("#shapeBtn").onclick = () => $("#shapePick").click();
    const dz = row.querySelector("#shapeDrop");
    dz.ondragover = (e) => { e.preventDefault(); dz.classList.add("over"); };
    dz.ondragleave = () => dz.classList.remove("over");
    dz.ondrop = (e) => { e.preventDefault(); dz.classList.remove("over"); const f = e.dataTransfer.files[0]; if (f) readShape(f); };
    inputs.push({ def, row });
    return row;
  }
  if (def.t === "match") {
    row.className = "btnrow";
    row.innerHTML = `<button type="button" class="ghost">Match the photo's shape</button><button type="button" class="ghost">Swap width and height</button>`;
    const [b1, b2] = row.querySelectorAll("button");
    b1.onclick = () => {
      const s = slots[0];
      if (!s.img) return toast("Add a photo first.");
      const r = ((s.rot % 360) + 360) % 360, a = r % 180 ? s.img.height / s.img.width : s.img.width / s.img.height;
      const fw = P.frameW;
      P.H = Math.round((P.W - 2 * fw) / a + 2 * fw);
      Object.assign(s, { zoom: 1, panX: 0, panY: 0 });
      syncInputs(); schedule();
    };
    b2.onclick = () => { [P.W, P.H] = [P.H, P.W]; syncInputs(); schedule(); };
    inputs.push({ def, row });
    return row;
  }
  row.className = "row";
  const id = "f_" + def.k + "_" + inputs.length;
  const lb = document.createElement("label"); lb.htmlFor = id; lb.textContent = def.l;
  let el, holder;
  if (def.t === "sel") {
    el = document.createElement("select");
    for (const [v, t] of def.o) { const op = document.createElement("option"); op.value = v; op.textContent = t; el.appendChild(op); }
    el.addEventListener("change", () => { P[def.k] = el.value; changed(def.k); });
    holder = el;
  } else if (def.t === "txt") {
    el = document.createElement("input"); el.type = "text"; el.maxLength = 14; el.style.textTransform = "uppercase";
    el.addEventListener("input", () => { P[def.k] = el.value.toUpperCase(); schedule(400); });
    el.addEventListener("change", () => { P[def.k] = el.value.toUpperCase(); changed(def.k); });
    holder = el;
  } else if (def.t === "range") {
    holder = document.createElement("div"); holder.className = "rangewrap";
    el = document.createElement("input"); el.type = "range"; el.min = def.min; el.max = def.max; el.step = def.step;
    const out = document.createElement("output");
    el.addEventListener("input", () => { out.textContent = el.value; P[def.k] = parseFloat(el.value); changed(def.k); });
    holder.append(el, out);
    el._out = out;
  } else {
    el = document.createElement("input"); el.type = "number"; el.min = def.min; el.max = def.max; el.step = def.step;
    el.addEventListener("change", () => {
      let v = parseFloat(el.value);
      if (!isFinite(v)) v = DEFAULTS[def.k];
      v = Math.min(def.max, Math.max(def.min, v));
      if (def.step >= 1) v = Math.round(v);
      el.value = v; P[def.k] = v; changed(def.k);
    });
    holder = el;
  }
  el.id = id;
  row.append(lb, holder);
  if (def.h) { const hp = document.createElement("div"); hp.className = "help"; hp.textContent = def.h; row.appendChild(hp); }
  inputs.push({ def, el, row });
  return row;
}

function changed(k) {
  if (k === "baseFor") { Object.assign(P, DEFAULTS, baseOnlySet(P.baseFor), { customSrc: P.customSrc }); lastFitKey = ""; ensureSlots(); renderPhotos(); }
  if (k === "tMin" && P.tMin > P.tMax - 0.4) P.tMax = +(P.tMin + 0.4).toFixed(1);
  if (k === "tMax" && P.tMax < P.tMin + 0.4) P.tMin = +(P.tMax - 0.4).toFixed(1);
  if (k === "photoFit") procCache.clear();
  if (k === "mode" || k === "photos" || k === "sides" || k === "sameAll" || k === "lid" || k === "photoFit" || k === "wordLight" || k === "wordStyle" || k === "shadeShape") { ensureSlots(); renderPhotos(); }
  if (k === "base" && P.mode === "flat" && P.base !== "none" && !["rect", "rounded"].includes(P.shape)) P.foot = true;
  if (k === "shape" && P.shape === "custom" && !customMask) setTimeout(() => $("#shapePick").click(), 50);
  syncInputs();
  schedule();
}

function syncInputs() {
  { const hb = $("#btnHolder"); if (hb) hb.hidden = !holderOK(); }
  for (const it of inputs) {
    const show = !it.def.s || it.def.s();
    it.row.hidden = !show;
    if (!it.el) continue;
    const v = P[it.def.k];
    if (it.def.t === "chk") it.el.checked = !!v;
    else if (document.activeElement !== it.el) { it.el.value = v; if (it.el._out) it.el._out.textContent = v; }
  }
  document.querySelectorAll(".preset").forEach((b) => b.classList.toggle("on", b.dataset.id === currentPreset));
  $("#btnAssembled").hidden = !(P.mode === "box" || P.mode === "word" || P.mode === "roundrect" || P.mode === "oval" || P.statue !== "none" || (P.mode !== "flat" && (P.base === "lamp" || P.base === "plug" || P.base === "snap" || hasLid())));
  $("#btnAssembled").classList.toggle("on", assembledView);
}

function section(n, title, hint, open, body) {
  const d = document.createElement("details"); d.className = "sec"; d.open = open;
  d.innerHTML = `<summary><span class="n">${n}</span>${title}<span class="hint">${hint || ""}</span></summary>`;
  const b = document.createElement("div"); b.className = "secbody"; b.appendChild(body); d.appendChild(b);
  return d;
}
function fieldsBox(list) { const f = document.createDocumentFragment(); list.forEach((d) => f.appendChild(makeField(d))); return f; }

function renderControls() {
  const host = $("#controls");
  host.innerHTML = "";
  if (MK) {
    const ph = document.createElement("div"); ph.id = "photos";
    host.appendChild(section(1, MK.photosTitle || "Your photos", "Drag to move, scroll or pinch to zoom", true, ph));
    if (MK.fields && MK.fields.length) host.appendChild(section(2, "Options", "", true, fieldsBox(MK.fields)));
    renderPhotos();
    syncInputs();
    return;
  }
  const pre = document.createElement("div"); pre.className = "presets";
  for (const p of PRESETS) {
    const b = document.createElement("button"); b.type = "button"; b.className = "preset"; b.dataset.id = p.id;
    b.innerHTML = `${p.icon}<b>${p.name}</b><small>${p.blurb}</small>`;
    b.onclick = () => applyPreset(p);
    pre.appendChild(b);
  }
  host.appendChild(section(1, "What are you making?", "Pick one, then tweak", true, pre));
  const ph = document.createElement("div"); ph.id = "photos";
  host.appendChild(section(2, "Photos", "Drag to move, scroll to zoom", true, ph));
  host.appendChild(section(3, "Shape and size", "", true, fieldsBox(FIELDS.shape)));
  host.appendChild(section(4, "Thickness and detail", "", false, fieldsBox(FIELDS.thick)));
  host.appendChild(section(5, "Frame, rims and holes", "", false, fieldsBox(FIELDS.edges)));
  host.appendChild(section(6, "Light, stand and base", "", false, fieldsBox(FIELDS.light)));
  host.appendChild(section(7, "Colour (AMS)", "beta", false, fieldsBox(FIELDS.colour)));
  const sv = document.createElement("div");
  sv.innerHTML = `<div class="chk"><input type="checkbox" id="saveStl"><label for="saveStl">Also save STL files (the 3MF is always saved)</label></div>
    <div class="row wide"><label>Saves to</label><div class="muted" id="saveDirTxt">...</div></div>
    <div class="row wide"><label for="copyDir">Also copy each save to (e.g. a Google Drive folder)</label>
      <div class="btnrow"><input type="text" id="copyDir" placeholder="G:\\My Drive\\..." style="flex:1;padding:6px 8px;border:1px solid var(--line);border-radius:8px">
      <button type="button" class="ghost" id="copySet">Set</button></div><div class="help" id="copyMsg"></div></div>`;
  host.appendChild(section(8, "Saving", "", false, sv));
  sv.querySelector("#saveStl").onchange = (e) => (P.saveStl = e.target.checked);
  sv.querySelector("#copySet").onclick = async () => {
    try {
      const r = await api("/api/settings", { copyDir: $("#copyDir").value });
      config = r; $("#copyMsg").textContent = r.copyDir ? "Copies will go there too." : "Copies turned off.";
    } catch (e) { $("#copyMsg").textContent = e.message; }
  };
  renderPhotos();
  syncInputs();
}

function applyPreset(p) {
  const keepSlots = slots.map((s) => s);
  Object.assign(P, DEFAULTS, p.id === "baseonly" ? baseOnlySet(P.baseFor || "cyl") : p.set, { customSrc: P.customSrc });
  currentPreset = p.id;
  if (p.moon) makeMoon();
  slots.length = 0; keepSlots.forEach((s) => slots.push(s));
  ensureSlots();
  lastFitKey = "";
  renderPhotos(); syncInputs(); schedule(50);
}

let moonMade = false;
function makeMoon() {
  const w = 1600, h = 800, img = G.moonHeight(w, h, 11);
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const x = c.getContext("2d"), d = x.createImageData(w, h);
  for (let i = 0; i < w * h; i++) { const v = Math.round(img[i] * 255); d.data[4 * i] = d.data[4 * i + 1] = d.data[4 * i + 2] = v; d.data[4 * i + 3] = 255; }
  x.putImageData(d, 0, 0);
  setSlotSrc(0, c.toDataURL("image/png"), true);
  moonMade = true;
}

// ------------------------------------------------------------------ photo editor
function renderPhotos() {
  const host = $("#photos");
  if (!host) return;
  if (P.baseOnly) { host.innerHTML = '<p class="muted">Base only: no photo needed. Pick the lamp in section 3 and press Save print files.</p>'; return; }
  ensureSlots();
  const n = slotCount(), s = slots[curSlot];
  const labels = (P.mode === "polygon" || P.mode === "box") && !P.sameAll ? (k) => `Side ${k + 1}` : (k) => (n > 1 ? `Photo ${k + 1}` : "Photo");
  let tabs = "";
  if (n > 1 || lidPhoto()) {
    tabs = '<div class="slots">';
    for (let k = 0; k < n; k++) tabs += `<button type="button" data-k="${k}" class="${k === curSlot ? "on" : ""} ${slots[k].img ? "" : "empty"}">${labels(k)}</button>`;
    if (lidPhoto()) tabs += `<button type="button" data-k="${LID}" class="${curSlot === LID ? "on" : ""} ${slots[LID].img ? "" : "empty"}">${P.mode === "box" ? "Top" : "Lid"}</button>`;
    tabs += "</div>";
  }
  host.innerHTML = `${tabs}
  <div class="editor">
    <div class="drop" id="photoDrop">Drop a photo here, paste one (Ctrl+V), or <button type="button" class="primary" id="pickBtn">Choose photo</button>
      ${P.mode === "globe" ? '<button type="button" class="ghost" id="moonBtn">Moon surface</button>' : ""}</div>
    <div class="cropwrap" id="cropWrap" title="Drag to move the photo. Scroll to zoom."><canvas id="cropCanvas"></canvas></div>
    <div class="cropnote">This is how it will glow: white = thin and bright, black = thick and dark.</div>
    ${(() => { const sh = photoShapeNote(curSlot); return sh ? `<div class="cropnote${sh.off ? " bad" : ""}">Best photo shape for this space: ${sh.want.toFixed(2)} : 1 (e.g. ${sh.best})${sh.off ? ". This photo is the wrong shape, see Check these." : "."}${blendOn() ? ` The outer ${Math.round(blendFrac() * 50)}% each side melts into the next photo.` : ""}</div>` : ""; })()}
    <div class="btnrow">
      <button type="button" class="ghost" data-a="rotL">Rotate left</button><button type="button" class="ghost" data-a="rotR">Rotate right</button>
      <button type="button" class="ghost" data-a="flip">Flip</button><button type="button" class="ghost" data-a="fit">Reset crop</button>
      <button type="button" class="ghost" data-a="zin">Zoom +</button><button type="button" class="ghost" data-a="zout">Zoom -</button>
      ${n > 1 || lidPhoto() ? '<button type="button" class="ghost" data-a="copyAll">Use these adjustments on all</button>' : ""}
      ${s.img ? '<button type="button" class="ghost" data-a="clear">Remove photo</button>' : ""}
    </div>
    <div class="sub2">Adjust</div>
    <div class="chk"><input type="checkbox" id="adj_auto"><label for="adj_auto">Auto levels (recommended)</label></div>
    ${adjRange("bright", "Brightness", -50, 50, 1)}${adjRange("contrast", "Contrast", -50, 50, 1)}${adjRange("mid", "Midtones (lighter / darker)", -50, 50, 1)}
    ${adjRange("sharpen", "Sharpen", 0, 100, 1)}${adjRange("smooth", "Smooth (hides grain)", 0, 6, 1)}${adjRange("fade", "Soft glowing edge", 0, 40, 1)}
    <div class="chk"><input type="checkbox" id="adj_invert"><label for="adj_invert">Invert (negative)</label></div>
    <div class="sub2">Words on the photo</div>
    <div class="row wide"><textarea id="adj_text" rows="2" placeholder="e.g. Forever in our hearts" style="width:100%;padding:6px 8px;border:1px solid var(--line);border-radius:8px;font:inherit"></textarea></div>
    <div class="row"><label for="adj_font">Font</label><select id="adj_font">${["Georgia", "Times New Roman", "Arial", "Segoe UI", "Comic Sans MS", "Impact", "Segoe Script", "Lucida Handwriting", "Brush Script MT", "Trebuchet MS", "Verdana"].map((f) => `<option>${f}</option>`).join("")}</select></div>
    ${adjRange("textSize", "Text size", 3, 30, 0.5)}
    <div class="row"><label for="adj_textPos">Where</label><select id="adj_textPos"><option value="top">Top</option><option value="middle">Middle</option><option value="bottom">Bottom</option></select></div>
    <div class="chk"><input type="checkbox" id="adj_textDark"><label for="adj_textDark">Dark letters (thick). Untick for glowing letters.</label></div>
    <div class="chk"><input type="checkbox" id="adj_textBold"><label for="adj_textBold">Bold</label></div>
  </div>`;
  host.querySelectorAll(".slots button").forEach((b) => (b.onclick = () => { curSlot = +b.dataset.k; renderPhotos(); }));
  host.querySelector("#pickBtn").onclick = () => $("#filePick").click();
  const mb = host.querySelector("#moonBtn");
  if (mb) mb.onclick = () => { P.globeMap = "world"; makeMoon(); syncInputs(); };
  const dz = host.querySelector("#photoDrop");
  for (const el of [dz, host.querySelector("#cropWrap")]) {
    el.addEventListener("dragover", (e) => { e.preventDefault(); dz.classList.add("over"); });
    el.addEventListener("dragleave", () => dz.classList.remove("over"));
    el.addEventListener("drop", (e) => { e.preventDefault(); dz.classList.remove("over"); const f = e.dataTransfer.files[0]; if (f) loadImageFile(f); });
  }
  host.querySelectorAll(".btnrow [data-a]").forEach((b) => (b.onclick = () => {
    const a = b.dataset.a;
    if (a === "rotL") s.rot -= 90; if (a === "rotR") s.rot += 90; if (a === "flip") s.flip = !s.flip;
    if (a === "fit") Object.assign(s, { zoom: 1, panX: 0, panY: 0 });
    if (a === "zin") s.zoom = Math.min(6, s.zoom * 1.15); if (a === "zout") s.zoom = Math.max(1, s.zoom / 1.15);
    if (a === "clear") { Object.assign(s, { img: null, src: null, _id: slotSeq++ }); renderPhotos(); }
    if (a === "copyAll") {
      const keys = ["auto", "bright", "contrast", "mid", "sharpen", "smooth", "invert", "fade", "font", "textSize", "textPos", "textDark", "textBold"];
      slots.forEach((o) => keys.forEach((k) => (o[k] = s[k])));
      toast("Adjustments copied to every photo.");
    }
    schedule(60); renderPhotoCanvas();
  }));
  const bind = (id, key, kind) => {
    const el = host.querySelector("#adj_" + id);
    if (!el) return;
    if (kind === "chk") { el.checked = !!s[key]; el.onchange = () => { s[key] = el.checked; schedule(); renderPhotoCanvas(); }; return; }
    el.value = s[key];
    const out = host.querySelector("#out_" + id);
    if (out) out.textContent = s[key];
    el.oninput = () => { s[key] = el.type === "range" ? parseFloat(el.value) : el.value; if (out) out.textContent = el.value; renderPhotoCanvasSoon(); schedule(350); };
  };
  bind("auto", "auto", "chk"); bind("invert", "invert", "chk"); bind("textDark", "textDark", "chk"); bind("textBold", "textBold", "chk");
  for (const k of ["bright", "contrast", "mid", "sharpen", "smooth", "fade", "textSize"]) bind(k, k);
  bind("text", "text"); bind("font", "font"); bind("textPos", "textPos");
  host.querySelector("#adj_font").onchange = host.querySelector("#adj_textPos").onchange = (e) => { s[e.target.id.slice(4)] = e.target.value; schedule(); renderPhotoCanvas(); };
  setupCropDrag();
  renderPhotoCanvas();
}
function adjRange(k, label, min, max, step) {
  return `<div class="row"><label for="adj_${k}">${label}</label><div class="rangewrap"><input type="range" id="adj_${k}" min="${min}" max="${max}" step="${step}"><output id="out_${k}"></output></div></div>`;
}

function slotAspect(k) {
  if (P.mode === "box" && k !== LID) { const s = G.flatLayout(boxPanelParams(1)).slots[0]; return s.w / s.h; }
  if (k === LID) { try { const s = G.flatLayout(lidParams(1)).slots[0]; return s.w / s.h; } catch { return 1; } }
  try {
    const gp = geomParams(1);
    if (gp.mode === "globe" && gp.globeMap === "world") return 2;
    if (blendOn()) return blendPhotoAspect(gp);
    const L = gp.mode === "flat" ? G.flatLayout(gp) : gp.mode === "balloon" ? G.balloonLayout(gp) : G.bandLayout(gp);
    const s = L.slots[Math.min(k, L.slots.length - 1)];
    return (s.w / s.h) * viewK(gp, L);
  } catch { return 4 / 3; }
}
let pcT = null;
function renderPhotoCanvasSoon() { clearTimeout(pcT); pcT = setTimeout(renderPhotoCanvas, 60); }
function renderPhotoCanvas() {
  const cv = $("#cropCanvas");
  if (!cv) return;
  const pr = processSlot(curSlot, slotAspect(curSlot), shapedSpecial());
  const m = Math.min(1, 420 / Math.max(pr.w, pr.h));
  const w = Math.round(pr.w * m), h = Math.round(pr.h * m);
  cv.width = w; cv.height = h;
  const x = cv.getContext("2d"), d = x.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) {
    const v = Math.round(pr.gray[Math.floor(y / m) * pr.w + Math.floor(xx / m)] * 255);
    const i = 4 * (y * w + xx);
    d.data[i] = Math.min(255, v + 12); d.data[i + 1] = Math.round(v * 0.93); d.data[i + 2] = Math.round(v * 0.78); d.data[i + 3] = 255;
  }
  x.putImageData(d, 0, 0);
}
function setupCropDrag() {
  const wrap = $("#cropWrap"), cv = $("#cropCanvas");
  let drag = null;
  wrap.onpointerdown = (e) => { drag = { x: e.clientX, y: e.clientY, s: slots[curSlot] }; wrap.setPointerCapture(e.pointerId); };
  wrap.onpointermove = (e) => {
    if (!drag) return;
    const s = drag.s, r = cv.getBoundingClientRect();
    const dx = (e.clientX - drag.x) / r.width, dy = (e.clientY - drag.y) / r.height;
    drag.x = e.clientX; drag.y = e.clientY;
    s.panX = Math.max(-1, Math.min(1, s.panX + dx * 2 / Math.max(0.15, s.zoom - 0.85)));
    s.panY = Math.max(-1, Math.min(1, s.panY + dy * 2 / Math.max(0.15, s.zoom - 0.85)));
    renderPhotoCanvasSoon();
  };
  wrap.onpointerup = () => { if (drag) { drag = null; schedule(80); } };
  wrap.onwheel = (e) => {
    e.preventDefault();
    const s = slots[curSlot];
    s.zoom = Math.max(1, Math.min(6, s.zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08)));
    renderPhotoCanvasSoon(); schedule(300);
  };
}

$("#filePick").onchange = (e) => { const f = e.target.files[0]; if (f) loadImageFile(f); e.target.value = ""; };
$("#shapePick").onchange = (e) => { const f = e.target.files[0]; if (f) readShape(f); e.target.value = ""; };
function readShape(f) { const r = new FileReader(); r.onload = () => loadCustomShape(r.result, true); r.readAsDataURL(f); }
document.addEventListener("paste", (e) => {
  if (e.target.closest && e.target.closest("input,textarea")) return;
  const it = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith("image/"));
  if (it) loadImageFile(it.getAsFile());
});

// view buttons
document.querySelectorAll("[data-view]").forEach((b) => (b.onclick = () => {
  viewMode = b.dataset.view;
  document.querySelectorAll("[data-view]").forEach((x) => x.classList.toggle("on", x === b));
  if (current) showModel(current);
}));
$("#btnAssembled").onclick = () => { assembledView = !assembledView; lastFitKey = ""; syncInputs(); if (current) showModel(current); };
$("#btnPlate").onclick = (e) => { plate.visible = !plate.visible; e.target.classList.toggle("on", plate.visible); };
$("#btnReset").onclick = () => frame();

// ------------------------------------------------------------------ talking to the laptop (save, open)
let config = null, server = false;
async function api(path, body) {
  const r = await fetch(path, body === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Something went wrong (" + r.status + ")");
  return j;
}
function b64(u8) {
  let s = "";
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
}
const safe = (s) => (s || "Lithophane").replace(/[<>:"/\\|?*\x00-\x1f]+/g, "_").trim().slice(0, 80) || "Lithophane";

function settingsJson() {
  return JSON.stringify({
    app: "Lisa G Lithophane Builder", version: VERSION, saved: new Date().toISOString(), preset: currentPreset, P, moonMade,
    slots: slots.slice(0, lidPhoto() ? LID + 1 : slotCount()).map((s) => { const o = { ...s }; delete o.img; delete o._id; return o; }),
  });
}
function printNotes(model, stem) {
  const lines = [];
  lines.push(`${stem}`, `Made with Lisa G Creative Studio - Lithophane Builder v${VERSION}, ${new Date().toLocaleString("en-GB")}`, "");
  lines.push("WHAT'S IN THIS FOLDER");
  lines.push(`- ${stem}.3mf  : open in Bambu Studio. Every piece is laid out on one plate${P.colour ? "; the colour parts are kept together as one object" : ""}.`);
  if (P.saveStl) lines.push("- STL files : the same pieces as separate STLs.");
  lines.push(`- ${stem} - preview.png, ${stem} - settings.json (open again from 'Open saved').`, "");
  const hObj = model.objects.find((o) => o.kind === "holder");
  if (hObj) lines.push(`- ${stem} - Box holder.3mf : the gift box holder on its own plate.`, ...holderNotes(hObj), "");
  lines.push("PIECES");
  for (const o of model.objects) {
    const st = G.meshStats(printParts(o));
    lines.push(`- ${o.name}: ${st.size.map((v) => v.toFixed(1)).join(" x ")} mm, about ${((st.volume / 1000) * G.PLA_DENSITY).toFixed(0)} g if solid`);
  }
  lines.push("", "SETTINGS");
  lines.push(`- Type: ${(PRESETS.find((p) => p.id === currentPreset) || {}).name} (${P.mode})`);
  lines.push(`- Thickness ${P.tMin} to ${P.tMax} mm, ${P.mapping === "natural" ? "natural light" : "standard"} mapping, detail ${DETAIL[P.detail]} mm`);
  if (P.mode === "flat") lines.push(`- ${P.W} x ${P.H} mm ${G.SHAPES[P.shape] || P.shape}, frame ${P.frameW} mm wide / ${P.frameT} mm thick`);
  if (P.base === "lamp" || P.base === "lightbox") lines.push(`- Puck light ${P.puckD} x ${P.puckH} mm, fit gap ${P.clear} mm, cable slot ${P.cableW} mm`);
  lines.push("", "PRINTING (starting points - your own test prints win)");
  lines.push("- White PLA. 7 wall loops + 15% infill (the walls fill the picture area), line width 0.45 mm, first layer 0.2 mm.");
  lines.push(["curved", "cylinder", "globe", "polygon"].includes(P.mode) ? "- Wall generator: Arachne (curved lithophane)." : "- Wall generator: Classic (flat lithophane).");
  lines.push("- Brim 10 mm on the P2S, 15 mm on the A1 mini and Kobra 3 Max (they move the bed). Seam: back.");
  lines.push("- Bambu: American Filament's '0.12mm Curved/Flat Lithophane @BBL P2S / A1M' process presets match this.");
  lines.push("- Ironing OFF (it flattens the picture).");
  lines.push(model.objects.some((o) => o.upright) ? "- Lithophanes are saved STANDING on their bottom edge (laid flat they go stringy and can blob the nozzle). Brim 5 to 8 mm, 0.12 mm layers, slow outer walls." : model.res.orient === "flat" ? "- Flat: lies flat, picture side up. 0.12 to 0.16 mm layers." : "- Upright: stands on its bottom rim. 0.12 mm layers, slow outer walls, 5 mm brim if tall.");
  lines.push("- Seam position: back / aligned.");
  if (P.colour) lines.push(`- Colour: load Cyan, Magenta, Yellow and White in the AMS and set layer height ${P.layerH} mm. Beta: print a small test first.`);
  if (P.base === "lamp") lines.push(`- Base: print flat. Puck light presses into the pocket, cable goes out of the slot at the back. The lamp PUSHES into the groove and stays on (push-fit gap ${P.baseFit} mm each side, groove cut from the lamp's own bottom edge). Tick 'fit-test prints' to try the fit first.`);
  if (["lamp", "snap", "stand", "lightbox"].includes(P.base)) lines.push("- Scaling: don't scale the lamp or the base on its own in the slicer, or the fit is lost. Scale both by the same amount, or better, re-make it here at the size you want.");
  if (P.mode === "box") lines.push(`- Light box: 4 side panels ${P.boxPw} x ${P.boxPh} mm print standing on their bottom edge, with a brim. Frame (base + posts) and cap print as laid out, no supports. Slot gap ${P.clear} mm each side. Put the puck light in the base, slide the panels down the slots with the ${P.flatView === "smooth" ? "SMOOTH side facing OUT" : "BUMPY picture side facing OUT"} (that's the side the writing reads right from), push the cap onto the pins, drop the top panel in ${P.flatView === "smooth" ? "smooth side up" : "bumpy side up"}.`);
  else if (hasLid()) lines.push(`- ${P.lid === "photo" ? "Photo lid" : "Lid"}: print flat as it comes (bumpy side and lip facing up), no supports. Flip it over so the smooth side is on top and the lip drops inside the lamp (fit gap ${P.clear} mm).`);
  if (P.base === "plug") lines.push(`- LED plug: print flat, flange down. Light drops into the socket (${P.ledD} mm, depth ${P.ledTube} mm), loop pokes through the bottom hole. Plug pushes up into the bauble's collar (fit gap ${P.plugFit} mm). Push the light up from below to change batteries.`);
  if (P.base === "snap") lines.push(`- Snap-on puck base: print flat, no supports. Puck light (${P.puckD} x ${P.puckH} mm) in the pocket, light facing up, cable in the channel out the back. Push the ball straight down over the fingers until it clicks (fit gap ${P.plugFit} mm). To change the light: hold the base and pull the ball straight up firmly.`);
  if (P.base === "lightbox") lines.push(`- Light-box stand: picture pushes into the slot at the front (push-fit gap ${P.baseFit} mm each side), puck light in the pocket behind it.`);
  if (P.base === "stand") lines.push(`- Stand: picture pushes into the slot (push-fit gap ${P.baseFit} mm each side) and stays put.`);
  return lines.join("\r\n");
}

function download(name, data, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 20000);
}

$("#btnSave").onclick = async () => {
  const btn = $("#btnSave");
  if (MK) return makerDownload(btn);
  btn.disabled = true;
  try {
    let name = $("#projName").value.trim();
    if (!name) { name = (P.baseOnly ? `${baseForPreset(P.baseFor).name} base ${P.mode === "box" ? P.boxPw : P.D}` : (PRESETS.find((p) => p.id === currentPreset) || {}).name) + " " + new Date().toLocaleDateString("en-GB").replace(/\//g, "-"); $("#projName").value = name; }
    busy(true, "Building at full detail... (big lamps take a little while)");
    await new Promise((r) => setTimeout(r, 30));
    const model = await buildModel(false);
    const offs = arrange(model.objects, false, null, true);
    busy(true, "Making the 3MF...");
    await new Promise((r) => setTimeout(r, 10));
    const stemGuess = safe(name);
    const objs = model.objects.map((o, i) => ({ name: o.name, parts: printParts(o), offset: offs[i], kind: o.kind })).filter((o) => o.kind !== "holder");
    const holderObj = model.objects.find((o) => o.kind === "holder");
    const mf = await E.make3MF(objs, name, P.colour);
    // preview picture (lit view)
    const oldMode = viewMode; viewMode = "lit"; showModel(current || model); renderer.render(scene, camera);
    const png = renderer.domElement.toDataURL("image/png");
    viewMode = oldMode; if (current) showModel(current);
    const files = [];
    if (server) {
      const nf = await api("/api/newfolder", { name: stemGuess });
      const stem = nf.stem;
      files.push([stem + ".3mf", mf]);
      if (holderObj) files.push([stem + " - Box holder.3mf", await E.make3MF([{ name: "Box holder", parts: holderObj.parts, offset: [0, 0, 0] }], name + " - Box holder", false)]);
      if (P.saveStl) for (const o of model.objects.filter((o) => o.kind !== "holder")) {
        if (o.parts.length > 1 && P.colour && o.kind === "litho") for (const pt of o.parts) files.push([`${stem} - ${o.name} - ${pt.name}.stl`, E.stlBinary([pt], pt.name)]);
        else files.push([`${stem} - ${o.name}.stl`, E.stlBinary(printParts(o), o.name)]);
      }
      files.push([stem + " - preview.png", Uint8Array.from(atob(png.split(",")[1]), (c) => c.charCodeAt(0))]);
      let n = 0;
      const CH = 4 * 1024 * 1024; // send big files in 4 MB pieces
      for (const [fn, data] of files) {
        n++;
        const pieces = Math.max(1, Math.ceil(data.length / CH));
        for (let i = 0; i < pieces; i++) {
          busy(true, `Saving ${n} of ${files.length + 2}${pieces > 1 ? ` (${Math.round(((i + 1) / pieces) * 100)}%)` : ""}...`);
          const r = await api("/api/savechunk", { folder: nf.folder, file: fn, index: i, last: i === pieces - 1, b64: b64(data.subarray(i * CH, (i + 1) * CH)) });
          if (i === pieces - 1 && r.bytes !== data.length) throw new Error(`${fn} only saved ${r.bytes} of ${data.length} bytes.`);
        }
      }
      await api("/api/savefile", { folder: nf.folder, file: stem + " - settings.json", text: settingsJson() });
      await api("/api/savefile", { folder: nf.folder, file: stem + " - print notes.txt", text: printNotes(model, stem) });
      const fin = await api("/api/finish", { folder: nf.folder });
      const got = (fin.files || {})[stem + ".3mf"];
      if (got !== mf.length) throw new Error(`the 3MF isn't in the folder after saving (expected ${mf.length} bytes, found ${got || 0}). Something on the laptop may have removed it, e.g. antivirus.`);
      let msg = `Saved to ${fin.path}`;
      if (fin.copied) msg += " (and copied to Drive)";
      if (fin.copyError) msg += ". Copy failed: " + fin.copyError;
      toast(msg, !!fin.copyError, { label: "Open folder", fn: () => api("/api/open", { folder: nf.folder }) });
    } else {
      download(stemGuess + ".3mf", mf, "model/3mf");
      if (P.saveStl) for (const o of model.objects) download(`${stemGuess} - ${o.name}.stl`, E.stlBinary(o.parts, o.name), "model/stl");
      download(stemGuess + " - settings.json", settingsJson(), "application/json");
      toast("Downloaded (the studio tile wasn't running, so it went to Downloads).");
    }
  } catch (e) {
    console.error(e);
    const gone = /Failed to fetch|NetworkError|Load failed/i.test(String(e.message || e));
    toast(gone ? "Saving didn't work: the Lithophane Builder's little window has been closed, so nothing can be saved. Open the tile again in Creative Studio, then add the photo again and press Save." : "Saving didn't work: " + (e.message || e), true);
  }
  busy(false);
  btn.disabled = false;
};

// open saved
$("#btnOpenSaved").onclick = async () => {
  if (!server) return toast("Open the Lithophane Builder tile in Creative Studio to see saved makes.", true);
  const dlg = $("#savedDlg"), list = $("#savedList");
  list.innerHTML = '<p class="muted">Loading...</p>';
  dlg.showModal();
  try {
    const r = await api("/api/projects");
    if (!r.projects.length) { list.innerHTML = '<p class="muted">Nothing saved yet.</p>'; return; }
    list.innerHTML = "";
    for (const p of r.projects) {
      const b = document.createElement("button"); b.type = "button"; b.className = "saved";
      b.innerHTML = `<img alt=""><b></b><small>${p.when}</small>`;
      b.querySelector("b").textContent = p.folder;
      if (p.preview) api(`/api/thumb?folder=${encodeURIComponent(p.folder)}&file=${encodeURIComponent(p.preview)}`).then((t) => (b.querySelector("img").src = t.dataUrl)).catch(() => {});
      b.onclick = async () => {
        try {
          const j = await api(`/api/project?folder=${encodeURIComponent(p.folder)}&file=${encodeURIComponent(p.settings)}`);
          loadSettings(j.settings, p.folder.replace(/ v\d+$/, ""));
          dlg.close();
        } catch (e) { toast(e.message, true); }
      };
      list.appendChild(b);
    }
  } catch (e) { list.innerHTML = `<p class="muted">${e.message}</p>`; }
};
$("#dlgClose").onclick = () => $("#savedDlg").close();
$("#btnOpenFolder").onclick = () => api("/api/open", {});

function loadSettings(st, name) {
  Object.assign(P, DEFAULTS, st.P || {});
  if (P.relief === "inside" || P.bandView === "inside") { P.relief = "outside"; P.bandView = "outside"; }
  if (P.flatView === "smooth") { P.flatView = "textured"; setTimeout(() => toast("This save was set to read from the smooth side. Switched to bumpy side out (your standard). Change it back in step 3 if you really want smooth."), 1500); }
  currentPreset = PRESETS.some((p) => p.id === st.preset) ? st.preset : PRESETS[0].id;
  moonMade = !!st.moonMade;
  slots.length = 0;
  (st.slots || []).forEach((o) => { const s = { ...newSlot(), ...o, img: null, _id: slotSeq++ }; slots.push(s); });
  if (!slots.length) slots.push(newSlot());
  slots.forEach((s, k) => { if (s.src) setSlotSrc(k, s.src, false); });
  customMask = null;
  if (P.customSrc) loadCustomShape(P.customSrc, false);
  if (name) $("#projName").value = name;
  procCache.clear(); lastFitKey = "";
  ensureSlots(); renderPhotos(); syncInputs(); schedule(50);
  toast("Opened. Saving again makes a new version, it never overwrites.");
}

let remT = null;
function rememberLater() {
  if (!server) return;
  clearTimeout(remT);
  remT = setTimeout(() => api("/api/settings", { last: { P: { ...P, customSrc: null }, preset: currentPreset } }).catch(() => {}), 3000);
}

// ------------------------------------------------------------------ start up
let wasm = null;
import("./vendor/manifold.js").then((m) => m.default()).then((w) => { w.setup(); wasm = w; schedule(10); })
  .catch((e) => { console.error(e); toast("Stands and bases couldn't load. Everything else works.", true); });

(async () => {
  $("#ver").textContent = "v" + VERSION;
  if (MK) {
    const pr = PRESETS.find((p) => p.id === MK.preset);
    Object.assign(P, DEFAULTS, pr ? pr.set : {}, MK.set || {});
    currentPreset = MK.preset;
    assembledView = true;
  } else try {
    config = await api("/api/config");
    server = true;
    if (config.last && config.last.P && PRESETS.some((p) => p.id === config.last.preset)) { Object.assign(P, DEFAULTS, config.last.P); currentPreset = config.last.preset; if (P.flatView === "smooth") P.flatView = "textured"; P.relief = "outside"; P.bandView = "outside"; }
    else Object.assign(P, DEFAULTS, PRESETS[0].set);
  } catch { server = false; }
  renderControls();
  if (MK) { /* no studio saving options */ }
  else if (config) {
    $("#saveDirTxt").textContent = config.saveDir;
    $("#copyDir").value = config.copyDir || "";
  } else {
    $("#saveDirTxt").textContent = "Your Downloads folder (open this from the Creative Studio tile to save into Projects).";
  }
  if (!MK) $("#saveStl").checked = !!P.saveStl;
  ensureSlots(); renderPhotos(); syncInputs();
  resize();
  schedule(10);
})();

// v1.9.9: save JUST the box holder for this lamp (no photo needed), ready to print
$("#btnHolder").onclick = async () => {
  const btn = $("#btnHolder");
  if (!holderOK()) return toast("Box holders are for cylinder lamps on a Light base and globes on a base.", true);
  if (!wasm) return toast("Still loading, try again in a moment.", true);
  btn.disabled = true;
  try {
    busy(true, "Making the box holder...");
    await new Promise((r) => setTimeout(r, 30));
    const model = await buildModel(true);
    const h = model.objects.find((o) => o.kind === "holder") || makeHolder(model.objects, model.sitsAt);
    if (!h) throw new Error("the lamp's base couldn't be made, so there's nothing to fit the holder round.");
    const lampName = P.mode === "globe" ? `Globe ${P.D}` : `Cylinder lamp ${P.D}`;
    const title = `Box holder - ${lampName} - ${P.holderBox} box`;
    const mf = await E.make3MF([{ name: "Box holder", parts: h.parts, offset: [0, 0, 0] }], title, false);
    const stl = E.stlBinary(h.parts, "Box holder");
    const notes = [title, `Made with Lisa G Creative Studio - Lithophane Builder v${VERSION}, ${new Date().toLocaleString("en-GB")}`, "",
      `For a ${lampName} mm lamp, ${P.H} mm tall, on its ${P.base === "snap" ? "snap-on" : "Light"} base.`, ...holderNotes(h)].join("\r\n");
    if (server) {
      const nf = await api("/api/newfolder", { name: safe(title) });
      for (const [fn, data] of [[nf.stem + ".3mf", mf], [nf.stem + ".stl", stl]]) {
        const r = await api("/api/savechunk", { folder: nf.folder, file: fn, index: 0, last: true, b64: b64(data) });
        if (r.bytes !== data.length) throw new Error(`${fn} only saved ${r.bytes} of ${data.length} bytes.`);
      }
      await api("/api/savefile", { folder: nf.folder, file: nf.stem + " - print notes.txt", text: notes });
      const fin = await api("/api/finish", { folder: nf.folder });
      toast(`Box holder saved to ${fin.path}`, false, { label: "Open folder", fn: () => api("/api/open", { folder: nf.folder }) });
    } else {
      download(safe(title) + ".3mf", mf, "model/3mf");
      toast("Box holder downloaded.");
    }
  } catch (e) { console.error(e); toast("The box holder didn't save: " + (e.message || e), true); }
  busy(false);
  btn.disabled = false;
};

// ------------------------------------------------------------------ thelisag.co.uk maker mode
function makerKeep(o) { return (MK.kinds || ["litho", "panel", "lid"]).includes(o.kind); }
function makerStats(model) {
  const keep = model.objects.filter(makerKeep);
  let grams = 0, rows = "";
  for (const o of keep) {
    const st = G.meshStats(printParts(o));
    const g = (st.volume / 1000) * G.PLA_DENSITY * 0.85;
    grams += g;
    rows += `<li>${(o.kind === "litho" && MK.lithoName) || o.name}: ${st.size.map((v) => v.toFixed(0)).join(" x ")} mm</li>`;
  }
  const others0 = model.objects.filter((o) => !makerKeep(o)).map((o) => o.name.toLowerCase()); const others = others0.length > 1 ? [others0.slice(0, -1).join(", ") + " and " + others0[others0.length - 1]] : others0; others.length = others0.length ? Math.max(1, others.length) : 0; const plural = others0.length > 1;
  $("#statCard").innerHTML = `<h3>Your download</h3><ul>${rows}</ul><p class="muted" style="color:#c9b6a3">About ${grams.toFixed(0)} g of white PLA in total.${others0.length ? " The " + others[0] + " shown in the preview " + (plural ? "are" : "is") + " in your files folder, so " + (plural ? "they aren't" : "it isn't") + " in this download." : ""}</p>`;
  const up = keep.some((o) => o.upright);
  $("#bedCard").innerHTML = `<h3>Printing</h3><p style="margin:0">White PLA, 0.16 mm layers, 7 wall loops, 15% infill, ${P.mode === "box" || P.mode === "flat" ? "Classic" : "Arachne"} wall generator, ironing off.${up ? " Print the panels <b>standing up</b> exactly as they open, no supports." : " Print exactly as it opens, no supports."}</p><p class="muted" style="color:#c9b6a3;margin:6px 0 0">Every piece fits a 180 mm bed (A1 mini, Bambu, Prusa, Creality).</p>`;
}
async function makerDownload(btn) {
  if (!window.LISAG_UNLOCKED) { if (window.LISAG_SHOW_UNLOCK) window.LISAG_SHOW_UNLOCK(); return; }
  const missing = usedSlots().filter((k) => !slots[k] || !slots[k].img).length;
  {
    if (missing && !confirm(`${missing} space${missing > 1 ? "s don't" : " doesn't"} have a photo yet, so ${missing > 1 ? "they'll" : "it'll"} print with the sample picture. Download anyway?`)) return;
  }
  btn.disabled = true;
  try {
    busy(true, "Building at full detail... (this can take a minute)");
    await new Promise((r) => setTimeout(r, 30));
    const model = await buildModel(false);
    const keep = model.objects.filter(makerKeep);
    if (!keep.length) throw new Error("there's nothing to print with these options.");
    const offs = arrange(keep, false, null, true);
    busy(true, "Making your files...");
    await new Promise((r) => setTimeout(r, 10));
    const stem = MK.stem || "My lithophane";
    const nm = (o) => (o.kind === "litho" && MK.lithoName) ? MK.lithoName : o.name;
    const objs = keep.map((o, i) => ({ name: nm(o), parts: printParts(o), offset: offs[i], kind: o.kind }));
    const mf = await E.make3MF(objs, stem, false);
    const files = [{ name: stem + ".3mf", data: mf }];
    if (MK.stl !== false) for (const o of keep) files.push({ name: `${stem} - ${nm(o)}.stl`, data: E.stlBinary(printParts(o), nm(o)) });
    const notes = [stem, `Made at thelisag.co.uk (Lisa G Lithophane Builder v${VERSION}), ${new Date().toLocaleString("en-GB")}`, "",
      "Open the .3mf in Bambu Studio, Orca or PrusaSlicer, or use the STL files in any slicer.",
      `White PLA. 0.16 mm layers, first layer 0.2 mm. 7 wall loops, 15% infill. ${P.mode === "box" || P.mode === "flat" ? "Classic" : "Arachne"} wall generator, line width 0.45 mm. Seam at the back, ironing off.`,
      keep.some((o) => o.upright) ? "Panels print STANDING UP exactly as they open. No supports. Outer brim 10 mm (15 mm on bed-slingers)." : "Print exactly as it opens. No supports.",
      "The bumpy picture side faces OUT. It's already the right way round, so don't mirror it.",
      ...(MK.notes || []), "", "For your own use. Please don't share the files or your unlock code. It's Me Lisa G, itsmelisag.co.uk"].join("\r\n");
    files.push({ name: stem + " - how to print.txt", data: new TextEncoder().encode(notes) });
    const z = await E.zip(files);
    download(stem + ".zip", z, "application/zip");
    toast("Downloaded: " + stem + ".zip (" + (MK.stl !== false ? "3MF + STL files" : "3MF") + " + printing notes).");
  } catch (e) { console.error(e); toast("Your files didn't download: " + (e.message || e), true); }
  busy(false);
  btn.disabled = false;
}
