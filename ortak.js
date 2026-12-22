// Eklentinin her parçasının kullandığı ortak ayarlar ve küçük yardımcılar.
const KVD = {
  ONEK: "vod:",                 // her VOD, "vod:<id>" anahtarıyla ayrı kaydedilir
  RESIM: "resim:",              // VOD kapağı: { kaynak, veri }
  YAYINCI: "yayinci:",          // yayıncı adı ve avatarı: { name, avatar, alindi }
  SAKLAMA_GUN: 30,              // son izlemeden kaç gün sonra kayıt silinsin
  BITTI_PAYI: 60,               // sona 60 saniyeden az kaldıysa "bitti" say
  GUN_MS: 24 * 60 * 60 * 1000,

  // Metinler _locales klasöründe; dili tarayıcı seçer (Türkçe değilse İngilizce).
  m(anahtar, ...degerler) {
    try { return chrome.i18n.getMessage(anahtar, degerler.map(String)); } catch { return ""; }
  },
  sure(sn) {
    sn = Math.max(0, Math.floor(sn || 0));
    const s = Math.floor(sn / 3600), d = Math.floor((sn % 3600) / 60), n = sn % 60;
    const iki = (x) => String(x).padStart(2, "0");
    return s ? `${s}:${iki(d)}:${iki(n)}` : `${d}:${iki(n)}`;
  },
  suresiDoldu(v, simdi = Date.now()) {
    return simdi - (v.updated || 0) > KVD.SAKLAMA_GUN * KVD.GUN_MS;
  },
  kalanGun(v, simdi = Date.now()) {
    return Math.ceil((v.updated + KVD.SAKLAMA_GUN * KVD.GUN_MS - simdi) / KVD.GUN_MS);
  },
  bitti(v) {
    return v.d > 0 && v.t >= v.d - KVD.BITTI_PAYI;
  },
  yuzde(v) {
    if (KVD.bitti(v)) return 100;
    return v.d > 0 ? Math.min(100, Math.max(1, (v.t / v.d) * 100)) : 0;
  },
  async hepsi() {
    const veri = await chrome.storage.local.get(null);
    return Object.keys(veri)
      .filter((k) => k.startsWith(KVD.ONEK))
      .map((k) => veri[k])
      .filter((v) => v && v.id && v.slug);
  },
  // Yayın adının sonundaki "| !5000 !bushido #oyun" gibi komutları gösterme.
  kisaBaslik(b) {
    const k = (b || "").replace(/\s*\|?(\s*[!#][\p{L}\d_]+)+\s*$/u, "").trim();
    return k || b || KVD.m("basliksiz");
  },
  // Yayının başladığı an. Yeni Kick VOD numaralarının başında bu zaman yazılı;
  // eski tip numaralarda content.js'in Kick'ten aldığı "yayin" kullanılır.
  yayinAni(v) {
    if (v.yayin) return v.yayin;
    const h = v.id.replace(/-/g, "");
    const ms = h[12] === "7" ? parseInt(h.slice(0, 12), 16) : 0;
    return ms > 1.6e12 && ms < Date.now() + KVD.GUN_MS ? ms : 0;
  },
  yayinTarihi(v, uzun) {
    const ms = KVD.yayinAni(v);
    if (!ms) return "";
    const t = new Date(ms), dil = KVD.m("dil") || undefined, ay = { day: "numeric", month: "long" };
    if (uzun) return t.toLocaleString(dil, { ...ay, year: "numeric", weekday: "long", hour: "2-digit", minute: "2-digit" });
    if (t.getFullYear() !== new Date().getFullYear()) ay.year = "numeric";
    return t.toLocaleDateString(dil, ay);
  },
  // Süresi dolan VOD'ları ve artık kimseye ait olmayan resimleri siler.
  async temizle() {
    const veri = await chrome.storage.local.get(null);
    const sil = [], idler = new Set(), sluglar = new Set();
    for (const [k, v] of Object.entries(veri)) {
      if (!k.startsWith(KVD.ONEK)) continue;
      if (KVD.suresiDoldu(v)) sil.push(k);
      else { idler.add(v.id); sluglar.add(v.slug); }
    }
    for (const k of Object.keys(veri)) {
      if (k.startsWith(KVD.RESIM) && !idler.has(k.slice(KVD.RESIM.length))) sil.push(k);
      if (k.startsWith(KVD.YAYINCI) && !sluglar.has(k.slice(KVD.YAYINCI.length))) sil.push(k);
    }
    if (sil.length) await chrome.storage.local.remove(sil);
  },
};
