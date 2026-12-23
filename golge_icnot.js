// 🔒 Gölge iç notu (09.12, Çiçek / Günay yolu): sohbette YALNIZ ekibin gördüğü Gölge satırları — coin gitti / gitmedi (neden) / Bark çaldı / dekont istendi.
// WEB (web/golge_icnot.js) ve TABLET (assets/golge_icnot.js) AYNI dosyadır (test bire bir denetler).
// Müşteriye giden HİÇBİR yola karışmaz: satır ".m" / ".bub" balonu değildir, data-mid / data-id taşımaz → alıntı, kopyala, ilet, menü, gönderim kutusu bunu görmez.
// Bağlama (tek satır, dosya yüklenmezse / hata olursa sohbet aynen çalışır):
//   try { if (window.GolgeNot) GolgeNot.ekle(items, { conv: <sohbet no>, api: api, yenile: () => renderChat(false), aktif: () => <sohbet açık mı> }); } catch (e) {}
// items: [{ k, at (ms), html }] — satırlar bu listeye EKLENİR, zamanına göre sıralama ana kodda.
// Uç: golge_ic_notlar { conv } → { notlar: [{ id?, at, tur, metin }] } (tur: coin_gitti | coin_gitmedi | bark | dekont_iste | 20.12: bildirim | bildirim_belirsiz | coin_yol · 23.12: dekont + renk yesil | kirmizi | sari, dekont okuyucusunun sonucu; at = resim anı → resmin hemen altı). Yetki sunucuda;
// hata / yetki yoksa hiçbir şey çizilmez ve o sohbette bir daha sorulmaz (sayfa yenilenene dek).
// Yoklama: sohbet açık + sekme görünürken; müşterinin son mesajı ≤ 10 dk ise 20 sn'de bir, değilse 90 sn'de bir; yedekteyken (window.__yedek) yok.
(function () {
  if (typeof window === "undefined" || window.GolgeNot) return;
  var SIK_MS = 20000, SEYREK_MS = 90000, TAZE_MS = 600000, TIK_MS = 5000, S = {}, CTX = null, nGn = 0, TIK = null;
  var TUR = { coin_gitti: { i: "✅", a: "coin gönderildi" }, coin_gitmedi: { i: "⛔", a: "coin gönderilmedi" }, bark: { i: "📳", a: "alarm çaldı" }, dekont_iste: { i: "🧾", a: "dekont istendi" },
    bildirim: { i: "🏦", a: "banka bildirimi geldi", ic: 1 }, bildirim_belirsiz: { i: "❔", a: "banka bildirimi eşleşmedi", ic: 1 }, coin_yol: { i: "🪙", a: "coin gitti", ic: 1 }, dekont: { i: "🧾", a: "dekont okundu", ic: 1 } }; // 🏦 20.12 ödeme izi (0590): bildirim + coinin yolu; Gölge notu değil, ekip iç satırı
  var esc = function (x) { return String(x == null ? "" : x).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var hm = function (ms) { try { return new Date(ms).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }); } catch (e) { return ""; } };
  var depo = function () { try { return window.sessionStorage; } catch (e) { return null; } };
  var oku = function (conv) { try { var d = depo(), t = d && d.getItem("gn_" + conv); return t ? JSON.parse(t) : null; } catch (e) { return null; } };
  var yaz = function (conv, l) { try { var d = depo(); if (d) d.setItem("gn_" + conv, JSON.stringify(l)); } catch (e) {} };
  var tabletApi = function (action, body) { return new Promise(function (res) {
    var cb = "__gn" + (++nGn); window[cb] = function (raw) { try { delete window[cb]; } catch (e) { window[cb] = null; } var d; try { d = JSON.parse(raw); } catch (e) { d = { error: "Yanıt okunamadı" }; } res(d); };
    try { var o = { action: action }; for (var k in body) o[k] = body[k]; window.Muhasebe.post(JSON.stringify(o), cb); } catch (e) { res({ error: "Bağlantı yok" }); } }); };
  var api = function (a, b) { return CTX && CTX.api ? Promise.resolve(CTX.api(a, b)) : tabletApi(a, b); };

  var STIL = ".gnot{margin:6px auto;width:min(92%,520px);box-sizing:border-box;padding:6px 10px;border:1px dashed rgba(217,160,40,.75);border-left:4px solid rgba(217,160,40,.9);border-radius:8px;background:rgba(217,160,40,.10);color:inherit;font-size:12.5px;line-height:1.38;text-align:left;clear:both;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}" +
    ".gnot-h{font-size:11px;font-weight:600;opacity:.85;letter-spacing:.2px}.gnot-b{margin-top:2px;overflow-wrap:anywhere}.gnot-coin_gitmedi,.gnot-bark{border-color:rgba(217,83,79,.75)}.gnot-coin_gitti,.gnot-coin_yol{border-color:rgba(34,160,90,.75)}.gnot-bildirim{border-color:rgba(40,120,210,.75);background:rgba(40,120,210,.08)}.gnot-bildirim_belirsiz{border-color:rgba(140,140,140,.8);background:rgba(140,140,140,.08)}" +
    ".gnot-dekont{border-style:solid}.gnot-dekont .gnot-b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.gnot-dekont-yesil{border-color:rgba(34,160,90,.8);background:rgba(34,160,90,.13)}.gnot-dekont-kirmizi{border-color:rgba(217,83,79,.85);background:rgba(217,83,79,.13)}.gnot-dekont-sari{border-color:rgba(226,180,0,.9);background:rgba(240,200,30,.16)}"; // 🧾 23.12 dekont notu: yeşil uyumlu · kırmızı uymuyor / mükerrer · sarı eski, kontrol; tek satır
  var stil = function () { try { if (typeof document !== "undefined" && document.head && !document.getElementById("gnotStil")) { var s = document.createElement("style"); s.id = "gnotStil"; s.textContent = STIL; document.head.appendChild(s); } } catch (e) {} };

  var tarih = function (n) { var t = typeof n.at === "number" ? n.at : Date.parse(n.at); return isFinite(t) && t > 946684800000 ? t : 0; }; // geçersiz / 2000 öncesi zaman: not çizilmez (1970'e düşmesin)
  /** Tek not → HTML ("<div" ile başlar; ana kod data-k ekler). Balon sınıfı YOK. */
  var RENK = { yesil: 1, kirmizi: 1, sari: 1 };
  function html(n) {
    var t = TUR[n.tur] || { i: "🌘", a: "" }, at = tarih(n), dk = n.tur === "dekont", rk = dk && RENK[n.renk] ? " gnot-dekont-" + n.renk : "";
    return '<div class="gnot gnot-' + esc(n.tur || "") + rk + '" data-icnot="1" role="note" aria-label="Gölge iç notu, müşteri görmez"' + (dk ? ' title="' + esc(n.metin || t.a) + '"' : "") + ">" +
      '<div class="gnot-h">🔒 ' + (t.ic ? "İç not" : "Gölge notu") + ' · müşteri görmez' + (at ? " · " + hm(at) : "") + "</div>" +
      '<div class="gnot-b">' + t.i + " " + esc(n.metin || t.a) + "</div></div>";
  }
  var liste = function (d) { if (!d || d.error) return null; var l = d.notlar || (d.report && d.report.notlar); return Array.isArray(l) ? l : null; };

  function yokla(ctx, c, zorla) {
    var now = Date.now(), aralik = c.sonMesaj && now - c.sonMesaj < TAZE_MS ? SIK_MS : SEYREK_MS;
    if (c.kapali || c.busy || (!zorla && c.t && now - c.t < aralik)) return;
    if (typeof window !== "undefined" && window.__yedek) return;
    if (typeof document !== "undefined" && document.hidden && c.t) return;
    c.busy = true; c.t = now;
    api("golge_ic_notlar", { conv: ctx.conv }).then(function (d) {
      c.busy = false;
      if (d && (d.perm || d.status === 403 || d.error === "Bilinmeyen işlem" || d.error === "conv geçersiz")) { c.kapali = true; c.notlar = []; yaz(ctx.conv, []); if (ctx.yenile) ctx.yenile(); return; } // yetki yok ya da uç bu sunucuda yok (tablet dashboard): bir daha sorma, gösterme
      var l = liste(d); if (!l) return; // geçici hata: önceki görünüm kalır
      var ozet = JSON.stringify(l); if (ozet === c.ozet) return;
      c.ozet = ozet; c.notlar = l; yaz(ctx.conv, l); if (ctx.yenile) ctx.yenile();
    }, function () { c.busy = false; });
  }
  function tik() { try { var x = CTX; if (!x || !x.aktif || !x.aktif()) return; var c = S[x.conv]; if (c) yokla(x, c, false); } catch (e) {} }
  /** items'a bu sohbetin iç notlarını ekler (önbellekten hemen; sunucu arkada). Hata olursa items aynen döner. */
  function ekle(items, ctx) {
    try {
      if (!ctx || !ctx.conv || !Array.isArray(items)) return items;
      CTX = ctx; stil();
      if (ctx.aktif && !TIK && typeof setInterval === "function") TIK = setInterval(tik, TIK_MS);
      var c = S[ctx.conv];
      if (!c) { c = S[ctx.conv] = { notlar: [], ozet: "" }; var o = oku(ctx.conv); if (Array.isArray(o)) { c.notlar = o; c.ozet = JSON.stringify(o); } }
      var son = 0; items.forEach(function (i) { var t = Number(i && i.at) || 0; if (t > son && t <= Date.now() + 60000) son = t; }); c.sonMesaj = son;
      yokla(ctx, c, false);
      c.notlar.forEach(function (n, i) { if (n && typeof n === "object" && tarih(n)) items.push({ k: "gn" + (n.id != null ? n.id : tarih(n) + "_" + i), at: tarih(n) + 0.3, html: html(n) }); });
    } catch (e) {}
    return items;
  }
  /** Çıkış / oturum düşünce: bellek, yoklama ve oturum önbelleği (gn_<sohbet>) silinir */
  function temizle() { try { CTX = null; for (var k in S) delete S[k]; if (TIK) { clearInterval(TIK); TIK = null; } var d = depo(); if (d) { var sil = []; for (var i = 0; i < d.length; i++) { var n = d.key(i); if (n && n.indexOf("gn_") === 0) sil.push(n); } sil.forEach(function (n) { d.removeItem(n); }); } } catch (e) {} }
  window.GolgeNot = { ekle: ekle, html: html, temizle: temizle, _durum: S, _durdur: function () { if (TIK) { clearInterval(TIK); TIK = null; } }, _tik: tik };
})();
