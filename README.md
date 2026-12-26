# Paty

Retro piksel evcil hayvan oyunu (Flix Toys). Oyuncu barınaktan ilk kedisini ya da köpeğini sahiplenir. Rehber Flix odaya yürüyerek gelir ve dostları besler, yıkar, onlarla oynar. Zaman gerçek saatle akar; oyun kapalıyken de dostlar uyur, uyanır, kaptaki mamayı yer, Flix de stoktan en çok 4 saatte bir mama koyar. Oyun kapalıyken ihtiyaçlar yarı hızda azalır ve yalnızca geçen zamanla 25'in altına inmez; dostlar oyun kapalıyken hastalanmaz (günde bir kez oynayan çocuk dostlarını acıkmış ama hasta değil bulur, Flix de önce neye basılacağını söyler). Dostlar hiçbir zaman kalıcı olarak kaybolmaz: çok uzun süre (36 saatten fazla) ilgisiz kalan ve önceden uyarı verilen bir dost "dolaşmaya çıkabilir", ama mahallede ücretsiz aranır ve bulunamazsa ertesi gün komşular getirir. İlk 7 gün ve 5. seviyeye kadar, ayrıca evdeki tek dost için bu hiç olmaz. Barınakta nadir cinsler var, Egzotik dükkandaki dostlar elmasla alınıyor.

