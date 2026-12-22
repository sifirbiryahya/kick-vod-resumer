// Kick sayfasında çalışır: VOD'un süresini kaydeder, tekrar açınca kaldığın yere götürür.
(() => {
  const VOD_YOLU = /^\/([^/]+)\/videos\/([0-9a-f]{8}-[0-9a-f-]{27})\/?$/i;
  const KAYIT_ARALIGI = 5000;    // izlerken 5 saniyede bir kaydet
  const EN_AZ_IZLEME = 3000;     // yanlışlıkla tıklamalar için: 3 saniye izlenmeden kaydetme
  const EN_AZ_DEVAM = 10;        // ilk 10 saniyedeysek başa sarmaya gerek yok

  let oturum = null;             // şu an açık VOD
  let onceki = null;             // bir önceki VOD'un oynatıcısı (karışmasın diye)
  let sonGirdi = 0;              // kullanıcının son tıklaması / tuşu
  let kapali = false;            // eklenti yenilendiyse eski kod sussun
  let kayitlar = {};             // id -> kayıt (kapaklardaki çubuklar için)
  const kartlar = new Map();     // id -> { thumb, dur, title }
  const resimler = {};           // id -> "kapak" | "kare"
  const yayincilar = {};         // slug -> avatarın alındığı zaman
  const denenen = new Set();     // aynı resmi durmadan istememek için
  const ilkAdres = location.pathname;
  // Bağlantı kopunca çeviriler de okunamaz; gerekenleri baştan al.
  const METIN = { basliksiz: KVD.m("basliksiz"), bastan: KVD.m("bastan"), koptu: KVD.m("koptu"), yenile: KVD.m("sayfayiYenile") };

  // ---------- depolama ----------
  // Eklenti yenilenince ya da kapatılınca bu sayfadaki kodun bağlantısı kopar.
  // Diğer hatalar geçicidir; onlarda kaydı bırakma, sonra tekrar dene.
  function koptuMu() {
    if (!chrome.runtime?.id) kapali = true;
    return kapali;
  }
  async function oku(anahtar) {
    try { return await chrome.storage.local.get(anahtar); }
    catch { koptuMu(); return null; }
  }
  async function yaz(kayit) {
    try { await chrome.storage.local.set({ [KVD.ONEK + kayit.id]: kayit }); }
    catch {
      if (!koptuMu() && oturum && oturum.id === kayit.id) oturum.yazilan = null;
    }
  }

  // ---------- sayfadan bilgi okuma ----------
  function adres() {
    const m = location.pathname.match(VOD_YOLU);
    if (!m) return null;
    const t = parseInt(new URLSearchParams(location.search).get("t"), 10);
    return { slug: decodeURIComponent(m[1]).toLowerCase(), id: m[2].toLowerCase(), t: t > 0 ? t : null };
  }

  function saniye(metin) {
    const p = (metin || "").trim();
    if (!/^\d{1,3}(:\d{2}){1,2}$/.test(p)) return 0;
    return p.split(":").reduce((a, b) => a * 60 + Number(b), 0);
  }

  function resim(el) {
    const img = el && el.querySelector("img");
    const url = img && (img.currentSrc || img.src);
    return url && url.startsWith("https://") ? url : "";
  }

  function kartlariTara() {
    for (const a of document.querySelectorAll('a[href*="/videos/"]')) {
      const m = new URL(a.href, location.href).pathname.match(VOD_YOLU);
      if (!m) continue;
      const id = m[2].toLowerCase();
      const k = kartlar.get(id) || {};
      const baslik = a.querySelector("h2, h3");
      if (baslik) k.title = baslik.textContent.trim();
      let sureEl = null;
      for (const e of a.querySelectorAll("div, span")) {
        if (!e.childElementCount && saniye(e.textContent)) { sureEl = e; break; }
      }
      if (sureEl) k.dur = saniye(sureEl.textContent);
      const kapak = resim(a);
      if (kapak && !baslik) k.thumb = kapak;
      kartlar.set(id, k);
      if (kapak || sureEl) cubukCiz(a, id);
    }
  }

  function cubukCiz(a, id) {
    const v = kayitlar[id];
    let c = a.querySelector(".kvd-cubuk");
    if (!v || KVD.suresiDoldu(v)) { if (c) c.remove(); return; }
    if (!c) {
      const img = a.querySelector("img");
      const kutu = img ? img.parentElement : a;
      if (getComputedStyle(kutu).position === "static") kutu.style.position = "relative";
      c = document.createElement("div");
      c.className = "kvd-cubuk";
      c.style.cssText = "position:absolute;left:0;right:0;bottom:0;height:5px;background:rgba(11,12,16,.8);z-index:5;pointer-events:none";
      const ic = document.createElement("div");
      ic.style.cssText = "height:100%;background:#53fc18";
      c.append(ic);
      kutu.append(c);
    }
    const g = KVD.yuzde(v).toFixed(1) + "%";
    if (c.firstChild.style.width !== g) c.firstChild.style.width = g;
  }

  function sayfaBilgisi(slug, id) {
    const ana = document.querySelector("main") || document.body;
    const b = {};
    const h1 = ana.querySelector("h1");
    if (h1) b.title = h1.textContent.trim();
    for (const a of ana.querySelectorAll("a[href]")) {
      if ((a.getAttribute("href") || "").toLowerCase() !== "/" + slug) continue;
      const ad = a.textContent.trim();
      if (!b.name && ad && ad.length < 60) b.name = ad;
      if (!b.avatar) b.avatar = resim(a);
      if (b.name && b.avatar) break;
    }
    const k = kartlar.get(id) || {};
    if (!b.title) b.title = k.title;
    b.thumb = k.thumb;
    if (!b.thumb) {
      const og = document.querySelector('meta[property="og:image"]');
      const ogUrl = document.querySelector('meta[property="og:url"]');
      const ayni = (ogUrl && ogUrl.content.includes(id)) || ilkAdres.toLowerCase().includes(id);
      if (og && ayni && og.content.startsWith("https://")) b.thumb = og.content;
    }
    for (const x of Object.keys(b)) if (!b[x]) delete b[x];
    return b;
  }

  function videoBul() {
    let en = null, puan = 0;
    for (const v of document.querySelectorAll("video")) {
      const r = v.getBoundingClientRect();
      const p = r.width * r.height + (v.readyState > 0 ? 1e8 : 0);
      if (p > puan) { en = v; puan = p; }
    }
    return en;
  }

  // ---------- oturum ----------
  function basla(a) {
    const o = oturum = {
      slug: a.slug, id: a.id, urlT: a.t,
      video: null, dinle: null, kayit: null, hazir: false,
      asama: "bekle", hedef: 0, sonT: null, izlenen: 0, sonAn: 0, sonKayit: 0,
      yazilan: null,             // bu sekmenin en son yazdığı saniye
      sustur: false, tut: false, basaDonme: 0, bilgi: {}, baslangic: Date.now(), bagli: 0,
    };
    const getir = async () => {
      const r = await oku(KVD.ONEK + a.id);
      if (!r) { if (!kapali && o === oturum) setTimeout(getir, 1000); return; }
      const k = r[KVD.ONEK + a.id];
      if (k && !KVD.suresiDoldu(k)) o.kayit = k;
      o.hazir = true;
    };
    getir();
  }

  function bitir() {
    if (!oturum) return;
    kaydet();
    if (oturum.dinle) oturum.dinle.abort();
    if (oturum.video) onceki = { video: oturum.video, src: oturum.video.currentSrc, t: oturum.sonT || 0 };
    oturum = null;
  }

  function bagla(v) {
    const o = oturum;
    if (o.dinle) o.dinle.abort();
    o.dinle = new AbortController();
    o.video = v;
    o.bagli = Date.now();
    o.asama = "bekle";
    const s = { signal: o.dinle.signal };
    v.addEventListener("timeupdate", () => zaman(o), s);
    v.addEventListener("seeked", () => { zaman(o); kaydet(); }, s);
    v.addEventListener("pause", () => kaydet(), s);
  }

  // Bir VOD'dan diğerine geçince eski video birkaç saniye daha sayfada kalabiliyor.
  function eskiVideoMu(v) {
    if (!onceki || v !== onceki.video || v.currentSrc !== onceki.src) return false;
    if (Date.now() - oturum.baslangic > 15000) return false;
    return !(v.currentTime < 5 && onceki.t > 15);
  }

  // Yayından çok daha kısa bir video görürsek (reklam gibi) ona dokunma.
  function buVodMu(o) {
    const d = o.video.duration;
    const bilinen = Math.max((o.kayit && o.kayit.d) || 0, (kartlar.get(o.id) || {}).dur || 0);
    if (!Number.isFinite(d) || !bilinen || d >= bilinen * 0.5) return true;
    return Date.now() - o.bagli > 180000;
  }

  function videoSuresi(o) {
    const d = o.video && o.video.duration;
    if (Number.isFinite(d) && d > 0) return d;
    return (kartlar.get(o.id) || {}).dur || (o.kayit && o.kayit.d) || 0;
  }

  function zaman(o) {
    if (o !== oturum || o.asama !== "izle" || o.video.seeking) return;
    const a = adres();
    if (!a || a.id !== o.id) return;
    const ct = o.video.currentTime, simdi = Date.now();

    // Kick bazen oynatıcıyı kendi kendine başa alıyor; sen dokunmadıysan geri götür.
    if (ct < 5 && o.sonT > 60 && simdi - sonGirdi > 5000 && o.basaDonme < 5) {
      o.basaDonme++;
      o.asama = "bekle";
      return;
    }
    if (o.sonAn && !o.video.paused && simdi - o.sonAn < 2000) o.izlenen += simdi - o.sonAn;
    o.sonAn = simdi;
    o.sonT = ct;
    if (simdi - o.sonKayit > KAYIT_ARALIGI) kaydet();
  }

  function kaydet() {
    const o = oturum;
    if (!o || kapali || o.sustur || !o.hazir || o.asama !== "izle" || o.sonT == null) return;
    if (!o.kayit && o.izlenen < EN_AZ_IZLEME) return;
    if (o.tut && o.izlenen < 60000) return;
    const t = Math.floor(o.sonT);
    // Bu sekmede süre ilerlemediyse yazma: yoksa duraklatılmış eski bir sekme
    // kapanırken, başka sekmede izlediğin daha yeni süreyi ezer.
    if (o.yazilan === t) return;
    const a = adres();
    if (a && a.id === o.id) o.bilgi = { ...o.bilgi, ...sayfaBilgisi(o.slug, o.id) };
    const simdi = Date.now();
    o.sonKayit = simdi;
    o.yazilan = t;
    o.kayit = {
      name: o.slug, title: METIN.basliksiz,
      ...o.kayit, ...o.bilgi,
      id: o.id, slug: o.slug, t, d: Math.floor(videoSuresi(o)),
      created: (o.kayit && o.kayit.created) || simdi, updated: simdi,
    };
    yaz(o.kayit);
  }

  // ---------- kaldığın yere gitme ----------
  function hedefBelirle(o) {
    const v = o.video;
    if (!o.hazir || v.readyState < 1 || !buVodMu(o)) return;
    const d = Number.isFinite(v.duration) ? v.duration : 0;
    let h;
    if (o.sonT != null) h = o.sonT;
    else if (o.urlT) h = o.urlT;
    else {
      h = (o.kayit && o.kayit.t) || 0;
      if (d && h >= d - KVD.BITTI_PAYI) h = 0;      // bitmiş yayını baştan aç
    }
    if (d) h = Math.min(h, d - 5);
    if (h < EN_AZ_DEVAM) { o.asama = "izle"; return; }
    Object.assign(o, { asama: "git", hedef: h, gitBasi: Date.now(), sonAtlama: 0, vardi: 0, ilk: o.sonT == null });
  }

  function hedefeGit(o) {
    const v = o.video, simdi = Date.now();
    const yakin = v.currentTime >= o.hedef - 5 && v.currentTime <= o.hedef + 30;
    if (o.vardi && sonGirdi > o.vardi) return vardik(o, false);   // kullanıcı kendisi sarmaya başladı
    if (yakin) {
      if (!o.vardi) o.vardi = simdi;
      if (simdi - o.vardi > 2000 && v.readyState >= 2) vardik(o, o.ilk);
      return;
    }
    if (!v.seeking && simdi - o.sonAtlama > 700) { v.currentTime = o.hedef; o.sonAtlama = simdi; }
    if (simdi - o.gitBasi > 30000) {
      // Yedek yol: Kick'in kendi "?t=saniye" bağlantısı.
      const isaret = "kvd-yedek-" + o.id;
      let denendi = true;
      try { denendi = !!sessionStorage.getItem(isaret); sessionStorage.setItem(isaret, "1"); } catch {}
      if (!denendi && !o.urlT) {
        location.replace(location.pathname + "?t=" + Math.floor(o.hedef));
        return;
      }
      o.tut = true;            // eski süreyi hemen ezme
      o.asama = "izle";
      bildirim(KVD.m("gidemedim", KVD.sure(o.hedef)), null);
    }
  }

  function vardik(o, goster) {
    o.asama = "izle";
    o.sonT = o.video.currentTime;
    o.yazilan = Math.floor(o.sonT);
    try { sessionStorage.removeItem("kvd-yedek-" + o.id); } catch {}
    // Adreste ?t= kalırsa F5'te eski süreye döner; o yüzden temizle.
    if (o.urlT) {
      const u = new URL(location.href);
      u.searchParams.delete("t");
      history.replaceState(history.state, "", u);
      o.urlT = null;
    }
    if (goster) {
      bildirim(KVD.m("devamEdiyor", KVD.sure(o.hedef)), () => {
        sonGirdi = Date.now();
        o.sonT = 0;
        o.video.currentTime = 0;
      });
    }
  }

  // ---------- ekrandaki küçük bildirim ----------
  let bildirimEl = null;
  function bildirim(metin, islem, etiket = METIN.bastan, kalici = false) {
    if (bildirimEl) bildirimEl.remove();
    const kap = bildirimEl = document.createElement("div");
    kap.id = "kvd-bildirim";
    kap.style.cssText = "position:fixed;left:24px;bottom:24px;z-index:2147483647";
    const g = kap.attachShadow({ mode: "open" });
    g.innerHTML = `<style>
      div{display:flex;align-items:center;gap:14px;padding:12px 14px 12px 16px;background:#17191d;color:#ffffff;
        border-left:4px solid #53fc18;border-radius:8px;box-shadow:0 8px 28px rgba(0,0,0,.5);font:500 14px/1.3 system-ui,"Segoe UI",sans-serif}
      button{font:600 13px system-ui,"Segoe UI",sans-serif;color:#53fc18;background:#2a2d33;border:0;border-radius:6px;padding:7px 11px;cursor:pointer}
      button:hover{background:#3a3e46} button:focus-visible{outline:2px solid #53fc18;outline-offset:2px}
    </style><div role="status"><span></span></div>`;
    g.querySelector("span").textContent = metin;
    if (islem) {
      const b = document.createElement("button");
      b.textContent = etiket;
      b.onclick = () => { islem(); kap.remove(); };
      g.querySelector("div").append(b);
    }
    document.body.append(kap);
    if (!kalici) setTimeout(() => kap.remove(), 7000);
  }

  // Bağlantı koptuysa söyle; düğme sayfayı şu anki dakikadan yeniden açar.
  function koptuUyarisi() {
    bildirim(METIN.koptu, () => {
      const o = oturum, a = adres();
      const t = o && a && a.id === o.id ? Math.floor(o.asama === "git" ? o.hedef : (o.video && o.video.currentTime) || 0) : 0;
      if (t >= EN_AZ_DEVAM) location.replace(location.pathname + "?t=" + t);
      else location.reload();
    }, METIN.yenile, true);
  }

  // ---------- avatar ve kapaklar ----------
  function resimIste(url, en, boy) {
    return new Promise((coz) => {
      try {
        chrome.runtime.sendMessage({ is: "resim", url, en, boy }, (v) => coz(chrome.runtime.lastError ? "" : v || ""));
      } catch { koptuMu(); coz(""); }
    });
  }
  async function koy(anahtar, deger) {
    try { await chrome.storage.local.set({ [anahtar]: deger }); } catch { koptuMu(); }
  }

  async function avatarAl(v) {
    let name = v.name, url = v.avatar || "";
    try {
      const r = await fetch(`/api/v2/channels/${encodeURIComponent(v.slug)}/info`, { headers: { accept: "application/json" } });
      if (r.ok) {
        const k = (await r.json()).user || {};
        name = k.username || name;
        url = k.profile_pic || url;
      }
    } catch {}
    const avatar = url ? await resimIste(url, 112, 112) : "";
    if (avatar || !yayincilar[v.slug]) await koy(KVD.YAYINCI + v.slug, { name, avatar, alindi: avatar ? Date.now() : 1 });
  }

  async function tarihAl(v) {
    try {
      const r = await fetch(`/api/v2/channels/${encodeURIComponent(v.slug)}/videos`, { headers: { accept: "application/json" } });
      const y = r.ok && (await r.json()).find((x) => x.video && x.video.uuid === v.id);
      const ms = y ? Date.parse(y.start_time.replace(" ", "T") + "Z") : 0;
      if (ms && kayitlar[v.id]) yaz({ ...kayitlar[v.id], yayin: ms });
    } catch {}
  }

  // Kapak bulunamazsa izlediğin andan bir kare kullan.
  function kareAl(video) {
    try {
      const t = document.createElement("canvas");
      t.width = 480; t.height = 270;
      t.getContext("2d").drawImage(video, 0, 0, 480, 270);
      return t.toDataURL("image/webp", 0.75);
    } catch { return ""; }
  }

  let mesgul = false;
  async function gorselleriTamamla() {
    if (mesgul || kapali) return;
    mesgul = true;
    try {
      for (const v of Object.values(kayitlar)) {
        const y = KVD.YAYINCI + v.slug;
        if (!denenen.has(y) && Date.now() - (yayincilar[v.slug] || 0) > 7 * KVD.GUN_MS) {
          denenen.add(y);
          await avatarAl(v);
        }
        if (!KVD.yayinAni(v) && !denenen.has("tarih" + v.id)) {
          denenen.add("tarih" + v.id);
          await tarihAl(v);
        }
        const url = (kartlar.get(v.id) || {}).thumb || v.thumb;
        if (resimler[v.id] !== "kapak" && url && !denenen.has(v.id + url)) {
          denenen.add(v.id + url);
          const veri = await resimIste(url, 480, 270);
          if (veri && kayitlar[v.id]) await koy(KVD.RESIM + v.id, { kaynak: "kapak", veri });
        }
      }
      const o = oturum;
      if (o && o.asama === "izle" && o.izlenen > 8000 && kayitlar[o.id] && !resimler[o.id] && !denenen.has("kare" + o.id)) {
        denenen.add("kare" + o.id);
        const veri = kareAl(o.video);
        if (veri) await koy(KVD.RESIM + o.id, { kaynak: "kare", veri });
      }
    } finally { mesgul = false; }
  }

  // ---------- ana döngü ----------
  let sayac = 0;
  const dongu = setInterval(() => {
    const a = adres();
    if (koptuMu()) {
      if (a) { clearInterval(dongu); koptuUyarisi(); }
      return;
    }
    if (!a) bitir();
    else {
      if (!oturum || oturum.id !== a.id) { bitir(); basla(a); }
      const o = oturum;
      const v = videoBul();
      if (v && v !== o.video && !eskiVideoMu(v)) bagla(v);
      if (o.video && o.video.isConnected) {
        if (o.asama === "bekle") hedefBelirle(o);
        else if (o.asama === "git") hedefeGit(o);
      }
    }
    if (sayac % 4 === 0) kartlariTara();
    if (sayac++ % 8 === 6) gorselleriTamamla();
  }, 250);

  for (const tur of ["pointerdown", "keydown"]) {
    window.addEventListener(tur, () => { sonGirdi = Date.now(); }, { capture: true, passive: true });
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden) kaydet(); });
  window.addEventListener("pagehide", () => kaydet());

  chrome.storage.onChanged.addListener((d, alan) => {
    if (alan !== "local") return;
    for (const k of Object.keys(d)) {
      const y = d[k].newValue;
      if (k.startsWith(KVD.RESIM)) {
        const id = k.slice(KVD.RESIM.length);
        if (y) resimler[id] = y.kaynak; else { delete resimler[id]; denenen.clear(); }
      }
      if (k.startsWith(KVD.YAYINCI)) {
        const slug = k.slice(KVD.YAYINCI.length);
        if (y) yayincilar[slug] = y.alindi; else { delete yayincilar[slug]; denenen.clear(); }
      }
      if (!k.startsWith(KVD.ONEK)) continue;
      const id = k.slice(KVD.ONEK.length), yeni = d[k].newValue;
      if (yeni) kayitlar[id] = yeni; else delete kayitlar[id];
      if (oturum && oturum.id === id) {
        // Açıkken silersen geri gelmesin; "Geri al" dersen kaldığı gibi devam etsin.
        oturum.sustur = !yeni;
        oturum.kayit = yeni || null;
      }
    }
  });
  chrome.storage.local.get(null).then((veri) => {
    for (const [k, v] of Object.entries(veri)) {
      if (k.startsWith(KVD.ONEK)) kayitlar[v.id] = v;
      if (k.startsWith(KVD.RESIM)) resimler[k.slice(KVD.RESIM.length)] = v.kaynak;
      if (k.startsWith(KVD.YAYINCI)) yayincilar[k.slice(KVD.YAYINCI.length)] = v.alindi;
    }
  }).catch(() => {});
})();
