"""Routes publiques de la section 10.2, testées sur PostGIS avec le jeu d'exemple.

Prérequis : base migrée + `python -m app.outils.donnees_exemple --remplacer`, et TEST_API_URL.
"""

import json
import re
from pathlib import Path
from typing import Any

import pytest
from fastapi.testclient import TestClient

from tests.conftest import BASE_DISPONIBLE

pytestmark = pytest.mark.skipif(not BASE_DISPONIBLE, reason="base de test non configurée")
V1 = "/api/v1"


def _get(client: TestClient, chemin: str, **params: Any) -> Any:
    r = client.get(V1 + chemin, params=params)
    assert r.status_code == 200, r.text
    return r.json()


def _id_episode(client: TestClient) -> int:
    return int(_get(client, "/evenements")["elements"][0]["id"])


def _id_quartier(client: TestClient, nom: str) -> int:
    fc = _get(client, "/quartiers")
    return next(f["properties"]["id"] for f in fc["features"] if f["properties"]["nom"] == nom)


# --- Référentiels -----------------------------------------------------------------------


def test_sante_ok(client: TestClient) -> None:
    assert _get(client, "/health")["base_de_donnees"] == "ok"


def test_arrondissements_geojson(client: TestClient) -> None:
    r = client.get(V1 + "/arrondissements", params={"zone": "DLA"})
    assert r.headers["content-type"] == "application/geo+json"
    fc = r.json()
    assert fc["type"] == "FeatureCollection" and len(fc["features"]) == 4
    assert {f["properties"]["zone"] for f in fc["features"]} == {"DLA"}
    assert fc["features"][0]["geometry"]["type"] == "MultiPolygon"


def test_quartiers_filtre_arrondissement(client: TestClient) -> None:
    tous = _get(client, "/quartiers")["features"]
    arr = next(
        f["properties"]["arrondissement_id"]
        for f in tous
        if f["properties"]["nom"] == "Bonamoussadi"
    )
    filtres = _get(client, "/quartiers", arrondissement_id=arr)["features"]
    assert 0 < len(filtres) < len(tous)
    assert all(f["properties"]["arrondissement_id"] == arr for f in filtres)


def test_precision_coordonnees(client: TestClient) -> None:
    coord = _get(client, "/quartiers")["features"][0]["geometry"]["coordinates"][0][0][0]
    assert all(len(str(v).split(".")[-1]) <= 6 for v in coord)


def test_fiche_quartier_champs_section_10_6(client: TestClient) -> None:
    fiche = _get(client, f"/quartiers/{_id_quartier(client, 'Bonamoussadi')}")
    attendus = {
        "id",
        "nom",
        "arrondissement",
        "population",
        "hand_moyen_m",
        "altitude_moyenne_m",
        "taux_bati",
        "mangrove_perdue_ha",
        "nb_episodes_inondes",
        "nb_citations_verifiees",
        "indice_vulnerabilite",
        "dernier_episode",
        "prevision",
        "sources",
    }
    assert set(fiche) == attendus | {"zone"}
    assert fiche["zone"] == "DLA"
    assert fiche["nb_episodes_inondes"] == 1
    citations = fiche["nb_citations_verifiees"]
    assert isinstance(citations, int) and citations >= 0
    assert float(fiche["dernier_episode"]["pct_inonde"]) > 40
    assert fiche["prevision"]["horizon_h"] == 24
    assert "D02" in fiche["sources"]


def test_sources_avec_licences(client: TestClient) -> None:
    sources = _get(client, "/sources")
    assert len(sources) == 15
    osm = next(s for s in sources if s["code"] == "D10")
    assert osm["licence"] == "ODbL" and "OpenStreetMap" in osm["attribution"]


# --- Épisodes ---------------------------------------------------------------------------


def test_brouillons_invisibles(client: TestClient) -> None:
    page = _get(client, "/evenements")
    assert page["total"] == 2  # un par zone ; le brouillon n'apparaît pas
    assert all("Brouillon" not in e["nom"] for e in page["elements"])


