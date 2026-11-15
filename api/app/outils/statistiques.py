"""Statistiques par quartier calculées en PostGIS (étape 8 du pipeline).

Quand un épisode a des cartes à plusieurs dates, les statistiques portent sur l'ÉTENDUE
MAXIMALE de l'épisode (union de toutes les dates de la méthode retenue).

Réutilisé par le jeu d'exemple et par les chargeurs du lot 3 : surfaces en hectares sur
l'ellipsoïde (geography), donc exactes quel que soit le système de coordonnées d'origine.
"""

from sqlalchemy import Connection, text

_SQL_STATS = """
WITH emprise AS (
    SELECT ST_Union(geom) AS g FROM flood.carte_inondation
    WHERE evenement_id = :ev AND methode = :methode AND geom IS NOT NULL
),
calcul AS (
    SELECT q.id AS quartier_id, q.population,
           ST_Area(ST_Intersection(q.geom, e.g)::geography) / 10000.0 AS surface_ha,
           ST_Area(q.geom::geography) / 10000.0 AS surface_quartier_ha
    FROM flood.quartier q, emprise e
    WHERE e.g IS NOT NULL AND ST_Intersects(q.geom, e.g)
)
INSERT INTO flood.stat_quartier_evenement
    (evenement_id, quartier_id, surface_inondee_ha, pct_inonde, population_exposee)
SELECT :ev, quartier_id, round(surface_ha::numeric, 2),
       round(least(100, 100 * surface_ha / surface_quartier_ha)::numeric, 2),
       -- Approximation documentée : population répartie uniformément dans le quartier.
       CASE WHEN population IS NULL THEN NULL
            ELSE round(population * surface_ha / surface_quartier_ha)::int END
FROM calcul WHERE surface_ha > 0
ON CONFLICT (evenement_id, quartier_id) DO UPDATE SET
    surface_inondee_ha = EXCLUDED.surface_inondee_ha, pct_inonde = EXCLUDED.pct_inonde,
    population_exposee = EXCLUDED.population_exposee
"""

_SQL_CITATIONS = """
UPDATE flood.stat_quartier_evenement s SET cite_par_reference = EXISTS (
    SELECT 1 FROM flood.reference_impact r
    WHERE r.evenement_id = s.evenement_id AND r.quartier_id = s.quartier_id
      AND r.verifie_par IS NOT NULL)
WHERE s.evenement_id = :ev
"""

_SQL_SURFACE_TOTALE = """
UPDATE flood.evenement_inondation SET surface_inondee_ha = (
    SELECT round((ST_Area(ST_Union(geom)::geography) / 10000.0)::numeric, 2)
    FROM flood.carte_inondation WHERE evenement_id = :ev AND methode = :methode)
WHERE id = :ev
"""


def calculer_statistiques(c: Connection, evenement_id: int, methode: str = "FUSION") -> int:
    """Recalcule les statistiques d'un épisode ; renvoie le nombre de quartiers touchés."""
    p = {"ev": evenement_id, "methode": methode}
    c.execute(text("DELETE FROM flood.stat_quartier_evenement WHERE evenement_id = :ev"), p)
    nb = c.execute(text(_SQL_STATS), p).rowcount
    c.execute(text(_SQL_CITATIONS), p)
    c.execute(text(_SQL_SURFACE_TOTALE), p)
    return nb
