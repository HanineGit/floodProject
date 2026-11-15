import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Carte, type CoucheCarte } from "../components/Carte";
import { ZoneChangee } from "../components/ZoneChangee";
import { asNiveau, EnTete, Etat, NiveauTag, Panneau, Vide } from "../components/Commun";
import { joindre, rampeScore } from "../components/donnees";
import { date, fr } from "../components/format";
import { Anneau, CarteIcone, ProfilRadar } from "../components/Graphiques";
import { Icone } from "../components/Icone";
import { useArrondissements, useQuartier, useQuartiers, useVulnerabilite } from "../hooks/useApi";
import { num, type S } from "../services/api";

export function FicheQuartier({ id, vul }: { id: number; vul: S["Vulnerabilite"] | undefined }) {
  const { t } = useTranslation();
  const q = useQuartier(id);
  // Composantes : rang de chaque valeur parmi les quartiers (0 à 1), médiane de la ville à 0,5.
  const rangs = useMemo(() => {
    const all = vul?.quartiers ?? [];
    return (cle: string, v: number) => {
      const vals = all.map((x) => Number((x.composantes as Record<string, unknown>)[cle])).filter((x) => Number.isFinite(x));
      return vals.length > 1 ? vals.filter((x) => x < v).length / (vals.length - 1) : 0.5;
    };
  }, [vul]);
  return (
    <Etat q={q}>
      {(f) => {
        const score = num(f.indice_vulnerabilite?.score);
        const comp = Object.entries((f.indice_vulnerabilite?.composantes ?? {}) as Record<string, unknown>).filter(([, v]) =>
          Number.isFinite(Number(v)),
        );
        return (
          <div className="panel-b" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              {score === null ? (
                <Vide texte={t("commun.non_evalue")} />
              ) : (
                <Anneau valeur={score / 100} taille={104} epaisseur={10} texte={fr(score, 0)} libelle={t("quartiers.score")} />
              )}
              <div>
                <div className="muted" style={{ fontSize: 13 }}>
                  {f.arrondissement.nom}
                </div>
                <h3 style={{ fontSize: 26, lineHeight: 1.1 }}>{f.nom}</h3>
                <div className="kpi-label">{t("quartiers.score")}</div>
              </div>
            </div>
            {comp.length >= 3 && (
              <>
                <div className="kpi-label">{t("quartiers.composantes")}</div>
                <ProfilRadar
                  axes={comp.map(([k, v]) => ({
                    // Vers l'extérieur = plus exposé : la hauteur au-dessus du drainage est inversée (bas = exposé).
                    label:
                      k === "hand_moyen_m"
                        ? t("variables.proximite_drainage")
                        : t(`variables.${k}`, { defaultValue: k.replace(/_/g, " ") }),
                    v: Math.max(0.04, k === "hand_moyen_m" ? 1 - rangs(k, Number(v)) : rangs(k, Number(v))),
                    med: 0.5,
                  }))}
                  libelle={`${t("quartiers.composantes")} : ${f.nom}`}
                />
              </>
            )}
            <div className="grid g-2" style={{ gap: 10 }}>
              <CarteIcone icone="population" valeur={fr(f.population, 0)} libelle={t("quartiers.population")} />
              <CarteIcone
                icone="hauteur"
                valeur={`${fr(num(f.hand_moyen_m), 1)} m`}
                libelle={t("quartiers.hand")}
                ton={(num(f.hand_moyen_m) ?? 99) <= 2 ? "hot" : undefined}
              />
              <CarteIcone icone="maison" valeur={`${fr((num(f.taux_bati) ?? 0) * 100, 0)} %`} libelle={t("quartiers.bati")} />
              {f.prevision && (
                <div className="icard" style={{ padding: "10px 12px", flexDirection: "column", gap: 6 }}>
                  <small>
                    {t("quartiers.prevision")} +{f.prevision.horizon_h} h
                  </small>
                  <NiveauTag niveau={asNiveau(f.prevision.niveau)} />
                </div>
              )}
            </div>
            <div className="icard" style={{ padding: "10px 12px", gap: 12 }}>
              <div className="ic" style={{ width: 38, height: 38 }}>
                <Icone nom="document" />
              </div>
              <div>
                <b style={{ fontSize: 15 }}>
                  {f.nb_citations_verifiees > 0
                    ? t("quartiers.citations", { count: f.nb_citations_verifiees })
                    : t("quartiers.aucune_citation")}
                </b>
                <small style={{ display: "block" }}>{t("quartiers.citations_aide")}</small>
              </div>
            </div>
            {f.nb_episodes_inondes > 0 && (
              <p className="muted" style={{ fontSize: 13, margin: 0 }}>
                {f.nb_episodes_inondes} {t("quartiers.episodes")}
                {f.dernier_episode ? ` · ${f.dernier_episode.nom} · ${date(f.dernier_episode.date)}` : ""}
              </p>
            )}
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <Link className="btn" to="/prevision">
                {t("quartiers.prevision")}
              </Link>
              <Link className="btn sec" to="/douala-2050">
                {t("nav.projection")}
              </Link>
            </div>
          </div>
        );
      }}
    </Etat>
  );
}

/** Nom comparable : sans accents ni casse (« bonaberi » trouve « Bonabéri »). */
const cle = (n: string) => n.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

