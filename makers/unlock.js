// Lisa G maker tools: unlock with order number + code (checked by Lisa G Unlocks, Google Apps Script)
(function () {
  var M = window.LISAG_MAKER || {}, tool = M.tool, KEY = "lisag-unlock-" + tool, BKEY = "lisag-unlock-bundle";
  function get(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  var saved = get(KEY) || get(BKEY);
  window.LISAG_UNLOCKED = !!(saved && saved.order);
  var css = document.createElement("style");
  css.textContent = ".lk-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:.9rem}" +
    ".lk-bar b{color:#2f7a45}.lk-bar a{color:inherit}" +
    ".lk-dlg{border:none;border-radius:16px;padding:0;max-width:420px;width:92vw;box-shadow:0 20px 60px rgba(0,0,0,.35)}" +
    ".lk-dlg::backdrop{background:rgba(20,12,15,.55)}" +
    ".lk-in{padding:20px;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#3a2f33}" +
    ".lk-in h2{margin:0 0 6px;font-size:1.25rem}.lk-in p{margin:0 0 12px;font-size:.92rem;opacity:.85}" +
    ".lk-in label{display:block;font-size:.85rem;font-weight:600;margin:8px 0 4px}" +
    ".lk-in input{width:100%;box-sizing:border-box;padding:10px;border:1px solid #ecdfe3;border-radius:8px;font:inherit}" +
    ".lk-in .go{width:100%;margin-top:14px;padding:12px;border:none;border-radius:10px;background:#c97891;color:#fff;font:inherit;font-weight:700;cursor:pointer}" +
    ".lk-in .go:disabled{opacity:.6}.lk-msg{min-height:1.2em;margin-top:8px;font-weight:600;font-size:.9rem;color:#b0304a}" +
    ".lk-in .x{float:right;background:none;border:none;font-size:1.3rem;cursor:pointer;color:inherit}" +
    ".lk-in small{display:block;margin-top:10px;opacity:.7}";
  document.head.appendChild(css);
  var dlg = document.createElement("dialog"); dlg.className = "lk-dlg";
  dlg.innerHTML = '<div class="lk-in"><button class="x" type="button" aria-label="Close">&times;</button><h2>Unlock your maker</h2>' +
    '<p>Bought the ' + (M.product || "files") + '? Your order confirmation email has your order number and unlock code.</p>' +
    '<label for="lkO">Order number</label><input id="lkO" autocomplete="off" placeholder="e.g. 1234">' +
    '<label for="lkC">Unlock code</label><input id="lkC" autocomplete="off" placeholder="8 letters and numbers">' +
    '<button class="go" type="button">Unlock</button><div class="lk-msg" role="status"></div>' +
    '<small>Etsy order? Put E before your Etsy order number and use the code in your download guide. Bought the bundle? Your bundle code works here too.</small></div>';
  document.addEventListener("DOMContentLoaded", function () { document.body.appendChild(dlg); paint(); });
  dlg.querySelector(".x").onclick = function () { dlg.close(); };
  function paint() {
    var bar = document.getElementById("lkBar"); if (!bar) return;
    var s = get(KEY) || get(BKEY);
    if (s && s.order) { bar.innerHTML = '<span>&#10003; <b>Unlocked</b> for order ' + String(s.order).replace(/[^0-9A-Z]/gi, "") + '.</span> <a href="#" id="lkOut">Not you?</a>';
      document.getElementById("lkOut").onclick = function (e) { e.preventDefault(); del(KEY); del(BKEY); window.LISAG_UNLOCKED = false; paint(); }; }
    else { bar.innerHTML = '<button type="button" class="ghost" id="lkOpen">Unlock with my order</button><span class="muted">Try it free, unlock to download.</span>';
      document.getElementById("lkOpen").onclick = show; }
    var b = document.getElementById("btnSave"); if (b) b.textContent = window.LISAG_UNLOCKED ? "Download my print files" : "Unlock to download";
  }
  function show() { dlg.showModal(); setTimeout(function () { dlg.querySelector("#lkO").focus(); }, 50); }
  window.LISAG_SHOW_UNLOCK = show;
  dlg.querySelector(".go").onclick = function () {
    var order = dlg.querySelector("#lkO").value.replace(/[^0-9A-Za-z]/g, "").toUpperCase(),
      code = dlg.querySelector("#lkC").value.replace(/[^0-9A-Za-z]/g, "").toUpperCase(), msg = dlg.querySelector(".lk-msg"), btn = this;
    if (!order) { msg.textContent = "Please add your order number."; return; }
    if (code.length < 6) { msg.textContent = "Please add the unlock code from your order email."; return; }
    var url = window.LISAG_UNLOCK_URL; if (!url) { msg.textContent = "Unlocking isn't switched on yet. Please try again soon."; return; }
    btn.disabled = true; msg.textContent = "Checking...";
    fetch(url + "?tool=" + encodeURIComponent(tool) + "&order=" + encodeURIComponent(order) + "&code=" + encodeURIComponent(code))
      .then(function (r) { return r.json(); })
      .then(function (j) {
        btn.disabled = false;
        if (j && j.ok) { put(j.bundle ? BKEY : KEY, { order: order }); window.LISAG_UNLOCKED = true; msg.textContent = ""; dlg.close(); paint(); }
        else msg.textContent = (j && j.error) || "That code doesn't match that order number. Check both and try again.";
      })
      .catch(function () { btn.disabled = false; msg.textContent = "Couldn't reach the unlock service. Check your internet and try again."; });
  };
})();
