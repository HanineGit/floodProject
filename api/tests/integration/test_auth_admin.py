"""Authentification et administration (sections 10.3, 12.5, 12.7, 12.11), dont scénarios d'attaque.

Les comptes de test sont créés avec des emails uniques (les lignes du journal d'audit, en
ajout seul, empêchent de supprimer un compte qui y figure).
"""

import os
import uuid
from collections.abc import Iterator
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text

from app.securite.mots_de_passe import hacher
from tests.conftest import BASE_DISPONIBLE

pytestmark = pytest.mark.skipif(not BASE_DISPONIBLE, reason="base de test non configurée")
V1 = "/api/v1"
MDP = "Wouri-Logone-2026!x"
_HACHAGE = hacher(MDP) if BASE_DISPONIBLE else ""


@pytest.fixture
def client() -> Iterator[TestClient]:
    from app.main import app

    # HTTPS : le cookie de rafraîchissement est « Secure », il n'est pas renvoyé en HTTP.
    with TestClient(app, base_url="https://testserver") as c:
        yield c


def creer_compte(role: str, actif: bool = True) -> str:
    email = f"test-{role}-{uuid.uuid4().hex[:10]}@floodproject.cm"
    with create_engine(os.environ["TEST_API_URL"]).begin() as c:
        c.execute(
            text(
                "INSERT INTO utilisateur (email, hash_mot_de_passe, role, actif) "
                "VALUES (:e, :h, :r, :a)"
            ),
            {"e": email, "h": _HACHAGE, "r": role, "a": actif},
        )
    return email


def connecter(client: TestClient, email: str, mdp: str = MDP) -> Any:
    return client.post(V1 + "/auth/login", json={"email": email, "mot_de_passe": mdp})


def entete(client: TestClient, role: str) -> dict[str, str]:
    r = connecter(client, creer_compte(role))
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def actions_audit(utilisateur_email: str) -> list[str]:
    with create_engine(os.environ["TEST_API_URL"]).connect() as c:
        return list(
            c.execute(
                text(
                    "SELECT j.action FROM journal_audit j JOIN utilisateur u "
                    "ON u.id = j.utilisateur_id WHERE u.email = :e ORDER BY j.id"
                ),
                {"e": utilisateur_email},
            ).scalars()
        )


# --- Connexion ---------------------------------------------------------------------------


def test_connexion_et_cookie_securise(client: TestClient) -> None:
    email = creer_compte("analyste")
    r = connecter(client, email)
    assert r.status_code == 200
    corps = r.json()
    assert corps["token_type"] == "bearer" and corps["expire_dans"] == 900
    assert corps["utilisateur"] == {"email": email, "role": "analyste"}
    cookie = r.headers["set-cookie"].lower()
    for attendu in ("flood_refresh=", "httponly", "secure", "samesite=strict", "path=/api/v1/auth"):
        assert attendu in cookie
    assert r.headers["Cache-Control"] == "no-store"
    assert "connexion" in actions_audit(email)


def test_message_identique_compte_existant_ou_non(client: TestClient) -> None:
    email = creer_compte("analyste")
    mauvais_mdp = connecter(client, email, "Mauvais-mot-de-passe-42")
    inconnu = connecter(client, "personne@floodproject.cm", "Mauvais-mot-de-passe-42")
    assert mauvais_mdp.status_code == inconnu.status_code == 401
    assert mauvais_mdp.json() == inconnu.json()


def test_verrouillage_apres_10_echecs(client: TestClient) -> None:
    email = creer_compte("analyste")
    for _ in range(10):
        assert connecter(client, email, "Mauvais-mot-de-passe-42").status_code == 401
    # Même le bon mot de passe est refusé pendant 15 min, avec le même message.
    r = connecter(client, email)
    assert r.status_code == 401 and r.json()["detail"] == "Identifiants invalides"
    assert "verrouillage" in actions_audit(email)


def test_compte_inactif_refuse(client: TestClient) -> None:
    assert connecter(client, creer_compte("admin", actif=False)).status_code == 401


