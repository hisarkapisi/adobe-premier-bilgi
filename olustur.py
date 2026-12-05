#!/usr/bin/env python3
"""Premiere sinyali alicisini sunucuda derler, Coolify'da olusturur ve baslatir (idempotent). Sirlar ekrana yazilmaz.
Once: python db_kur.py   Sonra: python olustur.py [imaj_etiketi]
Tunel kurali ayri: python tunel_ekle.py adobepremierbilgi.hisarlab.com"""
import base64, io, json, os, re, subprocess, sys, tarfile

KOK = os.path.dirname(os.path.abspath(__file__))
# .env: repo kokunde ya da yan klasordeki hisar-infra/.env (once repo koku). Mevcut anahtarlar hisar-infra/.env'de.
ENV = next((p for p in (os.path.join(KOK, ".env"), os.path.join(os.path.dirname(KOK), "hisar-infra", ".env")) if os.path.exists(p)), None)
if not ENV:
    sys.exit(".env bulunamadi (repo kokunde ya da yan klasordeki hisar-infra/.env)")
BURA = KOK
SSH = ["ssh", "-i", os.path.expanduser("~/.ssh/hisar"), "root@194.163.189.217"]
ALAN = "adobepremierbilgi.hisarlab.com"
ETIKET = sys.argv[1] if len(sys.argv) > 1 else "1"

env = {}
for s in open(ENV, encoding="utf-8"):
    m = re.match(r'^([A-Z0-9_]+)="?(.*?)"?\s*$', s.rstrip("\n"))
    if m:
        env[m.group(1)] = m.group(2)
for k in ("PREMIERE_ALICI_DB_PASSWORD", "COOLIFY_API_TOKEN"):
    if not env.get(k):
        sys.exit(f".env icinde {k} eksik (once python db_kur.py)")

# 1) Imaji sunucuda derle
tb = io.BytesIO()
with tarfile.open(fileobj=tb, mode="w:gz") as t:
    for ad in ("Dockerfile", "server.py"):
        t.add(os.path.join(BURA, ad), arcname=ad)
r = subprocess.run(SSH + [f"rm -rf /srv/premiere-build && mkdir -p /srv/premiere-build && tar xz -C /srv/premiere-build && "
                          f"docker build -q -t premiere-alici:{ETIKET} /srv/premiere-build"], input=tb.getvalue(), capture_output=True)
print("derleme:", r.returncode, r.stdout.decode()[-200:], r.stderr.decode()[-400:])
if r.returncode:
    sys.exit(1)

# 2) Coolify servisi
compose = open(os.path.join(BURA, "docker-compose.yml"), encoding="utf-8").read()
yuk = {"t": env["COOLIFY_API_TOKEN"], "c": base64.b64encode(compose.encode()).decode(), "alan": ALAN,
       "v": {"DATABASE_URL": f"postgresql://premiere_alici:{env['PREMIERE_ALICI_DB_PASSWORD']}@supabase-db:5432/postgres",
             "PREMIERE_ALICI_IMAGE_TAG": ETIKET}}
BETIK = r'''
import json, sys, urllib.request
d = json.load(sys.stdin)
H = {"Authorization": "Bearer " + d["t"], "Content-Type": "application/json"}
def api(m, y, b=None):
    r = urllib.request.Request("http://localhost:8000/api/v1" + y, method=m, headers=H, data=json.dumps(b).encode() if b is not None else None)
    try:
        with urllib.request.urlopen(r) as x: return json.loads(x.read() or "null")
    except urllib.error.HTTPError as e:
        print("HTTP", e.code, e.read().decode()[:300]); sys.exit(1)
proje = next((p["uuid"] for p in api("GET", "/projects") if p["name"] == "Premiere Sinyali"), None)
if not proje: proje = api("POST", "/projects", {"name": "Premiere Sinyali", "description": "Editorun Premiere projesinden video klasorunu bulur (adobepremierbilgi.hisarlab.com)"})["uuid"]
ortam = api("GET", "/projects/" + proje)["environments"][0]["name"]
sunucu = api("GET", "/servers")[0]["uuid"]
uuid = next((s["uuid"] for s in api("GET", "/services") if s["name"] == "Premiere Alici"), None)
yeni = not uuid
if yeni:
    uuid = api("POST", "/services", {"name": "Premiere Alici", "project_uuid": proje, "environment_name": ortam, "server_uuid": sunucu,
        "docker_compose_raw": d["c"], "instant_deploy": False})["uuid"]
else:
    api("PATCH", "/services/" + uuid, {"docker_compose_raw": d["c"]})
mevcut = {e["key"] for e in api("GET", "/services/%s/envs" % uuid)}
for k, v in d["v"].items():
    api("PATCH" if k in mevcut else "POST", "/services/%s/envs" % uuid, {"key": k, "value": v, "is_preview": False})
api("PATCH", "/services/" + uuid, {"urls": [{"name": "alici", "url": "https://" + d["alan"]}]})
print(json.dumps({"proje": proje, "servis": uuid}))
print(api("POST", "/services/%s/%s" % (uuid, "start" if yeni else "restart")))
'''
r = subprocess.run(SSH + ["python3 -c '%s'" % BETIK.replace("'", "'\"'\"'")], input=json.dumps(yuk).encode(), capture_output=True)
print(r.stdout.decode()[:500], r.stderr.decode()[:400])
