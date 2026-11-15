import { useTranslation } from "react-i18next";
import { EnTete, Etat, LienExterne, Panneau } from "../components/Commun";
import { Icone, type NomIcone } from "../components/Icone";
import { Hydrogramme } from "../components/Illustrations";
import { useSources } from "../hooks/useApi";

/** Les étapes en langage courant : ce que fait chacune, sans nom de commande. */
const ETAPES: Record<"fr" | "en", [NomIcone, string, string][]> = {
  fr: [
    ["satellite", "Récupérer", "Images radar, pluie, relief, population : uniquement des données ouvertes."],
    ["radar", "Voir l'eau", "Sur le radar, l'eau calme est sombre : on compare une image sans crue et une image pendant la crue."],
    ["valide", "Vérifier", "Nos cartes sont comparées aux cartes officielles de Copernicus EMS."],
    ["quartiers", "Comprendre", "Pour chaque quartier : relief, densité, bâti, drainage. Le modèle apprend où l'eau est déjà venue."],
    ["pluie", "Prévoir", "Pluie et marée des trois prochains jours donnent un niveau : faible, modéré ou élevé."],
    ["projection", "Projeter", "Avec la montée de la mer estimée par le GIEC, quelles zones seront sous la pleine mer en 2050 ?"],
  ],
  en: [
    ["satellite", "Collect", "Radar images, rain, terrain, population: open data only."],
    ["radar", "See the water", "On radar, calm water looks dark: we compare an image without flood and one during the flood."],
    ["valide", "Check", "Our maps are compared with the official Copernicus EMS maps."],
    ["quartiers", "Understand", "For each neighbourhood: terrain, density, buildings, drainage. The model learns where water came before."],
    ["pluie", "Forecast", "Rain and tide over the next three days give a level: low, moderate or high."],
    ["projection", "Project", "With IPCC sea level rise, which areas will lie below high tide in 2050?"],
  ],
};

export default function Methodologie() {
  const { t, i18n } = useTranslation();
  const sources = useSources();
  const etapes = ETAPES[i18n.language === "en" ? "en" : "fr"];
  return (
    <>
      <EnTete eyebrow={t("methode.eyebrow")} titre={t("methode.titre")} intro={t("methode.intro")} />
      <Panneau titre={t("methode.deux_zones")}>
        <div className="panel-b grid g-2" style={{ gap: 24 }}>
          <figure style={{ margin: 0 }}>
            <Hydrogramme type="eclair" />
            <figcaption className="muted" style={{ fontSize: 13.5, marginTop: 6 }}>
              {t("methode.douala_p")}
            </figcaption>
          </figure>
          <figure style={{ margin: 0 }}>
            <Hydrogramme type="lente" />
            <figcaption className="muted" style={{ fontSize: 13.5, marginTop: 6 }}>
              {t("methode.logone_p")}
            </figcaption>
          </figure>
        </div>
      </Panneau>
      <Panneau titre={t("methode.chaine")}>
        <ol
          className="panel-b"
          style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 18, listStyle: "none", margin: 0 }}
        >
          {etapes.map(([ic, nom, texte], i) => (
            <li key={nom} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: 12,
                    background: "var(--accent-soft)",
                    color: "var(--accent)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flex: "none",
                  }}
                >
                  <Icone nom={ic} taille={24} />
                </div>
                <b style={{ fontFamily: "var(--display)", fontSize: 18 }}>
                  {i + 1}. {nom}
                </b>
              </div>
              <p className="muted" style={{ fontSize: 13.5, margin: 0 }}>
                {texte}
              </p>
            </li>
          ))}
        </ol>
      </Panneau>
      <details className="panel">
        <summary className="panel-h" style={{ cursor: "pointer" }}>
          <h2>{t("methode.sources")}</h2>
        </summary>
        <p className="muted" style={{ fontSize: 13.5, padding: "12px 18px 0" }}>
          {t("methode.sources_aide")}
        </p>
        <Etat q={sources} vide={(d) => d.length === 0}>
          {(d) => (
            <ul
              className="panel-b"
              style={{ listStyle: "none", margin: 0, display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))", gap: 8 }}
            >
              {d.map((s) => (
                <li key={s.code} style={{ fontSize: 13.5 }}>
                  <b>{s.url ? <LienExterne href={s.url}>{s.nom}</LienExterne> : s.nom}</b>
                  <span className="muted">
                    {" "}
                    · {s.fournisseur} · {s.licence}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Etat>
      </details>
    </>
  );
}
