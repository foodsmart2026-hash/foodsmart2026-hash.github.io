/* Food Smart – «Pubblicità e affiliazioni» (Awin) on the site. EVERYTHING comes from the admin panel (page, position, CSS
   element, frequency, language, devices, dates, published / draft): no banner is written in the pages.
   - consent (Google CMP, TCF purposes 1 + 4): without it NOTHING is requested to Awin; a banner with an image uploaded in
     the panel is shown instead, if there is one; otherwise no box and no empty space.
   - positions: before / after an element, inside a GrapesJS «Banner pubblicità» block, in a grid every N rows (rows counted
     on the real layout, banners excluded), left side column only when the free space allows it.
   - original proportions (width / height from the panel), centred, responsive; «Pubblicità» / «Advertisement». */
(function () {
  var API = (window.FS && window.FS.api) || "https://foodsmart-app.emergent.host/api";
  var LANG = (document.documentElement.lang || "it").slice(0, 2) === "en" ? "en" : "it";
  var P = location.pathname;
  var page = /^\/(index\.html|en\.html|en\/(index\.html)?)?$/.test(P) ? "home" : /magazine\.html$/.test(P) ? "magazine"
    : /(\/ricette\.html|\/en-recipes\.html|\/ricette\/(index\.html)?|\/en\/recipes\/(index\.html)?)$/.test(P) ? "recipes_list"
    : /(\/ricetta-[^/]+\.html|\/en-recipe-[^/]+\.html|\/ricette\/[^/]+\.html|\/en\/recipes\/[^/]+\.html)$/.test(P) ? "recipe" : null;
  var css = document.createElement("style");
  css.textContent = ".fs-aff-box{margin:24px auto;text-align:center;font-family:Quicksand,system-ui,sans-serif;clear:both}" +
    ".fs-aff-box .lab{display:block;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:#8A8278;margin-bottom:4px}" +
    ".fs-aff-box a{display:inline-block;max-width:100%}.fs-aff-box img{display:block;max-width:100%;height:auto;margin:0 auto}" +
    ".fs-aff-box .cp{margin:8px auto 0;max-width:728px;font-size:15px;line-height:1.45;color:#3D3630;padding:0 8px}.fs-aff-box .cp b{background:#F3EDE4;padding:2px 8px;border-radius:6px}" +
    ".fs-aff-grid{grid-column:1/-1;width:100%}.fs-aff-side{position:absolute;margin:0;z-index:1}.fs-aff:empty{display:none}";
  document.head.appendChild(css);

  function consent(cb) {
    // called once with the answer; if it was «no» (or no answer within 5 s) and consent is given later in the same visit,
    // called once more with «yes» (banners appear without reloading the page)
    var state = null, t = setTimeout(function () { fin(false); }, 5000);
    function fin(v) { if (state === true || (state === false && !v)) return; state = v; clearTimeout(t); cb(v); }
    function ask() { try { window.__tcfapi("addEventListener", 2, function (d, ok) {
      if (!ok || !d) return;
      if (d.gdprApplies === false) return fin(true); // outside the GDPR area the CMP gives no eventStatus: no consent needed
      if (d.eventStatus !== "tcloaded" && d.eventStatus !== "useractioncomplete") return;
      var p = (d.purpose && d.purpose.consents) || {}; fin(!!(p[1] && p[4])); }); } catch (e) { fin(false); } }
    if (window.__tcfapi) ask(); else { var n = 0, i = setInterval(function () { if (window.__tcfapi) { clearInterval(i); ask(); } else if (++n > 40) { clearInterval(i); fin(false); } }, 100); }
  }
  function dev() { var w = window.innerWidth; return w < 640 ? "mobile" : w < 1024 ? "tablet" : "desktop"; }
  function src(b, ok) { if (ok && b.awin_image) return b.awin_image; var u = (dev() === "mobile" && b.image_mobile) || b.image; return u ? (/^https?:/.test(u) ? u : API + u) : null; }
  var seen = {};
  function box(b, ok, cls) {
    var s = src(b, ok); if (!s) return null;
    var q = "?ch=web&lang=" + LANG + "&p=" + encodeURIComponent(b.page + "_" + b.where);
    var el = document.createElement("div"); el.className = "fs-aff-box " + (cls || "");
    el.innerHTML = '<span class="lab"></span><a rel="sponsored noopener" target="_blank"><img alt=""></a>';
    el.querySelector(".lab").textContent = LANG === "en" ? "Advertisement" : "Pubblicità";
    var a = el.querySelector("a"); a.href = API + "/public/aff/" + b.id + "/go" + q;
    var img = el.querySelector("img"); img.src = s; img.alt = b.alt || b.title; img.loading = "lazy";
    if (b.width && b.height) { img.width = b.width; img.height = b.height; a.style.width = b.width + "px"; }
    if (b.coupon) { var p = document.createElement("p"); p.className = "cp"; var c = document.createElement("b"); c.textContent = b.coupon.code;
      if (b.coupon.full) { var parts = b.coupon.text.split(b.coupon.code); p.appendChild(document.createTextNode(parts[0])); p.appendChild(c); p.appendChild(document.createTextNode(parts.slice(1).join(b.coupon.code))); }
      else { p.textContent = (b.coupon.text || (LANG === "en" ? "Discount code:" : "Codice sconto:")) + " "; p.appendChild(c); }
      el.appendChild(p); }
    if (window.IntersectionObserver) { var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect();
      var k = b.id + "|" + (el.dataset.n || ""); if (!seen[k]) { seen[k] = 1; try { navigator.sendBeacon(API + "/public/aff/" + b.id + "/view" + q); } catch (e) {} } } }, { threshold: 0.5 }); io.observe(el); }
    return el;
  }
  function pick(list) { var t = 0, i, r; for (i = 0; i < list.length; i++) t += list[i].weight || 1; r = Math.random() * t;
    for (i = 0; i < list.length; i++) { r -= list[i].weight || 1; if (r <= 0) return list[i]; } return list[0]; }

  function grid(b, ok) { // every N rows of the visible cards (banners not counted), re-done on filter changes and resize
    var g = document.querySelector(b.selector || "#grid"); if (!g) return;
    var busy = false;
    function redo() { if (busy) return; busy = true;
      [].slice.call(g.querySelectorAll(".fs-aff-grid[data-b='" + b.id + "']")).forEach(function (x) { x.remove(); });
      if (!b.cond || document.querySelector(b.cond)) {
        var cards = [].slice.call(g.children).filter(function (c) { return !c.classList.contains("fs-aff-grid") && c.offsetParent !== null; });
        if (cards.length) { var top = cards[0].offsetTop, cols = 0; while (cols < cards.length && cards[cols].offsetTop === top) cols++;
          var per = Math.max(1, cols) * (b.every || 3), n = 0;
          for (var i = per; i < cards.length; i += per) { var el = box(b, ok, "fs-aff-grid"); if (!el) break; el.dataset.b = b.id; el.dataset.n = ++n; cards[i - 1].after(el); } } }
      setTimeout(function () { busy = false; }, 50); }
    redo();
    new MutationObserver(function () { if (!busy) setTimeout(redo, 30); }).observe(g, { attributes: true, subtree: true, attributeFilter: ["style", "class"] });
    var cats = document.querySelector("#cats"); if (cats) cats.addEventListener("click", function () { setTimeout(redo, 60); });
    var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(redo, 200); });
  }
  function side(b, ok) { // left column only when the free space beside the content allows it (never squeezes the recipe)
    var art = document.querySelector(b.selector || "article.recipe"); if (!art) return;
    var el = null, w = b.width || 160, need = Math.max(w + 24, b.min_space || 0);
    function place() { var r = art.getBoundingClientRect();
      if (r.left < need) { if (el) { el.remove(); el = null; } return; }
      if (!el) { el = box(b, ok, "fs-aff-side"); if (!el) return; document.body.appendChild(el); }
      el.style.left = (window.scrollX + r.left - w - 24) + "px"; el.style.top = (window.scrollY + r.top + 16) + "px"; el.style.width = w + "px"; }
    place(); var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(place, 150); });
  }
  function run(items, ok) {
    var groups = {};
    items.forEach(function (b) { if (!ok && !b.image && !b.image_mobile) return; // Awin-only banner: nothing without consent if ((b.devices || {})[dev()] === false) return; if (b.cond && b.where !== "grid" && !document.querySelector(b.cond)) return;
      var k = b.where + "|" + (b.selector || ""); (groups[k] = groups[k] || []).push(b); });
    Object.keys(groups).forEach(function (k) { var b = pick(groups[k]); // rotation: one banner drawn by weight per position and page view
      if (b.where === "grid") return grid(b, ok);
      if (b.where === "sidebar") return side(b, ok);
      var els = b.where === "block" ? document.querySelectorAll('.fs-aff[data-p="' + (b.selector || "") + '"]') : [document.querySelector(b.selector)];
      [].forEach.call(els, function (t, i) { if (!t) return; var el = box(b, ok); if (!el) return; el.dataset.n = i;
        if (b.where === "block") { t.innerHTML = ""; t.appendChild(el); } else if (b.where === "after") t.after(el); else t.before(el); }); });
  }
  var pages = [page, document.querySelector(".fs-aff[data-p]") ? "block" : null].filter(Boolean);
  if (!pages.length) return;
  consent(function (ok) {
    [].forEach.call(document.querySelectorAll(".fs-aff-box"), function (x) { x.remove(); }); // consent given later: redraw
    pages.forEach(function (pg) {
      fetch(API + "/public/aff/page?ch=web&lang=" + LANG + "&page=" + pg).then(function (r) { return r.ok ? r.json() : { items: [] }; })
        .then(function (d) { run(d.items || [], ok); }).catch(function () {});
    });
  });
})();