- Web demo: `index.html` (GitHub Pages'te açılır, satın alma ve reklamlar demo olarak işaretli)
- iOS: `app/` (Capacitor 8, `com.flixtoys.paty`, yalnızca iPhone, dikey)
- Android: aynı `app/` (Google Play, `com.flixtoys.paty`, dikey). Play Console uygulama kimliği 4974423669756301317 (Flix Toys Official kurumsal hesabı)

## Dosyalar
| Yol | İçerik |
|---|---|
| `src/game.js` | Oyunun tamamı (çizim, simülasyon, Flix, barınak, mağaza, mini oyunlar) |
| `src/index.src.html` | Sayfa iskeleti ve stiller |
| `src/fonts/` | Pixelify Sans (SIL OFL). Oyuna gömülür, internetten hiçbir şey yüklenmez |
| `src/build.py` | `src/` → `index.html` (tek dosya) |
| `tests/regression.py` | Playtest düzeltmelerinin regresyon testleri (Playwright, gerçek dokunma): çevrimdışı simülasyon, dolaşma kuralları, arama, istismarlar, ebeveyn kapısının olmaması, test paneli, kayıtlar |
| `app/www/ads-config.js` | AdMob kimlikleri ve ayarları (boşsa Google test reklamı) |
| `app/www/ads.js` | AdMob servisi (Flix oyunlarındaki son, düzeltilmiş sürüm) |
| `app/www/native-bridge.js` | App Store satın almaları, geri yükleme, titreşim, yerel bildirimler |
| `app/www/flix-privacy.js` | Ayarlar'daki "Gizlilik Seçenekleri" düğmesi (AB/İngiltere/İsviçre) |
| `app/tools/ios_setup.py` | iOS projesini hazırlar: dikey, yalnızca iPhone, ikon, AdMob kimliği, 6 dilde ATT metni (`<dil>.lproj/InfoPlist.strings`), Google'ın SKAdNetwork listesi, `PrivacyInfo.xcprivacy` |
| `app/tools/ads_audit.py` | Her build'de Actions özetine GEÇTİ / UYARI / KALDI tablosu yazar: gerçek/test reklam kimlikleri ve aşağıdaki derslerin her biri. KALDI varsa build durur |
| `app/tools/asc_setup.py` | App Store Connect'i `appstore/metadata.json`'dan doldurur |
| `appstore/` | Mağaza metinleri (6 dil), 6,9" ekran görüntüleri (6 dil), IAP inceleme görseli |
| `appstore/tools/store_shoot.py`, `store_compose.py` | Ekran görüntülerini `index.html`'den yeniden üretir: hazır bir orta-oyun kaydı, 6 sahne × 6 dil, üstte dile göre başlık bandı (Pixelify Sans; Arapça Noto Kufi Arabic, `fonts-noto-core`) |
| `gizlilik.html`, `destek.html` | Paty gizlilik özeti (bağlayıcı metin: Flix Toys Gizlilik Politikası) ve destek sayfası, 6 dilde (GitHub Pages) |

Derleme: `python3 src/build.py` → `index.html`. Uygulama için `cd app && npm ci && npm run build`.

> **Durum (21 Kasım 2026):** Bundle ID `com.flixtoys.paty` kayıtlı; App Store Connect kaydı (Apple ID 6837497964) açıldı ve `app/tools/asc_web.js` ile tarayıcıdan dolduruldu: 6 dilde ad, alt başlık, açıklama, anahtar kelimeler, 36 ekran görüntüsü, kategori, yaş derecesi, inceleme bilgileri, ücretsiz fiyat, 4 IAP (fiyat, 175 ülke, inceleme görseli), Uygulama Gizliliği (yayınlandı), TestFlight bilgileri. AdMob uygulaması ve reklam birimleri `app/www/ads-config.js` içinde. GitHub Pages açık. TestFlight için eksik olan tek şey repo secret'ları.

## Önceki Flix oyunlarından alınan dersler (bu repoda baştan uygulandı)
**Satın almalar**
- **realOwned:** Ödeme ekranı açıkken eklentinin oluşturduğu geçici `virtual.*` işlem hiçbir şeyin kilidini açmaz. Sayılan tek şey gerçek, onaylanmış ya da bitmiş işlemdir. (Kick Up ve Jump'taki "ödemeyi kapatsan da ürün veriliyor" hatası.)
- **Teslim sırası:** Ürün önce oyuna teslim edilir ve hemen kaydedilir, işlem ancak ondan sonra kapatılır. Aynı işlem ikinci kez verilmez (`S.txs`).
- **Ask to Buy:** Ebeveyn onayı bekleyen alımda "onay bekliyor" mesajı çıkar, ürün onay gelince verilir.
- **Mesajlar:** Oyuncu ödeme ekranını kendisi kapatırsa mesaj çıkmaz. Mağazaya ulaşılamazsa ve satın alma başarısız olursa ayrı mesajlar çıkar.
- **Fiyatlar:** Uygulamada sabit TL fiyat yok, fiyatlar mağazadan gelir (yüklenene kadar "…" görünür).
- **Geri yükleme:** "Satın alımları geri yükle" hem Ayarlar'da hem satın alım mağazasında var. Yalnızca Reklamsız geri gelir; altın ve elmas paketleri tüketilebilir, bir kez verilir ve geri yüklemede tekrar verilmez.

**Reklamlar**
- **İzin sırası:** Önce Google onay mesajı (yalnızca AB/İngiltere/İsviçre), sonra Apple'ın izleme izni (ATT), en son AdMob başlar. (Apple 5.1.1(iv) reddi.)
- **ATT zamanlaması:** İzleme izni uygulama tam açıldıktan sonra sorulur. (Kick Up 1.5, Guideline 2.1 reddi.)
- **addListener:** `Promise.resolve(addListener(...))` kullanılıyor. Eskiden yüklenen reklam gösterilemiyordu.
- **AdMob sürümü:** Eklenti `8.3.0`'a sabit. 8.4.0, CocoaPods'ta olmayan bir bağımlılık istiyor ve TestFlight derlemesini kırıyor.
- **Kimlikler:** Boş ya da biçimi yanlış AdMob kimliği uygulamayı çökertmez, test kimliğine düşer. `ads_audit.py` her çalıştırmada uyarır.
- **Kitle:** Paty genel kitleye yöneliktir, özellikle çocuklara değil (Flix Toys politikası). Reklamlar Google'ın **G** içerik sınırıyla istenir (`maxAdContentRating: 'General'`); çocuk etiketleri (TFCD/TFUA) kapalı.
- **ATT metni** 6 dilde, **SKAdNetwork** listesi Google'ın güncel listesi (50+1 kimlik, 30 Ocak 2026).
- **Ödüllü reklam:** Ödül yalnızca AdMob'un ödül sinyalinden sonra verilir.
- **Ara reklam:** Yalnızca mini oyundan sonra çıkar. Kayıp dost aramasında hiç reklam yok (ödüllü "+1 hak" da kaldırıldı); bir dost dolaşmadayken ya da dolaşıp döndükten sonraki 5 dakika içinde ara reklam çıkmaz. Eğitimde hiç çıkmaz, 3 dakikada en fazla 1 kez gösterilir, ödüllü reklamdan sonraki 1 dakika içinde gösterilmez, "Reklamsız" alındıysa hiç çıkmaz. Banner yok.

**iOS ve TestFlight**
- **Xcode 27 / iOS 27 SDK** (Nisan 2027'den itibaren yükleme için zorunlu). İş akışları GitHub'ın `xcode-27` görüntüsünde çalışır, en yeni kararlı `Xcode_27*.app`'i seçer, yoksa ya da SDK 27 değilse durur; arşivdeki `DTSDKName` log'a yazılır.
- Yalnızca iPhone (`TARGETED_DEVICE_FAMILY = 1` doğrulanıyor). Kick Up, iPad yüzünden Guideline 4 reddi almıştı.
- Arşiv imzasız alınıyor, imza dışa aktarırken atılıyor (sertifika sınırı sorunu).
- Build numarası düz: 1, 2, 3… (iş akışının çalıştırma sayısı; Mac'ten `ios.sh yukle` için `BUILD_NUMBER` elle verilir).
- `ITSAppUsesNonExemptEncryption = NO` olduğu için her yüklemede şifreleme sorusu gelmiyor.

**İnceleme**
- **Ganimet kutusu yok:** Altın da elmas da satın alınabiliyor (30 Kasım 2026'dan beri altın paketleri var), bu yüzden altın ya da elmasla alınan HİÇBİR şey rastgele olamaz. Her ürün alınmadan önce görünür; barınaktaki dost göründüğü gibi sahiplenilir; barınak yenileme ücretsizdir (`BAL.SHELTER_FREE_EVERY`, 4 saatte bir) ve yeni gelenler zamanla kendiliğinden gelir; komşu hediyesi (60 altın) albümdeki sıradaki çıkartmayı verir ve mağazada adını yazar. Rastgelelik yalnızca ücretsiz olanlarda kalır, olasılıklar barınakta yazıyor. `tests/regression.py coins` altın/elmas harcayan her satırın `Math.random`'a ulaşmadığını tarar; `ads_audit.py` de kontrol eder. Yaş derecesindeki "ganimet kutusu: Hayır" cevabı buna dayanır: yeni bir altın/elmas harcaması eklersen rastgele olmasın.
- Test paneli App Store derlemesinde yok: `app/tools/build_www.py` `/*@dev*/ … /*@enddev*/` arasını kesip atıyor ve kalırsa build'i durduruyor; kod kalsa bile `NATIVE` derlemede hiç gösterilmiyor. Panel yalnızca web demosunda var.
- **Ebeveyn kontrolü:** Yok (sahibin kararı, 30 Kasım 2026). Satın almalar Apple'ın ödeme ekranıyla onaylanır; uygulama "Çocuklar" kategorisinde değil, bu yüzden Apple 1.3 ebeveyn kapısı şartı uygulanmaz.
- **Kitle:** Uygulama içi metin gizlilik politikasıyla aynı: genel kitleye yönelik, çocuklar için ebeveyn gözetimi önerilir.
- Bildirim izni eğitimden sonra, açıklama yapılarak soruluyor. Bildirimler nazik dilli, günde en fazla 2, 21:00-08:00 arası hiç yok; bir dostun dolaşmaya çıkabileceği durumda önceden "seni özledi" hatırlatması gider.

**Denge:** Tüm denge sayıları `src/game.js` içindeki `BAL` nesnesinde (çevrimdışı simülasyon, ihmal sınırı, koruma süresi, arama, sevme sınırı, mini oyun altın tavanı, bildirimler, saat oynatma).

## Yayın adımları

### 1. GitHub secret'ları (Flix Jump / Kick Up'takilerle aynı değerler)
```bash
R=onatdenizsener/paty
gh secret set APP_STORE_CONNECT_KEY_ID      -R $R -b "KEY_ID"
gh secret set APP_STORE_CONNECT_ISSUER_ID   -R $R -b "ISSUER_ID"
gh secret set APPLE_TEAM_ID                 -R $R -b "TEAM_ID"
gh secret set APP_STORE_CONNECT_PRIVATE_KEY -R $R < ~/Downloads/AuthKey_KEY_ID.p8
# İnceleme iletişim bilgisi (isteğe bağlı, App Store Connect'te elle de girilebilir)
gh secret set REVIEW_FIRST_NAME -R $R -b "Ad"
gh secret set REVIEW_LAST_NAME  -R $R -b "Soyad"
gh secret set REVIEW_PHONE      -R $R -b "+905xxxxxxxxx"
```
API anahtarının rolü **Yönetici (Admin)** olmalı.

### 2. App Store Connect'te uygulama kaydı (bir kez, elle; API ile açılamıyor)
Uygulamalar > **+** > Yeni Uygulama:
- Platform: iOS
- Ad: **Paty: Retro Evcil Hayvan**
- Ana dil: Türkçe
- Paket kimliği: `com.flixtoys.paty`
- SKU: `paty1`
- Erişim: Tam Erişim

Paket kimliği listede yoksa önce 3. adımdaki iş akışını `only=bundle` ile çalıştır, kimliği o kaydeder.

### 3. App Store Connect'i doldur
```bash
gh workflow run asc-setup.yml -R onatdenizsener/paty
```
Bu iş akışı şunları doldurur:
- 6 dilde (TR, EN, AR, FR, DE, ES) ad ve alt başlık
- Kategori: Oyunlar > Simülasyon / Gündelik
- Yaş derecesi 4+
- Sürüm 1.0 metinleri: açıklama, anahtar kelimeler, tanıtım metni, destek ve pazarlama linki, telif
- 6,9" ekran görüntüleri (6 dilde, her dilde 6 adet)
- İnceleme notu
- 7 uygulama içi ürün: 6 dilde adları, fiyatları, tüm ülkeler, inceleme görseli (ürünün `reviewScreenshot` alanı; altın paketlerinde `appstore/iap_review_coins.png`)
- Uygulama fiyatı: ücretsiz
- TestFlight test bilgileri ve "Flix ekibi" dahili test grubu

Tekrar çalıştırmak güvenli. Run sayfasındaki notice'lar her adımın sonucunu yazar.

| Ürün kimliği | Tür | Fiyat (TR) | İçerik |
|---|---|---|---|
| `paty_gems_50` | Tüketilebilir | ₺49,99 | 50 elmas |
| `paty_gems_120` | Tüketilebilir | ₺99,99 | 120 elmas |
| `paty_gems_300` | Tüketilebilir | ₺199,99 | 300 elmas |
| `paty_coins_500` | Tüketilebilir | ₺49,99 | 500 altın |
| `paty_coins_1200` | Tüketilebilir | ₺99,99 | 1.200 altın (+%20) |
| `paty_coins_3000` | Tüketilebilir | ₺199,99 | 3.000 altın (+%50) |
| `paty_noads` | Tüketilemez | ₺79,99 | Reklamsız (ara reklamlar kalkar) |

### 4. TestFlight'a yükle
```bash
gh workflow run ios-testflight.yml -R onatdenizsener/paty -f version=1.0
gh run watch -R onatdenizsener/paty
```
Yükleme 15-25 dakika sürer. Build, 10-30 dakika sonra TestFlight'ta görünür. Satın almayı denemek için iPhone'da Ayarlar > App Store > Sandbox Hesabı.

### 5. Elle yapılması gerekenler (API desteklemiyor)
- **Uygulama Gizliliği** (App Store Connect > Uygulama Gizliliği): "Evet, veri toplanıyor". Seçilecekler:
  - **Cihaz Kimliği:** Üçüncü taraf reklam + Analiz; izleme için kullanılıyor: **Evet**; kimliğe bağlı: Hayır
  - **Ürün Etkileşimi:** Üçüncü taraf reklam + Analiz; izleme: Hayır
  - **Reklam Verileri:** Üçüncü taraf reklam; izleme: Hayır
  - **Kaba Konum:** Üçüncü taraf reklam; izleme: Hayır
  - **Çökme Verileri:** Uygulama işlevselliği + Analiz; izleme: Hayır
  - **Performans Verileri:** Üçüncü taraf reklam + Analiz (Google'ın açıklamasına göre reklam göstermek için de kullanılıyor); izleme: Hayır
  - **Satın Alımlar:** toplanmıyor. Ödemeyi Apple işliyor, oyun yalnızca cihazda tutuyor.
  - Gizlilik politikası: https://www.flixtoysofficial.com/sayfa/flix-toys-privacy-policy (tüm Flix oyunlarıyla aynı; Paty özeti `gizlilik.html`)
- **Anlaşmalar:** "Ücretli Uygulamalar" anlaşması imzalı olmalı. İmzalı değilse satın almalar TestFlight'ta bile çalışmaz.
- **Sürüme IAP ekleme:** İlk sürümde, sürüm sayfasındaki "Uygulama İçi Satın Almalar ve Abonelikler" bölümünden 7 ürünü (3 altın, 3 elmas paketi, Reklamsız) ekle, sonra İncelemeye Gönder. Altın paketleri sonradan eklendi: `asc-setup.yml` (ya da `asc_web.js`) yeniden çalıştırılınca oluşturulur.
- **AdMob:**
  - apps.admob.com'da iOS uygulaması "Paty" aç, bir Ödüllü ve bir Geçiş reklam birimi oluştur.
  - Kimlikleri `app/www/ads-config.js`'e yaz ya da `PATY_ADMOB_APP_ID`, `PATY_ADMOB_REWARDED_ID`, `PATY_ADMOB_INTERSTITIAL_ID` secret'ı olarak gir. Girilene kadar Google test reklamları çıkar.
  - Gizlilik ve mesajlaşma bölümünde GDPR mesajı oluştur.
  - app-ads.txt: `google.com, pub-9939733946730095, DIRECT, f08c47fec0942fa0` satırı App Store'daki geliştirici web sitesinin (pazarlama linki https://www.flixgamestudios.com) kökünde olmalı: https://www.flixgamestudios.com/app-ads.txt
  - AdMob > Engelleme denetimleri > İçerik: en yüksek reklam içerik derecesi **G**.
- **GitHub Pages:** Settings > Pages > Branch: `main` / root. Gizlilik ve destek linkleri buna bağlı.

## Android / Google Play (10 Aralık 2026)
- Derleme: `android-` ile başlayan bir dala push → `.github/workflows/android.yml`: debug APK, sürüm paketi (.aab), Android 15 emülatöründe açılış testi; çıktılar `android-out` dalına yazılır. Sürüm adı `app/VERSION_ANDROID`, sürüm kodu = çalıştırma sayısı + 100.
- İmza: Paty'nin kendi yükleme anahtarı (`paty-upload.jks`, takma ad `upload`) repoda YOK. Secret olarak `ANDROID_KEYSTORE_BASE64` + `ANDROID_KEYSTORE_PASSWORD` girilirse iş akışı paketi kendisi imzalar; girilmezse imzasız paket `jarsigner` ile imzalanır. Uygulama imzalamayı Google Play yapar.
- `tools/android_setup.py`: AdMob Android uygulama kimliği (`ANDROID_APP_ID`, boşsa test), dikey ekran, tam ekran, ikon, bildirim ikonu `ic_stat_paty`, bildirim izni; tam zamanlı alarm izni (SCHEDULE_EXACT_ALARM) çıkarılır, hatırlatmalar için gerekmez.
- Metinler Android'de "Google Play" der (satın alma notu, bildirim izni yolu).
- Eksikler: Google Payments satıcı hesabı (olmadan uygulama içi ürünler açılamaz), AdMob'da Android "Paty" uygulaması ve reklam birimleri, mağaza girişi ve Uygulama içeriği beyanları.

## Bildirimler (1.0.1 düzeltmesi)
Hatırlatmalar eskiden yalnızca oyun arka plana geçerken kuruluyordu; iOS/Android web görünümünü o anda durdurduğu için kurulum çoğu zaman sisteme ulaşmıyordu, oyun her açılışta da hepsini siliyordu. Artık oyun açıkken 2 dakikada bir ve her dönüşte yenileniyor (açıkken en erken 20 dakika sonrasına, `BAL.NOTIF_OPEN_LEAD`), arka plana geçerken hemen tek çağrıyla kuruluyor. Telefon ayarlarından izin kapatılırsa oyundaki düğme de Kapalı olur. Test: `tests/regression.py notif-native`.

**1.0.2:** 1.0.1'den sonra da düzenli oynayan kimseye bildirim gitmiyordu: yalnızca "acıktı" ve "dolaşmaya çıkabilir" hatırlatmaları vardı, Flix yokken mama doldurduğu için ilki 1-3 gün sonraya düşüyor (ya da hiç kurulmuyor), her girişte de ileri kayıyordu. Artık ihtiyaçtan bağımsız hatırlatmalar var: çıkıştan 4 saat sonra (`BAL.NOTIF_FIRST`), sonra 1, 2, 3, 5, 7, 10 ve 14. günlerin akşamı 18:30 (`BAL.NOTIF_DAYS`). Günde en fazla 2 ve 21:00-08:00 sessizliği aynen geçerli. Bildirim açılınca hemen bir onay bildirimi gelir (`notify.hello`). iOS'ta bildirimler artık sesli. Testler: `notif-everyone`, `notif-bridge`.

## Yasal linkler (Flix Toys ortak sayfaları)
| | URL |
|---|---|
| Gizlilik Politikası (App Store Connect) | https://www.flixtoysofficial.com/sayfa/flix-toys-privacy-policy |
| Kullanım Şartları (Paty) | https://www.flixtoysofficial.com/sayfa/paty-terms-of-service-kullanim-sartlari |
| EULA | https://www.flixtoysofficial.com/sayfa/flix-toys-end-user-license-agreement-eula (App Store Connect'teki "Lisans Sözleşmesi" Apple Standart EULA olarak kalır; linkler açıklamanın sonunda) |
| KVKK Aydınlatma Metni | https://www.flixtoysofficial.com/sayfa/flix-toys-kvkk-aydinlatma-metni |
| Hukuki bilgiler ve destek | https://www.flixtoysofficial.com/sayfa/flix-toys-legal-information-support-hukuki-bilgiler-ve-destek |
| Destek (App Store Connect) | https://onatdenizsener.github.io/paty/destek.html |
| Pazarlama | https://www.flixgamestudios.com (Paty sayfası açılınca /paty/ yapılabilir) |

Yaş derecesi (`asc_setup.py`, Apple'ın 4+/9+/13+/16+/18+ sistemi): reklam Evet, yarışma Seyrek (günlük görevler, rekor), ganimet kutusu / sosyal medya / sohbet / kullanıcı içeriği Hayır, diğer içerik Yok → 4+. "Paylaşılan Konum" ve "Flört ve İlişkiler" soruları 12 Ocak 2027'ye kadar App Store Connect'te Hayır olarak cevaplanmalı.

## Diller
Oyun Türkçe (varsayılan), İngilizce, Arapça (sağdan sola), Fransızca, Almanca ve İspanyolca. Dil açılış ekranından ya da Ayarlar > Dil / Language'den seçilir.
- Çeviriler: `src/i18n_src.txt` (satır başına `Türkçe || English || العربية || Français || Deutsch || Español`; `[patterns]` altında isim ve sayı içeren cümleler). `src/build.py` bunu `src/i18n.js`'e çevirip oyuna gömer.
- Sayılı kalıplarda çoğul: `{1|one=$1 gem|other=$1 gems}` (1. yakalanan sayıya göre biçim seçilir; EN/DE/ES one/other, FR 0-1 one, AR zero/one/two/few/many/other, TR çoğul yok). Harf içermeyen yazılar (ör. `+%20`) tabloda varsa çevrilir.
- Font: `src/fonts/patch_pixelify.py` Pixelify Sans'ın fi/fl bağlı harflerini kapatır, 2, 5 ve C'yi ayırt edilir çizer (yamalı .woff2'ler repoda).
- Oyun metni Türkçe yazılır. Çeviri, Flix'in konuşmalarına, bildirimlere, tuval yazılarına ve ekrandaki her yazıya uygulanır. Yeni bir yazı eklersen `i18n_src.txt`'e de ekle. Web'de `window.__paty.MISS` çevrilmemiş yazıları listeler.
- Mağaza: 6 dilde ad, alt başlık, açıklama, anahtar kelime, IAP adları ve 6'şar dilli ekran görüntüsü (`appstore/screenshots/<dil>_N.png`).

## Durum (30 Kasım 2026)
- Bitti: çatı katı (+2 dost yeri, Yıldız Avı), dekorlar, albüm, başarılar, haftalık hedefler, 7 günlük giriş takvimi, bağ seviyeleri, mevsim hediyeleri, büyük yazı. Dostlar kalıcı olarak kaybolmaz.
- Test paneli yalnızca web demosunda (`/*@dev*/` bloğu, App Store derlemesinden kesilir).
- Testler: `python3 tests/regression.py` (Playwright). Font yaması: `python3 src/fonts/patch_pixelify.py`.
- Mağaza: `appstore/metadata.json` metinleri ve 36 ekran görüntüsü güncel oyuna göre yenilendi (30 Kasım).

## Sonraki adımlar
- Denge ayarları (ayrı dalda sürüyor). Arayüz değişirse ekran görüntülerini `appstore/tools/store_shoot.py` + `store_compose.py` ile yeniden çek.
- Metinleri ve ekran görüntülerini App Store Connect'e yükle (`app/tools/asc_setup.py` / `asc_web.js`).
