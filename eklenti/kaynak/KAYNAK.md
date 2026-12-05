# Eklenti kaynağı

Hisar Dosya Bilgi, [ZEBAS204/adobe-wakatime](https://github.com/ZEBAS204/adobe-wakatime) (MIT, commit `e8ec760`) kodundan türetildi.
WakaTime ile hiçbir bağlantısı kalmadı: kimlik `com.hisarkapisi.dosyabilgi`, yalnız Premiere (PPRO), veri yalnız `adobepremierbilgi.hisarlab.com`'a gider.
Orijinal lisans: `LICENSE`. Farklar: `../hisar-yamasi.diff`.

Derleme: `npm ci && npm run build:cep` → `dist/` klasörü `hisar-dosya-bilgi` adıyla zip'lenir (`../hisar-dosya-bilgi-cep.zip`).
