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

## 22 Aralık 2026
- Tek oda. Fotoğrafın altında kalan kısım (koltuğun devamı, örgü battaniye, ahşap zemin, halı) Blender ile fotoğrafın kamera açısına ve ışığına göre 3B üretildi (tools/room_scene.py, tools/room_join.py, sonuç art/dusk_floor.webp)
- Gerçekçi şömine. Alev, 3B gaz simülasyonundan kaydedilen 96 karelik kesintisiz döngü (tools/fire.c, tools/fire_pack.py, sonuç art/fire.webp). Alevler kütüklerin arasından çıkıyor
- Masanın rengi odanın sıcak ışığına uyduruldu, yanlarda koyu alan yok, masanın hafif bir gölgesi var
- Gerçek puzzle hissi (ritual.js). Kapalı kutu, elle kaldırılan kapak, mühürlü şeffaf torba, parmakla yırtma, parçaların dökülmesi. Büyük puzzle'larda her 100 parça ayrı torbada
- Torba görüntüsü art/bag.webp, Blender kumaş simülasyonundan (tools/bag.py)
- Gerçekçi ve Rahat oyun tarzı. Gerçekçide parçalar dönük ve bir kısmı ters gelir, dokununca döner ya da yüzü açılır. Dönük ya da ters parça yerine oturmaz
- Önizleme yerine elde tutulan kutu kapağı. Resmi tahtada göster ve Parçaları düzelt seçenekleri kapağın altında
- Yerine oturan parça ışık yakalıyor, yeni karton, yırtma, dökülme ve kutu sesleri var
- Biten puzzle çerçevelenip şöminenin üstüne asılıyor (kayıtta framed alanı)
- Yatay telefonda torba sağ tarafta, tahta çok daha büyük
- Kayıt alanları. st (parça başına 0-3 dönüş, 4 ve üstü ters), op (açılan torbalar), real (oyun tarzı). Eski kayıtlar Rahat tarzda ve torbaları açık sayılarak açılıyor

## Yapılacaklar
- [ ] Firebase projesini kurup firebase-config.js dosyasını doldurmak (adımlar README içinde)
- [ ] GitHub Pages'i açmak
- [ ] Gerçek fotoğrafları seçip eklemek

## 22 Aralık 2026 · Koltuk tek parça
- Battaniye artık yarı fotoğraf yarı 3B değil. Tamamı `tools/room_scene.py` ile ilmek ilmek modellendi ve fotoğrafın üstüne serildi. Birleşme yeri yastıkların altındaki doğal kenar.
- Koltuk minderleri iki ayrı yumuşak minder oldu, kolçakla aynı yerde bitiyor.
- `art/dusk_floor.webp` fotoğrafın son 8 satırını tekrar ediyor ve onun altına giriyor (`#roomExt`). Büyütünce iki resim arasında çizgi açılmıyor.
- Masa kenarındaki gölge yumuşatıldı, tırtık gitti. Üst çubuk dar ekranda tek satır.

