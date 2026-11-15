# FloodScope — See the water coming

**NASA Space Apps Challenge 2026 · Challenge: “Dancing with the SARs” · Douala, Cameroon**
Team [team name]: [member names]

FloodScope uses radar and other space data to **observe, explain, forecast and project floods in Cameroon**.

- **Far North (Yagoua):** floods last weeks, so radar sees them. NISAR (L-band) and Sentinel-1 (OPERA RTC-S1, DSWx-S1)
  map the Logone flood. Against the official Copernicus EMS map (October 2024): **75 % precision, 56 % recall**.
- **Douala:** flash floods last hours and fall between satellite passes (every 6 to 12 days). We use NASA GPM IMERG
  rainfall, terrain (Copernicus DEM, HAND) and population (WorldPop) to
  - score the flood exposure of **92 neighbourhoods** (AUC 0.757 on neighbourhoods never seen in training),
  - forecast the risk **72 hours ahead** from rain, tide and soil saturation,
  - show who will live **below high tide by 2050 and 2100** (IPCC AR6, NASA Sea Level Projection Tool).

## Repository
| Folder | Content |
|---|---|
| `pipeline/` | Python processing chain: data collection, 30 m grid, water detection, models, forecast, projections, quality control |
| `api/` | FastAPI server, PostgreSQL/PostGIS, data loaders, tests |
| `frontend/` | React + TypeScript + MapLibre web application (English and French) |
| `nginx/` | Single entry point, security headers, rate limiting |
| `deploiement/` | Production deployment (HTTPS with Caddy, daily forecast, backups) |
| `docs/` | Specification, data contract, presentation, submission material (mostly in French; this file is the English overview) |

## Run locally
```bash
cp .env.example .env            # then set the passwords and JWT secret
docker compose up -d --build db migrate api web
cd frontend && npm ci && npm run build
# load the pipeline outputs (data/ is not in Git: see docs/DEPLOIEMENT.md)
docker compose run --rm charger referentiel /data/interim/D10
```
Open http://localhost (switch to **EN** in the top bar).

## Data
NASA: NISAR L2 GCOV, OPERA RTC-S1 and DSWx-S1, GPM IMERG, Sea Level Projection Tool, HAND GLO-30 (ASF).
ESA / Copernicus: Sentinel-1, Copernicus DEM GLO-30, WorldCover, Emergency Management Service (EMSR772, EMSR779).
Open data: WorldPop, OpenStreetMap (ODbL), Open-Meteo (CC BY 4.0), Global Mangrove Watch. Every downloaded file is
recorded with its source, date and SHA-256 fingerprint.

## Limits
Experimental forecast (6 of 9 documented floods recovered at least “moderate”); neighbourhood boundaries approximated
from OpenStreetMap; terrain accurate to about 1 m; NISAR 2026 results are a cross-check, not yet a validation.
FloodScope is not an official warning system: in an emergency, follow the authorities' instructions.
