import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Carte, type CoucheCarte } from "../components/Carte";
import { asNiveau, Avertissement, EnTete, Etat, NIVEAUX, NiveauTag, Panneau, RANG, Vide } from "../components/Commun";
import { joindre, niveauMax } from "../components/donnees";
import { dateHeure, fr } from "../components/format";
import { Anneau, Pictos } from "../components/Graphiques";
import { Icone, type NomIcone } from "../components/Icone";
import { PluieEtEpisodes, PluieMaree } from "../components/Courbes";
import { useFenetres, usePluieZone, usePrevisions, usePrevisionsQuartier, useQuartiers } from "../hooks/useApi";
import { num, type Niveau } from "../services/api";

// Seuil d'alerte pluie du modèle de prévision (modele_prevision.json : seuil_pluie_eleve_mm, 99e centile).
const SEUIL_PLUIE_2J_MM = 92.7;

const ICONE_FACTEUR: Record<string, NomIcone> = {
  pluie_2j_max_mm: "pluie",
  maree_haute_2j_m: "maree",
  pluie_anterieure_5j_mm: "sol",
  exposition_quartier: "quartiers",
};

type Facteur = { variable?: string; contribution?: number; valeur?: number; habituel?: number };
const UNITE: Record<string, [string, number]> = {
  pluie_2j_max_mm: ["mm", 0],
  maree_haute_2j_m: ["m", 2],
  pluie_anterieure_5j_mm: ["mm", 0],
};

/** Pluie et marée de la ville aux trois échéances, lues dans les facteurs de la prévision. */
function PluieMareeVille({ id }: { id: number }) {
  const { t } = useTranslation();
  const q = usePrevisionsQuartier(id);
  return (
    <Etat q={q} vide={(d) => d.previsions.length === 0}>
      {(d) => {
        const serie = (variable: string) =>
          [...d.previsions]
            .sort((a, b) => a.horizon_h - b.horizon_h)
            .map((p) => {
              const f = ((p.facteurs ?? []) as Facteur[]).find((x) => x.variable === variable);
              return { horizon: `+${p.horizon_h} h`, valeur: Number(f?.valeur ?? 0), habituel: f?.habituel ?? null };
            });
        return (
          <div className="panel-b">
            <PluieMaree
              pluie={serie("pluie_2j_max_mm")}
              maree={serie("maree_haute_2j_m")}
              titres={[t("prevision.pluie_2j"), t("prevision.maree_haute"), t("prevision.habituel_legende")]}
            />
          </div>
        );
      }}
    </Etat>
  );
}

/** « Pourquoi ce niveau » : la météo prévue sur toute la ville comparée à une journée habituelle, puis l'exposition du quartier. */
function Facteurs({ id, horizon }: { id: number; horizon: number }) {
  const { t } = useTranslation();
  const q = usePrevisionsQuartier(id);
  return (
    <Etat q={q}>
      {(d) => {
        const h = d.previsions.find((p) => p.horizon_h === horizon);
        const tous = (h?.facteurs ?? []) as Facteur[];
        const meteo = tous.filter((f) => f.variable !== "exposition_quartier");
        const expo = tous.find((f) => f.variable === "exposition_quartier");
        if (tous.length === 0) return <Vide />;
        const max = Math.max(0.5, ...meteo.map((f) => Math.abs(Number(f.contribution ?? 0))));
        return (
          <div className="panel-b" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div className="kpi-label">{t("prevision.meteo_ville")}</div>
            {meteo.map((f) => {
              const c = Number(f.contribution ?? 0),
                up = c > 0;
              const [u, dec] = UNITE[f.variable ?? ""] ?? ["", 1];
              return (
                <div
                  key={f.variable}
                  style={{ display: "grid", gridTemplateColumns: "40px minmax(0,1fr) 26px", gap: 12, alignItems: "center" }}
                >
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 10,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      background: up ? "var(--lvl-e-bg)" : "var(--accent-soft)",
                      color: up ? "var(--lvl-e-ink)" : "var(--accent)",
                    }}
                  >
                    <Icone nom={ICONE_FACTEUR[f.variable ?? ""] ?? "info"} />
                  </div>
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 600 }}>{t(`variables.${f.variable ?? ""}`)}</div>
                    {f.valeur !== undefined && (
                      <div className="muted" style={{ fontSize: 12.5 }}>
                        {t("prevision.prevu_habituel", {
                          prevu: `${fr(f.valeur, dec)} ${u}`,
                          habituel: f.habituel === undefined ? "–" : `${fr(f.habituel, dec)} ${u}`,
                        })}
                      </div>
                    )}
                    <div className="bar" style={{ height: 6, marginTop: 5 }}>
                      <span style={{ width: `${(Math.abs(c) / max) * 100}%`, background: up ? "var(--risk-high)" : "var(--seq-3)" }} />
                    </div>
                  </div>
                  <span
                    aria-label={t(up ? "prevision.augmente" : "prevision.diminue")}
                    title={t(up ? "prevision.augmente" : "prevision.diminue")}
                    style={{ color: up ? "var(--risk-high)" : "var(--seq-4)", fontSize: 20 }}
                  >
                    {up ? "↑" : "↓"}
                  </span>
                </div>
              );
            })}
            {expo && (
              <>
                <div className="kpi-label" style={{ marginTop: 6 }}>
                  {t("prevision.ce_quartier", { quartier: d.quartier })}
                </div>
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <Anneau
                    valeur={Number(expo.valeur ?? expo.contribution ?? 0)}
                    taille={56}
                    epaisseur={6}
                    texte={fr(Number(expo.valeur ?? expo.contribution ?? 0) * 100, 0)}
                    libelle={t("variables.exposition_quartier")}
                  />
                  <p className="muted" style={{ margin: 0, fontSize: 13 }}>
                    {t("prevision.expo_aide")}
                  </p>
                </div>
              </>
            )}
          </div>
        );
      }}
    </Etat>
  );
}

