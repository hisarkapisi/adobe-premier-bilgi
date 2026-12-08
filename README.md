# adobe-premier-bilgi — editör hangi videoda çalışıyor?

**Kısaca:** Editör Premiere'de bir video projesi açınca, kimse bir şey yazmadan o video video hattı veritabanında **"yapılıyor"** olur ve
editör o videoya bağlanır. Editörün Premiere'ine "Hisar Dosya Bilgi" eklentisi kurulur, eklenti 2 dakikada bir projedeki medya dosyalarının
adını ve boyutunu `adobepremierbilgi.hisarlab.com` adresine gönderir, sunucu bunları QNAP dizininde bulup videoyu tespit eder.
Kurulum: 2026-12-05 (Onur onayıyla). Editörler: Yasin, Baybars, Sefa, Furkan, Özcan (+ deneme için Onur), her birinin ayrı anahtarı var.

| Dosya | Ne işe yarar |
|---|---|
| `eklenti/hisar-dosya-bilgi-cep.zip` | Editörlere verilen Premiere eklentisi (kurulum: `eklenti/EDITOR-KURULUM.md`; editörün Claude'u için hazır talimat: `eklenti/CLAUDE-KURULUM.md`) |
| `eklenti/kaynak/` | Eklentinin kaynak kodu (MIT; bkz. `eklenti/kaynak/KAYNAK.md`). Derleme: `npm ci && npm run build:cep` → `dist/` klasörü `hisar-dosya-bilgi` adıyla zip'lenir |
| `eklenti/hisar-yamasi.diff` | Eklentinin orijinalinden farkı |
| `server.py`, `Dockerfile`, `docker-compose.yml` | Sunucudaki alıcı servis (Coolify "Premiere Sinyali" / "Premiere Alici") |
| `olustur.py` | Alıcıyı sunucuda derler ve Coolify'da başlatır |
| `kur.sql.sablon`, `db_kur.py` | Veritabanı tabloları, eşleştirme kuralı ve alıcının kısıtlı DB kullanıcısı |
| `tunel_ekle.py` | Cloudflare tüneline alan adı kuralı ekler (bir kez) |
| `anahtar_ver.py` | Yeni editöre anahtar çıkarır (`.env`'e yazar, ekrana basmaz) |
| `dene.py` | Canlı sistemi veriyi değiştirmeden dener |

Amaç (Onur, 2026-12-05): editör Premiere'de bir video projesi açınca o videonun QNAP klasörü bulunsun ve video hattı veritabanında
(`hat.videolar`) **yeni → yapılıyor** olsun, editör videoya bağlansın. Süre takibi amaç değil.

## Nasıl çalışır
1. **Eklenti** (`eklenti/`): [ZEBAS204/adobe-wakatime](https://github.com/ZEBAS204/adobe-wakatime) (CEP, MIT) üzerine küçük yama
   (`eklenti/hisar-yamasi.diff`, kaynak commit `e8ec760`; yamalı kaynak `eklenti/kaynak/`, lisans MIT):
   - adres WakaTime yerine `https://adobepremierbilgi.hisarlab.com/api/v1/users/current/heartbeats`;
   - Premiere'de açık projenin yolu (`app.project.path`) ve projedeki medya dosyalarının **ad + bayt boyutu** (en büyük 50; 10 dakikada bir yeniden okunur);
   - WakaTime ile bağı yok (2026-12-05, Onur isteği): kimlik `com.hisarkapisi.dosyabilgi`, klasör `hisar-dosya-bilgi`, yalnız Premiere, Türkçe arayüz, güncelleme denetimi kapalı; menü adı **Hisar Dosya Bilgi**.
   - Anahtar biçimi `hkz_...` (orijinal eklenti yalnız WakaTime UUID'si kabul ediyordu; düzeltildi).
   - Her 2 dakikada bir gönderir; panel kapalıysa göndermez.
2. **Alıcı** (`server.py`, Coolify proje "Premiere Sinyali", servis "Premiere Alici", imaj `premiere-alici:<etiket>`): anahtarı doğrular,
   sinyali `hat.premiere_sinyalleri`'ne ekler. DB kullanıcısı `premiere_alici` yalnız bu tabloya ekleyebilir.
3. **Eşleştirme** (veritabanında, `kur.sql.sablon` → `hat.premiere_sinyal_isle` tetikleyicisi): medya ad+boyut → `public.kayitlar`
   (QNAP dizini) → klasör → klasörü o video klasörü ya da alt klasörü olan `hat.videolar` satırı (en çok dosya eşleşen).
   - Video `yeni` ise — ya da ilk yüklemede tahminle `bitti` girilmişse (`durum_kaynagi=ilk_yukleme`, 2026-12-08 Onur kararı) — `yapiliyor` olur, `video_gecmisi`'ne `kaynak=premiere` yazılır; editör `video_editorleri`'ne bağlanır.
   - Eşleşmeyen proje NocoDB "Eşleşmeyenler"de elle bir videoya bağlanırsa sonraki sinyaller o videoya gider (`sonuc=elle`).
   - Not: tablolar artık `video_hatti` şemasında (Türkçe adlarla); `hat.*` aynı adlı uyumluluk görünümleri, bu kod onlarla çalışır.
   - `kilitli` satıra dokunulmaz (`sonuc=kilitli`). Elle ya da başka yolla `bitti` yapılan geri alınmaz (yalnız sinyal kaydı ve editör bağı).
   - Neden ad + boyut: editörler projeyi ve medyayı kendi bilgisayarına kopyalıyor (yol işe yaramaz); kamera adları (C0001.MP4) tekrar ettiği için ad tek başına yetmez.
   - Sınır: QNAP dizini haftalık; yeni kopyalanan klasör dizine girene kadar `eslesmedi` döner (sinyaller saklanır).
4. **Anahtar**: editör başına bir anahtar (`anahtar_ver.py`), `.env`'de `PREMIERE_ANAHTAR_<AD>`; veritabanında yalnız sha256 özeti.
   İptal: `update hat.premiere_anahtarlari set aktif=false where editor_id=...`.

## Kurulum sırası (laptop, repo kökü)
Sırlar `.env`'den okunur: repo kökünde yoksa yan klasördeki `hisar-infra/.env` (bugünkü anahtarlar orada).
```
python db_kur.py --kontrol      # salt okunur: yol biçimleri uyuyor mu, editörler
python db_kur.py                # tablolar + tetikleyici + premiere_alici rolü
python olustur.py               # imaj + Coolify servisi
python tunel_ekle.py adobepremierbilgi.hisarlab.com   # tünel kuralı (wildcard CNAME var, DNS gerekmez)
python anahtar_ver.py "Onur"    # deneme anahtarı
python dene.py                  # 401'ler + kilitli videoyla deneme (veri değişmez)
```
Cloudflare Access yok (eklenti giriş sayfası geçemez); koruma = editör anahtarı.

## Bakış
```sql
select s.zaman, e.ad editor, s.sonuc, s.eslesen_dosya, v.ad video
  from hat.premiere_sinyalleri s left join hat.editorler e on e.id = s.editor_id left join hat.videolar v on v.id = s.video_id
 order by s.zaman desc limit 20;
```
Sinyal tablosu her editör için günde ~240 satır büyür; sonra eskileri özetleme/temizleme kuralı gerekir (henüz yok).

## Editöre kurulum
`eklenti/EDITOR-KURULUM.md`.

## Geçmiş
Kod ilk olarak hisar-beyin reposunda (`premiere/`, kapatılan PR #2) yazıldı; Onur isteğiyle 2026-12-05'te bu ayrı repoya taşındı.