export function Recherche({ noms, choisir }: { noms: { id: number; nom: string }[]; choisir: (id: number) => void }) {
  const { t } = useTranslation();
  const [texte, setTexte] = useState("");
  const [introuvable, setIntrouvable] = useState(false);
  const chercher = (v: string, valider: boolean) => {
    setTexte(v);
    const k = cle(v);
    if (!k) return setIntrouvable(false);
    const exact = noms.find((n) => cle(n.nom) === k);
    const partiel = valider ? noms.find((n) => cle(n.nom).includes(k)) : undefined;
    const trouve = exact ?? partiel;
    if (trouve) choisir(trouve.id);
    setIntrouvable(valider && !trouve);
  };
  return (
    <form
      role="search"
      className="field"
      style={{ minWidth: 260 }}
      onSubmit={(e) => {
        e.preventDefault();
        chercher(texte, true);
      }}
    >
      <label htmlFor="recherche-quartier">{t("quartiers.rechercher")}</label>
      <input
        id="recherche-quartier"
        className="input"
        list="liste-quartiers"
        placeholder="Bonamoussadi"
        autoComplete="off"
        value={texte}
        onChange={(e) => chercher(e.target.value, false)}
      />
      <datalist id="liste-quartiers">
        {noms.map((n) => (
          <option key={n.id} value={n.nom} />
        ))}
      </datalist>
      {introuvable && (
        <span role="status" className="muted" style={{ fontSize: 12.5 }}>
          {t("quartiers.introuvable")}
        </span>
      )}
    </form>
  );
}

export default function Quartiers() {
  const { t } = useTranslation();
  const quartiers = useQuartiers("DLA");
  const arr = useArrondissements("DLA");
  const vul = useVulnerabilite("DLA");
  const [sel, setSel] = useState<number | null>(null);
  const classement = useMemo(() => [...(vul.data?.quartiers ?? [])].sort((a, b) => Number(b.score) - Number(a.score)), [vul.data]);
  const choisi = sel ?? classement[0]?.quartier_id ?? null;

  const couches = useMemo<CoucheCarte[]>(() => {
    if (!quartiers.data) return [];
    const scores = new Map((vul.data?.quartiers ?? []).map((v) => [v.quartier_id, { score: num(v.score) }]));
    const c: CoucheCarte[] = [
      {
        id: "quartiers",
        nom: t("quartiers.carte"),
        data: joindre(quartiers.data, scores),
        remplissage: rampeScore(),
        opacite: 0.8,
        contour: "#FFFFFF",
        infobulle: (p) =>
          `${String(p.nom)} · ${p.score === null || p.score === undefined ? t("commun.non_evalue") : fr(Number(p.score), 1)}`,
        onClic: (p) => setSel(Number(p.id)),
      },
    ];
    if (arr.data)
      c.push({ id: "arrondissements", nom: t("commun.arrondissements"), data: arr.data, trait: true, contour: "#0F1E2E", epaisseur: 1.6 });
    return c;
  }, [quartiers.data, arr.data, vul.data, t]);

  return (
    <>
      <ZoneChangee vers="DLA" />
      <EnTete eyebrow={t("quartiers.eyebrow")} titre={t("quartiers.titre")} intro={t("quartiers.intro")}>
        <Recherche
          noms={(quartiers.data?.features ?? []).map((f) => ({ id: Number(f.properties?.id), nom: String(f.properties?.nom ?? "") }))}
          choisir={setSel}
        />
        {vul.data?.modele?.auc ? (
          <div className="panel" style={{ display: "flex", gap: 14, alignItems: "center", padding: "12px 16px", maxWidth: 420 }}>
            <Anneau
              valeur={vul.data.modele.auc}
              taille={76}
              epaisseur={7}
              texte={fr(vul.data.modele.auc * 100, 0)}
              libelle={t("quartiers.fiabilite")}
            />
            <div>
              <div className="kpi-label">{t("quartiers.fiabilite")}</div>
              <p className="muted" style={{ margin: 0, fontSize: 13 }}>
                {t("quartiers.fiabilite_aide", { pct: fr(vul.data.modele.auc * 100, 0) })}
              </p>
            </div>
          </div>
        ) : null}
      </EnTete>
      <section className="grid g-main">
        <Panneau
          titre={t("quartiers.carte")}
          meta={vul.data ? `${vul.data.version} · ${date(vul.data.date_calcul)}` : undefined}
          className="fill"
          pied={
            <>
              <span className="ramp">
                0
                <span className="ramp-bar">
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
                100
              </span>
              <span style={{ marginLeft: "auto" }}>© OpenStreetMap · WorldPop · HAND GLO-30</span>
            </>
          }
        >
          <Etat q={quartiers}>{() => <Carte couches={couches} hauteur={620} libelle={t("quartiers.carte")} />}</Etat>
        </Panneau>
        <Panneau titre={t("quartiers.fiche")}>
          {choisi === null ? <Vide texte={t("quartiers.choisir")} /> : <FicheQuartier id={choisi} vul={vul.data} />}
        </Panneau>
      </section>
      <Panneau titre={t("quartiers.classement")} meta={`${classement.length}`}>
        <Etat q={vul} vide={(d) => d.quartiers.length === 0}>
          {() => (
            <div className="table-wrap">
              <table className="t">
                <thead>
                  <tr>
                    <th scope="col" className="num">
                      #
                    </th>
                    <th scope="col">{t("admin.quartier")}</th>
                    <th scope="col" style={{ width: "50%" }}>
                      {t("quartiers.score")}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {classement.slice(0, 20).map((q, i) => (
                    <tr
                      key={q.quartier_id}
                      className={`click${q.quartier_id === choisi ? " sel" : ""}`}
                      onClick={() => setSel(q.quartier_id)}
                    >
                      <td className="num">{i + 1}</td>
                      <th scope="row">
                        <button type="button" className="btn-lien" onClick={() => setSel(q.quartier_id)}>
                          {q.quartier}
                        </button>
                      </th>
                      <td>
                        <div className="barcell">
                          <div className="bar">
                            <span style={{ width: `${Number(q.score)}%` }} />
                          </div>
                          <span className="mono">{fr(num(q.score), 1)}</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Etat>
      </Panneau>
    </>
  );
}