def test_brouillon_404_par_identifiant(client: TestClient) -> None:
    for i in range(1, 5):
        r = client.get(f"{V1}/evenements/{i}")
        if r.status_code == 200:
            assert "Brouillon" not in r.json()["nom"]
        else:
            assert r.status_code == 404


def test_pagination(client: TestClient) -> None:
    page = _get(client, "/evenements", limit=1, offset=2)
    assert page["limit"] == 1 and page["offset"] == 2 and page["elements"] == []


def test_fiche_episode(client: TestClient) -> None:
    fiche = _get(client, f"/evenements/{_id_episode(client)}")
    assert fiche["methodes_disponibles"] == ["FUSION", "DSWX"]
    assert {o["methode"] for o in fiche["observations"]} == {"FUSION", "DSWX"}
    assert fiche["nb_quartiers_touches"] == 5
    assert fiche["acquisitions"][0]["produit"] == "DSWx-S1"


def test_emprise_methode_par_defaut_et_choisie(client: TestClient) -> None:
    ev = _id_episode(client)
    fusion = _get(client, f"/evenements/{ev}/emprise")
    dswx = _get(client, f"/evenements/{ev}/emprise", methode="DSWX")
    assert fusion["features"][0]["properties"]["methode"] == "FUSION"
    assert dswx["features"][0]["properties"]["methode"] == "DSWX"
    assert (
        dswx["features"][0]["properties"]["surface_ha"]
        < (fusion["features"][0]["properties"]["surface_ha"])
    )


def test_statistiques_triees(client: TestClient) -> None:
    stats = _get(client, f"/evenements/{_id_episode(client)}/statistiques")
    pct = [float(s["pct_inonde"]) for s in stats]
    assert pct == sorted(pct, reverse=True)
    assert stats[0]["quartier"] == "Bonamoussadi"


def test_images(client: TestClient) -> None:
    images = _get(client, f"/evenements/{_id_episode(client)}/images")
    assert {i["moment"] for i in images} == {"avant", "apres"}
    assert all(i["url"].startswith("/static/exemples/") and len(i["emprise"]) == 4 for i in images)


def test_images_d_exemple_versionnees() -> None:
    """Les URL du jeu d'exemple pointent vers des PNG présents dans nginx/exemples."""
    racine = Path(__file__).resolve().parents[3] / "nginx" / "exemples"
    if not racine.is_dir():  # image de test : seul le dossier api/ est copié
        pytest.skip("nginx/exemples absent de ce contexte")
    for nom in ("douala/avant.png", "douala/apres.png", "logone/avant.png", "logone/apres.png"):
        assert (racine / nom).read_bytes()[:8] == b"\x89PNG\r\n\x1a\n"


def test_fiche_episode_champs_toujours_presents(client: TestClient) -> None:
    for zone in ("DLA", "EXN"):
        ev = _get(client, "/evenements", zone=zone)["elements"][0]["id"]
        fiche = _get(client, f"/evenements/{ev}")
        assert isinstance(fiche["observations"], list)
        assert isinstance(fiche["acquisitions"], list)
        assert {"capteur", "reference_sans_crue", "surfaces_ha"} <= fiche.keys()


def test_validation_carte_officielle(client: TestClient) -> None:
    exn = _get(client, "/evenements", zone="EXN")["elements"][0]["id"]
    v = _get(client, f"/evenements/{exn}/validation")
    assert v["carte_officielle"]["f1"] == 0.667 and v["carte_officielle"]["rappel"] == 0.6
    assert v["comparaison_capteurs"] is None
    dla = _get(client, f"/evenements/{_id_episode(client)}/validation")
    assert dla["carte_officielle"] is None  # pas de carte officielle : null, pas d'erreur


def test_validation_references_verifiees_seulement(client: TestClient) -> None:
    v = _get(client, f"/evenements/{_id_episode(client)}/validation")
    # 4 vérifiées (Akwa non inondé), 1 non vérifiée (Deido) exclue du calcul
    assert v["nb_references"] == 4 and v["nb_non_verifiees"] == 1
    assert v["nb_concordantes"] == 3 and float(v["taux_concordance"]) == 75.0


