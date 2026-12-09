# FloodScope: see the water coming

**NASA Space Apps Challenge 2026, challenge "Dancing with the SARs", local event: Douala, Cameroon.**
Team **[team name]**: [member names].

FloodScope uses satellite radar and other open space data to **observe, explain, forecast and project floods in
Cameroon**, neighbourhood by neighbourhood. The web application works in English and French.

## The problem

Floods come back every year in Cameroon, in the same places.

- In **Douala**, about **1.16 million people (39% of the city)** live less than 2 m above a stream. We found
  10 documented floods since 2015, 4 of them in 2026.
- In the **Far North**, the 2024 floods affected more than **448,000 people** (UNICEF), and dikes broke at Yagoua.

Radar satellites pass every 6 to 12 days. A flash flood in Douala lasts a few hours, so the satellite almost always
arrives after it. A flood of the Logone river lasts weeks, so the satellite sees it. FloodScope uses radar where it
sees the water, and other space data where it cannot.

## What FloodScope does

| Module | Where | What it gives |
|---|---|---|
| **Observe** | Far North (Yagoua) | The flood seen by radar, before and after, compared with the official map |
| **Understand** | Douala | Which of the 92 neighbourhoods are most exposed, and why |
| **Forecast** | Douala | The flood risk in each neighbourhood 24, 48 and 72 hours ahead, with its cause |
| **Project** | Douala | Who will live below high tide by 2050 and 2100 as the sea rises |

## Results

| Result | Value |
|---|---|
| Radar flood map of the Logone, October 2024, against the official Copernicus emergency map | **75% precision** |
| Neighbourhood exposure score, tested on neighbourhoods the model never saw | **AUC 0.757** |
| 72-hour forecast, tested on floods hidden from the model | **6 of 9** floods recovered |
| People below high tide in Douala, high-emission scenario | **5,442 in 2020, 51,791 by 2100** |

**Limits.** FloodScope is not an official warning system: in an emergency, follow the authorities'
instructions. The forecast is experimental, neighbourhood boundaries are approximate, and the 2026 NISAR results
still await an official map to be validated.

## Space data used

- **NASA/ISRO NISAR**: L-band radar, which also sees water under vegetation
- **NASA JPL OPERA** (RTC-S1, DSWx-S1): radar images and surface water from Sentinel-1
- **NASA GPM IMERG**: daily rainfall, 2015-2026
- **NASA Sea Level Projection Tool**: sea level rise to 2100 (IPCC AR6)
- **ESA / Copernicus**: Sentinel-1, Copernicus DEM, WorldCover, emergency maps EMSR772 and EMSR779
- **Other open data**: WorldPop, OpenStreetMap, Open-Meteo, Global Mangrove Watch, and 45 flood reports from the
  press and OCHA

## Try it

The application runs with Docker:

```bash
git clone -b feature/floodscope-complet https://github.com/HanineGit/floodProject.git
cd floodProject
cp .env.example .env        # then set the passwords
docker compose up -d --build db migrate api web
cd frontend && npm ci && npm run build
```

Then open **http://localhost** and choose **EN** in the top bar. The data itself is not stored in this
repository: it is produced by the processing chain in [`pipeline/`](pipeline/).

## What is in this repository

| Folder | Content |
|---|---|
| [`pipeline/`](pipeline/) | Downloads and processes the space data |
| [`api/`](api/) | The server that stores the results and serves them |
| [`frontend/`](frontend/) | The web application |
| [`docs/`](docs/) | Specification, presentation and submission material |

## Team and credits

Team **[team name]**: [member names and roles].

## Use of AI

We used an AI coding assistant to help write code, documentation and presentation material. All data processing
choices, results and figures were reviewed by the team; every number comes from our own processing and cited
sources.

## Main references

- Hess, L., Melack, J., Simonett, D. (1990). Radar detection of flooding beneath the forest canopy. *Int. J. Remote Sensing*.
- Fox-Kemper, B. et al. (2021). Ocean, Cryosphere and Sea Level Change. *IPCC AR6 WG1*, chapter 9.
- UNICEF Cameroon, Humanitarian Flash Update No. 7 (31 January 2025).
