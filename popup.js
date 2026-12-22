// Eklenti penceresi: yayıncı kutuları, arama, tekli ve toplu silme.
const $ = (s) => document.querySelector(s);
const m = KVD.m, DIL = m("dil") || "en-US";
document.documentElement.lang = DIL;
document.title = m("ad");
for (const e of document.querySelectorAll("[data-m]")) e.textContent = m(e.dataset.m);
const COP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>';
const OK = '<svg class="ok" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';

let vodlar = [];
let resimler = {};          // VOD id -> kapak
let yayincilar = {};        // slug -> { name, avatar }
let acik = null;            // açık kutuların slug'ları
let secMod = false;
const secili = new Set();
let geriAl = null, geriSure = 0;

const ara = document.createElement("input");
ara.type = "search";
ara.placeholder = m("ara");
ara.setAttribute("aria-label", ara.placeholder);

function el(tag, sinif, metin) {
  const e = document.createElement(tag);
  if (sinif) e.className = sinif;
  if (metin != null) e.textContent = metin;
  return e;
}
const adi = (v) => (yayincilar[v.slug] || {}).name || v.name || v.slug;
const kapakResmi = (v) => resimler[v.id] || v.thumb || "";
function resimKoy(e, url) {
  if (url) e.style.backgroundImage = `url(${JSON.stringify(url)})`;
}
function avatar(v) {
  const url = (yayincilar[v.slug] || {}).avatar || v.avatar;
  const e = el("span", "avatar", url ? "" : adi(v)[0].toLocaleUpperCase(DIL));
  resimKoy(e, url);
  return e;
}
function kapak(v) {
  const e = el("span", "kapak" + (kapakResmi(v) ? "" : " bos"));
  resimKoy(e, kapakResmi(v));
  const c = el("i");
  c.style.setProperty("--y", KVD.yuzde(v) + "%");
  c.append(el("b"));
  e.append(c);
  return e;
}
function baglanti(v) {
  const yol = `https://kick.com/${encodeURIComponent(v.slug)}/videos/${v.id}`;
  return [yol, !KVD.bitti(v) && v.t >= 10 ? `${yol}?t=${v.t}` : yol];
}
function neZaman(ms) {
  const dk = Math.floor((Date.now() - ms) / 60000);
  if (dk < 1) return m("azOnce");
  if (dk < 60) return m("dkOnce", dk);
  if (dk < 1440) return m("saatOnce", Math.floor(dk / 60));
  const g = Math.floor(dk / 1440);
  return g === 1 ? m("dun") : m("gunOnce", g);
}

// Dosyalar yenilenip eklenti yenilenmediyse çeviriler okunamaz; ne yapılacağını söyle.
function yenileUyarisi() {
  const b = el("div", "bosliste");
  b.append(el("b", "", "Eklenti güncellendi / Extension updated"),
    "chrome://extensions sayfasında ↻ düğmesine bas. / Press ↻ on the chrome://extensions page.");
  $("#sec").hidden = true;
  $("#liste").replaceChildren(b);
}

async function yukle() {
  if (!m("dil")) return yenileUyarisi();
  const veri = await chrome.storage.local.get(null);
  vodlar = []; resimler = {}; yayincilar = {};
  for (const [k, v] of Object.entries(veri)) {
    if (k.startsWith(KVD.ONEK) && !KVD.suresiDoldu(v)) vodlar.push(v);
    if (k.startsWith(KVD.RESIM)) resimler[k.slice(KVD.RESIM.length)] = v.veri;
    if (k.startsWith(KVD.YAYINCI)) yayincilar[k.slice(KVD.YAYINCI.length)] = v;
  }
  vodlar.sort((a, b) => b.updated - a.updated);
  for (const id of secili) if (!vodlar.some((v) => v.id === id)) secili.delete(id);
  if (!acik) acik = new Set(veri["ui:acik"] || (vodlar[0] ? [vodlar[0].slug] : []));
  ciz();
}

// "PIXEL", "pixel" ve "pıxel" aynı sonucu versin.
const sade = (x) => x.toLocaleLowerCase("tr").replaceAll("ı", "i");
function gorunen() {
  const q = sade(ara.value.trim());
  if (!q) return vodlar;
  return vodlar.filter((v) => sade(`${adi(v)} ${v.slug} ${v.title}`).includes(q));
}

