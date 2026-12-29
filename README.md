# Puzzle masası

Tarayıcıda oynanan yapboz oyunu. 30, 35, 40, 100, 300, 500, 1000 ve 2000 parçalık puzzle seçenekleri var.

**Kapışma** 48, 108 ya da 192 parçalık resmi rakibinden önce bitirme yarışı. **Chill** şömine başında klasik yapboz.

## Özellikler
- Ege’de Akşam, Paris’te Bir Sahaf ve Mercan Bahçesi dahil dokuz görsel
- E-posta ve şifreyle kayıt olma, giriş yapma, şifremi unuttum
- Google hesabıyla tek tıkla giriş
- İlerleme kişinin hesabına otomatik kaydedilir, her cihazdan kaldığı yerden devam eder
- Misafir olarak oynama (ilerleme sadece o tarayıcıda), sonra giriş yapınca misafir puzzle'ları hesaba taşınır
- Parçalar sürüklenir, doğru yerine ya da uyan komşusuna yaklaşınca kendiliğinden yapışır
- Sabit tahta, serbest parçaları toplama, önizleme, kenar parçalarını ayırma, süre ve ilerleme

## Dosyalar
| Dosya | Ne işe yarar |
|---|---|
| `index.html` | Oyunun kendisi |
| `firebase-config.js` | Firebase proje ayarları (doldurulması gerekiyor) |
| `duel.js`, `rank.js` | Kapışma, eşleşme ve rütbeler |
| `net-firebase.js`, `database.rules.json` | Sitede canlı eşleşme ve güvenlik kuralları |
| `firestore.rules` | Veritabanı güvenlik kuralı, herkes sadece kendi kaydını görür |

## Giriş sistemini kurma (bir kerelik, yaklaşık 10 dakika)
1. https://console.firebase.google.com adresine Google hesabınla gir, **Proje ekle** de ve bir ad ver (örneğin puzzle-masasi). Google Analytics gerekmez.
2. Proje ana sayfasında **</>** (Web) simgesine bas, uygulamaya bir ad ver ve **Uygulamayı kaydet** de. Çıkan `firebaseConfig` içindeki değerleri `firebase-config.js` dosyasına yapıştır.
3. Sol menüden **Authentication → Başlayın → Sign-in method** bölümünde **E-posta/Şifre** ve **Google** seçeneklerini aç.
4. Aynı yerde **Settings → Authorized domains** kısmına `eneskrc0.github.io` ekle.
5. Sol menüden **Firestore Database → Veritabanı oluştur** de, bölge olarak `eur3 (europe-west)` seç, **üretim modu** ile başlat.
6. Firestore'da **Rules** sekmesine `firestore.rules` dosyasının içeriğini yapıştırıp **Yayınla** de.
7. **Rastgele rakip ve rütbeler için.** Sol menüden **Realtime Database → Veritabanı oluştur** de, konum olarak **Belçika (europe-west1)** seç, **kilitli mod** ile başlat. Üstte görünen `https://...firebasedatabase.app` adresini `firebase-config.js` içindeki `databaseURL` kısmına yapıştır.
8. Realtime Database'in **Kurallar** sekmesine `database.rules.json` dosyasının içeriğini yapıştırıp **Yayınla** de.

`firebase-config.js` boş kalırsa site yine çalışır, ama giriş olmadan misafir modunda açılır.

## Yayına alma
GitHub'da **Settings → Pages → Branch: main / root → Save**. Birkaç dakika sonra site `https://eneskrc0.github.io/puzzle/` adresinde açılır.

## Görseller
Şimdilik 6 resim kodla çiziliyor (`SCENES` dizisi). Gerçek fotoğraflar sonra eklenecek.