export default function Prevision() {
  const { t } = useTranslation();
  const [horizon, setHorizon] = useState(24);
  const prev = usePrevisions("DLA", horizon);
  const quartiers = useQuartiers("DLA");
  const fenetres = useFenetres("DLA");
  const pluie = usePluieZone("DLA");
  const [qAlerte, setQAlerte] = useState<number | null>(null);

  const tri = useMemo(
    () =>
      [...(prev.data?.quartiers ?? [])].sort(
        (a, b) => RANG[asNiveau(b.niveau)] - RANG[asNiveau(a.niveau)] || Number(b.probabilite) - Number(a.probabilite),
      ),
    [prev.data],
  );
  const ville: Niveau = niveauMax(tri.map((q) => asNiveau(q.niveau)));
  const compte = (n: Niveau) => tri.filter((q) => asNiveau(q.niveau) === n).length;
  const premier = tri[0]?.quartier_id ?? null;
  const alerte = tri.find((q) => q.quartier_id === (qAlerte ?? premier));

  const couches = useMemo<CoucheCarte[]>(() => {
    if (!quartiers.data) return [];
    const niv = new Map(tri.map((q) => [q.quartier_id, { niveau: asNiveau(q.niveau), probabilite: num(q.probabilite) }]));
    return [
      {
        id: "risque",
        nom: t("prevision.carte"),
        data: joindre(quartiers.data, niv),
        motifNiveau: true,
        opacite: 0.85,
        contour: "#FFFFFF",
        infobulle: (p) => `${String(p.nom)} · ${t(`commun.${asNiveau(String(p.niveau))}`)} · ${fr(Number(p.probabilite ?? 0), 2)}`,
      },
    ];
  }, [quartiers.data, tri, t]);

  return (
    <>
      <Avertissement texte={t("avertissement")} />
      <EnTete
        eyebrow={t("prevision.eyebrow")}
        titre={t("prevision.titre")}
        intro={
          prev.data
            ? `${t("prevision.emise")} ${dateHeure(prev.data.date_emission)} · ${prev.data.modele.nom} ${prev.data.modele.version}`
            : undefined
        }
      >
        <div className="seg" role="tablist" aria-label="Échéance">
          {[24, 48, 72].map((h) => (
            <button key={h} type="button" role="tab" aria-selected={h === horizon} onClick={() => setHorizon(h)}>
              +{h} h
            </button>
          ))}
        </div>
      </EnTete>

      <section className="grid g-synth" aria-label="Synthèse">
        <div className="panel kpi" style={{ alignItems: "center", textAlign: "center", justifyContent: "center" }}>
          <span className="kpi-label">{t("prevision.niveau_ville")}</span>
          <i
            className={`sw-${ville}`}
            aria-hidden="true"
            style={{ width: 70, height: 70, borderRadius: 10, display: "block", margin: "12px 0" }}
          />
          <NiveauTag niveau={ville} />
        </div>
        <div className="panel kpi">
          <span className="kpi-label">{t("prevision.quartiers_niveau")}</span>
          <div style={{ display: "flex", height: 46, borderRadius: 6, overflow: "hidden", gap: 2, marginTop: 10 }}>
            {[...NIVEAUX].reverse().map(
              (n) =>
                compte(n) > 0 && (
                  <div
                    key={n}
                    className={`sw-${n}`}
                    style={{ flex: compte(n), display: "flex", alignItems: "center", justifyContent: "center", minWidth: 34 }}
                  >
                    <span className="mono" style={{ background: "var(--panel)", padding: "0 5px", borderRadius: 3, fontSize: 13 }}>
                      {compte(n)}
                    </span>
                  </div>
                ),
            )}
          </div>
          <div className="legend" style={{ marginTop: 12 }}>
            {[...NIVEAUX].reverse().map((n) => (
              <span key={n}>
                <NiveauTag niveau={n} /> <b className="mono">{compte(n)}</b>
              </span>
            ))}
          </div>
          {tri.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <Pictos
                nom="population"
                n={Math.round(((compte("eleve") + compte("modere")) / tri.length) * 10)}
                total={10}
                couleur="var(--risk-high)"
                libelle="part des quartiers en modéré ou élevé"
              />
            </div>
          )}
        </div>
        <Panneau titre={t("prevision.fenetres")}>
          <Etat q={fenetres} vide={(d) => d.length === 0} texteVide={t("prevision.aucune_fenetre")}>
            {(d) => (
              <div className="panel-b" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {d.slice(0, 5).map((f) => (
                  <div
                    key={f.debut}
                    style={{ display: "flex", gap: 10, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}
                  >
                    <span className="mono" style={{ fontSize: 13 }}>
                      {dateHeure(f.debut)} → {dateHeure(f.fin)}
                    </span>
                    <span className="muted" style={{ fontSize: 12.5 }}>
                      <Icone nom="pluie" taille={14} /> {fr(num(f.pluie_prevue_mm), 0)} mm · <Icone nom="maree" taille={14} />{" "}
                      {fr(num(f.maree_max_m), 2)} m
                    </span>
                    <NiveauTag niveau={asNiveau(f.niveau)} />
                  </div>
                ))}
              </div>
            )}
          </Etat>
        </Panneau>
      </section>

      <section className="grid g-main">
        <Panneau
          titre={t("prevision.carte")}
          meta={`+${horizon} h`}
          className="fill"
          pied={
            <span className="legend">
              {NIVEAUX.map((n) => (
                <NiveauTag key={n} niveau={n} />
              ))}
            </span>
          }
        >
          <Etat q={prev}>{() => <Carte couches={couches} hauteur={560} libelle={t("prevision.carte")} />}</Etat>
        </Panneau>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <Panneau titre={t("prevision.exposes")}>
            <Etat q={prev} vide={(d) => d.quartiers.length === 0}>
              {() => (
                <div className="panel-b">
                  <div className="tiles" style={{ gridTemplateColumns: "repeat(2,minmax(0,1fr))" }}>
                    {tri.slice(0, 10).map((q) => (
                      <div key={q.quartier_id} className={`tile ${asNiveau(q.niveau)}`}>
                        <b>{q.quartier}</b>
                        <span>
                          {t(`commun.${asNiveau(q.niveau)}`)} · {fr(num(q.probabilite), 2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Etat>
          </Panneau>
          <Panneau titre={t("prevision.facteurs")}>
            {premier === null ? <Vide /> : <Facteurs id={qAlerte ?? premier} horizon={horizon} />}
          </Panneau>
        </div>
      </section>

      {premier !== null && (
        <Panneau titre={t("prevision.pluie_maree_titre")} pied={<span>Open-Meteo · NASA GPM IMERG · marée harmonique</span>}>
          <PluieMareeVille id={premier} />
        </Panneau>
      )}

      <Panneau titre={t("prevision.alerte")} meta={t("prevision.aucun_message")}>
        <div className="panel-b" style={{ display: "flex", gap: 18, flexWrap: "wrap", alignItems: "flex-end" }}>
          <p
            style={{
              background: "var(--panel-2)",
              border: "1px solid var(--line)",
              borderRadius: 10,
              padding: "14px 16px",
              maxWidth: 460,
              fontSize: 14.5,
            }}
          >
            {alerte
              ? asNiveau(alerte.niveau) === "faible"
                ? t("prevision.pas_de_message", { quartier: alerte.quartier })
                : t("prevision.message", {
                    quartier: alerte.quartier,
                    niveau: t(`commun.${asNiveau(alerte.niveau)}`).toUpperCase(),
                    date: dateHeure(alerte.date_cible),
                  })
              : "–"}
          </p>
          <label className="field">
            {t("admin.quartier")}
            <select className="select" value={qAlerte ?? premier ?? ""} onChange={(e) => setQAlerte(Number(e.target.value))}>
              {tri.map((q) => (
                <option key={q.quartier_id} value={q.quartier_id}>
                  {q.quartier}
                </option>
              ))}
            </select>
          </label>
        </div>
      </Panneau>
      <Panneau titre={t("prevision.pluie_titre")} pied={<span>NASA GPM IMERG · {t("prevision.pluie_aide")}</span>}>
        <div className="panel-b">
          <Etat q={pluie} vide={(d) => d.jours.length === 0}>
            {(d) => (
              <PluieEtEpisodes
                jours={d.jours}
                seuil={SEUIL_PLUIE_2J_MM}
                libelle={t("prevision.pluie_titre")}
                texteSeuil={t("prevision.seuil")}
                texteEpisode={t("prevision.inondation")}
                texteSemaine={t("prevision.semaine_du")}
              />
            )}
          </Etat>
        </div>
      </Panneau>
    </>
  );
}