function ciz() {
  const liste = $("#liste"), kaydirma = liste.scrollTop, odak = document.activeElement === ara;
  const gor = gorunen(), araniyor = !!ara.value.trim();
  const gruplar = new Map();
  for (const v of gor) {
    if (!gruplar.has(v.slug)) gruplar.set(v.slug, []);
    gruplar.get(v.slug).push(v);
  }
  const parca = [];
  const son = vodlar.find((v) => !KVD.bitti(v));
  if (son && !secMod && !araniyor) parca.push(sonIzlenen(son));
  if (vodlar.length) parca.push(ara);
  if (!gor.length) {
    const b = el("div", "bosliste");
    b.append(el("b", "", m(araniyor ? "eslesmeYok" : "kayitYok")),
      m(araniyor ? "baskaKelime" : "nasil"));
    parca.push(b);
  }
  for (const [slug, grup] of gruplar) parca.push(kutu(slug, grup, araniyor || acik.has(slug)));
  liste.replaceChildren(...parca);
  liste.scrollTop = kaydirma;
  if (odak) ara.focus();

  $("#sec").textContent = m(secMod ? "vazgec" : "sec");
  $("#sec").hidden = !vodlar.length;
  $("#secim").hidden = !secMod;
  $("#sil").disabled = !secili.size;
  $("#sil").textContent = secili.size ? m("silSayi", secili.size) : m("sil");
  $("#tumu").textContent = m(gor.length && gor.every((v) => secili.has(v.id)) ? "secimiKaldir" : "tumunuSec");
}

// En üstteki büyük kart: tek tıkla en son izlediğine dön.
function sonIzlenen(v) {
  const a = el("a", "son"), [yol, hedef] = baglanti(v);
  a.href = hedef;
  a.setAttribute("aria-label", m("devamEt", adi(v), v.title, KVD.sure(v.t)));
  a.onclick = (e) => { e.preventDefault(); git(yol, hedef); };
  const yazi = el("div", "sonyazi"), orta = el("div");
  orta.append(el("strong", "", KVD.kisaBaslik(v.title)),
    el("small", "", [adi(v), KVD.yayinTarihi(v), v.d && m("kaldi", KVD.sure(v.d - v.t))].filter(Boolean).join(", ")));
  yazi.append(avatar(v), orta, el("span", "devam", KVD.sure(v.t)));
  a.append(kapak(v), yazi);
  return a;
}

function kutu(slug, grup, acikMi) {
  const k = el("section", "yayinci" + (acikMi ? " acik" : ""));
  const ad = adi(grup[0]);
  const bas = el("div", "bas");
  if (secMod) {
    const c = kutucuk(m("hepsiniSec", ad), grup.every((v) => secili.has(v.id)), (on) => {
      for (const v of grup) on ? secili.add(v.id) : secili.delete(v.id);
    });
    c.indeterminate = !c.checked && grup.some((v) => secili.has(v.id));
    bas.append(c);
  }
  const ac = el("button", "ac");
  ac.type = "button";
  ac.setAttribute("aria-expanded", acikMi);
  const yazi = el("span", "ad");
  yazi.append(el("b", "", ad), el("small", "", grup.length === 1 ? m("vodTek", neZaman(grup[0].updated)) : m("vodCok", grup.length, neZaman(grup[0].updated))));
  const yigin = el("span", "yigin");
  for (const v of grup.slice(0, 3)) {
    const s = el("span");
    resimKoy(s, kapakResmi(v));
    yigin.append(s);
  }
  ac.append(avatar(grup.find((v) => v.avatar) || grup[0]), yazi, yigin);
  ac.insertAdjacentHTML("beforeend", OK);
  ac.onclick = () => {
    acik.has(slug) ? acik.delete(slug) : acik.add(slug);
    chrome.storage.local.set({ "ui:acik": [...acik] });
    k.classList.toggle("acik", acik.has(slug));
    ac.setAttribute("aria-expanded", acik.has(slug));
  };
  bas.append(ac);
  if (!secMod) bas.append(cop(m("kutuSil", ad), () => sil(grup)));
  const ul = el("ul", "vodlar");
  for (const v of grup) ul.append(satir(v));
  k.append(bas, ul);
  return k;
}

