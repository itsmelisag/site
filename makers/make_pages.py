# Builds each maker page from one template. Run from the repo root: python3 makers/make_pages.py
import json, os

MAKERS = {
    "cube": {
        "title": "Photo Cube Lamp - Panel Maker",
        "sub": "Make the 4 side panels and the top for your photo cube lamp. Sizes are locked, so they always slide into the frame.",
        "cfg": {
            "tool": "cube", "product": "Photo Cube Lamp files", "preset": "box", "stem": "Photo cube lamp panels",
            "photosTitle": "Your photos (4 sides + top)", "kinds": ["panel", "lid"],
            "set": {"boxPw": 100, "boxPh": 100, "boxPs": 14, "frameT": 4, "frameW": 4, "clear": 0.4, "base": "lamp", "lid": "photo",
                    "tMin": 0.8, "tMax": 3.0, "printUpright": True, "flatView": "textured", "detail": "standard", "boxTiles": "new"},
            "fields": [
                {"k": "sameAll", "l": "Same photo on all 4 sides", "t": "chk"},
                {"k": "lid", "l": "Top", "t": "sel", "o": [["photo", "Photo top panel"], ["plain", "Plain top panel"], ["open", "No top panel (cap only)"]]},
                {"k": "lightTone", "l": "Preview light", "t": "sel", "o": [["cool", "Cool white"], ["warm", "Warm white"]], "h": "Only changes the preview."},
            ],
            "notes": ["Side panels: 100 x 100 x 4 mm. They slide down into the frame's slots, bumpy picture side facing out.",
                      "Top panel: drops into the cap. Bumpy picture side facing up.",
                      "The frame, cap and puck light base are in your files folder."],
        },
    },
    "cylinder": {
        "title": "Cylinder Photo Lamp - Shade Maker",
        "sub": "Make the photo shade for your cylinder lamp (90 mm across, 120 mm tall). Sizes are locked, so it always fits the base.",
        "cfg": {
            "tool": "cylinder", "product": "Cylinder Photo Lamp files", "preset": "cyl", "stem": "Cylinder photo lamp shade", "lithoName": "Photo shade",
            "photosTitle": "Your photos", "kinds": ["litho", "lid"],
            "set": {"D": 90, "H": 120, "photos": 2, "base": "lamp", "lid": "open", "baseFit": 0.2, "seamFade": True,
                    "tMin": 0.8, "tMax": 3.0, "detail": "standard", "relief": "outside", "bandView": "outside"},
            "fields": [
                {"k": "photos", "l": "Photos", "t": "sel", "o": [["1", "1 photo all the way round"], ["2", "2 photos (front and back)"]]},
                {"k": "sameAll", "l": "Same photo on the front and back", "t": "chk"},
                {"k": "seamFade", "l": "Fade the joins (no line where photos meet)", "t": "chk"},
                {"k": "lid", "l": "Top", "t": "sel", "o": [["open", "Open top"], ["plain", "Plain lid"], ["photo", "Photo lid (its own picture)"]]},
                {"k": "lightTone", "l": "Preview light", "t": "sel", "o": [["cool", "Cool white"], ["warm", "Warm white"]], "h": "Only changes the preview."},
            ],
            "notes": ["Shade: 90 mm across, 120 mm tall. Pushes into the groove on the base.",
                      "The base (with the puck light pocket) is in your files folder."],
        },
    },
    "globe": {
        "title": "Photo Globe Lamp - Globe Maker",
        "sub": "Make the photo globe for your globe lamp (140 mm across). Sizes are locked, so it always clicks onto the base.",
        "cfg": {
            "tool": "globe", "stl": False, "product": "Photo Globe Lamp files", "preset": "bauble", "stem": "Photo globe", "lithoName": "Photo globe",
            "photosTitle": "Your photos", "kinds": ["litho"],
            "set": {"mode": "globe", "D": 140, "openD": 98, "ventD": 6, "collarH": 6, "rimBottom": 3, "rimTop": 2, "base": "snap", "topper": False,
                    "photos": 2, "sameAll": False, "photoFit": "cover", "seamFade": True, "globeMap": "band",
                    "tMin": 0.8, "tMax": 3.0, "detail": "standard", "relief": "outside", "bandView": "outside"},
            "fields": [
                {"k": "photos", "l": "Photos", "t": "sel", "o": [["1", "1 photo all the way round"], ["2", "2 photos (front and back)"]]},
                {"k": "sameAll", "l": "Same photo on the front and back", "t": "chk"},
                {"k": "photoFit", "l": "Photo fills its space", "t": "sel", "o": [["cover", "Fill the space (crops the edges)"], ["contain", "Show the whole photo"]]},
                {"k": "seamFade", "l": "Fade the joins (no line where photos meet)", "t": "chk"},
                {"k": "lightTone", "l": "Preview light", "t": "sel", "o": [["cool", "Cool white"], ["warm", "Warm white"]], "h": "Only changes the preview."},
            ],
            "notes": ["Globe: 140 mm across with a 98 mm opening at the bottom. Prints standing on its collar, opening down, no supports.",
                      "Seam: set it to Back in your slicer.",
                      "The snap-on puck light base is in your files folder. The globe clicks onto it."],
        },
    }
}

