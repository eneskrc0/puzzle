# Arkadaş odaları

Canlı oyun https://puzzle-masasi-3ce5.karacaaenes35.chatgpt.site adresinde çalışır. GitHub Pages tek başına sunucu kodunu çalıştırmaz.

Cloudflare Worker için server/index.js dosyasını giriş noktası yapın. D1 veritabanını DB adıyla bağlayın ve ilk kurulumda 0000_rooms.sql şemasını uygulayın. İstemci dosyalarını aynı alan adında sunun ve /api/rooms yolundaki POST isteklerini Worker'a yönlendirin. Statik dosyalara sunucu ve veritabanı dosyalarını eklemeyin.

Bir oda en fazla iki cihaz alır. Oda sahibi 60 saniye bağlantı kurmazsa kod geçersiz olur. Dereceli maçlar bu hizmetten bağımsızdır.
