import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Carte, type CoucheCarte } from "../components/Carte";
import { asNiveau, Etat } from "../components/Commun";
import { joindre, niveauMax, rampeScore } from "../components/donnees";
import { date, dateHeure, fr } from "../components/format";
import { Icone, type NomIcone } from "../components/Icone";
import { Jauge } from "../components/Graphiques";
import { useEvenement, useEvenements, useImages, usePrevisions, useQuartiers, useVulnerabilite } from "../hooks/useApi";
import { num } from "../services/api";

function Vigilance({ horizon }: { horizon: number }) {
  const { t } = useTranslation();
  const q = usePrevisions("DLA", horizon);
  return (
    <div>
      <Etat q={q} vide={(d) => d.quartiers.length === 0}>
        {(d) => {
          const n = niveauMax(d.quartiers.map((x) => asNiveau(x.niveau)));
          return (
            <>
              <span className="kpi-label">
                +{horizon} h · <span className="mono">{dateHeure(d.quartiers[0]?.date_cible)}</span>
              </span>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 10 }}>
                <i className={`sw-${n}`} aria-hidden="true" style={{ width: 46, height: 46, borderRadius: 6, display: "block" }} />
                <b className={`lvl-word ${n}`} style={{ fontFamily: "var(--display)", fontSize: 26, textTransform: "uppercase" }}>
                  {t(`commun.${n}`)}
                </b>
              </div>
            </>
          );
        }}
      </Etat>
    </div>
  );
}

/** 01 Constater : la dernière image radar publiée (pendant la crue) et la surface d'eau mesurée. */
function VignetteConstater({ id }: { id: number | null }) {
  const { t } = useTranslation();
  const fiche = useEvenement(id);
  const images = useImages(id);
  const apres = images.data?.find((i) => i.moment === "apres");
  if (id === null) return <div className="vignette vide">{t("episodes.aucun_publie")}</div>;
  return (
    <Link to="/episodes" className="vignette" style={{ background: "#0E1218", color: "#FFFFFF" }}>
      {apres && <img src={apres.url} alt={t("accueil.v1_alt", { date: date(apres.date_acquisition ?? null) })} />}
      <span className="vignette-legende">
        {fiche.data?.capteur ?? ""} · {date(apres?.date_acquisition ?? null)} ·{" "}
        <b>{fr((num(fiche.data?.surface_inondee_ha) ?? 0) / 100, 1)} km²</b> {t("accueil.v1_eau")}
      </span>
    </Link>
  );
}

/** 02 Comprendre : les trois quartiers les plus exposés, avec leur score réel. */
function VignetteComprendre() {
  const { t } = useTranslation();
  const vul = useVulnerabilite("DLA");
  const top = [...(vul.data?.quartiers ?? [])].sort((a, b) => Number(b.score) - Number(a.score)).slice(0, 3);
  return (
    <Link
      to="/quartiers"
      className="vignette"
      style={{ padding: "14px 16px", display: "flex", flexDirection: "column", gap: 10, justifyContent: "center" }}
    >
      <span className="kpi-label">{t("accueil.v2_titre")}</span>
      {top.map((q) => (
        <div key={q.quartier_id}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13.5 }}>
            <b>{q.quartier}</b>
            <span className="mono">{fr(num(q.score), 0)}</span>
          </div>
          <div className="bar" style={{ height: 7, marginTop: 4 }}>
            <span style={{ width: `${num(q.score) ?? 0}%`, background: "var(--seq-5)" }} />
          </div>
        </div>
      ))}
    </Link>
  );
}

const POSITION_NIVEAU: Record<string, number> = { faible: 0.17, modere: 0.5, eleve: 0.83 };

/** 03 Prévoir : la vraie jauge de vigilance de la ville à 24 heures. */
function VignettePrevoir() {
  const { t } = useTranslation();
  const q = usePrevisions("DLA", 24);
  const niveau = niveauMax((q.data?.quartiers ?? []).map((x) => asNiveau(x.niveau)));
  return (
    <Link
      to="/prevision"
      className="vignette"
      style={{ padding: "8px 24px 4px", display: "flex", flexDirection: "column", alignItems: "center" }}
    >
      <Jauge valeur={POSITION_NIVEAU[niveau] ?? 0} seuils={[1 / 3, 2 / 3]} largeur={240} texte={t(`commun.${niveau}`)} />
      <span className="muted" style={{ fontSize: 12.5 }}>
        {t("accueil.v3_legende", { date: q.data ? dateHeure(q.data.date_emission) : "–" })}
      </span>
    </Link>
  );
}