TPL = """<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} | It's Me Lisa G</title>
<link rel="stylesheet" href="../builder/style.css">
<link rel="icon" href="data:,">
<link rel="stylesheet" href="/brand.css">
<script type="importmap">
{{ "imports": {{ "three": "../builder/vendor/three.module.js", "three/addons/": "../builder/vendor/" }} }}
</script>
<script src="../unlock-config.js"></script>
<script>window.LISAG_MAKER = {cfg};</script>
<script src="../makers/unlock.js"></script>
<style>
:root{{--amber:#c97891;--amber2:#e7a6b8}}
.top{{background:linear-gradient(180deg,#fff,#fff8fa)}}
.logo{{background:radial-gradient(circle at 50% 40%,#fff6f9 0,#f3c3d1 35%,#c97891 75%,#7a3a50 100%);box-shadow:0 0 18px #e7a6b888}}
.primary{{background:#c97891;box-shadow:0 2px 0 #a35a72}}.primary:hover{{background:#d48aa1}}
.homelink{{display:block;font-size:12px;color:#c97891;text-decoration:none;margin-bottom:2px}}
#btnPlate,#btnOpenSaved,#btnHolder,.namefield,#tipsCard{{display:none!important}}
.lk-bar{{margin-right:6px}}
.makerfoot{{text-align:center;font-size:12px;color:#7d6656;padding:14px}}
</style>
</head>
<body>
<header class="top">
  <div class="brand">
    <div class="logo" aria-hidden="true"></div>
    <div>
      <a class="homelink" href="/">&larr; It's Me Lisa G maker tools</a>
      <h1>{title}</h1>
      <p class="sub">{sub} <span id="ver" hidden></span></p>
    </div>
  </div>
  <div class="savebar">
    <div class="lk-bar" id="lkBar"></div>
    <label class="namefield"><input id="projName" type="text"></label>
    <button id="btnOpenSaved" class="ghost" type="button">Open saved</button>
    <button id="btnHolder" class="ghost" type="button" hidden>Box holder</button>
    <button id="btnSave" class="primary" type="button">Unlock to download</button>
  </div>
</header>

<main class="layout">
  <section class="controls" id="controls" aria-label="Your photos and options"></section>
  <section class="stage" aria-label="3D preview">
    <div class="viewer" id="viewer">
      <div class="viewtools">
        <div class="seg" role="group" aria-label="Preview style">
          <button type="button" data-view="lit" class="on">Lit up</button>
          <button type="button" data-view="print">Print colours</button>
        </div>
        <button type="button" id="btnAssembled" class="chip">Show assembled</button>
        <button type="button" id="btnPlate" class="chip">Plate</button>
        <button type="button" id="btnReset" class="chip">Reset view</button>
      </div>
      <div class="busy" id="busy" hidden><div class="spin"></div><span id="busyText">Building...</span></div>
    </div>
    <div class="statsgrid">
      <div class="card" id="statCard"></div>
      <div class="card" id="bedCard"></div>
      <div class="card warn" id="warnCard" hidden></div>
      <div class="card tips" id="tipsCard"></div>
    </div>
  </section>
</main>
<p class="makerfoot">Your photos never leave your device. &copy; It's Me Lisa G. For buyers of the files only. Please don't share your code.</p>

<div class="toast" id="toast" role="status" hidden></div>
<dialog id="savedDlg"><div id="savedList"></div><button type="button" id="dlgClose">Close</button><button type="button" id="btnOpenFolder">Open</button></dialog>
<input type="file" id="filePick" accept="image/*" hidden>
<input type="file" id="shapePick" accept="image/png,image/svg+xml,image/jpeg,image/webp" hidden>
<script type="module" src="../builder/app.js"></script>
</body>
</html>
"""

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
for slug, m in MAKERS.items():
    os.makedirs(os.path.join(root, slug), exist_ok=True)
    html = TPL.format(title=m["title"], sub=m["sub"], cfg=json.dumps(m["cfg"]))
    open(os.path.join(root, slug, "index.html"), "w").write(html)
    print("wrote", slug)
