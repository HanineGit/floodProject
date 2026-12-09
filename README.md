# FloodScope: see the water coming

[![CI](https://github.com/HanineGit/floodProject/actions/workflows/ci.yml/badge.svg)](https://github.com/HanineGit/floodProject/actions/workflows/ci.yml)

**NASA Space Apps Challenge 2026, challenge "Dancing with the SARs", local event: Douala, Cameroon.**
Team **[team name]**: [member names].

FloodScope uses satellite radar and other open space data to **observe, explain, forecast and project floods in
Cameroon**, at the scale of a neighbourhood. The web application works in English and French.

> *Version française : le projet est présenté en français dans
> [`docs/Presentation_FloodScope.md`](docs/Presentation_FloodScope.md), et le guide d'installation détaillé de
> l'équipe backend se trouve dans [`docs/backend/DEMARRAGE.md`](docs/backend/DEMARRAGE.md).*

## The problem

Floods come back every year in Cameroon, in the same places:

- In **Douala**, about **1.16 million people (39% of the city)** live less than 2 m above a stream (our estimate,
  WorldPop 2025 crossed with HAND). We found 10 documented floods since 2015, 4 of them in 2026.
- In the **Far North**, the 2024 floods affected more than **448,000 people** (UNICEF, Flash Update No. 7,
  31 January 2025); dikes broke at Yagoua on 28 August 2024.

Radar satellites pass every 6 to 12 days. A Douala flash flood lasts a few hours, so the satellite almost always
arrives after it. A Logone flood lasts weeks, so the satellite sees it. FloodScope uses radar where it sees the
water, and other space data where it cannot.

## What FloodScope does

| Module | Zone | What it gives |
|---|---|---|
| **Observe** | Far North (Yagoua, Logone plain) | Before/after radar comparison. Water is detected automatically on Sentinel-1 (NASA JPL OPERA RTC-S1) and on NISAR L-band, including water under vegetation |
| **Understand** | Douala | An exposure score for 92 neighbourhoods, with what drives each score |
| **Forecast** | Douala | A flood risk level per neighbourhood at +24, +48 and +72 h, from forecast rain, tide and soil saturation, with its explanation |
| **Project** | Douala | Low-lying areas connected to the estuary that will lie below the highest tide in 2030, 2050, 2070 and 2100, under two IPCC scenarios, with the population concerned |

## Results and how we checked them

| Result | Value | How it was measured |
|---|---|---|
| Water map, Logone flood, October 2024 | **75% precision, 56% recall** (F1 0.64, IoU 0.47) | Pixel by pixel against the official Copernicus EMS map EMSR772 |
| Neighbourhood exposure score | **AUC 0.757** | Logistic regression, tested on neighbourhoods never seen in training |
| 72-hour forecast | **6 of 9** documented floods recovered at least "moderate" | Episodes hidden from the model during training |
| Population below high tide | **5,442 in 2020, 51,791 by 2100** (SSP5-8.5 median, ×9.5) | NASA Sea Level Projection Tool (IPCC AR6) added to the highest tide of the year |

**Limits we state openly.** FloodScope is not an official warning system: in an emergency, follow the
authorities' instructions. The forecast is experimental. Neighbourhood boundaries are approximated from
OpenStreetMap points, because no official boundaries are published. The terrain model is accurate to about 1 m;
dikes and subsidence are not modelled. NISAR 2026 results are a cross-check with Sentinel-1, not a validation,
because no official 2026 flood map exists yet.

## Data

Every downloaded file is recorded in `data/catalog.csv` with its source, date and SHA-256 fingerprint.

**NASA**
- NASA/ISRO **NISAR** L2 GCOV, L-band radar (ASF DAAC)
- NASA JPL **OPERA** RTC-S1 and DSWx-S1, derived from Sentinel-1
- **GPM IMERG** daily rainfall, 2015-2026 (GES DISC)
- **Sea Level Projection Tool**, IPCC AR6
- **HAND** GLO-30, height above nearest drainage (ASF)

**ESA / Copernicus**: Sentinel-1, Copernicus DEM GLO-30, ESA WorldCover 2021, Copernicus Emergency Management
Service (activations EMSR772 and EMSR779).

**Other open data**: WorldPop 2025, OpenStreetMap (ODbL), Open-Meteo forecast and marine (CC BY 4.0),
Global Mangrove Watch v3, 45 flood reports from the press and OCHA (each one must be verified by a second team
member before it is shown publicly).

## How it works

```
 open data (NASA, ESA, others)
            |
            v
 pipeline/   Python: download, common 30 m grid, water detection, models, forecast,
             projections, quality report (data/processed)
            |
            v  all-or-nothing loaders
 api/        FastAPI + PostgreSQL/PostGIS: public API, authenticated administration, audit log
            |
            v
 nginx/      single entry point: security headers, rate limiting, serves the frontend
            |
            v
 frontend/   React + TypeScript + MapLibre, English and French
```

- **Water detection**: Otsu thresholding and change detection on Sentinel-1 (Otsu, 1979); on NISAR, HH darkening
  for open water and the HH/HV double-bounce signature for flooded vegetation (Hess et al., 1990).
- **Exposure model**: logistic regression on 11 indicators per neighbourhood (height above drainage, buildings,
  drains, density, mangrove change), trained on documented flood reports.
- **Forecast**: Open-Meteo rain bias-corrected with GPM IMERG, harmonic tide prediction (8 constituents, 11 cm
  error), rain of the previous 5 days.

## Repository

| Folder | Content |
|---|---|
| [`pipeline/`](pipeline/) | Processing chain, 16 steps (`python -m pipeline --help`) |
| [`api/`](api/) | FastAPI server, Alembic migrations (11), data loaders, tests |
| [`frontend/`](frontend/) | Web application |
| [`nginx/`](nginx/) | Reverse proxy and security configuration |
| [`db/init/`](db/init/) | PostgreSQL roles created at first start (least privilege per service) |
| [`deploiement/`](deploiement/) | Production deployment: HTTPS with Caddy, daily forecast, backups |
| [`docs/`](docs/) | Specification, architecture, data contract, OpenAPI contract, presentations (mostly in French) |
| `data/` | Data files: **not stored in Git** (only an empty placeholder) |

## Run it locally

Requirements: Docker with Docker Compose v2, Git, Node.js 20 for the frontend build.

```bash
git clone -b feature/floodscope-complet https://github.com/HanineGit/floodProject.git
cd floodProject
cp .env.example .env      # Windows: copy .env.example .env
```

Fill every secret in `.env` with a random value, one per line:

```bash
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

The NASA Earthdata credentials in `.env` are only needed to rerun the pipeline.

```bash
docker compose up -d --build db migrate api web
cd frontend && npm ci && npm run build && cd ..
```

Open **http://localhost** (switch to **EN** in the top bar). The interactive API documentation is at
http://localhost/api/v1/docs and the health check at http://localhost/api/v1/health.

### Data

The data is not in Git. Two ways to fill the database:

1. **Fictional sample data**, to look around in a few seconds:
   ```bash
   docker compose run --rm migrate python -m app.outils.donnees_exemple
   ```
2. **Real data**, produced by the pipeline (needs a free NASA Earthdata account and several hours of downloads):
   ```bash
   python -m venv .venv && .venv/Scripts/python -m pip install -r requirements.txt   # Linux/macOS: .venv/bin/python
   python -m pipeline tout
   ```
   Then load each output, in this order, checking first with `--verifier` (nothing is written):
   ```bash
   docker compose run --rm charger referentiel /data/interim/D10 --verifier
   docker compose run --rm charger referentiel /data/interim/D10
   ```
   The other loaders are `evenements`, `vulnerabilite`, `previsions`, `projections`, `references` and `pluie`;
   their paths are listed in [`docs/backend/DEMARRAGE.md`](docs/backend/DEMARRAGE.md).

### Administration account

```bash
docker compose run --rm api python -m app.outils.creer_utilisateur --email name@example.cm --role admin
```

The password is asked twice and never shown: at least 12 characters, and not in the list of common passwords.

## Tests and continuous integration

```bash
docker compose --profile tests run --rm tests        # backend: migrations, ruff, mypy, tests on a throwaway database
cd frontend && npm run lint && npm run typecheck && npm test
```

GitHub Actions runs the backend chain on every push, plus an audit of known vulnerabilities in the dependencies
and a search for secrets in the whole Git history ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)).

## Security

- No secret and no data file in Git: `.env` and `data/` are ignored, and gitleaks checks every push.
- The API is not exposed directly: everything goes through nginx, with a Content Security Policy, rate limiting
  (5 login attempts per minute per address) and account lockout after repeated failures.
- Each service connects to PostgreSQL with its own role and only the rights it needs.
- Administration actions are written to an audit log; flood reports follow a two-person rule.

## Deployment

[`docs/DEPLOIEMENT.md`](docs/DEPLOIEMENT.md) (in French) describes a temporary public link for a demo and a
durable server with HTTPS, a daily forecast update and nightly database backups.

## Documentation

| Document | Content |
|---|---|
| [`docs/Cahier_des_charges_floodProject.pdf`](docs/Cahier_des_charges_floodProject.pdf) | Functional specification |
| [`docs/backend/ARCHITECTURE.md`](docs/backend/ARCHITECTURE.md) | Architecture, security, database, API |
| [`docs/backend/CONTRAT_DONNEES.md`](docs/backend/CONTRAT_DONNEES.md) | Format of the files the pipeline delivers |
| [`docs/openapi.json`](docs/openapi.json) | API contract |
| [`docs/soumission/`](docs/soumission/) | Space Apps submission material, in English |
| [`docs/presentation/`](docs/presentation/) | Presentation slides |

## Team and credits

Team **[team name]**: [member names and roles].

Three frontends were built in parallel on the same mock-ups; the final one reuses ideas from **Marissa** (service
status indicator, zone-change message) and **Georgettekom** (rain and tide chart). See
[`frontend/README.md`](frontend/README.md).

## Use of AI

We used an AI coding assistant to help write code, documentation and presentation material. All data processing
choices, results and figures were reviewed by the team; every number comes from our own pipeline outputs and
cited sources.

## References

- Otsu, N. (1979). A threshold selection method from gray-level histograms. *IEEE Trans. Systems, Man, and Cybernetics*.
- Hess, L., Melack, J., Simonett, D. (1990). Radar detection of flooding beneath the forest canopy. *Int. J. Remote Sensing*.
- Rennó, C. et al. (2008). HAND, a new terrain descriptor. *Remote Sensing of Environment*.
- Fox-Kemper, B. et al. (2021). Ocean, Cryosphere and Sea Level Change. *IPCC AR6 WG1*, chapter 9.
- Ngongo et al. (2017). Floods in the Douala metropolis. *J. Environmental Planning and Management*.
- UNICEF Cameroon, Humanitarian Flash Update No. 7 (31 January 2025); OCHA (3 October 2024).
