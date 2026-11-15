import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Carte, type CoucheCarte, type ImageCarte } from "../components/Carte";
import { ComparateurAvantApres } from "../components/ComparateurAvantApres";
import { ZoneChangee } from "../components/ZoneChangee";
import { EnTete, Etat, Panneau, Vide } from "../components/Commun";
import { date, fr } from "../components/format";
import { Anneau, CarteIcone } from "../components/Graphiques";
import { Icone } from "../components/Icone";
import { useEmprise, useEvenement, useEvenements, useImages, useValidation } from "../hooks/useApi";
import { num, type S } from "../services/api";

function emprise4(e: unknown): [number, number, number, number] | null {
  return Array.isArray(e) && e.length === 4 && e.every((x) => typeof x === "number") ? (e as [number, number, number, number]) : null;
}

function Comparateur({ id, images, couches }: { id: number; images: S["ImageEpisode"][]; couches: CoucheCarte[] }) {
  const { t } = useTranslation();
  const avant = images.find((i) => i.moment === "avant"),
    apres = images.find((i) => i.moment === "apres");
  const ea = emprise4(avant?.emprise),
    ep = emprise4(apres?.emprise);
  if (!avant || !apres || !ea || !ep) {
    return (
      <>
        <Vide texte={t("episodes.aucune_image")} />
        <Carte couches={couches} hauteur={520} libelle={t("episodes.emprise")} />
      </>
    );
  }
  const a: ImageCarte & { date: string | null } = { id: `avant-${id}`, url: avant.url, emprise: ea, date: avant.date_acquisition ?? null };
  const b: ImageCarte & { date: string | null } = { id: `apres-${id}`, url: apres.url, emprise: ep, date: apres.date_acquisition ?? null };
  return <ComparateurAvantApres avant={a} apres={b} couches={couches} />;
}

const pct = (v: number | null | undefined) => (v === null || v === undefined ? null : v <= 1 ? v * 100 : v);

function Validation({ id }: { id: number }) {
  const { t } = useTranslation();
  const v = useValidation(id);
  return (
    <Etat q={v}>
      {(d) => {
        const c = d.carte_officielle,
          x = d.comparaison_capteurs;
        const precision = pct(c?.precision),
          rappel = pct(c?.rappel);
        return (
          <div className="panel-b" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {c && precision !== null && rappel !== null ? (
              <>
                <div className="kpi-label">{t("episodes.carte_officielle")}</div>
                <div className="rings">
                  <figure>
                    <Anneau valeur={precision / 100} taille={92} texte={`${fr(precision, 0)} %`} libelle={t("episodes.precision")} />
                    <figcaption>{t("episodes.precision")}</figcaption>
                  </figure>
                  <figure>
                    <Anneau
                      valeur={rappel / 100}
                      taille={92}
                      couleur="var(--seq-4)"
                      texte={`${fr(rappel, 0)} %`}
                      libelle={t("episodes.rappel")}
                    />
                    <figcaption>{t("episodes.rappel")}</figcaption>
                  </figure>
                </div>
                <p className="muted" style={{ margin: 0, fontSize: 13.5 }}>
                  {t("episodes.precision_aide", { v: fr(precision, 0) })} {t("episodes.rappel_aide", { v: fr(rappel, 0) })}
                </p>
                <span className="muted mono" style={{ fontSize: 12 }}>
                  {c.reference} · {t("episodes.f1")} {fr(c.f1 ?? 0, 2)}
                </span>
              </>
            ) : null}
            {x ? (
              <>
                <div className="kpi-label">{t("episodes.capteurs")}</div>
                <div className="grid g-2" style={{ gap: 8 }}>
                  <CarteIcone
                    icone="radar"
                    valeur={`${fr(pct(x.eau_nisar_confirmee_pct) ?? 0, 0)} %`}
                    libelle={t("episodes.nisar_confirmee")}
                  />
                  <CarteIcone
                    icone="satellite"
                    valeur={`${fr(pct(x.eau_dswx_retrouvee_pct) ?? 0, 0)} %`}
                    libelle={t("episodes.dswx_retrouvee")}
                  />
                </div>
                <p className="muted" style={{ margin: 0, fontSize: 13.5 }}>
                  {t("episodes.capteurs_aide", { j: fr(Math.abs(x.ecart_jours ?? 0), 0) })}
                </p>
              </>
            ) : null}
            {d.nb_references > 0 ? (
              <>
                <div className="kpi-label">{t("episodes.presse")}</div>
                <div className="grid g-3" style={{ gap: 8 }}>
                  <CarteIcone icone="document" valeur={String(d.nb_references)} libelle={t("episodes.references")} />
                  <CarteIcone icone="valide" valeur={String(d.nb_concordantes)} libelle={t("episodes.concordantes")} />
                  <CarteIcone icone="alerte" valeur={String(d.nb_non_verifiees)} libelle={t("episodes.non_verifiees")} ton="warm" />
                </div>
              </>
            ) : null}
          </div>
        );
      }}
    </Etat>
  );
}