def test_champ_inconnu_refuse(client: TestClient) -> None:
    r = client.post(
        V1 + "/auth/login",
        json={"email": "a@floodproject.cm", "mot_de_passe": "x", "role": "admin"},
    )
    assert r.status_code == 422


def test_origine_etrangere_refusee(client: TestClient) -> None:
    r = client.post(
        V1 + "/auth/login",
        json={"email": "a@floodproject.cm", "mot_de_passe": "x"},
        headers={"Origin": "https://site-pirate.example"},
    )
    assert r.status_code == 403


def test_mot_de_passe_jamais_journalise(client: TestClient) -> None:
    email = creer_compte("analyste")
    connecter(client, email, "Secret-Unique-Trace-987")
    with create_engine(os.environ["TEST_API_URL"]).connect() as c:
        trouve = c.execute(
            text("SELECT count(*) FROM journal_audit WHERE details::text LIKE '%Trace-987%'")
        ).scalar_one()
    assert trouve == 0


# --- Rafraîchissement : rotation et détection de réutilisation --------------------------------


def test_rotation_et_detection_de_reutilisation(client: TestClient) -> None:
    email = creer_compte("analyste")
    connecter(client, email)
    ancien = client.cookies.get("flood_refresh")

    r1 = client.post(V1 + "/auth/refresh")
    assert r1.status_code == 200
    nouveau = client.cookies.get("flood_refresh")
    assert nouveau and nouveau != ancien  # rotation à chaque usage

    # Un attaquant rejoue l'ancien jeton volé : refusé, et TOUTE la session est révoquée.
    pirate = TestClient(client.app, base_url="https://testserver")
    pirate.cookies.set("flood_refresh", ancien, path="/api/v1/auth")
    assert pirate.post(V1 + "/auth/refresh").status_code == 401
    legitime = TestClient(client.app, base_url="https://testserver")
    legitime.cookies.set("flood_refresh", nouveau, path="/api/v1/auth")
    assert legitime.post(V1 + "/auth/refresh").status_code == 401
    assert "reutilisation_jeton" in actions_audit(email)


def test_refresh_sans_cookie(client: TestClient) -> None:
    assert client.post(V1 + "/auth/refresh").status_code == 401


def test_deconnexion_revoque_le_jeton(client: TestClient) -> None:
    r = connecter(client, creer_compte("analyste"))
    jeton = client.cookies.get("flood_refresh")
    h = {"Authorization": f"Bearer {r.json()['access_token']}"}
    assert client.post(V1 + "/auth/logout", headers=h).status_code == 204
    autre = TestClient(client.app, base_url="https://testserver")
    autre.cookies.set("flood_refresh", jeton, path="/api/v1/auth")
    assert autre.post(V1 + "/auth/refresh").status_code == 401


def test_deconnexion_exige_authentification(client: TestClient) -> None:
    assert client.post(V1 + "/auth/logout").status_code == 401


# --- Contrôle des rôles --------------------------------------------------------------------


@pytest.mark.parametrize(
    ("methode", "chemin"),
    [
        ("get", "/admin/evenements"),
        ("post", "/admin/evenements"),
        ("post", "/admin/references"),
        ("get", "/admin/references"),
        ("get", "/admin/pipeline/runs"),
        ("get", "/admin/audit"),
    ],
)
def test_sans_jeton_401(client: TestClient, methode: str, chemin: str) -> None:
    r = getattr(client, methode)(V1 + chemin)
    assert r.status_code == 401 and r.headers["WWW-Authenticate"] == "Bearer"


def test_jeton_falsifie_401(client: TestClient) -> None:
    h = entete(client, "analyste")
    entete_charge, charge, signature = h["Authorization"][7:].split(".")
    falsifie = {"Authorization": f"Bearer {entete_charge}.{charge}.{signature[::-1]}"}
    assert client.get(V1 + "/admin/evenements", headers=falsifie).status_code == 401


