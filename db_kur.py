#!/usr/bin/env python3
"""Premiere sinyali tablolarini, eslestirme fonksiyonunu ve premiere_alici rolunu kurar (idempotent).
Parola ekrana yazilmaz, .env'e (cift tirnakli) eklenir. Calistir (repo kokunden): python db_kur.py
 --kontrol : hicbir sey kurmaz; QNAP dizini ile hat.videolar yol bicimlerinin uyumunu salt okunur kontrol eder."""
import os, re, secrets, string, subprocess, sys

KOK = os.path.dirname(os.path.abspath(__file__))
# .env: repo kokunde ya da yan klasordeki hisar-infra/.env (once repo koku). Mevcut anahtarlar hisar-infra/.env'de.
ENV = next((p for p in (os.path.join(KOK, ".env"), os.path.join(os.path.dirname(KOK), "hisar-infra", ".env")) if os.path.exists(p)), None)
if not ENV:
    sys.exit(".env bulunamadi (repo kokunde ya da yan klasordeki hisar-infra/.env)")
PSQL = ["ssh", "-i", os.path.expanduser("~/.ssh/hisar"), "root@194.163.189.217",
        "docker exec -i $(docker ps --format '{{.Names}}' | grep ^supabase-db) psql -U supabase_admin -d postgres -q -X"]


def psql(sql):
    r = subprocess.run(PSQL, input=sql.encode(), capture_output=True)
    print("cikis:", r.returncode)
    print(r.stdout.decode("utf-8", "replace")[-1500:], r.stderr.decode("utf-8", "replace")[-800:])
    return r.returncode


if "--kontrol" in sys.argv:
    sys.exit(psql(r"""
\pset pager off
select count(*) as video, count(*) filter (where exists (select 1 from public.klasorler f where f.yol = v.klasor_yolu)) as klasoru_dizinde
  from hat.videolar v;
select v.klasor_yolu, (select f.yol from public.klasorler f where f.yol like v.klasor_yolu || '%' limit 1) as dizindeki
  from hat.videolar v order by v.cekim_tarihi desc nulls last limit 3;
select e.id, e.ad from hat.editorler e order by e.id;
select n.nspname, pg_get_userbyid(n.nspowner) from pg_namespace n where nspname = 'hat';
"""))

env = {}
for s in open(ENV, encoding="utf-8"):
    m = re.match(r'^([A-Z0-9_]+)="?(.*?)"?\s*$', s.rstrip("\n"))
    if m:
        env[m.group(1)] = m.group(2)
if "PREMIERE_ALICI_DB_PASSWORD" not in env:
    env["PREMIERE_ALICI_DB_PASSWORD"] = "".join(secrets.choice(string.ascii_letters + string.digits) for _ in range(32))
    with open(ENV, "a", encoding="utf-8") as f:
        f.write('\n# Premiere sinyali alicisi (adobepremierbilgi.hisarlab.com) veritabani kullanicisi\n'
                'PREMIERE_ALICI_DB_PASSWORD="%s"\n' % env["PREMIERE_ALICI_DB_PASSWORD"])
sablon = open(os.path.join(KOK, "kur.sql.sablon"), encoding="utf-8").read()
sys.exit(psql(sablon.replace("__ALICI_PW__", env["PREMIERE_ALICI_DB_PASSWORD"])))
