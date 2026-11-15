"""Référentiel des 15 sources de données (CDC 6.3 et ESA WorldCover), licences, attributions."""

from sqlalchemy import Connection, text

SOURCES: list[dict[str, str | None]] = [
    {
        "code": "D01",
        "nom": "NISAR L2 GCOV (provisoire)",
        "fournisseur": "NASA / ISRO - ASF DAAC",
        "url": "https://search.asf.alaska.edu",
        "licence": "Données NASA ouvertes",
        "attribution": "NASA-ISRO SAR Mission, ASF DAAC",
    },
    {
        "code": "D02",
        "nom": "OPERA DSWx-S1",
        "fournisseur": "NASA JPL - PO.DAAC",
        "url": "https://www.earthdata.nasa.gov",
        "licence": "Données NASA ouvertes",
        "attribution": "OPERA DSWx-S1, NASA JPL ; contient des données Copernicus Sentinel-1",
    },
    {
        "code": "D03",
        "nom": "OPERA RTC-S1",
        "fournisseur": "NASA JPL - ASF DAAC",
        "url": "https://search.asf.alaska.edu",
        "licence": "Données NASA ouvertes",
        "attribution": "OPERA RTC-S1, NASA JPL ; contient des données Copernicus Sentinel-1",
    },
    {
        "code": "D04",
        "nom": "GPM IMERG",
        "fournisseur": "NASA GES DISC",
        "url": "https://disc.gsfc.nasa.gov",
        "licence": "Données NASA ouvertes",
        "attribution": "GPM IMERG, NASA GES DISC",
    },
    {
        "code": "D05",
        "nom": "NASA POWER",
        "fournisseur": "NASA LaRC",
        "url": "https://power.larc.nasa.gov",
        "licence": "Données NASA ouvertes",
        "attribution": "NASA Langley Research Center POWER Project",
    },
    {
        "code": "D06",
        "nom": "Copernicus DEM GLO-30",
        "fournisseur": "ESA / Copernicus",
        "url": "https://dataspace.copernicus.eu",
        "licence": "Licence Copernicus DEM",
        "attribution": "© DLR e.V. 2010-2014 et © Airbus Defence and Space GmbH 2014-2018, "
        "fourni dans le cadre du programme Copernicus",
    },
    {
        "code": "D07",
        "nom": "HAND GLO-30",
        "fournisseur": "ASF / NASA",
        "url": "https://registry.opendata.aws/glo-30-hand",
        "licence": "CC BY 4.0",
        "attribution": "ASF DAAC, dérivé du Copernicus DEM GLO-30",
    },
    {
        "code": "D08",
        "nom": "Global Mangrove Watch",
        "fournisseur": "Global Mangrove Watch",
        "url": "https://www.globalmangrovewatch.org",
        "licence": "CC BY 4.0",
        "attribution": "Global Mangrove Watch",
    },
    {
        "code": "D09",
        "nom": "WorldPop",
        "fournisseur": "WorldPop - University of Southampton",
        "url": "https://www.worldpop.org",
        "licence": "CC BY 4.0",
        "attribution": "WorldPop",
    },
    {
        "code": "D10",
        "nom": "OpenStreetMap",
        "fournisseur": "Fondation OpenStreetMap",
        "url": "https://www.openstreetmap.org/copyright",
        "licence": "ODbL",
        "attribution": "© les contributeurs d'OpenStreetMap",
    },
    {
        "code": "D11",
        "nom": "Open-Meteo Forecast",
        "fournisseur": "Open-Meteo",
        "url": "https://open-meteo.com",
        "licence": "CC BY 4.0",
        "attribution": "Weather data by Open-Meteo.com",
    },
    {
        "code": "D12",
        "nom": "Open-Meteo Marine",
        "fournisseur": "Open-Meteo",
        "url": "https://open-meteo.com",
        "licence": "CC BY 4.0",
        "attribution": "Weather data by Open-Meteo.com",
    },
    {
        "code": "D13",
        "nom": "NASA Sea Level Projection Tool",
        "fournisseur": "NASA / GIEC AR6",
        "url": "https://sealevel.nasa.gov/ipcc-ar6-sea-level-projection-tool",
        "licence": "Citation NASA et GIEC",
        "attribution": "NASA Sea Level Projection Tool, GIEC AR6",
    },
    {
        "code": "D14",
        "nom": "Références d'impact",
        "fournisseur": "OCHA, presse, rapports publics",
        "url": None,
        "licence": "Citation de chaque rapport",
        "attribution": "Chaque référence cite sa source et son lien",
    },
    {
        "code": "D15",
        "nom": "ESA WorldCover 10 m",
        "fournisseur": "ESA",
        "url": "https://esa-worldcover.org",
        "licence": "CC BY 4.0",
        "attribution": (
            "© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021)"
        ),
    },
]


def charger_sources(c: Connection) -> None:
    """Insère ou met à jour les 15 sources (idempotent)."""
    c.execute(
        text(
            "INSERT INTO flood.source_donnee (code, nom, fournisseur, url, licence, attribution) "
            "VALUES (:code, :nom, :fournisseur, :url, :licence, :attribution) "
            "ON CONFLICT (code) DO UPDATE SET nom = EXCLUDED.nom, "
            "fournisseur = EXCLUDED.fournisseur, url = EXCLUDED.url, "
            "licence = EXCLUDED.licence, attribution = EXCLUDED.attribution"
        ),
        SOURCES,
    )
