# Geliştirme notları

## 20 Aralık 2026
- İlk sürüm. 6 kodla çizilen resim, 100 / 300 / 500 / 1000 / 2000 parça seçenekleri
- Parçalar doğru yere ya da uyan komşuya yaklaşınca yapışıyor, birleşenler grup olarak taşınıyor
- Telefonda iki parmakla yakınlaştırma, masayı kaydırma, önizleme, kenarları ayırma, süre ve ilerleme göstergesi
- Otomatik kayıt. Her hamleden birkaç saniye sonra, menüye dönünce ve sekme kapanınca kaydediyor
- Giriş sistemi (Firebase). E-posta ve şifreyle kayıt ve giriş, Google ile giriş, şifremi unuttum
- Misafir modu. Giriş yapılınca misafir puzzle'ları hesaba taşınıyor
- firestore.rules ile herkes sadece kendi kaydını görebiliyor

## 20 Aralık 2026 akşam, performans ve hata düzeltmeleri
- Masa ve yerleşmiş parçalar artık bir kez çiziliyor. Sürüklenen parça ayrı ince bir katmanda çiziliyor. 2000 parçada sürükleme karesi yaklaşık 300-1000 ms'den 3 ms'ye indi
- Ekran sadece bir şey değişince yenileniyor. Boşta işlemci kullanımı yüzde 100'den yaklaşık yüzde 3'e indi (ısınma ve pil)
- Yakınlaştırırken yerleşmiş parçalar tek tek değil, hazır tahta görüntüsünden çiziliyor
- İki parmakla yakınlaştırma ve kaydırma sırasında keskin yeniden çizim en fazla 180 ms'de bir yapılıyor
- Çizim yüzeyi telefon ekranına göre küçültüldü (9,5 milyon pikselden 6 milyona)
- Hata düzeltildi. Telefonda adres çubuğu açılıp kapanınca yakınlaştırma sıfırlanıyordu
- Hata düzeltildi. Menüye dönünce büyük resim katmanları hafızada kalıyordu, birkaç büyük puzzle sonrası iPhone'da çökme riski vardı
- Hata düzeltildi. Şömineli oda resmi geniş ekranlarda dikey eziliyordu (bilgisayarda yüzde 28, yatay telefonda yüzde 43). Artık oranı korunuyor, alev ocağa hizalı
- Claude uygulaması içinde açılınca ilerleme Claude hesabına kaydediliyor
- Hata düzeltildi. Dikey telefonda masa resmi yukarı hizalanıp tekrar ediyordu. En altta yapraklı tablo ve perde görünüyor, masanın ön kenarı da yukarıda kalıyordu
- Büyütünce netlik. Yerleşmiş parçalar yakınlaştırınca hazır tahta görüntüsü yerine orijinal resimden tek tek kesiliyor. Serbest parçalar daha erken yüksek çözünürlüğe geçiyor
- Ege, Paris ve Mercan çizimleri Real-ESRGAN (realesr-general-x4v3) ile 4 kat büyütülüp 4608 × 3072 piksele indirildi. 2000 parçada bile %800 büyütmede net
- Menüde küçük önizlemeler (_t.webp) yükleniyor, büyük resim sadece puzzle açılınca indiriliyor
- Büyütme ve kaydırma sırasında hiç çizim yapılmıyor, sadece ekran kartı görüntüyü büyütüyor. Parmak kalkınca önce hızlı taslak, sonra net parçalar karelere bölünerek çiziliyor. Böylece ekran donmuyor
- Görünen alanın çevresinde yüzde 15 pay bırakılıyor, kısa uzaklaştırma ya da kaydırmada boşluk görünmüyor

## 21 Aralık 2026
- iPhone (Safari altyapısı) için netlik düzeltmesi. Parça katmanları kendi GPU katmanına alındı ve piksel boyutuna göre yerleştirildi. Safari artık parçaları ekran çözünürlüğünde yeniden çizip büyütürken germiyor
- Büyütmede her zaman yüksek kaliteli yumuşatma kullanılıyor
- Parça kutusu. 300 ve daha büyük puzzle'larda parçalar ekranın altındaki kutu şeridinde 100'er tane duruyor. Oklarla sonraki ya da önceki 100 parçaya geçiliyor, parça yukarı sürüklenerek masaya alınıyor. Kutu boşalınca sıradaki 100 kendiliğinden geliyor
- Kutu şeridindeki parçalar orijinal resimden kesildiği için net. Kenarları ayır, kenar parçalarını ilk kutulara alıyor
- Kutu sırası ve açık kutu kaydediliyor, eski kayıtlar eskisi gibi açılıyor
- Kutu açıkken tahta masanın üst kısmını dolduracak kadar büyük gösteriliyor. Kutudaki parçalar büyütüldü (telefonda 70, bilgisayarda 80 piksel). Topla, masadaki tek parçaları kutuya geri koyuyor
- Kutudan önce kaydedilmiş büyük puzzle'lar açılınca dağınık tek parçalar karıştırılıp kutuya alınıyor. Birleşik ve yerleşmiş parçalar yerinde kalıyor
- Küçük puzzle'larda dik telefonda tahta üstte, bütün parçalar altında. Yatay ekranda parçalar tahtanın iki yanında
- Kutu şeridinde kaydırmadan en az 20 parça görünüyor. Telefonda 3 sıra × 7, bilgisayarda 2 sıra
- Yerleştirme. Parça tam parmağın bırakıldığı yere düşüyor. Doğru yerine ekranda yaklaşık 12 piksel yakın bırakılınca yapışıyor, uzağa atılınca yerini kendiliğinden bulmuyor. Doğru yeri gösteren bir işaret yok. Parçayı tutmak için dokunma alanı genişletildi
- Tek oda görünümü. Masa fotoğrafı masanın kendi şekline göre kesildi, sandalyeler ve diğer odanın duvarları görünmüyor. Masanın yanlarında ve arkasında şömineli oda loş ve hafif bulanık olarak devam ediyor (art/dusk_floor.webp, oda fotoğrafının alt kenarından üretildi)
- Masanın yanlarındaki koyu alan yerine odanın devamı. Koltuğun önü ve oturma kısmı aşağı uzuyor, sağda dolaplar zemine iniyor, altta şöminenin ışığını alan sıcak ahşap zemin var. Görüntü tools/room_ext.py ile oda fotoğrafından üretildi (python3 tools/room_ext.py art/dusk.webp art/dusk_floor.webp). Yumuşatma ve germe yok, keskin dokular. Duvar ve dolaplar aynı zemin çizgisinde, koltuk daha önde olduğu için daha aşağıda bitiyor

## Yapılacaklar
- [ ] Firebase projesini kurup firebase-config.js dosyasını doldurmak (adımlar README içinde)
- [ ] GitHub Pages'i açmak
- [ ] Gerçek fotoğrafları seçip eklemek
