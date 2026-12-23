// 💳 Kart tarama ekranı (23.12). Kullanıcı (aynen): "Bir de bizde çıkan kart çipi var ya ona uzun basınca sadece rakamların çıktığı etrafında başka hiç bir şey olmayan
//   bir şey çıksın arka plan siyah yazı beyaz şeklinde. Bankaların kamera scan özelliği ile kullanmak için lazım".
// WEB (web/kart_tarama.js) ve TABLET (assets/kart_tarama.js) AYNI dosyadır (tests/kart_tarama_test.ts bire bir denetler).
// Kart çipine (.kcip[data-kc]) ~500 ms basılı tutunca tam ekran katman: düz siyah zemin, ortada YALNIZ numara (beyaz, 4'lü gruplar, tek satır, ekrana sığan en büyük punto, dikeyde de düz;
//   eşaralıklı rakam). Banka adı / çip / logo / düğme / gölge yok. Dokununca, Esc ya da geri ile kapanır. Kısa dokunuş (📋 kopyala) aynen çalışır.
// Numara YALNIZ ekranda: günlük, uç çağrısı, pano, depo yok. Dosya yüklenmezse / hata olursa çip bugünkü gibi çalışır.
// Geri: web'de açılınca bir geçmiş kaydı eklenir, panelin popstate işleyicisi önce KartTarama.geri()'yi sorar; tablette Muhasebe.kartDurum + window.kartGeri köprüsü.
(function () {
  if (typeof window === "undefined" || window.KartTarama) return;
  var BASILI_MS = 500, KAYMA_PX = 10, YUTMA_MS = 700;
  var kat = null, yazi = null, bas = null, yut = 0, tablet = false, eskiGeri = null, geriBekle = false;
  var grup = function (no) { return String(no || "").replace(/\D/g, "").replace(/(\d{4})(?=\d)/g, "$1 "); };
  var STIL = ".kcip{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}" +
    "#ktKat{position:fixed;inset:0;z-index:2147483000;background:#000;display:flex;align-items:center;justify-content:center;margin:0;padding:0;border:0;cursor:pointer;" +
    "-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;touch-action:none;overscroll-behavior:contain}" +
    "#ktKat span{color:#fff;font-family:\"OCR B\",\"OCR-B\",Menlo,\"SF Mono\",\"DejaVu Sans Mono\",Consolas,\"Roboto Mono\",ui-monospace,monospace;font-weight:600;" +
    "font-variant-numeric:tabular-nums lining-nums;letter-spacing:.02em;word-spacing:.12em;white-space:pre;line-height:1;flex:none;text-shadow:none;-webkit-font-smoothing:antialiased}";
  var stil = function () { if (!document.getElementById("ktStil")) { var s = document.createElement("style"); s.id = "ktStil"; s.textContent = STIL; document.head.appendChild(s); } };

  /** Yazıyı ekrana sığan en büyük boya getirir: genişliğin %97'si, yüksekliğin %60'ı; HER tutuşta düz (soldan sağa, tek satır).
   *  23.12 kullanıcı: "Kart ekranı niye yatay çıkıyor dikey de çıksın" → dikeyde 90° döndürme geri alındı, kenar payı ve aralık daraltıldı. */
  function sigdir() {
    if (!kat || !yazi) return;
    var g = window.innerWidth || document.documentElement.clientWidth, y = window.innerHeight || document.documentElement.clientHeight;
    yazi.style.fontSize = "100px";
    var r = yazi.getBoundingClientRect(); if (!r.width || !r.height) return;
    yazi.style.fontSize = Math.max(12, Math.floor(Math.min(100 * 0.97 * g / r.width, 100 * 0.6 * y / r.height) * 10) / 10) + "px";
  }
  function durumBildir(a) { try { if (window.Muhasebe && window.Muhasebe.kartDurum) window.Muhasebe.kartDurum(!!a); } catch (e) {} }
  /** gorunen: çipin data-kt'si (23.12 M10: "050 123 45 67" telefon gruplaması; yalnız rakam + boşluk); yoksa 4'lü gruplar */
  function ac(no, gorunen) {
    var g = gorunen && /^[\d ]+$/.test(gorunen) && gorunen.replace(/\D/g, "") === String(no || "").replace(/\D/g, "") ? gorunen.trim() : grup(no); if (!g || kat) return;
    stil(); tablet = !!(window.Muhasebe && window.Muhasebe.kartDurum);
    kat = document.createElement("div"); kat.id = "ktKat"; kat.setAttribute("role", "dialog"); kat.setAttribute("aria-modal", "true"); kat.setAttribute("aria-label", "Kart numarası, tarama için. Kapatmak için dokunun.");
    yazi = document.createElement("span"); yazi.textContent = g; kat.appendChild(yazi);
    kat.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); if (Date.now() < yut) return; kapat(); });
    kat.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    document.body.appendChild(kat); sigdir();
    window.addEventListener("resize", sigdir); window.addEventListener("orientationchange", sigdir); document.addEventListener("keydown", tus, true);
    if (tablet) { eskiGeri = window.kartGeri; window.kartGeri = function () { if (kat) { kapat(); return true; } return eskiGeri ? eskiGeri.apply(this, arguments) : false; }; durumBildir(true); }
    else { try { history.pushState(Object.assign({}, history.state || {}, { kt: 1 }), ""); } catch (e) {} }
  }
  /** gecmisten: geri hareketiyle (popstate) çağrıldıysa geçmiş kaydı zaten düştü */
  function kapat(gecmisten) {
    if (!kat) return;
    try { kat.remove(); } catch (e) {} kat = null; yazi = null;
    window.removeEventListener("resize", sigdir); window.removeEventListener("orientationchange", sigdir); document.removeEventListener("keydown", tus, true);
    if (tablet) { if (eskiGeri) window.kartGeri = eskiGeri; eskiGeri = null; var baskaKart = false; try { baskaKart = typeof kartSimdi !== "undefined" && !!kartSimdi; } catch (e) {} durumBildir(baskaKart); }
    else if (!gecmisten) { try { if (history.state && history.state.kt) { geriBekle = true; history.back(); } } catch (e) {} } // kendi kaydımızı geri alıyoruz: gelen popstate panelde gezinme yapmasın
  }
  function tus(e) { if (e.key === "Escape" || e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopImmediatePropagation(); kapat(); } }
  /** Web panelinin popstate işleyicisi en başta sorar: açıksa kapatır, true döner (panel başka bir şey yapmaz) */
  function geri() { if (geriBekle) { geriBekle = false; return true; } if (!kat) return false; kapat(true); return true; }

  // Uzun basış: parmak / fare aynı yerde ≥ 500 ms; kayarsa (liste kaydırma) iptal. Ateşlenince bırakışın tıklaması yutulur (📋 kopyala çalışmaz).
  var iptal = function () { if (bas) { clearTimeout(bas.t); bas = null; } };
  document.addEventListener("pointerdown", function (e) {
    var b = e.target && e.target.closest && e.target.closest(".kcip[data-kc]"); iptal(); if (!b || kat || (e.pointerType === "mouse" && e.button !== 0)) return;
    var no = b.getAttribute("data-kc"), kt = b.getAttribute("data-kt"); bas = { x: e.clientX, y: e.clientY, id: e.pointerId, t: setTimeout(function () { bas = null; yut = Date.now() + YUTMA_MS; ac(no, kt); }, BASILI_MS) };
  }, true);
  document.addEventListener("pointermove", function (e) { if (bas && e.pointerId === bas.id && (Math.abs(e.clientX - bas.x) > KAYMA_PX || Math.abs(e.clientY - bas.y) > KAYMA_PX)) iptal(); }, true);
  document.addEventListener("pointerup", function (e) { if (Date.now() < yut) yut = Date.now() + 350; iptal(); }, true); // bırakıştan sonraki tıklama da yutulsun
  document.addEventListener("pointercancel", iptal, true);
  document.addEventListener("scroll", iptal, true);
  window.addEventListener("click", function (e) { if (Date.now() < yut) { e.preventDefault(); e.stopImmediatePropagation(); } }, true); // pencere yakalaması belgeninkinden önce: çipin kopyala işleyicisine ulaşmaz
  document.addEventListener("contextmenu", function (e) { if (e.target && e.target.closest && e.target.closest(".kcip[data-kc]")) e.preventDefault(); }, true); // Android / masaüstü uzun basış menüsü yok
  try { if (document.head) stil(); else document.addEventListener("DOMContentLoaded", stil); } catch (e) {}
  window.KartTarama = { ac: ac, kapat: kapat, geri: geri, acik: function () { return !!kat; }, _sigdir: sigdir };
})();