@pytest.mark.parametrize(
    ("methode", "chemin", "corps"),
    [
        (
            "post",
            "/admin/evenements",
            {"zone": "EXN", "nom": "Test", "date_debut": "2024-09-10T00:00Z"},
        ),
        ("patch", "/admin/evenements/1", {"nom": "Piraté"}),
        ("post", "/admin/pipeline/runs", {"etape": "ingest"}),
        ("get", "/admin/audit", None),
    ],
)
def test_analyste_refuse_sur_routes_admin(
    client: TestClient, methode: str, chemin: str, corps: dict[str, str] | None
) -> None:
    h = entete(client, "analyste")
    kwargs: dict[str, Any] = {"headers": h}
    if corps is not None:
        kwargs["json"] = corps
    assert getattr(client, methode)(V1 + chemin, **kwargs).status_code == 403


def test_compte_desactive_perd_ses_droits_immediatement(client: TestClient) -> None:
    email = creer_compte("admin")
    h = {"Authorization": f"Bearer {connecter(client, email).json()['access_token']}"}
    assert client.get(V1 + "/admin/audit", headers=h).status_code == 200
    with create_engine(os.environ["TEST_API_URL"]).begin() as c:
        c.execute(text("UPDATE utilisateur SET actif = false WHERE email = :e"), {"e": email})
    assert client.get(V1 + "/admin/audit", headers=h).status_code == 401


# --- Épisodes ------------------------------------------------------------------------------


def test_analyste_voit_les_brouillons(client: TestClient) -> None:
    page = client.get(V1 + "/admin/evenements", headers=entete(client, "analyste")).json()
    assert any(e["statut"] == "brouillon" for e in page["elements"])


def test_creer_puis_publier_un_episode(client: TestClient) -> None:
    h = entete(client, "admin")
    r = client.post(
        V1 + "/admin/evenements",
        headers=h,
        json={
            "zone": "EXN",
            "nom": "Test crue",
            "date_debut": "2024-09-10T00:00Z",
            "pluie_72h_mm": 80,
        },
    )
    assert r.status_code == 201, r.text
    ep = r.json()
    assert ep["statut"] == "brouillon" and ep["zone"] == "EXN"
    publics = [
        e["id"] for e in client.get(V1 + "/evenements", params={"limit": 200}).json()["elements"]
    ]
    assert ep["id"] not in publics  # un brouillon reste invisible publiquement

    r2 = client.patch(V1 + f"/admin/evenements/{ep['id']}", headers=h, json={"statut": "valide"})
    assert r2.status_code == 200 and r2.json()["statut"] == "valide"
    detail = client.get(V1 + f"/evenements/{ep['id']}")
    assert detail.status_code == 200
    # Remis en brouillon pour ne pas perturber les autres tests publics.
    client.patch(V1 + f"/admin/evenements/{ep['id']}", headers=h, json={"statut": "archive"})


@pytest.mark.parametrize(
    "corps",
    [
        {"zone": "EXN", "nom": "X", "date_debut": "2024-09-10T00:00Z"},  # nom trop court
        {"zone": "EXN", "nom": "Test", "date_debut": "2024-09-10T00:00"},  # sans fuseau
        {
            "zone": "EXN",
            "nom": "Test",
            "date_debut": "2024-09-10T00:00Z",
            "date_fin": "2024-09-01T00:00Z",
        },  # fin avant début
        {"zone": "EXN", "nom": "Test", "date_debut": "2024-09-10T00:00Z", "statut": "publie"},
        {"zone": "EXN", "nom": "Test", "date_debut": "2024-09-10T00:00Z", "id": 1},  # inconnu
        {"zone": "exn", "nom": "Test", "date_debut": "2024-09-10T00:00Z"},
    ],
)
def test_creation_episode_invalide(client: TestClient, corps: dict[str, Any]) -> None:
    assert (
        client.post(
            V1 + "/admin/evenements", headers=entete(client, "admin"), json=corps
        ).status_code
        == 422
    )


def test_modification_vide_refusee(client: TestClient) -> None:
    r = client.patch(V1 + "/admin/evenements/1", headers=entete(client, "admin"), json={})
    assert r.status_code == 422


