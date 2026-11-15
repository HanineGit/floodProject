# Image du pipeline floodProject (service « pipeline » de docker-compose.yml, profil « pipeline »).
#   docker compose --profile pipeline run --rm pipeline tout
#   docker compose --profile pipeline run --rm pipeline --zone yagoua detect
# Les données sont montées sous /data ; le code les lit sous /app/data (lien symbolique).
# Python 3.14 : version avec laquelle les dépendances ont été figées et testées (rioxarray 0.24 exige Python >= 3.13).
FROM python:3.14-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

# libgomp1 : LightGBM ; libexpat1 : GDAL (rasterio, pyogrio) ;
# ca-certificates : vérification TLS des sources (jamais désactivée).
RUN apt-get update \
    && apt-get install -y --no-install-recommends libgomp1 libexpat1 ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY requirements.txt /app/pipeline/requirements.txt
RUN pip install -r /app/pipeline/requirements.txt

COPY . /app/pipeline

# Utilisateur sans privilège ; /app/data pointe vers le volume /data.
RUN useradd --create-home --uid 10001 pipeline \
    && ln -s /data /app/data \
    && chown -R pipeline:pipeline /app
USER pipeline

ENTRYPOINT ["python", "-m", "pipeline"]
CMD ["--help"]
