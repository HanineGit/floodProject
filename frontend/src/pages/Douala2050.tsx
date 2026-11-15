import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Carte, type CoucheCarte } from "../components/Carte";
import { Avertissement, EnTete, Etat, Panneau } from "../components/Commun";
import { fr } from "../components/format";
import { Icone, type NomIcone } from "../components/Icone";
import { Trajectoire } from "../components/Courbes";
import { useProjections, useProjectionsQuartiers, useProjectionsResume } from "../hooks/useApi";
import { num, type Projection } from "../services/api";

// Valeurs acceptées par l'API (contrat OpenAPI : Annee, Ssp, Borne).
const ANNEES = [2020, 2030, 2050, 2070, 2100] as const;
const SSPS = ["SSP2-4.5", "SSP5-8.5"] as const;
const BORNES = ["basse", "mediane", "haute"] as const;
// La tendance mangrove 1996-2020 ne projette aucune perte : un seul scénario existe (rangé « tendance »).
const MANGROVE = "tendance" as const;
const SSP_FICHIER: Record<(typeof SSPS)[number], string> = { "SSP2-4.5": "ssp245", "SSP5-8.5": "ssp585" };

type LigneResume = { ssp: string; annee: number; borne: string; population: number; surface_ha: number };
type Mangrove = {
  conclusion?: string;
  mangrove_1996_ha?: number;
  mangrove_2020_ha?: number;
  gagnee_1996_2020_ha?: number;
  perdue_1996_2020_ha?: number;
};