# --- Analyses ---------------------------------------------------------------------------


def test_vulnerabilite_derniere_version(client: TestClient) -> None:
    v = _get(client, "/vulnerabilite", zone="DLA")
    assert v["version"] == "exemple-v1" and len(v["quartiers"]) == 6


def test_vulnerabilite_avec_auc_du_modele_d_exposition(client: TestClient) -> None:
    modele = _get(client, "/vulnerabilite", zone="DLA")["modele"]
    assert modele["nom"] == "exposition-exemple" and modele["auc"] == 0.7
    # Les prévisions gardent leur propre modèle actif (usage « prevision »).
    assert _get(client, "/previsions", zone="DLA")["modele"]["nom"] == "seuils-exemple"


def test_openapi_sans_defs_locaux(client: TestClient) -> None:
    """openapi-typescript ne résout pas les $defs : tout passe par components/schemas."""
    schema = client.get(V1 + "/openapi.json").json()
    texte = json.dumps(schema)
    assert "$defs" not in texte
    composants = schema["components"]["schemas"]
    for ref in re.findall(r'"\$ref": "#/components/schemas/([^"]+)"', texte):
        assert ref in composants, ref


def test_vulnerabilite_version_inconnue(client: TestClient) -> None:
    assert client.get(V1 + "/vulnerabilite", params={"version": "inconnue"}).status_code == 404


def test_pluie_periode(client: TestClient) -> None:
    q = _id_quartier(client, "Makèpè")
    s = _get(client, "/pluie", quartier_id=q, debut="2026-09-12T00:00Z", fin="2026-09-13T00:00Z")
    assert len(s["points"]) == 24


@pytest.mark.parametrize(
    "params",
    [
        {"debut": "2026-09-13T00:00Z", "fin": "2026-09-12T00:00Z"},  # inversées
        {"debut": "2020-01-01T00:00Z", "fin": "2026-01-01T00:00Z"},  # trop long
        {"debut": "2026-09-12T00:00", "fin": "2026-09-13T00:00"},  # sans fuseau
    ],
)
def test_pluie_periode_invalide(client: TestClient, params: dict[str, str]) -> None:
    r = client.get(V1 + "/pluie", params={"quartier_id": 1, **params})
    assert r.status_code == 422


def test_previsions_rejeu_du_11_septembre(client: TestClient) -> None:
    p = _get(client, "/previsions", horizon=48, date_emission="2026-09-11T00:00Z")
    assert p["horizon_h"] == 48 and p["modele"]["algorithme"] == "seuils"
    assert p["quartiers"][0]["niveau"] == "eleve"


def test_previsions_derniere_emission(client: TestClient) -> None:
    p = _get(client, "/previsions")
    assert p["date_emission"] > "2026-09-11"


def test_previsions_quartier_trois_horizons(client: TestClient) -> None:
    q = _id_quartier(client, "Bonamoussadi")
    p = _get(client, f"/previsions/quartiers/{q}", date_emission="2026-09-11T00:00Z")
    assert [x["horizon_h"] for x in p["previsions"]] == [24, 48, 72]
    assert p["previsions"][0]["facteurs"][0]["variable"] == "pluie_24h"


def test_fenetres_critiques_a_venir(client: TestClient) -> None:
    assert len(_get(client, "/fenetres-critiques")) == 3


def test_projections_scenarios(client: TestClient) -> None:
    tendance = _get(client, "/projections")["features"][0]["properties"]
    preservee = _get(client, "/projections", scenario_mangrove="preservee")["features"][0]
    assert tendance["surface_ha"] > preservee["properties"]["surface_ha"]
    assert _get(client, "/projections", annee=2100)["features"] == []


@pytest.mark.parametrize("annee", [2020, 2070])
def test_projections_annees_reference_et_2070_acceptees(client: TestClient, annee: int) -> None:
    assert _get(client, "/projections", annee=annee)["type"] == "FeatureCollection"


