# Premiere sinyali alicisi imaji. Derleme (sunucuda /srv/premiere-build): docker build -t premiere-alici:1 .
FROM python:3.12-slim
WORKDIR /app
RUN pip install --no-cache-dir "psycopg[binary]>=3.2"
COPY server.py /app/
RUN useradd -u 1000 -m alici
USER alici
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --retries=3 CMD python -c "import urllib.request,sys; sys.exit(0 if urllib.request.urlopen('http://localhost:8000/saglik', timeout=4).status==200 else 1)"
CMD ["python", "-u", "/app/server.py"]