## 22 Aralık 2026 · Parça göründüğü yere düşüyor
- Elde tutulan parça eskiden 10 piksel yukarıda çiziliyordu ve bu pay büyütmeyle çarpılıyordu (%778'de 78 piksel). Artık tam düşeceği yerde çiziliyor, havada olduğunu sadece gölgesi gösteriyor.
- `constrainGroup` kenar parçalarını tahtanın içine itiyordu, düzeltildi. Tahtanın üstündeki parça bırakılınca yan dönmüyor (`restAngle`).
- Oturma payı parçanın %35'inden %45'ine çıktı (`snapReach`).
- Yakınken parça ekranın kenarında tutulursa masa kayıyor (`edgePan`). Torbanın üstüne bırakılan tek parça torbaya dönüyor (`backToBag`).
- iPhone'un metin seçme büyüteci ve Copy menüsü oyunda kapalı.

## 22 Aralık 2026 · İpucu
- Alt çubukta ampul düğmesi. 1000 ve 2000 parçada 5, diğerlerinde 3 hak (`hintMax`). Kalan hak kayıtta `hints` alanında, eski kayıtlar tam hakla başlar.
- Düğme sadece seçme modunu açar. Dokunulan parça (`useHint`) kendi yerine uçar, birleşmiş grup birlikte gider. Hak ancak parça seçilince harcanır.
- Hedef ekranın dışındaysa masa oraya kayar. `rasterizeView(also)` iki kamera konumunu birlikte çizer, arada boşluk kalmaz.

## 29 Aralık 2026 · Kapışma
- Menü ikiye ayrıldı (`#sides`). **Chill** eski oyunun tamamı, **Kapışma** yeni yarış.
- `duel.js` oyun, `duel-sound.js` ses ve müzik, `duel.css` görünüm, `art/duel_*.webp` resimlerin dikey (3:4) kesimleri.
- Resim 48, 108 ya da 192 kare. `cut()` kareleri 1-5'lik bloklara böler, aynı `seed` iki oyuncuya aynı blokları aynı sırayla verir. Bloklar kabaca bir kenardan öbürüne gelir, satırlar maç boyunca dolar.
- Bırakma payı 0.85 kare. Beyaz çerçeve bloğun gerçekten gideceği yeri gösterir.
- Kombo süresi `WINDOW`, bilgisayarın hızı `PACE` ve `BOTS`. Üç satır bir buz topu eder, 8 doğru blok bir mıknatıs.
- Arkadaş modu Claude'un `room` özelliğini kullanır (`duel-<kod>` odası). Her oyuncu kendi durumunu presence ile paylaşır, kayıt tutulmaz. GitHub Pages sürümünde çalışmaz.
- Skor `duel` kaydında durur (`store`), puzzle listesine karışmaz.
- Kare yetişmezse çözünürlük kendiliğinden düşer (`quality`).
- Bilgisayarda oyun iPhone 13 çerçevesinin içinde açılır (`phone.js`, `phone.css`, iç ekran 390 × 844). İçerideki sayfa kayıt ve oda için dış sayfanın Claude bağlantısını kullanır. İç ekran 9 saniyede açılmazsa normal geniş sayfaya döner. Telefonda hiç devreye girmez.
- Kapışma'da boş yerler renksiz, soluk ve hafif bulanık (`ghost`), konan parçaların çevresinde açık bir kenar var (`rim`). İkisi karışmasın diye.

## 29 Aralık 2026 · Rastgele rakip ve rütbeler
- Kapışma üç sekme, **Rastgele** (dereceli), **Bilgisayar** ve **Arkadaş** (ikisi de derecesiz).
- `rank.js`. Bronz, Gümüş, Altın, Platin, Elmas (her biri III, II, I ve 300 puan), 1500 puandan sonra Efsane. Eşit rakibi yenmek 25, yenilmek -19, Bronz'da kayıp yarım. Güçlü rakip daha çok verir, 3. galibiyetten sonra +5.
- Eşleşme `duel-queue` odasında sunucusuz yapılır (`seek`). Küçük kimlikli oyuncu sorar (`want`), öbürü kabul eder (`yes`), soran onaylar (`go`), ikisi `duel-m-<kod>` odasına geçer. Yakın rütbe önce, bekledikçe aralık açılır. 25 saniye kimse yoksa bilgisayar gelir, yarım puan verir ve Altın'a (600) kadar.
- Maç başlarken olası kayıp `pend` olarak yazılır, uygulamayı kapatan yenilmiş sayılır.
- Puanı oyuncunun kendi cihazı hesaplar. Hile koruması sadece veritabanı kuralındaki sınırdır (bir yazışta en çok +50).
- Canlı bağlantı Claude içinde `room`, sitede `net-firebase.js` (Realtime Database). İkisinin çağrıları aynı.

## 29 Aralık 2026 · Hesaplar
- Sitede (Firebase ayarlıyken) oyun giriş / kayıt ekranıyla açılır. Misafir Chill ve bilgisayarla oynayabilir, rastgele rakip, arkadaş ve sıralama hesap ister (`host.gate`).
- Kullanıcı adı tektir. `names/<anahtar>` adı ayırır, `players/<uid>` hesabın adını tutar. Büyük küçük harf ve i / ı aynı sayılır (`nameKey`). Google ile gelen kişi adını kendi seçer, gerçek adı kimseye gösterilmez.
- Cihazdaki rütbe kopyası hesap başına ayrı (`puz:duel@<uid>`).
- `database.rules.json` 18 durumla denendi (targaryen). Bir hesap tek ad alır, puan bir yazışta en çok 50 artar, sıralamadaki ad hesabın adı olmak zorunda.
- Claude içinde kayıt ekranı yoktur, oyuncu zaten Claude hesabıyla girmiştir.

## 29 Aralık 2026 · Aynı Claude hesabında iki oyuncu
- Claude içinde "Bu telefonda kim oynuyor?" satırı var. Her oyuncunun adı, rütbesi ve kaydı ayrı (`duel`, `duel~<anahtar>`), seçim cihazda durur (`duel-who`).
- Rastgele eşleşme aynı hesaptaki iki cihazı farklı oyuncu seçiliyse eşleştirir (`rival`).
- Arkadaş modu Claude içinde `room`, kendi sitesinde `friend.js` servisi ile çalışır.
