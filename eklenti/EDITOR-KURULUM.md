# Hisar Dosya Bilgi — editör kurulumu (Premiere, Windows)

Bu eklenti, Premiere'de açık olan projenin hangi videoya ait olduğunu ofisin video listesine bildirir.
Gönderdiği tek şey: projedeki video/ses dosyalarının **adı ve boyutu** (ve proje dosyasının yolu). Görüntü, ses ya da proje içeriği gönderilmez.

En kolayı: `CLAUDE-KURULUM.md` içindeki metni bilgisayarındaki Claude'a ver, kurulumu o yapsın. Elle kurmak istersen:

1. Premiere'i kapat.
2. Varsa eski WakaTime eklentisini sil: `%APPDATA%\Adobe\CEP\extensions\wakatime-adobe`
3. `hisar-dosya-bilgi-cep.zip` içindeki **hisar-dosya-bilgi** klasörünü `%APPDATA%\Adobe\CEP\extensions\` içine çıkar (klasör yoksa oluştur).
4. İmzasız eklentilere izin ver (bir kez): Kayıt Defteri'nde `HKEY_CURRENT_USER\Software\Adobe\CSXS.11`, `CSXS.12`, `CSXS.13` altına
   `PlayerDebugMode` adında **Dize (REG_SZ)** değer, içeriği `1`.
5. Premiere'i aç → **Window → Extensions → Hisar Dosya Bilgi**.
6. Ofisten aldığın anahtarı (`hkz_` ile başlar) **Anahtar** alanına yapıştır → **Kaydet**. "Açık (bilgi gönder)" işaretli olsun.
7. Bir video projesi aç. 2 dakika içinde durum **Bağlı** olur.

Panel açık kalmalı (küçültebilir, kenara yerleştirebilirsin). Anahtar sana özeldir, kimseyle paylaşma.

| Panelde yazan | Anlamı |
|---|---|
| Bağlı | Çalışıyor |
| Bağlı değil | Proje açık değil ya da henüz gönderilmedi (2 dk bekle) |
| Anahtar geçersiz | Anahtar yanlış yapıştırıldı; ofise sor |
| Sunucu yanıt vermiyor | Ofise haber ver |
