import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type FormEvent, type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { EnTete, Etat, Panneau } from "../components/Commun";
import { dateHeure } from "../components/format";
import { Icone } from "../components/Icone";
import { api, ApiError, isAuthenticated, setAccessToken, type S } from "../services/api";

function Connexion({ onOk }: { onOk: (u: S["UtilisateurPublic"]) => void }) {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [mdp, setMdp] = useState("");
  const m = useMutation({
    mutationFn: () => api.login(email, mdp),
    onSuccess: (j) => {
      setAccessToken(j.access_token);
      setMdp("");
      onOk(j.utilisateur);
    }, // jeton en mémoire uniquement
  });
  const envoyer = (e: FormEvent) => {
    e.preventDefault();
    m.mutate();
  };
  return (
    <form
      onSubmit={envoyer}
      className="panel"
      style={{ maxWidth: 420, margin: "40px auto", padding: 28, display: "flex", flexDirection: "column", gap: 16 }}
    >
      <h1 style={{ fontSize: 26 }}>{t("admin.connexion")}</h1>
      <p className="muted">{t("admin.reserve")}</p>
      <label className="field">
        {t("admin.email")}
        <input className="input" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label className="field">
        {t("admin.mdp")}
        <input
          className="input"
          type="password"
          autoComplete="current-password"
          required
          value={mdp}
          onChange={(e) => setMdp(e.target.value)}
        />
      </label>
      {m.isError && (
        <div className="notice warn" role="alert">
          <Icone nom="alerte" taille={18} />
          <span>
            {t(
              m.error instanceof ApiError && m.error.status === 403
                ? "admin.erreur_origine"
                : m.error instanceof ApiError && m.error.status === 429
                  ? "admin.erreur_tentatives"
                  : m.error instanceof ApiError && m.error.status === 401
                    ? "admin.erreur_connexion"
                    : m.error instanceof ApiError && m.error.status === 422
                      ? "admin.erreur_email"
                      : "commun.erreur",
              { adresse: window.location.origin },
            )}
          </span>
        </div>
      )}
      <button className="btn" type="submit" disabled={m.isPending}>
        {t("admin.se_connecter")}
      </button>
    </form>
  );
}

