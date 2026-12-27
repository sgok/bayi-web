// 🧾 WhatsApp "Dekontlar" grubu onay listesi (23.12, YALNIZ WEB; yalnız ajans sahibi). Kullanıcı: Günel'in yaptığı ödemelerin dekontları WA "Dekontlar" grubuna atılır,
// sistem okuyup ilgili ödemeye eşleştirir; ilk hafta TEK DOKUNUŞ onay (otomatik onay yok). Sözleşme: ~/.sugo-devir/golge/oto/dekont-not/grup_plan.md "Onay ucu sözleşmesi".
// Uçlar (dashboard): wa_grup_onay_liste { durum, limit } · wa_grup_onayla { id, ref, pin } · wa_grup_reddet { id, neden } · wa_grup_elle_bagla { id, conv, hedef, ref, pin }.
// Yer: sohbet listesinin üstündeki şerit alanı (#woStrip, 📎 dekont şeridinin altı) — yalnız bekleyen varken görünür; son görünüm localStorage'da (açılışta kaymasın).
// Uç bu sunucuda yoksa ("Bilinmeyen işlem") / yetki yoksa şerit hiç görünmez ve bir daha sorulmaz (sayfa yenilenene dek). Kart numarası tam görünmez: yalnız ···son4.
// Mükerrer dokunuş: satır başına kilit (WO.busy) + satır başına SABİT ref (yanıt alınamazsa yeniden deneme aynı ref'le gider → sunucu aynı sonucu döner, ikinci kez yazmaz).
(function () {
  if (typeof window === "undefined" || window.WaOnay) return;
  var YOKLA_MS = 60000, BEKLEYEN = { oneri: 1, belirsiz: 1, bizim_degil: 1, okunamadi: 1, elle: 1, okunuyor: 1 };
  var WO = { l: [], kapali: false, at: 0, yukleniyor: false, busy: {}, ref: {}, sonuc: {}, red: {}, elle: {}, secim: {}, acik: false };
  var g = function (n) { return typeof window[n] === "function" ? window[n] : null; };
  var esc = function (x) { return String(x == null ? "" : x).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var tut = function (x) { var n = Number(x); return isFinite(n) ? String(Math.round(n * 100) / 100).replace(".", ",") + " ₼" : "? ₼"; };
  var s4 = function (x) { var d = String(x == null ? "" : x).replace(/\D/g, ""); return d.length >= 4 ? d.slice(-4) : ""; };
  var saat = function (t) { try { var d = new Date(t); if (!isFinite(d)) return ""; return new Intl.DateTimeFormat("tr-TR", { timeZone: "Asia/Baku", hour: "2-digit", minute: "2-digit" }).format(d); } catch (e) { return ""; } };
  var uuid = function () { try { if (crypto.randomUUID) return crypto.randomUUID(); } catch (e) {} var b = []; try { b = [].slice.call(crypto.getRandomValues(new Uint8Array(16))); } catch (e) { for (var i = 0; i < 16; i++) b.push(Math.floor(Math.random() * 256)); }
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128; var h = b.map(function (x) { return (x < 16 ? "0" : "") + x.toString(16); }).join(""); return h.slice(0, 8) + "-" + h.slice(8, 12) + "-" + h.slice(12, 16) + "-" + h.slice(16, 20) + "-" + h.slice(20); };
  var yetkili = function () { try { return typeof isSahip === "function" && isSahip(); } catch (e) { return false; } };
  var api0 = function (a, b) { try { return Promise.resolve(window.api ? window.api(a, b) : api(a, b)); } catch (e) { return Promise.resolve({ error: "Bağlantı yok" }); } };
  var toast0 = function (m, h) { try { toast(m, h); } catch (e) {} };
  var resimGitmedi = function (x) { return x.durum === "onaylandi" && x.iletim === "atlandi" && /resim_gitmedi/.test(String(x.neden || "")); };
  var bekleyen = function () { return WO.l.filter(function (x) { return x && (BEKLEYEN[x.durum] || resimGitmedi(x)); }); }; /* şerit sayısı: iş bekleyenler + gitmeyen dekont resmi (öteki onaylılar yalnız bilgi) */
  var gorunur = function (x) { return x && (BEKLEYEN[x.durum] || x.durum === "onaylandi"); };
  /* sunucunun neden kodları (wa_grup.ts / wa_grup_eslestir.ts) → kısa Türkçe; bilinmeyen kod olduğu gibi */
  var NK = { zaman_yok: "dekont saati kesin değil — elle bağlayın", cok_aday: "birden çok müşteri uyuyor", tutar_tutmadi: "açık alış tutarı dekontla tutmuyor", kart_mesaji_yok: "bu kartı yazan müşteri bulunamadı",
    supheli: "dekont şüpheli görünüyor", para_birimi: "para birimi manat değil", tutar_emin_degil: "tutar kesin okunamadı", alici_emin_degil: "alıcı kart kesin okunamadı", gonderen_yok: "gönderen kart okunamadı",
    gonderen_bizim_degil: "gönderen kart bizim kartlardan değil", bizim_kart_degil: "gönderen kart bizim kartlardan değil", durum: "dekontta ödeme başarılı görünmüyor", okuma_yok: "dekont okunamadı",
    hedef_gecersiz: "ödeme seçimi geçersiz", hesaplas_hata: "muhasebe şu an yanıt vermedi — yeniden deneyin", zaten_onaylandi: "bu dekont zaten onaylanmış", reddedildi: "bu dekont reddedilmiş",
    zaten_gitmis: "dekont sohbete zaten gitmişti, yeniden gönderilmedi", resim_gitmedi: "dekont resmi 30 dk'da gitmedi, onay metni de gönderilmedi — sohbeti kontrol edin", elle_bagla: "elle bağlandı" };
  var gonAd = function (g) { var t = String(g == null ? "" : g).trim(); return t === "ben" ? "Biz" : t; }; /* wa_gonderen "ben" = bağlı WA hesabının kendisi */
  var nedenTr = function (n) { var t = String(n == null ? "" : n).trim(); if (!t) return ""; return t.split(/;\s*/).map(function (p) { var m = /^muhasebe:\s*(.*)$/.exec(p); return m ? "muhasebe: " + (NK[m[1]] || m[1]) : NK[p] || p; }).join(" · "); };
  var DURUM = { oneri: "eşleşti · onay bekliyor", belirsiz: "eşleşme belirsiz", bizim_degil: "gönderen kart bizim değil", okunamadi: "dekont okunamadı", elle: "elle bağlanmalı", okunuyor: "okunuyor…", onaylandi: "onaylandı", reddedildi: "reddedildi" };
  var NEDEN = [["bizim_degil", "Bizim ödeme değil"], ["yanlis", "Yanlış eşleşme"], ["mukerrer", "Aynı dekont (mükerrer)"], ["diger", "Başka neden"]];

  // ---------------------------------------------------------------- şerit
  function serit() {
    var el = document.getElementById("woStrip"); if (!el) return;
    var n = yetkili() && !WO.kapali ? bekleyen().length : 0, onr = bekleyen().filter(function (x) { return x.durum === "oneri"; }).length;
    var h = n ? '<button type="button" class="wobar" data-wo="ac" aria-label="Bekleyen dekont onaylarını aç">🧾 <b>Bekleyen dekont onayları (' + n + ")</b>" + (onr && onr < n ? ' <span class="s">· ' + onr + " hazır</span>" : "") + " ›</button>" : "";
    if (el.innerHTML !== h) el.innerHTML = h; try { localStorage.setItem("bw_wostrip", h); } catch (e) {}
  }
  function liste(d) { if (!d || d.error) return null; var l = d.satirlar || (d.report && d.report.satirlar); return Array.isArray(l) ? l : null; }
  function yukle(zorla) {
    if (!yetkili() || WO.kapali) { WO.l = []; serit(); return Promise.resolve(); }
    if (WO.yukleniyor || (!zorla && Date.now() - WO.at < YOKLA_MS - 1000)) return Promise.resolve();
    if (window.__yedek) return Promise.resolve();
    WO.yukleniyor = true; WO.at = Date.now();
    return api0("wa_grup_onay_liste", { durum: "bekleyen", limit: 50 }).then(function (d) {
      WO.yukleniyor = false;
      if (d && (d.perm || d.status === 403 || d.error === "Bilinmeyen işlem")) { WO.kapali = true; WO.l = []; serit(); if (WO.acik) ciz(); return; } // uç yok / yetki yok: bir daha sorma
      WO.kapaliAyar = !!(d && /onayı kapalı/.test(String(d.error || ""))); if (WO.kapaliAyar) { WO.l = []; serit(); if (WO.acik) ciz(); return; } // anahtar kapalı: sormayı sürdür, şerit boş
      var l = liste(d); if (!l) { if (WO.acik) ciz(); return; } // geçici hata: önceki görünüm kalır
      var eski = {}; WO.l.forEach(function (x) { eski[x.id] = x; });
      // sonuç satırı yazılmış (onaylanan / reddedilen) satır açık pencerede kalsın: kullanıcı sonucu görsün; liste yeniden açılınca düşer
      // pencere açıkken satırlar YERİNDE kalır (dokunulacak düğme kaymasın): eski sıra korunur, güncel veri yazılır, yeniler sona eklenir
      var yeni = l.slice(); if (WO.acik) { var gel = {}; l.forEach(function (x) { gel[String(x.id)] = x; }); yeni = WO.l.filter(function (x) { var k = String(x.id); return gel[k] || WO.sonuc[k]; }).map(function (x) { return gel[String(x.id)] || x; });
        l.forEach(function (x) { if (!eski[x.id]) yeni.push(x); }); }
      WO.l = yeni; serit(); if (WO.acik) ciz();
    }, function () { WO.yukleniyor = false; });
  }

  // ---------------------------------------------------------------- pencere
  function hedefMetni(h) {
    if (!h) return "";
    if (Array.isArray(h.alis) && h.alis.length) return h.alis.map(function (a) { return "💎 elmas alışı #" + esc(a.batch) + " · " + tut(a.tutar); }).join("<br>");
    if (h.borc != null) return "🧾 borç #" + esc(typeof h.borc === "object" ? (h.borc.ref || h.borc.id || "") : h.borc) + (typeof h.borc === "object" && h.borc.tutar != null ? " · " + tut(h.borc.tutar) : "");
    return "";
  }
  /** musteri_son4 = müşteri KİMLİĞİNİN son 4'ü ("..6779"); müşterinin kartı = okuma.alici_son4 (aday başına değil, dekonttan); öneride ad yok */
  function adayMetni(o, x) { if (!o) return ""; var k = String(o.musteri_son4 || "").replace(/\D/g, "") || String(o.conv || "").replace(/\D/g, "").slice(-4), ak = s4(((x && x.okuma) || {}).alici_son4);
    return (o.ad ? esc(o.ad) + " " : "") + (k ? "..<b>" + esc(k.slice(-4)) + "</b>" : "müşteri ?") + (ak ? " · kartı ···" + esc(ak) : ""); }
  function baslik(x) {
    var o = x.okuma || {}, kim = gonAd(x.wa_gonderen).split(/\s+/)[0] || "", gk = s4(o.gonderen_son4), ak = s4(o.alici_son4), on = x.oneri, c = on && on.conv ? String(on.conv).replace(/^b/, "").slice(-4) : "";
    var sol = esc([kim, o.banka].filter(Boolean).join(" ")) + (gk ? " ···" + esc(gk) : "");
    if (o.tutar == null && !gk && !ak && !c) return (sol || "Gönderen ?") + " · dekont" + (x.wa_at ? " · " + esc(saat(x.wa_at)) : ""); // okunuyor / okunamadı: "→ ? · ? ₼" yazılmaz
    return (sol || "Gönderen ?") + " → " + (c ? "..<b>" + esc(c) + "</b>" : ak ? "···" + esc(ak) : "?") + " · <b>" + tut(o.tutar) + "</b>" + (x.wa_at ? " · " + esc(saat(x.wa_at)) : "");
  }
  /** 74: an_kesin false → dekont saati ayardaki dilimle tahmin (satır hep belirsiz "zaman_yok", yalnız elle bağlanır) */
  function anNotu(x) { var o = x.okuma || {}; if (!o.an) return ""; var h = saat(o.an); return h ? (o.an_kesin ? " · dekont " + esc(h) : ' · <span class="wotahmin">dekont saati ~' + esc(h) + ", kontrol edin</span>") : ""; }
  function sonucMetni(r) {
    if (!r) return "";
    if (r.hata) return '<div class="wosonuc kirmizi" role="alert">❌ ' + esc(r.hata) + "</div>";
    if (r.red) return '<div class="wosonuc">✖ Reddedildi' + (r.neden ? " · " + esc(r.neden) : "") + " · hiçbir şey yazılmadı, müşteriye gitmedi</div>";
    var m = r.muhasebe || {}, il = r.iletim;
    if (m.ok === false || (m.neden && !m.ok)) return '<div class="wosonuc sari" role="alert">⚠️ Hesaplaşma yazılmadı: ' + esc(nedenTr(m.neden) || "muhasebe reddetti") + " · müşteriye hiçbir şey gitmedi · müşterinin sohbetinden 🤝 Hesaplaş ile kontrol edin</div>";
    return '<div class="wosonuc yesil">✅ Hesaplaşma yazıldı · ' + (il === "gitti" ? "dekont müşteriye gitti" : il === "bekliyor" ? "dekont müşteriye gönderiliyor" : il === "atlandi" ? "dekont sohbete zaten gitmişti, yeniden gönderilmedi" : "iletim durumu bilinmiyor") + (r.tekrar ? " · (aynı onay ikinci kez geldi, ilk sonuç)" : "") + "</div>";
  }
  function satir(x) {
    var id = String(x.id), on = x.oneri, b = !!WO.busy[id], r = WO.sonuc[id], dis = b ? " disabled" : "", u = x.resim_url ? String(x.resim_url) : "";
    var img = u ? '<button type="button" class="woimg" data-wo="buyut" data-u="' + esc(u) + '" aria-label="Dekontu büyüt"><img src="' + esc(u) + '" alt="dekont" loading="lazy"></button>' : '<div class="woimg yok">🧾</div>';
    var ic = '<div class="wob1">' + baslik(x) + '</div><div class="s wodurum">' + esc(DURUM[x.durum] || x.durum || "") + (x.wa_gonderen ? " · " + esc(gonAd(x.wa_gonderen)) : "") + anNotu(x) + (x.okuma && x.okuma.islem_no ? " · qəbz " + esc(x.okuma.islem_no) : "") + "</div>";
    if (on) ic += '<div class="wohedef"><div>' + adayMetni(on, x) + "</div><div>" + hedefMetni(on.hedef) + "</div>" + (Array.isArray(on.kanit) && on.kanit.length ? '<div class="s">' + on.kanit.slice(0, 4).map(esc).join(" · ") + "</div>" : "") + "</div>";
    if (x.durum === "onaylandi") { var bilgi = resimGitmedi(x) ? '<div class="wosonuc kirmizi" role="alert">⚠️ ' + esc(nedenTr("resim_gitmedi")) + "</div>" : x.iletim === "bekliyor" ? '<div class="wosonuc">📤 Hesaplaşma yazıldı · dekont müşteriye gönderiliyor</div>' : x.iletim === "atlandi" ? '<div class="wosonuc">ℹ️ Hesaplaşma yazıldı · ' + esc(nedenTr(/zaten_gitmis/.test(String(x.neden || "")) ? "zaten_gitmis" : x.neden) || "iletim atlandı") + "</div>" : '<div class="wosonuc yesil">✅ Onaylandı</div>';
      return '<div class="worow bilgi" data-wo-id="' + esc(id) + '">' + img + '<div class="woic">' + ic + (r ? sonucMetni(r) : bilgi) + "</div></div>"; } /* onaylanmış satır: düğmesiz bilgi */
    if (x.neden && !on) ic += '<div class="s woneden">' + esc(nedenTr(x.neden)) + "</div>";
    var dg = "";
    if (r) dg = sonucMetni(r) + (r.hata ? "" : "");
    if (!r || r.hata) {
      if (x.durum === "okunuyor") dg += '<div class="s">⏳ Dekont okunuyor — birazdan yenilenir</div>';
      else if (WO.red[id]) dg += '<div class="s" style="margin:6px 0 4px">Neden reddediyorsunuz? (hiçbir şey yazılmaz, müşteriye gitmez)</div><div class="wodug wored">' + NEDEN.map(function (n) { return '<button type="button" data-wo="red-git" data-id="' + esc(id) + '" data-n="' + esc(n[0]) + '"' + dis + ">" + esc(n[1]) + "</button>"; }).join("") + '<button type="button" data-wo="red-vaz" data-id="' + esc(id) + '"' + dis + ">Vazgeç</button></div>";
      else if (WO.elle[id]) dg += elleHtml(x, dis);
      else dg += '<div class="wodug">' + (x.durum === "oneri" && on ? '<button type="button" class="go" data-wo="onay" data-id="' + esc(id) + '"' + dis + ">" + (b ? "⏳ Kaydediliyor…" : "✅ Onayla · " + tut((x.okuma || {}).tutar)) + "</button>" : x.durum === "bizim_degil" ? "" : '<button type="button" class="go" data-wo="elle" data-id="' + esc(id) + '"' + dis + ">🔗 Elle bağla</button>") /* bizim kart değil: eşleşecek ödememiz yok, yalnız ret */
        + '<button type="button" data-wo="red" data-id="' + esc(id) + '"' + dis + ">✖ Reddet</button></div>" + (x.durum === "oneri" && on ? '<button type="button" class="wolink" data-wo="elle" data-id="' + esc(id) + '"' + dis + ">Eşleşme yanlış mı? Elle bağla</button>" : "");
    }
    return '<div class="worow" data-wo-id="' + esc(id) + '">' + img + '<div class="woic">' + ic + dg + "</div></div>";
  }
  function adaylar(x) { var l = []; if (x.oneri) l.push(x.oneri); (Array.isArray(x.adaylar) ? x.adaylar : []).forEach(function (a) { if (a && a.conv && !l.some(function (y) { return String(y.conv) === String(a.conv) && JSON.stringify(y.hedef) === JSON.stringify(a.hedef); })) l.push(a); }); return l.slice(0, 7); } /* 27.12: sunucu aday sınırı 3 → 6 (+ öneri) */
  /* 27.12 çoklu seçim: aynı sohbetin (conv) birden çok açık alışı tek dekontla ödenmiş olabilir (3 × 16 = 48). Seçim = aday indeks dizisi; başka conv'a dokunmak seçimi o adaya çevirir (karışmaz);
     borç hedefi tek başına seçilir. 2+ seçimde toplam dekont tutarına kuruşu kuruşuna eşit olmadan bağlanmaz; tek seçim eskisi gibi. */
  function secL(id) { var s = WO.secim[id]; return Array.isArray(s) ? s : []; }
  function alisli(a) { return !!(a && a.hedef && Array.isArray(a.hedef.alis) && a.hedef.alis.length); }
  function secimHedef(L, sec) {
    var S = sec.map(function (i) { return L[i]; }).filter(Boolean); if (!S.length) return null;
    if (S.length === 1) return { conv: S[0].conv, hedef: S[0].hedef };
    var gor = {}, alis = []; S.forEach(function (a) { a.hedef.alis.forEach(function (b) { var k = String(b.batch); if (!gor[k]) { gor[k] = 1; alis.push({ batch: b.batch, tutar: b.tutar }); } }); });
    var u = S.map(function (a) { return a.hedef.alis_uid == null ? "" : String(a.hedef.alis_uid); }), h = { alis: alis };
    if (u[0] && u.every(function (v) { return v === u[0]; })) h.alis_uid = S[0].hedef.alis_uid;
    return { conv: S[0].conv, hedef: h };
  }
  function hedefTutar(h) { if (!h) return null; if (Array.isArray(h.alis) && h.alis.length) return h.alis.reduce(function (t, b) { return t + Math.round(Number(b.tutar) * 100); }, 0) / 100; if (h.borc && typeof h.borc === "object" && h.borc.tutar != null) return Number(h.borc.tutar); return null; }
  function secimDurum(x) {
    var L = adaylar(x), sec = secL(String(x.id)), H = secimHedef(L, sec), X = H ? hedefTutar(H.hedef) : null, Y = x.okuma && x.okuma.tutar != null && isFinite(Number(x.okuma.tutar)) ? Number(x.okuma.tutar) : null;
    var esit = X != null && Y != null && Math.round(X * 100) === Math.round(Y * 100);
    return { L: L, sec: sec, H: H, X: X, Y: Y, esit: esit, hazir: sec.length === 1 || (sec.length > 1 && esit) };
  }
  function secimDegis(id, i) {
    var L = adaylar(bul(id) || {}), sec = secL(id).slice(), A = L[i]; if (!A) return;
    var k = sec.indexOf(i); if (k >= 0) { sec.splice(k, 1); WO.secim[id] = sec; return; }
    var B = sec.length ? L[sec[0]] : null;
    WO.secim[id] = B && String(B.conv) === String(A.conv) && alisli(A) && alisli(B) ? sec.concat([i]).sort(function (a, b) { return a - b; }) : [i];
  }
  function elleHtml(x, dis) {
    var id = String(x.id), D = secimDurum(x), L = D.L, sec = D.sec, n = sec.length, busy = !!WO.busy[id];
    if (!L.length) return '<div class="s woneden">Bu dekont için aday ödeme bulunamadı. Müşterinin sohbetini açıp 🤝 Hesaplaş ile elle kaydedin, sonra bu dekontu reddedin (neden: Başka neden).</div><div class="wodug"><button type="button" data-wo="elle-vaz" data-id="' + esc(id) + '"' + dis + ">Geri</button></div>";
    var cok = L.length > 1 && L.some(function (a, i) { return L.some(function (b, j) { return j !== i && String(a.conv) === String(b.conv) && alisli(a) && alisli(b); }); });
    var top = '<div class="s wotop' + (n > 1 && !D.esit ? " tutmaz" : "") + '">' + (!n ? "Seçilen — / dekont <b>" + (D.Y == null ? "?" : tut(D.Y)) + "</b>" : 'Seçilen <b>' + (D.X == null ? "?" : tut(D.X)) + "</b> / dekont <b>" + (D.Y == null ? "?" : tut(D.Y)) + "</b>" + (n > 1 ? (D.esit ? " · " + n + " ödeme ✓" : " ✗") : "")) + "</div>"; /* satır seçimsizken de yer tutar: ilk dokunuşta liste kaymasın */
    return '<div class="s" style="margin:6px 0 4px">Hangi müşterinin hangi ödemesi? (PIN ister)' + (cok ? " · aynı müşterinin birden çok ödemesi seçilebilir" : "") + '</div><div class="woaday" role="group" aria-label="Aday ödeme">' + L.map(function (a, i) { var o = sec.indexOf(i) >= 0; return '<button type="button" role="checkbox" aria-checked="' + o + '" class="' + (o ? "on" : "") + '" data-wo="elle-sec" data-id="' + esc(id) + '" data-i="' + i + '"' + dis + ">" + adayMetni(a, x) + "<br>" + hedefMetni(a.hedef) + "</button>"; }).join("") + "</div>" + top
      + '<div class="wodug"><button type="button" class="go" data-wo="elle-git" data-id="' + esc(id) + '"' + (!D.hazir || busy ? " disabled" : "") + ">" + (busy ? "⏳ Kaydediliyor…" : !n ? "Ödeme seçin" : !D.hazir ? "Toplam tutmuyor" : "✅ Bağla ve onayla") + '</button><button type="button" data-wo="elle-vaz" data-id="' + esc(id) + '"' + dis + ">Vazgeç</button></div>";
  }
  function ciz() {
    var w = document.getElementById("woBody"); if (!w) { WO.acik = false; return; }
    var L = WO.l.filter(function (x) { return gorunur(x) || (x && WO.sonuc[String(x.id)]); });
    var h = WO.kapaliAyar ? '<div class="s" style="padding:14px 0">WhatsApp dekont onayı şu an kapalı.</div>' : WO.kapali ? '<div class="s" style="padding:14px 0">Dekont onayı bu sunucuda henüz açık değil.</div>' : !L.length ? '<div class="s" style="padding:14px 0">' + (WO.yukleniyor ? "⏳ Okunuyor…" : "Bekleyen dekont yok ✅") + "</div>" : L.map(satir).join("");
    if (w.innerHTML !== h) w.innerHTML = h;
  }
  function ac() {
    if (!yetkili()) return; var om = g("openModal"); if (!om) return;
    om('<h3 style="margin:0 0 2px">🧾 Bekleyen dekont onayları</h3><div class="s" style="margin:0 0 8px">WhatsApp "Dekontlar" grubundan · ilk hafta her dekont tek dokunuşla onaylanır</div><div id="woBody"></div><button type="button" data-wo="kapat" style="width:100%;min-height:44px;margin-top:10px">Kapat</button>');
    WO.acik = true; WO.red = {}; WO.elle = {}; WO.secim = {}; ciz(); yukle(true);
  }
  function kapat() { WO.acik = false; WO.sonuc = {}; var cm = g("closeModal"); if (cm) cm(); yukle(true); }

  // ---------------------------------------------------------------- eylemler
  function pinAl(baslikM) { var p = g("pinGecerli"); try { if (p && p()) return Promise.resolve(pinCache.pin); } catch (e) {} var a = g("askPin"); return a ? Promise.resolve(a(baslikM)) : Promise.resolve(null); }
  function bul(id) { return WO.l.find(function (x) { return String(x.id) === String(id); }); }
  function yaz(id, eylem, govde) {
    if (WO.busy[id]) return Promise.resolve(); var x = bul(id); if (!x) return Promise.resolve();
    if (!WO.ref[id]) WO.ref[id] = uuid();
    WO.busy[id] = true; ciz();
    return pinAl(eylem === "wa_grup_onayla" ? "Dekont onayı için işlem PIN'iniz" : "Elle bağlama için işlem PIN'iniz").then(function (pin) {
      if (!pin) { WO.busy[id] = false; ciz(); return; }
      var b = { id: x.id, ref: WO.ref[id], pin: pin }; for (var k in govde) b[k] = govde[k];
      var ag = false;
      return api0(eylem, b).then(function (d) { return d; }, function (e) { ag = true; return { error: "Bağlantı hatası: " + ((e && e.message) || e) }; }).then(function (d) {
        WO.busy[id] = false; d = d || { error: "Yanıt okunamadı" }; var r = d.report && typeof d.report === "object" && (d.report.muhasebe || d.report.iletim) ? d.report : d;
        if (d.pin === "wrong") { try { pinCache = null; } catch (e) {} }
        var rp = d.report && typeof d.report === "object" ? d.report : null;
        if (d.error && rp && rp.muhasebe && rp.muhasebe.ok === false) { // muhasebe reddi: sunucu durumu "elle" yazdı, müşteriye hiçbir şey gitmedi → sarı satır, yeni ref
          delete WO.ref[id]; WO.sonuc[id] = { muhasebe: rp.muhasebe, durum: rp.durum }; WO.elle[id] = false; ciz(); serit(); toast0("⚠️ Hesaplaşma yazılmadı: " + nedenTr(rp.muhasebe.neden), true); WO.at = 0; yukle(true); return; }
        if (d.error) {
          // sunucu KESİN hata dediyse yeni ref; yanıt alınamadıysa ya da muhasebe yanıt vermediyse (hesaplas_hata: karar yazılmaz) aynı ref kalır — yeniden deneme ikinci kez yazmaz
          if (!ag && !d._http && !/^(Bağlantı|Yanıt okunamadı)/.test(String(d.error)) && !(rp && rp.neden === "hesaplas_hata")) delete WO.ref[id];
          var hm = rp && rp.neden ? (/^Onaylanamadı/.test(d.error) ? "Onaylanamadı: " : /^Bağlanamadı/.test(d.error) ? "Bağlanamadı: " : "") + nedenTr(rp.neden) : String(d.error).replace(/^(Onaylanamadı|Bağlanamadı): ([a-z_]+)$/, function (_, a, k) { return a + ": " + nedenTr(k); });
          WO.sonuc[id] = { hata: hm }; ciz(); toast0("❌ " + hm, true); return;
        }
        WO.sonuc[id] = { muhasebe: r.muhasebe || d.muhasebe || {}, iletim: r.iletim || d.iletim, durum: r.durum || d.durum, tekrar: !!r.tekrar };
        WO.elle[id] = false; delete WO.ref[id]; ciz(); serit();
        var m = WO.sonuc[id].muhasebe; toast0(m && m.ok === false ? "⚠️ Hesaplaşma yazılmadı: " + (m.neden || "") : "✅ Hesaplaşma yazıldı", m && m.ok === false);
        WO.at = 0; yukle(true);
      });
    });
  }
  function reddet(id, n) {
    if (WO.busy[id]) return; var x = bul(id); if (!x) return; var ad = (NEDEN.find(function (y) { return y[0] === n; }) || [n, n])[1];
    WO.busy[id] = true; ciz();
    api0("wa_grup_reddet", { id: x.id, neden: n }).then(function (d) { return d; }, function () { return { error: "Bağlantı yok" }; }).then(function (d) {
      WO.busy[id] = false; d = d || { error: "Yanıt okunamadı" };
      if (d.error) { WO.sonuc[id] = { hata: d.error }; toast0("❌ " + d.error, true); } else { WO.sonuc[id] = { red: true, neden: ad }; WO.red[id] = false; toast0("✖ Dekont reddedildi"); }
      ciz(); serit(); WO.at = 0; yukle(true);
    });
  }
  document.addEventListener("click", function (e) {
    var t = e.target && e.target.closest && e.target.closest("[data-wo]"); if (!t) return;
    var a = t.getAttribute("data-wo"), id = t.getAttribute("data-id");
    if (a === "ac") { ac(); return; }
    if (!t.closest("#modalBox")) return;
    if (a === "kapat") { kapat(); return; }
    if (a === "buyut") { var lb = g("lbOpen"); if (lb) lb(t.getAttribute("data-u")); return; }
    if (!id || WO.busy[id]) return;
    if (a === "onay") { yaz(id, "wa_grup_onayla", {}); return; }
    if (a === "red") { WO.red[id] = true; WO.elle[id] = false; delete WO.sonuc[id]; ciz(); return; }
    if (a === "red-vaz") { WO.red[id] = false; ciz(); return; }
    if (a === "red-git") { reddet(id, t.getAttribute("data-n")); return; }
    if (a === "elle") { WO.elle[id] = true; WO.red[id] = false; delete WO.sonuc[id]; WO.secim[id] = adaylar(bul(id) || {}).length === 1 ? [0] : []; ciz(); return; }
    if (a === "elle-vaz") { WO.elle[id] = false; ciz(); return; }
    if (a === "elle-sec") { secimDegis(id, Number(t.getAttribute("data-i"))); ciz(); return; }
    if (a === "elle-git") { var x = bul(id), D = x ? secimDurum(x) : null; if (!D || !D.hazir || !D.H) return; yaz(id, "wa_grup_elle_bagla", { conv: D.H.conv, hedef: D.H.hedef }); return; }
  });
  document.addEventListener("visibilitychange", function () { try { if (!document.hidden && tok && yetkili()) yukle(false); } catch (e) {} });
  setInterval(function () { try { if (!document.hidden && tok && yetkili()) yukle(false); } catch (e) {} }, YOKLA_MS);
  var STIL = ".wobar{display:block;width:100%;height:40px;margin:0;padding:0 12px;border:0;border-bottom:1px solid var(--line);border-radius:0;background:#123326;color:#c9f5dc;font-size:14.5px;line-height:39px;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.wobar .s{color:#9bd8b5;font-size:12.5px}"
    + ".worow{display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-top:1px solid var(--line);min-width:0}.woimg{flex:none;width:64px;height:84px;padding:0;border:1px solid var(--line);border-radius:8px;overflow:hidden;background:#111;min-height:0}.woimg img{width:100%;height:100%;object-fit:cover;display:block}.woimg.yok{display:flex;align-items:center;justify-content:center;font-size:26px}"
    + ".woic{flex:1 1 auto;min-width:0;font-size:14px;line-height:19px}.wob1{overflow-wrap:anywhere}.wodurum{margin-top:2px}.wohedef{margin-top:6px;padding:6px 8px;border-radius:8px;background:rgba(255,255,255,.05);overflow-wrap:anywhere}.woneden{margin-top:6px;color:#facc15}"
    + ".wodug{display:flex;gap:8px;margin-top:8px;min-width:0;flex-wrap:wrap}.wodug button{flex:1 1 0;min-width:0;min-height:44px;padding:0 8px;font-size:14px;white-space:normal;line-height:17px}.wored button{flex:1 1 40%}"
    + ".wolink{display:block;margin-top:6px;padding:4px 0;min-height:32px;border:0;background:none;color:var(--muted);font-size:12.5px;text-decoration:underline;text-align:left}"
    + ".woaday{display:flex;flex-direction:column;gap:6px}.woaday button{min-height:44px;padding:6px 10px;text-align:left;font-size:13.5px;line-height:18px;white-space:normal}.woaday button.on{outline:2px solid #22c55e}.wotop{margin-top:6px}.wotop.tutmaz{color:#facc15}"
    + ".wosonuc{margin-top:8px;padding:6px 8px;border-radius:8px;font-size:13.5px;line-height:18px;background:rgba(255,255,255,.06)}.wosonuc.yesil{background:rgba(34,160,90,.18)}.wosonuc.kirmizi{background:rgba(217,83,79,.2)}.wosonuc.sari{background:rgba(226,180,0,.18)}.wotahmin{color:#facc15}";
  try { var s = document.createElement("style"); s.id = "woStil"; s.textContent = STIL; document.head.appendChild(s); } catch (e) {}
  /** çıkış / oturum düşünce: bellek + şerit önbelleği (bw_wostrip) silinir */
  function temizle() { WO.l = []; WO.kapali = false; WO.at = 0; WO.busy = {}; WO.ref = {}; WO.sonuc = {}; WO.acik = false; try { localStorage.removeItem("bw_wostrip"); } catch (e) {} var el = document.getElementById("woStrip"); if (el) el.innerHTML = ""; }
  window.WaOnay = { yukle: yukle, ac: ac, serit: serit, temizle: temizle, _durum: WO };
})();