# --- Validation des entrées -------------------------------------------------------------


@pytest.mark.parametrize(
    "chemin",
    [
        "/quartiers/0",
        "/quartiers/abc",
        "/evenements?limit=500",
        "/previsions?horizon=36",
        "/projections?ssp=SSP9",
        "/quartiers?tolerance=1",
        "/vulnerabilite?version=a'%20OR%201=1--",
    ],
)
def test_entrees_invalides_422(client: TestClient, chemin: str) -> None:
    r = client.get(V1 + chemin)
    assert r.status_code == 422
    assert r.headers["content-type"].startswith("application/problem+json")


def test_quartier_inexistant_404(client: TestClient) -> None:
    assert client.get(V1 + "/quartiers/999999").status_code == 404


# --- Cache HTTP (section 10.4) ----------------------------------------------------------


def test_cache_etag_et_304(client: TestClient) -> None:
    r = client.get(V1 + "/quartiers")
    assert r.headers["Cache-Control"] == "public, max-age=300"
    r2 = client.get(V1 + "/quartiers", headers={"If-None-Match": r.headers["ETag"]})
    assert r2.status_code == 304 and r2.content == b""


def test_pas_de_cache_sur_erreur(client: TestClient) -> None:
    assert client.get(V1 + "/quartiers/999999").headers["Cache-Control"] == "no-store"


# --- Export CSV -------------------------------------------------------------------------


def test_export_csv(client: TestClient) -> None:
    r = client.get(V1 + "/export/statistiques.csv", params={"evenement_id": _id_episode(client)})
    assert r.status_code == 200
    assert r.headers["content-type"].startswith("text/csv")
    assert "attachment" in r.headers["content-disposition"]
    lignes = r.content.decode("utf-8-sig").splitlines()
    assert lignes[0].startswith("quartier;arrondissement") and len(lignes) == 6


# --- Zones (décision du 13/11 : Douala + Extrême-Nord) -----------------------------------


def test_zones_et_modules(client: TestClient) -> None:
    zones = {z["code"]: z for z in _get(client, "/zones")}
    assert set(zones) == {"DLA", "EXN"}
    assert zones["DLA"]["modules"] == ["prevoir", "projeter"]
    assert zones["EXN"]["modules"] == ["observer", "prevoir"]
    o, s, e, n = zones["EXN"]["emprise"]
    assert o < e and s < n


def test_filtre_zone_quartiers_et_episodes(client: TestClient) -> None:
    communes = {f["properties"]["nom"] for f in _get(client, "/quartiers", zone="EXN")["features"]}
    assert "Yagoua" in communes and "Bonamoussadi" not in communes
    episodes = _get(client, "/evenements", zone="EXN")["elements"]
    assert len(episodes) == 1 and episodes[0]["zone"] == "EXN"


def test_episode_exn_statistiques_et_validation(client: TestClient) -> None:
    ev = _get(client, "/evenements", zone="EXN")["elements"][0]["id"]
    assert _get(client, f"/evenements/{ev}/statistiques")
    v = _get(client, f"/evenements/{ev}/validation")
    assert v["nb_references"] == 3 and v["nb_non_verifiees"] == 1


def test_image_avant_meme_saison_annee_normale(client: TestClient) -> None:
    ev = _get(client, "/evenements", zone="EXN")["elements"][0]["id"]
    images = {i["moment"]: i for i in _get(client, f"/evenements/{ev}/images")}
    assert images["avant"]["date_acquisition"][:4] == "2023"
    assert images["avant"]["date_acquisition"][5:7] == images["apres"]["date_acquisition"][5:7]


def test_previsions_par_zone_modele_distinct(client: TestClient) -> None:
    exn = _get(client, "/previsions", zone="EXN", horizon=72, date_emission="2024-09-05T00:00Z")
    assert exn["zone"] == "EXN" and exn["modele"]["nom"] == "seuils-bassin-exemple"
    assert {q["quartier"] for q in exn["quartiers"]} >= {"Yagoua", "Maga"}
    assert _get(client, "/previsions", zone="DLA")["modele"]["nom"] == "seuils-exemple"


