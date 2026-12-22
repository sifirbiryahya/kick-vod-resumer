// Arka plan: eski kayıtları temizler, kapak ve avatarları küçültüp hazırlar.
importScripts("ortak.js");

function kur() {
  chrome.alarms.create("temizlik", { delayInMinutes: 1, periodInMinutes: 360 });
  KVD.temizle();
}
chrome.runtime.onInstalled.addListener(kur);
chrome.runtime.onStartup.addListener(kur);
chrome.alarms.onAlarm.addListener((a) => {
  if (a.name === "temizlik") KVD.temizle();
});

// Resmi indirir, istenen boyuta kırpar ve metin olarak döndürür.
// Böylece Kick resmi silse bile eklentide görünmeye devam eder.
async function resimHazirla({ url, en, boy }) {
  const u = new URL(url);
  if (u.protocol !== "https:" || !/(^|\.)kick\.com$/.test(u.hostname)) return "";
  const r = await fetch(u);
  if (!r.ok) return "";
  const b = await createImageBitmap(await r.blob());
  const o = Math.max(en / b.width, boy / b.height);
  const tuval = new OffscreenCanvas(en, boy);
  const c = tuval.getContext("2d");
  c.imageSmoothingQuality = "high";
  c.drawImage(b, (en - b.width * o) / 2, (boy - b.height * o) / 2, b.width * o, b.height * o);
  const bayt = new Uint8Array(await (await tuval.convertToBlob({ type: "image/webp", quality: 0.82 })).arrayBuffer());
  let s = "";
  for (let i = 0; i < bayt.length; i += 8192) s += String.fromCharCode(...bayt.subarray(i, i + 8192));
  return "data:image/webp;base64," + btoa(s);
}
chrome.runtime.onMessage.addListener((m, _, cevap) => {
  if (!m || m.is !== "resim") return;
  resimHazirla(m).then(cevap, () => cevap(""));
  return true;
});
