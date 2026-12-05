#!/usr/bin/env python3
"""Canli alicinin uctan uca denemesi (veriyi degistirmez):
 1) anahtarsiz/yanlis anahtar -> 401
 2) Onur'un anahtariyla (yoksa: python anahtar_ver.py "Onur"), KILITLI bir videonun gercek bir dosyasinin ad+boyutu
    gonderilir -> sonuc 'kilitli' beklenir (kilitli satira dokunulmaz, editor baglanmaz).
Calistir (repo kokunden): python dene.py"""
import json, os, re, subprocess, sys, urllib.request

KOK = os.path.dirname(os.path.abspath(__file__))
# .env: repo kokunde ya da yan klasordeki hisar-infra/.env (once repo koku). Mevcut anahtarlar hisar-infra/.env'de.
ENV = next((p for p in (os.path.join(KOK, ".env"), os.path.join(os.path.dirname(KOK), "hisar-infra", ".env")) if os.path.exists(p)), None)
if not ENV:
    sys.exit(".env bulunamadi (repo kokunde ya da yan klasordeki hisar-infra/.env)")
URL = "https://adobepremierbilgi.hisarlab.com/api/v1/users/current/heartbeats"
env = {}
for s in open(ENV, encoding="utf-8"):
    m = re.match(r'^([A-Z0-9_]+)="?(.*?)"?\s*$', s.rstrip("\n"))
    if m:
        env[m.group(1)] = m.group(2)
anahtar = env.get("PREMIERE_ANAHTAR_ONUR") or sys.exit('once: python anahtar_ver.py "Onur"')
sql = """\\pset format unaligned
\\pset tuples_only on
select json_build_object('ad', k.dosya_adi, 'boyut', k.boyut, 'video', v.ad)
  from hat.videolar v join public.klasorler f on f.yol = v.klasor_yolu join public.kayitlar k on k.klasor_id = f.id
 where v.kilitli and k.boyut > 0 order by k.boyut desc limit 1;
"""
r = subprocess.run(["ssh", "-i", os.path.expanduser("~/.ssh/hisar"), "root@194.163.189.217",
                    "docker exec -i $(docker ps --format '{{.Names}}' | grep ^supabase-db) psql -U supabase_admin -d postgres -q -X"],
                   input=sql.encode(), capture_output=True)
ornek = json.loads(r.stdout.decode().strip() or "null")
print("ornek dosya:", ornek)


def gonder(key, govde):
    q = urllib.request.Request(URL + ("?api_key=" + key if key else ""), method="POST", data=json.dumps(govde).encode(),
                               headers={"Content-Type": "application/json", "User-Agent": "Premiere/25 hisar-dene", "X-Machine-Name": "dene"})
    try:
        with urllib.request.urlopen(q, timeout=20) as x:
            return x.status, x.read().decode()[:200]
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()[:200]


print("anahtarsiz:", gonder("", {"entity": "x"}))
print("yanlis anahtar:", gonder("hkz_yanlis", {"entity": "x"}))
if ornek:
    print("kilitli video:", gonder(anahtar, {"entity": "C:/dene/dene.prproj", "medya": [{"ad": ornek["ad"], "boyut": ornek["boyut"]}]}))