function Seg<T extends string | number>({
  valeurs,
  actif,
  choisir,
  libelle,
  rendu,
}: {
  valeurs: readonly T[];
  actif: T;
  choisir: (v: T) => void;
  libelle: string;
  rendu?: (v: T) => string;
}) {
  return (
    <div className="field">
      {libelle}
      <div className="seg" role="radiogroup" aria-label={libelle}>
        {valeurs.map((v) => (
          <button key={String(v)} type="button" role="radio" aria-checked={v === actif} onClick={() => choisir(v)}>
            {rendu ? rendu(v) : String(v)}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Règle de niveau d'eau contre un quai (illustration) : montée projetée au-dessus du niveau de référence. */
function Regle({ montee, libelle }: { montee: number; libelle: string }) {
  const W = 640,
    H = 300,
    base = 250,
    px = 150,
    y = base - montee * px;
  return (
    <svg className="illu" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={libelle}>
      <rect className="sky" x="0" y="0" width={W} height={H} rx="6" />
      <path d={`M330 ${base - 195} H${W} V${H} H330 Z`} className="ground" />
      <rect x="0" y={y} width="330" height={H - y} style={{ fill: "var(--water)", opacity: 0.75 }} />
      <line x1="0" y1={base} x2="330" y2={base} style={{ stroke: "var(--ink-3)" }} strokeDasharray="4 4" />
      <rect x="300" y={base - 180} width="22" height="180" style={{ fill: "var(--panel)", stroke: "var(--ink-3)" }} />
      {Array.from({ length: 13 }, (_, i) => (
        <line key={i} x1="300" x2={i % 5 === 0 ? 322 : 310} y1={base - i * 15} y2={base - i * 15} style={{ stroke: "var(--ink-2)" }} />
      ))}
      <line x1="322" x2="430" y1={y} y2={y} style={{ stroke: "var(--ink)" }} strokeWidth="2" />
      <text x="436" y={y + 5} style={{ fontFamily: "var(--mono)", fontSize: 15, fill: "var(--ink)" }}>
        +{fr(montee, 2)} m
      </text>
      <text x="10" y={base + 18} style={{ fontFamily: "var(--display)", fontSize: 11, letterSpacing: 1, fill: "#FFFFFF" }}>
        1995-2014
      </text>
    </svg>
  );
}

export default function Douala2050() {
  const { t, i18n } = useTranslation();
  const [annee, setAnnee] = useState<(typeof ANNEES)[number]>(2050);
  const [ssp, setSsp] = useState<(typeof SSPS)[number]>("SSP2-4.5");
  const [borne, setBorne] = useState<(typeof BORNES)[number]>("mediane");
  const params: Projection = { annee, ssp, borne, scenario_mangrove: MANGROVE };
  const q = useProjections(params);
  const exposes = useProjectionsQuartiers(params);
  const resume = useProjectionsResume();

  const trajectoire = useMemo(() => {
    const lignes = ((resume.data?.contenu as { projections?: LigneResume[] } | undefined)?.projections ?? []).filter(
      (l) => l.ssp === SSP_FICHIER[ssp],
    );
    return ANNEES.map((a) => {
      const v = (b: string) => lignes.find((l) => l.annee === a && l.borne === b)?.population ?? 0;
      return { annee: a, basse: v("basse"), mediane: v("mediane"), haute: v("haute") };
    });
  }, [resume.data, ssp]);
  const mangrove = (resume.data?.contenu as { scenario_mangrove?: Mangrove } | undefined)?.scenario_mangrove;

  // Totaux officiels du résumé (calculés avant simplification des polygones de la carte).
  const totaux = useMemo(() => {
    const l = ((resume.data?.contenu as { projections?: (LigneResume & { montee_mer_m?: number })[] } | undefined)?.projections ?? []).find(
      (x) => x.annee === annee && x.borne === borne && x.ssp === SSP_FICHIER[ssp],
    );
    return { montee: l?.montee_mer_m ?? NaN, surface: l?.surface_ha ?? NaN, population: l?.population ?? NaN };
  }, [resume.data, annee, borne, ssp]);

  const couches = useMemo<CoucheCarte[]>(
    () =>
      q.data
        ? [
            {
              id: "projection",
              nom: t("projection.carte"),
              data: q.data,
              remplissage: "#C8472F",
              opacite: 0.55,
              contour: "#8A2E1C",
              epaisseur: 0.6,
              infobulle: (p) => `${fr(Number(p.surface_ha ?? 0), 1)} ha · ${fr(Number(p.population ?? 0), 0)} ${t("commun.hab")}`,
            },
          ]
        : [],
    [q.data, t],
  );

  const limites: [NomIcone, string][] = [
    ["info", "projection.l1"],
    ["maison", "projection.l2"],
    ["maree", "projection.l3"],
    ["hauteur", "projection.l4"],
  ];

  return (
    <>
      <Avertissement texte={t("avertissement_projection")} />
      <EnTete eyebrow={t("projection.eyebrow")} titre={`${t("projection.titre")} ${annee === 2020 ? t("projection.aujourdhui") : annee}`}>
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
          <Seg valeurs={ANNEES} actif={annee} choisir={setAnnee} libelle={t("projection.annee")} />
          <Seg valeurs={SSPS} actif={ssp} choisir={setSsp} libelle={t("projection.scenario")} />
          <Seg valeurs={BORNES} actif={borne} choisir={setBorne} libelle={t("projection.borne")} rendu={(v) => t(`projection.${v}`)} />
        </div>
      </EnTete>
      <section className="grid g-3">
        <div className="panel kpi">
          <span className="kpi-label">{t("projection.montee")}</span>
          <span className="kpi-value">
            {Number.isFinite(totaux.montee) ? `+${fr(totaux.montee, 2)}` : "–"}
            <small>m</small>
          </span>
        </div>
        <div className="panel kpi">
          <span className="kpi-label">{t("projection.surface")}</span>
          <span className="kpi-value">
            {fr(totaux.surface / 100, 1)}
            <small>{t("commun.km2")}</small>
          </span>
        </div>
        <div className="panel kpi">
          <span className="kpi-label">{t("projection.population")}</span>
          <span className="kpi-value">
            {fr(totaux.population, 0)}
            <small>{t("commun.hab")}</small>
          </span>
        </div>
      </section>
      <section className="grid g-main">
        <Panneau
          titre={t("projection.carte")}
          meta={`${annee} · ${ssp} · ${t(`projection.${borne}`)}`}
          className="fill"
          pied={<span>GIEC AR6 · Copernicus DEM GLO-30 · WorldPop · © OpenStreetMap</span>}
        >
          <Etat q={q}>{() => <Carte couches={couches} hauteur={560} libelle={t("projection.carte")} />}</Etat>
        </Panneau>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <Panneau titre={t("projection.montee")}>
            <div className="panel-b">
              {Number.isFinite(totaux.montee) ? (
                <Regle montee={totaux.montee} libelle={`${t("projection.montee")} +${fr(totaux.montee, 2)} m`} />
              ) : null}
            </div>
          </Panneau>
          <Panneau titre={t("projection.limites")}>
            <div className="panel-b" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {limites.map(([ic, k]) => (
                <div key={k} style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 10,
                      background: "var(--accent-soft)",
                      color: "var(--accent)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flex: "none",
                    }}
                  >
                    <Icone nom={ic} />
                  </div>
                  <span style={{ fontSize: 14, color: "var(--ink-2)" }}>{t(k)}</span>
                </div>
              ))}
            </div>
          </Panneau>
        </div>
      </section>
      <section className="grid g-main">
        <Panneau titre={t("projection.trajectoire")} meta={`${ssp} · ${t("projection.basse")} – ${t("projection.haute")}`}>
          <div className="panel-b">
            <Etat q={resume}>
              {() => <Trajectoire points={trajectoire} annee={annee} libelle={t("projection.trajectoire")} unite={t("commun.hab")} />}
            </Etat>
          </div>
        </Panneau>
        <Panneau titre={t("projection.mangrove_titre")} pied={<span>Global Mangrove Watch v3</span>}>
          <div className="panel-b" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {mangrove ? (
              <>
                <p style={{ margin: 0, fontSize: 14.5 }}>
                  {i18n.language === "en"
                    ? "The 1996-2020 trend shows no net mangrove loss, so no loss is projected: the mangrove scenario is the same as the base scenario."
                    : mangrove.conclusion}
                </p>
                <p className="muted mono" style={{ margin: 0, fontSize: 13 }}>
                  {t("projection.mangrove_chiffres", {
                    a: fr(mangrove.mangrove_1996_ha ?? 0, 0),
                    b: fr(mangrove.mangrove_2020_ha ?? 0, 0),
                    g: fr(mangrove.gagnee_1996_2020_ha ?? 0, 0),
                    p: fr(mangrove.perdue_1996_2020_ha ?? 0, 0),
                  })}
                </p>
              </>
            ) : null}
          </div>
        </Panneau>
      </section>
      <Panneau titre={t("projection.quartiers_concernes")} meta={`${annee} · ${ssp} · ${t(`projection.${borne}`)}`}>
        <Etat q={exposes} vide={(d) => d.length === 0} texteVide={t("projection.aucun_quartier")}>
          {(d) => (
            <div className="panel-b">
              <div className="tiles" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(210px,1fr))" }}>
                {[...d]
                  .sort((a, b) => (b.population ?? 0) - (a.population ?? 0) || (num(b.surface_ha) ?? 0) - (num(a.surface_ha) ?? 0))
                  .slice(0, 12)
                  .map((x) => (
                    <div key={x.quartier_id} className="tile eleve">
                      <b>{x.quartier}</b>
                      <span>
                        {fr(x.population ?? 0, 0)} {t("commun.hab")} · {fr((num(x.part_surface) ?? 0) * 100, 0)} % {t("projection.part")}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </Etat>
      </Panneau>
    </>
  );
}
