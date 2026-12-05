#!/usr/bin/env python3
"""Premiere sinyali alicisi (adobepremierbilgi.hisarlab.com).
Hisar Kapisi surumu adobe-wakatime eklentisi her 2 dakikada bir WakaTime bicimiyle POST eder:
  POST /api/v1/users/current/heartbeats?api_key=<editor anahtari>
  govde: {"entity": "<.prproj yolu>", "medya": [{"ad": "C0001.MP4", "boyut": 123}], ...}
Alici yalniz dogrular ve hat.premiere_sinyalleri'ne ekler; eslestirme veritabanindaki tetikleyicide (kur.sql.sablon).
Yalniz standart kutuphane + psycopg."""
import hashlib, json, os, sys, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

import psycopg

DB_URL = os.environ["DATABASE_URL"]
YOLLAR = {"/api/v1/users/current/heartbeats", "/api/v1/users/current/heartbeats.bulk",
          "/api/heartbeat", "/api/heartbeats", "/api/users/current/heartbeats"}
EN_FAZLA_GOVDE = 64 * 1024
CORS = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Machine-Name", "Access-Control-Max-Age": "86400"}


def metin(x, n):
    return x[:n] if isinstance(x, str) and x else None


def medya_temizle(liste):
    temiz = []
    if not isinstance(liste, list):
        return temiz
    for m in liste[:200]:
        if not isinstance(m, dict):
            continue
        ad, boyut = m.get("ad"), m.get("boyut")
        if isinstance(ad, str) and 0 < len(ad) <= 255 and isinstance(boyut, int) and not isinstance(boyut, bool) and boyut > 0:
            temiz.append({"ad": ad, "boyut": boyut})
    return temiz[:50]


class Isleyici(BaseHTTPRequestHandler):
    server_version = "premiere-alici/1"
    sys_version = ""

    def log_message(self, fmt, *args):  # adres (api_key iceren) loglanmaz
        pass

    def log_request(self, code="-", size="-"):
        sys.stderr.write("%s %s %s %s\n" % (time.strftime("%Y-%m-%d %H:%M:%S"), self.command, urlparse(self.path).path, code))

    def cevap(self, kod, govde):
        b = json.dumps(govde).encode()
        self.send_response(kod)
        for k, v in CORS.items():
            self.send_header(k, v)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def do_OPTIONS(self):
        self.send_response(204)
        for k, v in CORS.items():
            self.send_header(k, v)
        self.end_headers()

    def do_GET(self):
        if urlparse(self.path).path in ("/saglik", "/"):
            return self.cevap(200, {"durum": "calisiyor"})
        self.cevap(404, {"hata": "yok"})

    def do_POST(self):
        u = urlparse(self.path)
        if u.path not in YOLLAR:
            return self.cevap(404, {"hata": "yok"})
        anahtar = (parse_qs(u.query).get("api_key") or [""])[0]
        yetki = self.headers.get("Authorization", "")
        if not anahtar and yetki.lower().startswith("bearer "):
            anahtar = yetki[7:].strip()
        if not anahtar or len(anahtar) > 200:
            return self.cevap(401, {"hata": "anahtar gerekli"})
        try:
            uzunluk = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            uzunluk = -1
        if uzunluk <= 0 or uzunluk > EN_FAZLA_GOVDE:
            return self.cevap(400, {"hata": "govde"})
        try:
            veri = json.loads(self.rfile.read(uzunluk))
        except Exception:
            return self.cevap(400, {"hata": "json"})
        if isinstance(veri, list):
            veri = veri[-1] if veri else {}
        if not isinstance(veri, dict):
            return self.cevap(400, {"hata": "json"})
        try:
            with psycopg.connect(DB_URL, connect_timeout=8) as c:
                satir = c.execute(
                    "insert into hat.premiere_sinyalleri (anahtar_hash, makine, proje_yolu, medya) "
                    "values (%s, %s, %s, %s::jsonb) returning id, sonuc",
                    (hashlib.sha256(anahtar.encode()).hexdigest(), metin(self.headers.get("X-Machine-Name"), 100),
                     metin(veri.get("entity"), 1000), json.dumps(medya_temizle(veri.get("medya")))),
                ).fetchone()
        except psycopg.Error as e:
            if getattr(e, "sqlstate", None) == "28000":
                return self.cevap(401, {"hata": "gecersiz anahtar"})
            sys.stderr.write("veritabani hatasi: %s\n" % type(e).__name__)
            return self.cevap(500, {"hata": "sunucu"})
        self.cevap(201, {"data": {"id": str(satir[0])}, "sonuc": satir[1]})


if __name__ == "__main__":
    ThreadingHTTPServer(("0.0.0.0", 8000), Isleyici).serve_forever()