export default function Accueil() {
  const { t } = useTranslation();
  const quartiers = useQuartiers("DLA");
  const vul = useVulnerabilite("DLA");
  const eps = useEvenements("DLA");
  const exn = useEvenements("EXN");
  const dernier = [...(exn.data?.elements ?? [])].sort((a, b) => b.date_debut.localeCompare(a.date_debut))[0]?.id ?? null;

  const couches = useMemo<CoucheCarte[]>(() => {
    if (!quartiers.data) return [];
    const scores = new Map((vul.data?.quartiers ?? []).map((v) => [v.quartier_id, { score: num(v.score) }]));
    return [
      {
        id: "quartiers",
        data: joindre(quartiers.data, scores),
        remplissage: rampeScore(),
        opacite: 0.8,
        contour: "#FFFFFF",
        infobulle: (p) =>
          `${String(p.nom)} · ${p.score === undefined || p.score === null ? t("commun.non_evalue") : fr(Number(p.score), 1)}`,
      },
    ];
  }, [quartiers.data, vul.data, t]);

  const etapes: [NomIcone, string, string, string, "radar" | "quartiers" | "prevoir"][] = [
    ["radar", "accueil.etape1", "accueil.etape1_t", "accueil.etape1_p", "radar"],
    ["quartiers", "accueil.etape2", "accueil.etape2_t", "accueil.etape2_p", "quartiers"],
    ["prevision", "accueil.etape3", "accueil.etape3_t", "accueil.etape3_p", "prevoir"],
  ];

  return (
    <>
      <section className="panel" style={{ position: "relative", height: 600 }} aria-label="Douala">
        <div style={{ position: "absolute", inset: 0 }}>
          <Etat q={quartiers}>{() => <Carte couches={couches} hauteur={600} libelle="Douala : exposition des quartiers" />}</Etat>
        </div>
        <div
          style={{
            position: "absolute",
            left: 24,
            top: 24,
            bottom: 24,
            width: 430,
            zIndex: 3,
            background: "var(--ov)",
            color: "var(--ov-ink)",
            border: "1px solid var(--ov-line)",
            borderRadius: "var(--r)",
            padding: 28,
            display: "flex",
            flexDirection: "column",
            gap: 18,
          }}
        >
          <div className="eyebrow" style={{ color: "var(--ov-accent)" }}>
            {t("accueil.eyebrow")}
          </div>
          <h1 style={{ fontSize: 54, lineHeight: 0.98, fontWeight: 700 }}>
            {t("accueil.titre1")}
            <br />
            <span style={{ color: "var(--ov-accent)" }}>{t("accueil.titre2")}</span>
          </h1>
          <p style={{ color: "var(--ov-ink-2)", fontSize: 15 }}>{t("accueil.intro")}</p>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3,minmax(0,1fr))",
              borderTop: "1px solid var(--ov-line)",
              borderBottom: "1px solid var(--ov-line)",
            }}
          >
            {[
              [
                quartiers.data?.features.filter((f) => f.properties?.methode_contour !== "arrondissement").length,
                "accueil.quartiers_suivis",
              ],
              [(eps.data?.total ?? 0) + (exn.data?.total ?? 0), "accueil.episodes"],
              [72, "accueil.anticipation"],
            ].map(([v, k], i) => (
              <div
                key={String(k)}
                style={{ padding: "12px 0 12px", paddingLeft: i ? 14 : 0, borderLeft: i ? "1px solid var(--ov-line)" : 0 }}
              >
                <b className="mono" style={{ fontSize: 26, fontWeight: 500 }}>
                  {v ?? "–"}
                </b>
                <span className="kpi-label" style={{ display: "block", color: "var(--ov-ink-2)", fontSize: 11 }}>
                  {t(String(k))}
                </span>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: "auto" }}>
            <Link className="btn" to="/quartiers">
              {t("accueil.explorer")}
            </Link>
            <Link className="btn sec" to="/prevision">
              {t("nav.prevision")}
            </Link>
          </div>
        </div>
      </section>

      <section className="panel" aria-label={t("accueil.vigilance")}>
        <div style={{ display: "grid", gridTemplateColumns: "240px repeat(3,minmax(0,1fr))" }}>
          <div style={{ padding: "18px 20px" }}>
            <span className="kpi-label">{t("accueil.vigilance")}</span>
            <p style={{ marginTop: 10 }}>
              <Link to="/prevision">{t("prevision.titre")}</Link>
            </p>
          </div>
          {[24, 48, 72].map((h) => (
            <div key={h} style={{ padding: "18px 20px", borderLeft: "1px solid var(--line)" }}>
              <Vigilance horizon={h} />
            </div>
          ))}
        </div>
      </section>

      <section className="grid g-2" aria-label={t("accueil.deux_zones")}>
        <Link to="/quartiers" className="icard" style={{ minHeight: 160, alignItems: "center" }}>
          <div className="ic" style={{ width: 64, height: 64 }}>
            <Icone nom="quartiers" taille={34} />
          </div>
          <div>
            <b style={{ fontSize: 24 }}>Douala</b>
            <small style={{ fontSize: 14 }}>{t("accueil.douala_cap")}</small>
          </div>
        </Link>
        <Link to="/episodes" className="icard" style={{ minHeight: 160, alignItems: "center" }}>
          <div className="ic" style={{ width: 64, height: 64 }}>
            <Icone nom="radar" taille={34} />
          </div>
          <div>
            <b style={{ fontSize: 24 }}>{t("accueil.exn_titre")}</b>
            <small style={{ fontSize: 14 }}>{t("accueil.exn_cap")}</small>
          </div>
        </Link>
      </section>

      <section className="grid g-3" aria-label="Démarche">
        {etapes.map(([, etape, titre, texte, illu], i) => (
          <div key={etape} className="panel">
            <div className="panel-b" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <span className="eyebrow">
                0{i + 1} · {t(etape)}
              </span>
              {illu === "radar" ? <VignetteConstater id={dernier} /> : illu === "quartiers" ? <VignetteComprendre /> : <VignettePrevoir />}
              <h3 style={{ fontSize: 22 }}>{t(titre)}</h3>
              <p style={{ color: "var(--ink-2)", fontSize: 13.5 }}>{t(texte)}</p>
            </div>
          </div>
        ))}
      </section>
    </>
  );
}
