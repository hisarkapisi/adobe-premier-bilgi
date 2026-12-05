#!/usr/bin/env python3
"""Bir editore Premiere eklentisi anahtari verir. Editor hat.editorler'de yoksa eklenir.
Anahtar ekrana YAZILMAZ: .env'e PREMIERE_ANAHTAR_<AD>="..." olarak eklenir; veritabaninda yalniz sha256 ozeti durur.
Calistir (repo kokunden): python anahtar_ver.py "Yasin"   (ayni editor icin tekrar calisirsa mevcut anahtari kullanir)"""
import hashlib, os, re, secrets, subprocess, sys, unicodedata

KOK = os.path.dirname(os.path.abspath(__file__))
# .env: repo kokunde ya da yan klasordeki hisar-infra/.env (once repo koku). Mevcut anahtarlar hisar-infra/.env'de.
ENV = next((p for p in (os.path.join(KOK, ".env"), os.path.join(os.path.dirname(KOK), "hisar-infra", ".env")) if os.path.exists(p)), None)
if not ENV:
    sys.exit(".env bulunamadi (repo kokunde ya da yan klasordeki hisar-infra/.env)")
if len(sys.argv) != 2 or not sys.argv[1].strip():
    sys.exit('kullanim: python anahtar_ver.py "Editor Adi"')
ad = sys.argv[1].strip()
if "'" in ad:
    sys.exit("ad tek tirnak iceremez")
kisa = unicodedata.normalize("NFKD", ad.replace("ı", "i").replace("İ", "I")).encode("ascii", "ignore").decode()
kisa = re.sub(r"[^A-Za-z0-9]+", "_", kisa).strip("_").upper()
anahtar_adi = "PREMIERE_ANAHTAR_" + kisa

env = {}
for s in open(ENV, encoding="utf-8"):
    m = re.match(r'^([A-Z0-9_]+)="?(.*?)"?\s*$', s.rstrip("\n"))
    if m:
        env[m.group(1)] = m.group(2)
anahtar = env.get(anahtar_adi)
if not anahtar:
    anahtar = "hkz_" + secrets.token_urlsafe(24)
    with open(ENV, "a", encoding="utf-8") as f:
        f.write('\n# Premiere eklentisi anahtari: %s\n%s="%s"\n' % (ad, anahtar_adi, anahtar))
ozet = hashlib.sha256(anahtar.encode()).hexdigest()
sql = f"""\\set ON_ERROR_STOP on
begin;
insert into hat.editorler (ad) values ('{ad}') on conflict (ad) do nothing;
insert into hat.premiere_anahtarlari (anahtar_hash, editor_id)
  select '{ozet}', id from hat.editorler where ad = '{ad}'
  on conflict (anahtar_hash) do nothing;
commit;
select e.ad, count(a.*) as anahtar from hat.editorler e left join hat.premiere_anahtarlari a on a.editor_id = e.id and a.aktif
 where e.ad = '{ad}' group by e.ad;
"""
r = subprocess.run(["ssh", "-i", os.path.expanduser("~/.ssh/hisar"), "root@194.163.189.217",
                    "docker exec -i $(docker ps --format '{{.Names}}' | grep ^supabase-db) psql -U supabase_admin -d postgres -q -X"],
                   input=sql.encode(), capture_output=True)
print("cikis:", r.returncode, r.stdout.decode("utf-8", "replace").strip()[-300:], r.stderr.decode("utf-8", "replace")[-300:])
print(f"anahtar .env'de: {anahtar_adi}")
