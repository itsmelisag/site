// export.js  -  binary STL, 3MF (Bambu Studio opens it with the parts kept together), and a tiny zip writer.

export function stlBinary(parts, name = "Lisa G lithophane") {
  let tris = 0;
  for (const p of parts) tris += p.idx.length / 3;
  const buf = new ArrayBuffer(84 + tris * 50), dv = new DataView(buf);
  const head = (name + " - It's Me Lisa G").slice(0, 79);
  for (let i = 0; i < head.length; i++) dv.setUint8(i, head.charCodeAt(i) & 127);
  dv.setUint32(80, tris, true);
  let o = 84;
  for (const p of parts) {
    const P = p.pos, I = p.idx;
    for (let k = 0; k < I.length; k += 3) {
      const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2];
      const vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz) || 1;
      dv.setFloat32(o, nx / l, true); dv.setFloat32(o + 4, ny / l, true); dv.setFloat32(o + 8, nz / l, true);
      for (const v of [a, b, c]) {
        o += 12;
        dv.setFloat32(o, P[v], true); dv.setFloat32(o + 4, P[v + 1], true); dv.setFloat32(o + 8, P[v + 2], true);
      }
      o += 12;
      dv.setUint16(o, 0, true);
      o += 2;
    }
  }
  return new Uint8Array(buf);
}

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const f3 = (v) => { const r = Math.round(v * 1000) / 1000; return r === 0 ? "0" : String(r); };

function meshXml(p, chunks) {
  const P = p.pos, I = p.idx;
  chunks.push("<mesh><vertices>");
  let s = "";
  for (let k = 0; k < P.length; k += 3) {
    s += '<vertex x="' + f3(P[k]) + '" y="' + f3(P[k + 1]) + '" z="' + f3(P[k + 2]) + '"/>';
    if (s.length > 200000) { chunks.push(s); s = ""; }
  }
  chunks.push(s, "</vertices><triangles>");
  s = "";
  for (let k = 0; k < I.length; k += 3) {
    s += '<triangle v1="' + I[k] + '" v2="' + I[k + 1] + '" v3="' + I[k + 2] + '"/>';
    if (s.length > 200000) { chunks.push(s); s = ""; }
  }
  chunks.push(s, "</triangles></mesh>");
}

// objects: [{name, parts:[{name, colour, pos, idx}], offset:[x,y]}]
// withColours: only for colour lithophanes. Otherwise Bambu Studio pops up "Simplify Colors" for nothing.
export async function make3MF(objects, title, withColours = false) {
  const chunks = [];
  chunks.push('<?xml version="1.0" encoding="UTF-8"?>\n<model unit="millimeter" xml:lang="en-GB" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">');
  chunks.push('<metadata name="Title">' + esc(title) + '</metadata><metadata name="Designer">It\'s Me Lisa G</metadata><metadata name="Application">Lisa G Creative Studio - Lithophane Builder</metadata>');
  chunks.push("<resources>");
  const colours = [];
  for (const ob of objects) for (const p of ob.parts) if (!colours.includes(p.colour)) colours.push(p.colour);
  if (withColours) {
    chunks.push('<basematerials id="1">');
    for (const c of colours) chunks.push('<base name="' + esc(c) + '" displaycolor="' + c.toUpperCase() + 'FF"/>');
    chunks.push("</basematerials>");
  }
  let id = 2;
  const items = [];
  for (const ob of objects) {
    const ids = [];
    for (const p of ob.parts) {
      chunks.push('<object id="' + id + '" type="model" name="' + esc(p.name) + '"' + (withColours ? ' pid="1" pindex="' + colours.indexOf(p.colour) + '"' : "") + ">");
      meshXml(p, chunks);
      chunks.push("</object>");
      ids.push(id++);
    }
    let itemId = ids[0];
    if (ids.length > 1) {
      chunks.push('<object id="' + id + '" type="model" name="' + esc(ob.name) + '"><components>');
      for (const k of ids) chunks.push('<component objectid="' + k + '"/>');
      chunks.push("</components></object>");
      itemId = id++;
    }
    const [tx, ty] = ob.offset || [0, 0];
    items.push('<item objectid="' + itemId + '" transform="1 0 0 0 1 0 0 0 1 ' + f3(tx) + " " + f3(ty) + ' 0"/>');
  }
  chunks.push("</resources><build>", ...items, "</build></model>");
  const enc = new TextEncoder();
  const model = concat(chunks.map((c) => enc.encode(c)));
  const ct = '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>';
  const rels = '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>';
  return zip([
    { name: "[Content_Types].xml", data: enc.encode(ct) },
    { name: "_rels/.rels", data: enc.encode(rels) },
    { name: "3D/3dmodel.model", data: model },
  ]);
}

function concat(arrs) {
  let n = 0;
  for (const a of arrs) n += a.length;
  const out = new Uint8Array(n);
  let o = 0;
  for (const a of arrs) { out.set(a, o); o += a.length; }
  return out;
}

let CRC = null;
function crc32(d) {
  if (!CRC) {
    CRC = new Uint32Array(256);
    for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c >>> 0; }
  }
  let c = 0xffffffff;
  for (let i = 0; i < d.length; i++) c = CRC[(c ^ d[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

async function deflate(data) {
  if (typeof CompressionStream === "undefined") return null;
  const cs = new CompressionStream("deflate-raw");
  const stream = new Blob([data]).stream().pipeThrough(cs);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export async function zip(files) {
  const parts = [], central = [];
  let offset = 0;
  const enc = new TextEncoder();
  for (const f of files) {
    const name = enc.encode(f.name), crc = crc32(f.data);
    let comp = await deflate(f.data), method = 8;
    if (!comp) { comp = f.data; method = 0; }
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0, true); h.setUint16(8, method, true);
    h.setUint16(10, 0, true); h.setUint16(12, 0x21, true); h.setUint32(14, crc, true);
    h.setUint32(18, comp.length, true); h.setUint32(22, f.data.length, true); h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
    parts.push(new Uint8Array(h.buffer), name, comp);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0, true); c.setUint16(10, method, true);
    c.setUint16(12, 0, true); c.setUint16(14, 0x21, true); c.setUint32(16, crc, true); c.setUint32(20, comp.length, true);
    c.setUint32(24, f.data.length, true); c.setUint16(28, name.length, true); c.setUint32(42, offset, true);
    central.push(new Uint8Array(c.buffer), name);
    offset += 30 + name.length + comp.length;
  }
  let csize = 0;
  for (const c of central) csize += c.length;
  const e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true);
  e.setUint32(12, csize, true); e.setUint32(16, offset, true);
  return concat([...parts, ...central, new Uint8Array(e.buffer)]);
}
