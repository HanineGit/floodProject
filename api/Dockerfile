# syntax=docker/dockerfile:1
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /app

# Dépendances figées et vérifiées par empreinte (section 12.3)
COPY requirements.txt .
RUN pip install --require-hashes -r requirements.txt

# Utilisateur non privilégié (section 12.9)
RUN groupadd --system --gid 10001 api \
 && useradd --system --uid 10001 --gid api --no-create-home --shell /usr/sbin/nologin api

COPY --chown=api:api app ./app
COPY --chown=api:api alembic.ini ./
COPY --chown=api:api alembic ./alembic

USER api
EXPOSE 8000

# --proxy-headers : l'adresse IP réelle vient de nginx (utile pour la limitation de débit)
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", \
     "--proxy-headers", "--forwarded-allow-ips", "*", "--no-server-header"]