def test_pluie_de_la_ville_et_jours_d_inondation(client: TestClient) -> None:
    serie = _get(client, "/pluie/zone", zone="DLA")
    assert len(serie["jours"]) == 60
    assert [j["jour"] for j in serie["jours"] if j["episode"]] == ["2026-09-11"]
    court = _get(client, "/pluie/zone", zone="DLA", debut="2026-09-10", fin="2026-09-11")
    assert len(court["jours"]) == 2
    assert (
        client.get(
            V1 + "/pluie/zone", params={"debut": "2026-09-11", "fin": "2026-09-01"}
        ).status_code
        == 422
    )


def test_projection_niveau_quartiers_et_resume(client: TestClient) -> None:
    props = _get(client, "/projections")["features"][0]["properties"]
    assert float(props["niveau_eau_m"]) == 1.40
    quartiers = _get(client, "/projections/quartiers")  # par défaut : habitants exposés
    habitants = [q["population"] or 0 for q in quartiers]
    assert quartiers and habitants == sorted(habitants, reverse=True)
    par_surface = _get(client, "/projections/quartiers", tri="surface")
    surfaces = [float(q["surface_ha"]) for q in par_surface]
    assert surfaces == sorted(surfaces, reverse=True)
    assert client.get(V1 + "/projections/quartiers", params={"tri": "nom"}).status_code == 422
    resume = _get(client, "/projections/resume")
    assert resume["contenu"]["pleine_mer_reference_m"] == 1.18
    assert client.get(V1 + "/projections/quartiers", params={"zone": "EXN"}).status_code == 422


def test_projections_refusees_hors_zone_cotiere(client: TestClient) -> None:
    r = client.get(V1 + "/projections", params={"zone": "EXN"})
    assert r.status_code == 422 and "projeter" in r.json()["detail"]


def test_zone_inconnue_et_invalide(client: TestClient) -> None:
    assert client.get(V1 + "/quartiers", params={"zone": "XYZ"}).status_code == 404
    assert client.get(V1 + "/quartiers", params={"zone": "dla"}).status_code == 422


# --- Remarques de la collecte du 14/11 : cartes datées, Manoka -------------------------------


def _episode_exn(client: TestClient) -> int:
    return int(_get(client, "/evenements", zone="EXN")["elements"][0]["id"])


def test_fiche_episode_observations_datees(client: TestClient) -> None:
    obs = _get(client, f"/evenements/{_episode_exn(client)}")["observations"]
    octobre = [o for o in obs if o["methode"] == "LOG_RATIO"]
    assert len(obs) == 3 and octobre[0]["date_observation"].startswith("2024-10-14")
    assert float(octobre[0]["confiance_moyenne"]) == 60  # Sentinel-1 seul, non confirmé par DSWx


def test_emprise_par_defaut_au_pic_de_crue(client: TestClient) -> None:
    feature = _get(client, f"/evenements/{_episode_exn(client)}/emprise")["features"][0]
    assert feature["properties"]["date_observation"].startswith("2024-09-20")


def test_emprise_a_une_date_donnee(client: TestClient) -> None:
    ev = _episode_exn(client)
    octobre = _get(
        client, f"/evenements/{ev}/emprise", methode="LOG_RATIO", date_observation="2024-10-14"
    )["features"]
    assert len(octobre) == 1 and float(octobre[0]["properties"]["confiance_moyenne"]) == 60
    rien = _get(
        client, f"/evenements/{ev}/emprise", methode="FUSION", date_observation="2024-08-01"
    )
    assert rien["features"] == []


def test_manoka_unite_arrondissement(client: TestClient) -> None:
    manoka = [
        f["properties"]
        for f in _get(client, "/quartiers", zone="DLA")["features"]
        if f["properties"]["nom"].startswith("Manoka")
    ]
    assert len(manoka) == 1 and manoka[0]["methode_contour"] == "arrondissement"
    assert manoka[0]["arrondissement"] == "Douala VI (exemple)"
