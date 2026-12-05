# Editörün bilgisayarındaki Claude'a verilecek kurulum talimatı

Aşağıdaki metnin tamamını kopyalayıp Claude'a (Claude Code / Claude masaüstü) yapıştır. `hisar-dosya-bilgi-cep.zip` dosyası önce bilgisayara indirilmiş olmalı (ör. İndirilenler).

---

Benim için Windows'ta Adobe Premiere Pro'ya "Hisar Dosya Bilgi" adlı CEP eklentisini kur. Adımlar:

1. Önce Premiere Pro açık mı kontrol et (`Get-Process "Adobe Premiere Pro" -ErrorAction SilentlyContinue`). Açıksa bana kapatmamı söyle ve kapattığımı söyleyene kadar bekle; kendin kapatma.
2. `hisar-dosya-bilgi-cep.zip` dosyasını bul: önce `$env:USERPROFILE\Downloads` içinde ara. Bulamazsan bana yerini sor.
3. Eski WakaTime eklentisi varsa kaldır: `$env:APPDATA\Adobe\CEP\extensions\wakatime-adobe` klasörü varsa sil. Ayrıca `C:\Program Files (x86)\Common Files\Adobe\CEP\extensions\wakatime-adobe` ve `C:\Program Files\Common Files\Adobe\CEP\extensions\wakatime-adobe` varsa bana söyle (yönetici izni gerekebilir, onlara dokunmadan önce sor). Başka hiçbir klasörü silme.
4. `$env:APPDATA\Adobe\CEP\extensions` klasörü yoksa oluştur. İçinde eski bir `hisar-dosya-bilgi` klasörü varsa onu sil, sonra zip'i buraya çıkar: `Expand-Archive -Path <zip> -DestinationPath "$env:APPDATA\Adobe\CEP\extensions" -Force`. Sonuçta `$env:APPDATA\Adobe\CEP\extensions\hisar-dosya-bilgi\CSXS\manifest.xml` dosyası bulunmalı; kontrol et.
5. İmzasız eklentilere izin ver: `HKCU:\Software\Adobe\CSXS.11`, `CSXS.12` ve `CSXS.13` anahtarlarının her biri için (yoksa oluştur) `PlayerDebugMode` adında **String (REG_SZ)** değer ata, içeriği `"1"`. Örnek: `New-Item -Path "HKCU:\Software\Adobe\CSXS.12" -Force | Out-Null; Set-ItemProperty -Path "HKCU:\Software\Adobe\CSXS.12" -Name PlayerDebugMode -Value "1" -Type String`. Yalnız bu değeri değiştir, kayıt defterinde başka bir şeye dokunma.
6. Bitince bana şunları söyle: Premiere'i aç → **Window → Extensions → Hisar Dosya Bilgi** paneli aç → ofisten aldığım `hkz_` ile başlayan anahtarı **Anahtar** alanına yapıştır → **Kaydet** → "Açık (bilgi gönder)" işaretli olsun → bir video projesi aç → 2 dakika içinde durum **Bağlı** olmalı. Panel açık kalmalı.

Anahtarı bana sorma ve hiçbir yere yazma; onu ben panele kendim yapıştıracağım. İnternetten bir şey indirme, başka program kurma.
