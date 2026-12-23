/* Food Smart – cookie consent of the site (shared by EVERY page: Italian / English, recipes, articles, GrapesJS pages).
   - Consent Mode v2: «denied» everywhere by default (head of every page, id «fs-consent-default"); a saved choice is
     applied there, before Google sends anything with cookies.
   - categories: Necessary (always), Statistics (Google Analytics 4: analytics_storage), Advertising (Google Ads / AdSense /
     Awin: ad_storage, ad_user_data, ad_personalization). Choice kept 6 months in localStorage «fs_consent».
   - Google's certified consent window (AdSense «Privacy e messaggi») takes over ONLY when it is really working for this
     visitor: __tcfapi answers within 3 s, cmpStatus «loaded», GDPR applies and no «googlefcInactive». Then Food Smart sends
     no consent update of its own (no contrasting signals) and never shows its window (never two windows). Script blocked,
     network error, slow or not initialised -> the Food Smart window. Google loading late: it takes over if the visitor has not
     chosen yet. Awin with Google: TCF vendor AWIN AG (GVL 907) + purpose 1 consent + purpose 7 (consent or legitimate interest).
   - window.FSC.on(cb): cb({stats, ads, awin, by}) now and at every change; window.fsCookiePrefs(): change / revoke. */
(function () {
  var KEY = "fs_consent", MAX = 182 * 864e5, AWIN = 907;
  var IT = (document.documentElement.lang || "it").slice(0, 2) !== "en";
  var cbs = [], st = null, google = false, decided = false;
  function gtag() { window.dataLayer = window.dataLayer || []; window.dataLayer.push(arguments); }
  function saved() { try { var v = JSON.parse(localStorage.getItem(KEY) || "null"); return v && Date.now() - v.t < MAX ? v : null; } catch (e) { return null; } }
  function emit(s) { st = s; cbs.forEach(function (f) { try { f(s); } catch (e) {} }); }
  var STATS_CK = [/^_ga$/, /^_ga_/, /^_gid$/], ADS_CK = [/^_gcl_/, /^__gads$/, /^__gpi$/, /^__eoi$/, /^_fbp$/];
  function wipe(res) { // cookies of this domain only (cookies of other domains cannot be deleted by any site)
    document.cookie.split(";").forEach(function (c) { var n = c.split("=")[0].trim();
      if (!res.some(function (r) { return r.test(n); })) return;
      var h = location.hostname, ds = ["", h, "." + h, "." + h.replace(/^www\./, "")];
      ds.forEach(function (d) { document.cookie = n + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/" + (d ? "; domain=" + d : ""); }); });
  }
  function apply(s, a, save) {
    var old = saved();
    if (save) try { localStorage.setItem(KEY, JSON.stringify({ s: !!s, a: !!a, t: Date.now() })); } catch (e) {}
    var g = function (x) { return x ? "granted" : "denied"; };
    gtag("consent", "update", { analytics_storage: g(s), ad_storage: g(a), ad_user_data: g(a), ad_personalization: g(a) });
    gtag("set", "ads_data_redaction", !a);
    if (!s) wipe(STATS_CK); if (!a) wipe(ADS_CK);
    if (save && old && ((old.s && !s) || (old.a && !a))) setTimeout(function () { location.reload(); }, 150); // revoked: stop what already runs
    emit({ stats: !!s, ads: !!a, awin: !!a, by: "fs" });
  }

  // ---------------------------------------------------------------- Food Smart window
  var css = document.createElement("style");
  css.textContent = "#fs-ck{position:fixed;left:16px;right:16px;bottom:16px;max-width:600px;margin:0 auto;z-index:2147483000;background:#FFFDF9;color:#3D3630;border-radius:16px;box-shadow:0 8px 32px rgba(0,0,0,.22);padding:20px;font-family:Quicksand,system-ui,sans-serif;font-size:15px;line-height:1.5;max-height:calc(100vh - 32px);overflow:auto}" +
    "#fs-ck p{margin:0 0 14px}#fs-ck a{color:#B5462F}#fs-ck .bt{display:flex;gap:10px;flex-wrap:wrap}#fs-ck button{flex:1 1 150px;min-height:48px;border-radius:12px;font:inherit;font-weight:700;cursor:pointer;border:2px solid #B5462F;background:#fff;color:#B5462F}" +
    "#fs-ck .cat{display:flex;gap:12px;align-items:flex-start;padding:10px 0;border-top:1px solid #EDE6DB}#fs-ck .cat input{width:22px;height:22px;margin-top:2px;accent-color:#B5462F;flex:none}#fs-ck .cat small{display:block;color:#6B645B}";
  document.head.appendChild(css);
  function cat(id, on, dis, title, txt) {
    return '<label class="cat"><input type="checkbox" data-c="' + id + '"' + (on ? " checked" : "") + (dis ? " disabled" : "") + '><span><b>' + title + "</b><small>" + txt + "</small></span></label>";
  }
  function open(custom) {
    var old = document.getElementById("fs-ck"); if (old) old.remove();
    var cur = saved() || { s: false, a: false }, pv = document.querySelector('footer a[href*="cookie-policy"]');
    var d = document.createElement("div"); d.id = "fs-ck"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "false");
    d.setAttribute("aria-label", IT ? "Preferenze cookie" : "Cookie preferences");
    d.innerHTML = "<p><b>" + (IT ? "Cookie su Food Smart" : "Cookies on Food Smart") + "</b><br>" + (IT
      ? "Usiamo cookie tecnici necessari e, solo con il tuo consenso, cookie statistici (Google Analytics) e pubblicitari (Google Ads, AdSense, banner affiliati Awin). Il sito funziona allo stesso modo anche se rifiuti. Puoi cambiare idea quando vuoi da «Preferenze cookie» in fondo alla pagina."
      : "We use necessary technical cookies and, only with your consent, statistics (Google Analytics) and advertising cookies (Google Ads, AdSense, Awin affiliate banners). The site works the same if you decline. You can change your mind at any time from «Cookie preferences» at the bottom of the page.") +
      (pv ? ' <a href="' + pv.getAttribute("href") + '">Cookie Policy</a>' : "") + "</p>" +
      '<div class="cats"' + (custom ? "" : " hidden") + ">" +
      cat("n", true, true, IT ? "Necessari" : "Necessary", IT ? "Funzionamento del sito e memoria delle tue scelte. Sempre attivi." : "Site operation and memory of your choices. Always on.") +
      cat("s", cur.s, false, IT ? "Statistiche" : "Statistics", IT ? "Google Analytics 4: visite alle pagine in forma aggregata." : "Google Analytics 4: page visits in aggregate form.") +
      cat("a", cur.a, false, IT ? "Pubblicità" : "Advertising", IT ? "Google Ads, AdSense e banner affiliati Awin: annunci e misura delle campagne." : "Google Ads, AdSense and Awin affiliate banners: ads and campaign measurement.") + "</div>" +
      '<div class="bt"><button type="button" data-v="none">' + (IT ? "Rifiuta tutto" : "Reject all") + '</button><button type="button" data-v="all">' + (IT ? "Accetta tutto" : "Accept all") + "</button>" +
      '<button type="button" data-v="' + (custom ? "save" : "custom") + '">' + (custom ? (IT ? "Salva le scelte" : "Save choices") : (IT ? "Personalizza" : "Customise")) + "</button></div>";
    d.addEventListener("click", function (e) {
      var v = e.target.getAttribute && e.target.getAttribute("data-v"); if (!v) return;
      if (v === "custom") return open(true);
      var s = v === "all" || (v === "save" && d.querySelector('[data-c="s"]').checked), a = v === "all" || (v === "save" && d.querySelector('[data-c="a"]').checked);
      d.remove(); apply(s, a, true);
    });
    document.body.appendChild(d); d.querySelector("button").focus();
  }

  // ---------------------------------------------------------------- Google CMP detection (several signals + time limit)
  function gInactive() { return !!document.querySelector('iframe[name="googlefcInactive"]'); }
  function takeOver(d) { // Google decides from now on: no Food Smart window, no Food Smart updates
    google = true; decided = true; var w = document.getElementById("fs-ck"); if (w && !saved()) w.remove();
    var p = d.purpose || {}, v = d.vendor || {}, pc = p.consents || {}, pl = p.legitimateInterests || {}, vc = v.consents || {}, vl = v.legitimateInterests || {};
    var awin = !!(pc[1] && vc[AWIN] && (pc[7] || pl[7]));
    if (d.eventStatus === "useractioncomplete") try { localStorage.removeItem(KEY); } catch (e) {}
    emit({ stats: null, ads: !!(pc[1] && pc[4]), awin: awin, by: "google" });
  }
  function fallback() { if (decided) return; decided = true; var s = saved(); if (s) emit({ stats: s.s, ads: s.a, awin: s.a, by: "fs" }); else { emit({ stats: false, ads: false, awin: false, by: "fs" }); open(false); } }
  function listen() {
    try { window.__tcfapi("addEventListener", 2, function (d, ok) {
      if (!ok || !d || gInactive() || d.gdprApplies !== true) return; // outside the GDPR area Google asks nothing: Food Smart asks
      if (d.cmpStatus && d.cmpStatus !== "loaded") return;
      if (d.eventStatus === "tcloaded" || d.eventStatus === "useractioncomplete") takeOver(d);
      else if (d.eventStatus === "cmpuishown" && !saved()) { google = true; decided = true; var w = document.getElementById("fs-ck"); if (w) w.remove(); }
    }); } catch (e) {}
  }
  var n = 0, iv = setInterval(function () { if (window.__tcfapi) { clearInterval(iv); listen(); } else if (++n > 100) clearInterval(iv); }, 100);
  setTimeout(function () { if (!google) fallback(); }, 3000); // no working Google window within 3 s -> Food Smart window

  window.FSC = { on: function (cb) { cbs.push(cb); if (st) try { cb(st); } catch (e) {} }, state: function () { return st; } };
  window.fsCookiePrefs = function () {
    if (google && !gInactive() && window.googlefc && window.googlefc.showRevocationMessage) window.googlefc.showRevocationMessage();
    else open(true);
  };
})();
