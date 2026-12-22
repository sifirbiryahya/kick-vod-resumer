<div align="center">

<img src="docs/banner-tr.png" alt="Kick Kaldığım VOD'lar: Kick VOD'larını kaldığın yerden izle. Eklenti penceresi VOD'ları yayıncıya göre ilerleme çubuklarıyla listeler." width="100%">

# Kick Kaldığım VOD'lar (Kick VOD Resumer)

**Kick'te geçmiş yayınları (VOD) kaldığın yerden izlemeni sağlayan tarayıcı eklentisi.**

[English](README.md) | Türkçe

### [Son sürümü indir](https://github.com/sifirbiryahya/kick-vod-resumer/releases/latest/download/kick-vod-resumer.zip)

</div>

> **Resmî değildir.** Bu eklenti Kick'e ait değildir, Kick tarafından yapılmamış ve onaylanmamıştır. "Kick" adı ve logosu hak sahiplerine aittir. Ücretsizdir, ticari amacı yoktur, bir izleyici tarafından yapılmıştır.

## Ne yapar

- kick.com'da geçmiş yayın izlerken kaldığın dakikayı yaklaşık 5 saniyede bir kaydeder.
- VOD'u tekrar açınca seni o dakikaya götürür. Sekme ya da tarayıcı birden kapansa bile çalışır.
- VOD'larını yayıncıya göre listeler. Kapak, ilerleme çubuğu ve arama vardır.
- Kick'teki VOD kapaklarının üstünde de ilerleme çubuğu gösterir.
- 30 gün izlemediğin VOD'ları siler, liste şişmez.
- Türkçe ve İngilizce çalışır. Dili tarayıcına göre seçer.

<img src="docs/in-use-tr.png" alt="2:24:00'dan devam eden bir VOD ve baştan başlatma düğmesi olan bildirim. Sağdaki kapaklarda ilerleme çubukları var." width="100%">

*VOD'u tekrar açınca 2:24:00'a gidiyor, istersen baştan başlatabiliyorsun. Kapaklardaki yeşil çubuklar ne kadar izlediğini gösteriyor. Görsellerdeki yayıncılar ve VOD'lar uydurmadır, sayfa da Kick'in tasarımı değil, basit bir örnektir.*

## Kurulum

Eklenti Chrome Web Mağazası'nda yok, elle eklemen gerekiyor. Bir dakika kadar sürer.

1. [Zip dosyasını indir](https://github.com/sifirbiryahya/kick-vod-resumer/releases/latest/download/kick-vod-resumer.zip) ve kalıcı bir klasöre çıkar. Tarayıcı eklentiyi bu klasörden çalıştırır, o yüzden klasörü silme.
2. Tarayıcında `chrome://extensions` adresini aç.
3. Sağ üstten **Geliştirici modu**'nu aç.
4. **Paketlenmemiş öğe yükle**'ye tıkla ve çıkardığın `kick-vod-resumer` klasörünü seç. İçinde `manifest.json` olan klasör budur.
5. Açık Kick sekmelerin varsa yenile.

Hep görünsün istersen araç çubuğundaki yapboz simgesine tıklayıp **Kick Kaldığım VOD'lar**'ı sabitle.

Chrome için yapıldı. Edge, Brave ve Opera gibi Chromium tabanlı tarayıcılarda da çalışması beklenir ama denenmedi. Firefox desteklenmiyor.

## Kullanım

Kick'te her zamanki gibi VOD izle, bir şeye basman gerekmez. Sonra devam etmek için aynı VOD'u Kick'te aç ya da eklenti penceresinden seç.

## Güncelleme

1. Yeni zip'i indir ve dosyaları **aynı klasörün** üstüne yaz.
2. `chrome://extensions` sayfasında eklentinin yenile (↻) düğmesine bas.
3. Açık Kick sekmelerini yenile.

Güncellemek için eklentiyi kaldırma. Kaldırırsan kayıtlı dakikaların silinir.

## Gizlilik

- İzleme geçmişin tarayıcında kalır. Hesap, istatistik toplama ya da geliştiriciye ait bir sunucu yoktur.
- Eklenti sadece kick.com'a bağlanır. Yayın tarihini, kapakları ve yayıncı resimlerini oradan alır.

| İzin | Neden |
|---|---|
| `storage`, `unlimitedStorage` | Dakikaları ve kapakları bilgisayarında saklamak |
| `alarms` | Eski kayıtları temizlemek |
| `kick.com` erişimi | Oynatıcının dakikasını okumak ve ayarlamak |

## Sorun olursa

Kick sitesini değiştirirse bir şeyler bozulabilir. [Buradan bildir](https://github.com/sifirbiryahya/kick-vod-resumer/issues): ne yaptığını, ne olduğunu ve hangi tarayıcıyı kullandığını yaz.

## Lisans

[PolyForm Noncommercial 1.0.0](LICENSE.md). Eklentiyi ücretsiz kullanabilir, değiştirebilir ve ticari olmayan amaçlarla paylaşabilirsin. Satmak ve ticari amaçla kullanmak yasaktır.

Lisans bu projenin kendi kodunu kapsar. Kick'in adını ve logosunu kapsamaz.

## Teşekkür

Eklenti penceresinde [Inter](https://github.com/rsms/inter) yazı tipi kullanılıyor. Lisansı: [SIL Open Font License](yazi/LISANS.txt).