function Tableau({ entetes, lignes }: { entetes: string[]; lignes: (ReactNode | null | undefined)[][] }) {
  return (
    <div className="table-wrap">
      <table className="t">
        <thead>
          <tr>
            {entetes.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {lignes.map((l, i) => (
            <tr key={i}>
              {l.map((c, j) => (
                <td key={j}>{c ?? "–"}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AjoutReference() {
  const { t } = useTranslation();
  const [f, setF] = useState({ quartier_texte: "", source: "", url: "", type_impact: "inondation" as S["TypeImpact"] });
  const m = useMutation({
    mutationFn: () =>
      api.addReference({ ...f, evenement_id: null, quartier_id: null, nb_menages: null, nb_deces: null, date_consultation: null }),
  });
  return (
    <form
      className="panel-b"
      style={{ display: "flex", flexDirection: "column", gap: 12 }}
      onSubmit={(e) => {
        e.preventDefault();
        m.mutate();
      }}
    >
      <div className="notice info">
        <Icone nom="info" taille={18} />
        <span>{t("admin.regle")}</span>
      </div>
      <label className="field">
        {t("admin.quartier")}
        <input className="input" required value={f.quartier_texte} onChange={(e) => setF({ ...f, quartier_texte: e.target.value })} />
      </label>
      <label className="field">
        {t("admin.type")}
        <select className="select" value={f.type_impact} onChange={(e) => setF({ ...f, type_impact: e.target.value as S["TypeImpact"] })}>
          <option value="inondation">inondation</option>
          <option value="deces">deces</option>
          <option value="deplacement">deplacement</option>
          <option value="menages_touches">menages_touches</option>
        </select>
      </label>
      <label className="field">
        {t("admin.source")}
        <input className="input" required value={f.source} onChange={(e) => setF({ ...f, source: e.target.value })} />
      </label>
      <label className="field">
        {t("admin.url")}
        <input className="input" type="url" required value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} />
      </label>
      {m.isError && (
        <div className="notice warn" role="alert">
          <Icone nom="alerte" taille={18} />
          <span>{t("commun.erreur")}</span>
        </div>
      )}
      {m.isSuccess && (
        <div className="notice info" role="status">
          <Icone nom="valide" taille={18} />
          <span>{t("admin.a_verifier")}</span>
        </div>
      )}
      <button className="btn" type="submit" disabled={m.isPending}>
        {t("admin.enregistrer")}
      </button>
    </form>
  );
}

function ListeReferences({ moi }: { moi: string }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [statut, setStatut] = useState<S["StatutReference"] | null>("a_verifier");
  const refs = useQuery({ queryKey: ["admin", "references", statut], queryFn: () => api.adminReferences(statut) });
  const verifier = useMutation({
    mutationFn: (id: number) => api.verifyReference(id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["admin", "references"] }),
  });
  return (
    <div className="panel-b" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div className="notice info">
        <Icone nom="info" taille={18} />
        <span>{t("admin.deux_personnes")}</span>
      </div>
      <div className="seg" role="radiogroup" aria-label={t("admin.liste")}>
        {(
          [
            ["a_verifier", "admin.a_verifier_statut"],
            ["verifiee", "admin.verifiee"],
            [null, "admin.tous"],
          ] as const
        ).map(([v, k]) => (
          <button key={k} type="button" role="radio" aria-checked={statut === v} onClick={() => setStatut(v)}>
            {t(k)}
          </button>
        ))}
      </div>
      {verifier.isError && (
        <div className="notice warn" role="alert">
          <Icone nom="alerte" taille={18} />
          <span>{t("commun.erreur")}</span>
        </div>
      )}
      <Etat q={refs} vide={(d) => d.elements.length === 0}>
        {(d) => (
          <Tableau
            entetes={[t("admin.quartier"), t("admin.type"), t("admin.source"), t("admin.saisi_par"), "Statut", t("admin.action")]}
            lignes={d.elements.map((r) => [
              r.quartier_texte,
              r.type_impact,
              <a key="u" href={r.url} target="_blank" rel="noopener noreferrer">
                {r.source}
              </a>,
              r.saisi_par,
              r.statut === "verifiee" ? t("admin.verifiee") : t("admin.a_verifier_statut"),
              r.statut === "a_verifier" && r.saisi_par !== moi ? (
                <button key="b" type="button" className="btn sec" disabled={verifier.isPending} onClick={() => verifier.mutate(r.id)}>
                  {t("admin.verifier")}
                </button>
              ) : null,
            ])}
          />
        )}
      </Etat>
    </div>
  );
}

function ListeEpisodes() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const episodes = useQuery({ queryKey: ["admin", "episodes"], queryFn: api.adminEpisodes });
  const changer = useMutation({
    mutationFn: ({ id, statut }: { id: number; statut: S["StatutEpisode"] }) => api.updateEpisode(id, { statut }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin", "episodes"] });
      void qc.invalidateQueries({ queryKey: ["evenements"] });
    },
  });
  const bouton = (id: number, statut: S["StatutEpisode"], cle: string, sec = true) => (
    <button
      key={cle}
      type="button"
      className={sec ? "btn sec" : "btn"}
      disabled={changer.isPending}
      onClick={() => changer.mutate({ id, statut })}
    >
      {t(cle)}
    </button>
  );
  return (
    <Etat q={episodes}>
      {(d) => (
        <Tableau
          entetes={["Zone", "Nom", "Statut", "Début", t("admin.action")]}
          lignes={d.elements.map((e) => [
            e.zone,
            e.nom,
            t(`admin.${e.statut}`),
            dateHeure(e.date_debut),
            <div key="a" style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {e.statut !== "valide" && bouton(e.id, "valide", "admin.publier", false)}
              {e.statut === "valide" && bouton(e.id, "brouillon", "admin.repasser")}
              {e.statut !== "archive" && bouton(e.id, "archive", "admin.archiver")}
            </div>,
          ])}
        />
      )}
    </Etat>
  );
}

export default function Administration() {
  const { t } = useTranslation();
  const [utilisateur, setUtilisateur] = useState<S["UtilisateurPublic"] | null>(null);
  const [onglet, setOnglet] = useState<"references" | "episodes" | "executions" | "audit">("references");
  const connecte = utilisateur !== null && isAuthenticated();
  const runs = useQuery({ queryKey: ["admin", "runs"], queryFn: api.adminRuns, enabled: connecte && onglet === "executions" });
  const audit = useQuery({ queryKey: ["admin", "audit"], queryFn: api.adminAudit, enabled: connecte && onglet === "audit" });

  if (!connecte) return <Connexion onOk={setUtilisateur} />;
  const deconnexion = () => {
    void api.logout().catch(() => undefined);
    setAccessToken(null);
    setUtilisateur(null);
  };

  return (
    <>
      <EnTete eyebrow={t("nav.equipe")} titre={t("admin.titre")}>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <span className="muted">
            {utilisateur.email} · {utilisateur.role}
          </span>
          <button type="button" className="btn sec" onClick={deconnexion}>
            {t("admin.deconnexion")}
          </button>
        </div>
      </EnTete>
      <div className="tabs" role="tablist">
        {(["references", "episodes", "executions", "audit"] as const).map((o) => (
          <button key={o} type="button" role="tab" aria-selected={onglet === o} onClick={() => setOnglet(o)}>
            {t(`admin.${o}`)}
          </button>
        ))}
      </div>
      {onglet === "references" && (
        <>
          <Panneau titre={t("admin.liste")}>
            <ListeReferences moi={utilisateur.email} />
          </Panneau>
          <Panneau titre={t("admin.ajouter")}>
            <AjoutReference />
          </Panneau>
        </>
      )}
      {onglet === "episodes" && (
        <Panneau titre={t("admin.episodes")}>
          <ListeEpisodes />
        </Panneau>
      )}
      {onglet === "executions" && (
        <Panneau titre={t("admin.executions")}>
          <Etat q={runs}>
            {(d) => (
              <Tableau
                entetes={["Étape", "Statut", "Début", "Fin", "Version"]}
                lignes={d.elements.map((r) => [r.etape, r.statut, dateHeure(r.debut), dateHeure(r.fin), r.version_code?.slice(0, 8)])}
              />
            )}
          </Etat>
        </Panneau>
      )}
      {onglet === "audit" && (
        <Panneau titre={t("admin.audit")}>
          <Etat q={audit}>
            {(d) => (
              <Tableau
                entetes={["Horodatage", "Personne", "Action", "Objet"]}
                lignes={d.elements.map((a) => [dateHeure(a.horodatage), a.utilisateur, a.action, a.ressource])}
              />
            )}
          </Etat>
        </Panneau>
      )}
    </>
  );
}