export default function Episodes() {
  const { t } = useTranslation();
  const liste = useEvenements("EXN");
  const [sel, setSel] = useState<number | null>(null);
  const id = sel ?? liste.data?.elements[0]?.id ?? null;
  const fiche = useEvenement(id);
  const images = useImages(id);
  const emprise = useEmprise(id);

  const couches = useMemo<CoucheCarte[]>(
    () =>
      emprise.data
        ? [
            {
              id: `emprise-${id}`,
              nom: t("episodes.emprise"),
              data: emprise.data,
              remplissage: "#3FA9F5",
              opacite: 0.6,
              contour: "#3FA9F5",
              epaisseur: 0.6,
              infobulle: (p) => `${String(p.type ?? p.methode ?? "")} · ${fr(num(p.surface_ha as string), 1)} ha`,
            },
          ]
        : [],
    [emprise.data, id, t],
  );

  return (
    <>
      <ZoneChangee vers="EXN" />
      <EnTete eyebrow={t("episodes.eyebrow")} titre={fiche.data?.nom ?? t("nav.episodes")} intro={t("episodes.intro")}>
        <Etat q={liste} vide={(d) => d.elements.length === 0} texteVide={t("episodes.aucun_publie")}>
          {(d) => (
            <div className="seg" role="tablist" aria-label="Épisode">
              {d.elements.map((e) => (
                <button key={e.id} type="button" role="tab" aria-selected={e.id === id} onClick={() => setSel(e.id)}>
                  {date(e.date_debut)}
                </button>
              ))}
            </div>
          )}
        </Etat>
      </EnTete>
      {id !== null && (
        <section className="grid g-main">
          <Panneau
            titre={t("episodes.comparateur")}
            pied={<span>© Copernicus Sentinel-1, NASA JPL OPERA, NISAR (NASA, ISRO) · © Copernicus EMS · © OpenStreetMap</span>}
          >
            <div className="panel-b">
              <Etat q={images}>{(imgs) => <Comparateur id={id} images={imgs} couches={couches} />}</Etat>
            </div>
          </Panneau>
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <Panneau titre={t("episodes.validation")}>
              <Validation id={id} />
            </Panneau>
            <Panneau titre={t("episodes.observations")}>
              <Etat q={fiche}>
                {(f) => (
                  <div className="panel-b" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    <CarteIcone
                      icone="maree"
                      valeur={`${fr((num(f.surface_inondee_ha) ?? 0) / 100, 1)} km²`}
                      libelle={t("episodes.surface")}
                    />
                    {f.surfaces_ha ? (
                      <div className="grid g-2" style={{ gap: 8 }}>
                        <CarteIcone
                          icone="maree"
                          valeur={`${fr(f.surfaces_ha.eau_libre_ha ?? 0, 0)} ha`}
                          libelle={t("episodes.eau_libre")}
                        />
                        <CarteIcone
                          icone="vegetation"
                          valeur={`${fr(f.surfaces_ha.vegetation_inondee_ha ?? 0, 0)} ha`}
                          libelle={t("episodes.vegetation")}
                        />
                      </div>
                    ) : null}
                    {f.nb_quartiers_touches === 0 ? (
                      <div className="notice info">
                        <Icone nom="info" taille={18} />
                        <span>{t("episodes.pas_quartiers")}</span>
                      </div>
                    ) : null}
                    {(f.observations ?? []).map((o) => (
                      <div key={`${o.methode}-${o.date_observation}`} className="legend">
                        <span className="tag info">{o.methode}</span>
                        <span className="mono">{date(o.date_observation)}</span>
                        <span>{fr(num(o.surface_ha), 0)} ha</span>
                      </div>
                    ))}
                    <div className="kpi-label" style={{ marginTop: 6 }}>
                      {t("episodes.acquisitions")}
                    </div>
                    {(f.acquisitions ?? []).map((a) => (
                      <div key={`${a.capteur}-${a.date_acquisition}`} className="legend">
                        <span className="tag neutral">{a.capteur}</span>
                        <span>{a.produit}</span>
                        <span className="mono">{date(a.date_acquisition)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </Etat>
            </Panneau>
          </div>
        </section>
      )}
    </>
  );
}
