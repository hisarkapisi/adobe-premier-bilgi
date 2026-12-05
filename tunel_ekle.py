#!/usr/bin/env python3
"""Cloudflare Tunnel (hisar-01) ingress'ine <alan> -> https://localhost:443 (noTLSVerify) ekler.
Mevcut kurallara dokunmaz; catch-all (http_status:404) en sonda kalir. Token ekrana yazilmaz."""
import json, os, re, sys, urllib.request

KOK = os.path.dirname(os.path.abspath(__file__))
# .env: repo kokunde ya da yan klasordeki hisar-infra/.env (once repo koku). Mevcut anahtarlar hisar-infra/.env'de.
ENV = next((p for p in (os.path.join(KOK, ".env"), os.path.join(os.path.dirname(KOK), "hisar-infra", ".env")) if os.path.exists(p)), None)
if not ENV:
    sys.exit(".env bulunamadi (repo kokunde ya da yan klasordeki hisar-infra/.env)")
env = {}
for s in open(ENV, encoding="utf-8"):
    m = re.match(r'^([A-Z0-9_]+)="?(.*?)"?\s*$', s.rstrip("\n"))
    if m:
        env[m.group(1)] = m.group(2)
HOST = sys.argv[1] if len(sys.argv) > 1 else "adobepremierbilgi.hisarlab.com"
HESAP = "7b0ba9c7cbaebe8652b8717c67c86633"
TUNEL = "79c49287-cfad-48ba-98ce-df2084378a7c"
URL = f"https://api.cloudflare.com/client/v4/accounts/{HESAP}/cfd_tunnel/{TUNEL}/configurations"
H = {"Authorization": "Bearer " + env["CLOUDFLARE_API_TOKEN"], "Content-Type": "application/json"}


def api(yontem, govde=None):
    r = urllib.request.Request(URL, method=yontem, headers=H, data=json.dumps(govde).encode() if govde else None)
    with urllib.request.urlopen(r) as x:
        return json.loads(x.read())


cfg = api("GET")["result"]["config"]
kurallar = cfg["ingress"]
if any(k.get("hostname") == HOST for k in kurallar):
    print("kural zaten var")
    sys.exit(0)
yeni = {"hostname": HOST, "service": "https://localhost:443", "originRequest": {"noTLSVerify": True}}
catch = kurallar[-1]
assert "hostname" not in catch, "son kural catch-all degil"
cfg["ingress"] = kurallar[:-1] + [yeni, catch]
sonuc = api("PUT", {"config": cfg})
print("ok:", sonuc.get("success"), "| kural sayisi:", len(cfg["ingress"]))
for k in cfg["ingress"]:
    print(" -", k.get("hostname", "(catch-all)"), "->", k["service"])