# --- Références : contrôle à deux personnes ------------------------------------------------


def _ajouter_reference(
    client: TestClient, h: dict[str, str], url: str = "https://reliefweb.int/x"
) -> Any:
    return client.post(
        V1 + "/admin/references",
        headers=h,
        json={
            "quartier_texte": "Yagoua",
            "type_impact": "deplacement",
            "nb_menages": 120,
            "source": "OCHA",
            "url": url,
            "date_consultation": "2024-09-25",
        },
    )


def test_verification_par_une_autre_personne(client: TestClient) -> None:
    saisie = entete(client, "analyste")
    ref = _ajouter_reference(client, saisie)
    assert ref.status_code == 201 and ref.json()["verifie_par"] is None
    rid = ref.json()["id"]
    chemin = V1 + f"/admin/references/{rid}/verification"
    assert client.post(chemin, headers=saisie).status_code == 403  # auto-vérification
    autre = client.post(chemin, headers=entete(client, "analyste"))
    assert autre.status_code == 200 and autre.json()["verifie_par"] is not None
    assert client.post(chemin, headers=entete(client, "analyste")).status_code == 409


def test_liste_des_references_a_verifier(client: TestClient) -> None:
    saisie = entete(client, "analyste")
    rid = _ajouter_reference(client, saisie).json()["id"]
    a_verifier = client.get(
        V1 + "/admin/references", headers=saisie, params={"statut": "a_verifier", "limit": 200}
    ).json()
    assert rid in {r["id"] for r in a_verifier["elements"]}
    assert all(r["statut"] == "a_verifier" for r in a_verifier["elements"])
    client.post(V1 + f"/admin/references/{rid}/verification", headers=entete(client, "analyste"))
    verifiees = client.get(
        V1 + "/admin/references", headers=saisie, params={"statut": "verifiee", "limit": 200}
    ).json()
    assert rid in {r["id"] for r in verifiees["elements"]}
    assert all(r["verifie_par"] for r in verifiees["elements"])
    assert (
        client.get(V1 + "/admin/references", headers=saisie, params={"statut": "autre"}).status_code
        == 422
    )


@pytest.mark.parametrize("url", ["javascript:alert(1)", "ftp://exemple.cm/x", "pas-une-url"])
def test_reference_url_dangereuse_refusee(client: TestClient, url: str) -> None:
    assert _ajouter_reference(client, entete(client, "analyste"), url).status_code == 422


# --- Pipeline et audit ---------------------------------------------------------------------


def test_demande_etape_pipeline(client: TestClient) -> None:
    h = entete(client, "admin")
    assert (
        client.post(V1 + "/admin/pipeline/runs", headers=h, json={"etape": "rm -rf /"}).status_code
        == 422
    )
    # Clôture des demandes laissées par une exécution précédente de ce test.
    with create_engine(os.environ["TEST_MIGRATOR_URL"]).begin() as c:
        c.execute(
            text(
                "UPDATE flood.pipeline_run SET statut = 'echec', version_code = repeat('0', 40) "
                "WHERE etape = 'publish' AND statut IN ('en_attente', 'en_cours')"
            )
        )
    r = client.post(V1 + "/admin/pipeline/runs", headers=h, json={"etape": "publish"})
    assert r.status_code == 202 and r.json()["statut"] == "en_attente"
    assert (
        client.post(V1 + "/admin/pipeline/runs", headers=h, json={"etape": "publish"}).status_code
        == 409
    )
    historique = client.get(V1 + "/admin/pipeline/runs", headers=entete(client, "analyste")).json()
    assert any(x["etape"] == "publish" for x in historique["elements"])


def test_journal_audit_admin(client: TestClient) -> None:
    h = entete(client, "admin")
    page = client.get(V1 + "/admin/audit", headers=h, params={"action": "connexion"}).json()
    assert page["total"] >= 1 and all(e["action"] == "connexion" for e in page["elements"])
    assert client.get(V1 + "/admin/audit", headers=h, params={"action": "drop"}).status_code == 422