function satir(v) {
  const li = el("li", "vod" + (secMod && secili.has(v.id) ? " secili" : "")), a = el("a");
  const [yol, hedef] = baglanti(v);
  a.href = hedef;
  a.title = v.title;
  if (secMod) {
    li.append(kutucuk(m("secBaslik", v.title), secili.has(v.id), (on) => on ? secili.add(v.id) : secili.delete(v.id)));
    a.onclick = (e) => {
      e.preventDefault();
      secili.has(v.id) ? secili.delete(v.id) : secili.add(v.id);
      ciz();
    };
  } else {
    a.onclick = (e) => { e.preventDefault(); git(yol, hedef); };
  }
  const sure = el("span", "sure");
  if (KVD.bitti(v)) sure.append(el("b", "", m("bitti")), ` (${KVD.sure(v.d)})`);
  else sure.append(el("b", "", KVD.sure(v.t)), v.d ? ` / ${KVD.sure(v.d)}` : "");
  const kalan = KVD.kalanGun(v);
  const alt = kalan <= 5
    ? el("span", "alt yakinda", kalan <= 1 ? m("bugunSilinecek") : m("gunSonra", kalan))
    : el("span", "alt", m("izledin", neZaman(v.updated)));
  const tarih = el("span", "tarih", KVD.yayinTarihi(v) && m("yayini", KVD.yayinTarihi(v)));
  tarih.title = KVD.yayinTarihi(v, true);
  a.append(kapak(v), el("span", "baslik", KVD.kisaBaslik(v.title)), sure, tarih, alt);
  li.append(a);
  if (!secMod) li.append(cop(m("silBaslik", v.title), () => sil([v])));
  return li;
}

function kutucuk(etiket, isaretli, degisti) {
  const c = el("input");
  c.type = "checkbox";
  c.checked = isaretli;
  c.setAttribute("aria-label", etiket);
  c.onchange = () => { degisti(c.checked); ciz(); };
  return c;
}
function cop(etiket, is) {
  const b = el("button", "cop");
  b.type = "button";
  b.title = b.ariaLabel = etiket;
  b.innerHTML = COP;
  b.onclick = is;
  return b;
}

// VOD zaten bir sekmede açıksa o sekmeye geç, değilse yeni sekmede aç.
async function git(yol, hedef) {
  const [sekme] = await chrome.tabs.query({ url: yol + "*" });
  if (sekme) {
    await chrome.tabs.update(sekme.id, { active: true });
    await chrome.windows.update(sekme.windowId, { focused: true });
  } else await chrome.tabs.create({ url: hedef });
  window.close();
}

async function sil(liste) {
  geriAl = await chrome.storage.local.get(liste.flatMap((v) => [KVD.ONEK + v.id, KVD.RESIM + v.id]));
  await chrome.storage.local.remove(Object.keys(geriAl));
  secili.clear();
  secMod = false;
  $("#geri span").textContent = liste.length === 1 ? m("silindi") : m("silindiCok", liste.length);
  $("#geri").hidden = false;
  clearTimeout(geriSure);
  geriSure = setTimeout(() => { $("#geri").hidden = true; geriAl = null; }, 8000);
  yukle();
}

$("#geri button").onclick = async () => {
  if (geriAl) await chrome.storage.local.set(geriAl);
  geriAl = null;
  $("#geri").hidden = true;
  yukle();
};
$("#sec").onclick = () => { secMod = !secMod; secili.clear(); ciz(); };
$("#tumu").onclick = () => {
  const gor = gorunen(), hepsi = gor.every((v) => secili.has(v.id));
  for (const v of gor) hepsi ? secili.delete(v.id) : secili.add(v.id);
  ciz();
};
$("#sil").onclick = () => sil(vodlar.filter((v) => secili.has(v.id)));
ara.oninput = ciz;

let bekle = 0;
chrome.storage.onChanged.addListener((d) => {
  if (!Object.keys(d).some((k) => !k.startsWith("ui:"))) return;
  clearTimeout(bekle);
  bekle = setTimeout(yukle, 150);
});
yukle();
