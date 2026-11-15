/** Structure commune : barre latérale bleu nuit, barre supérieure (fil d'Ariane, zone, langue), pied de page. */
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { setLanguage } from "../i18n";
import { useSante } from "../hooks/useApi";
import { ErreurEcran } from "./ErreurEcran";
import { Icone, type NomIcone } from "./Icone";

type Lien = { to: string; cle: string; icone: NomIcone };
const NAV: { groupe: string; liens: Lien[] }[] = [
  { groupe: "nav.vue", liens: [{ to: "/", cle: "nav.accueil", icone: "accueil" }] },
  {
    groupe: "nav.douala",
    liens: [
      { to: "/quartiers", cle: "nav.quartiers", icone: "quartiers" },
      { to: "/prevision", cle: "nav.prevision", icone: "prevision" },
      { to: "/douala-2050", cle: "nav.projection", icone: "projection" },
    ],
  },
  { groupe: "nav.exn", liens: [{ to: "/episodes", cle: "nav.episodes", icone: "radar" }] },
  { groupe: "nav.reference", liens: [{ to: "/methodologie", cle: "nav.methode", icone: "methode" }] },
  { groupe: "nav.equipe", liens: [{ to: "/administration", cle: "nav.admin", icone: "admin" }] },
];

function Marque() {
  return (
    <svg className="brand-mark" viewBox="0 0 26 26" aria-hidden="true">
      <rect className="m1" x="0.5" y="0.5" width="25" height="25" rx="3" fill="none" />
      <path className="m2" d="M5 10c2.7-2.2 5.3-2.2 8 0s5.3 2.2 8 0" fill="none" strokeWidth="1.6" strokeLinecap="round" />
      <path className="m1" d="M5 15c2.7-2.2 5.3-2.2 8 0s5.3 2.2 8 0" fill="none" strokeWidth="1.6" strokeLinecap="round" />
      <path className="m1" d="M5 20c2.7-2.2 5.3-2.2 8 0s5.3 2.2 8 0" fill="none" strokeWidth="1.6" strokeLinecap="round" opacity="0.55" />
    </svg>
  );
}

const TITRES: Record<string, [string, string]> = {
  "/": ["app.nom", "nav.accueil"],
  "/quartiers": ["nav.douala", "nav.quartiers"],
  "/prevision": ["nav.douala", "nav.prevision"],
  "/douala-2050": ["nav.douala", "nav.projection"],
  "/episodes": ["nav.exn", "nav.episodes"],
  "/methodologie": ["nav.reference", "nav.methode"],
  "/administration": ["nav.equipe", "nav.admin"],
};

/** État du service (idée reprise du frontend de Marissa) : couleur doublée d'un texte, jamais la couleur seule. */
function EtatService() {
  const { t } = useTranslation();
  const q = useSante();
  if (q.isLoading) return null;
  const ok = q.data?.statut === "ok" && q.data?.base_de_donnees === "ok";
  return (
    <span className={`service ${ok ? "ok" : "ko"}`} role="status">
      <i aria-hidden="true" />
      {t(ok ? "app.service_ok" : "app.service_ko")}
    </span>
  );
}

export function Structure() {
  const { t, i18n } = useTranslation();
  const [ouvert, setOuvert] = useState(false);
  const { pathname } = useLocation();
  const naviguer = useNavigate();
  const [parent, page] = TITRES[pathname] ?? ["app.nom", "nav.accueil"];
  const zone = pathname === "/episodes" ? "EXN" : "DLA";

  return (
    <div className="app">
      <aside className={`side${ouvert ? " open" : ""}`} id="side">
        <NavLink className="brand" to="/" onClick={() => setOuvert(false)}>
          <Marque />
          <span>
            <span className="brand-name">{t("app.nom")}</span>
            <span className="brand-sub">{t("app.sous_titre")}</span>
          </span>
        </NavLink>
        <nav className="nav" aria-label="Navigation principale">
          {NAV.map((g) => (
            <div key={g.groupe} style={{ display: "contents" }}>
              <div className="nav-group">{t(g.groupe)}</div>
              {g.liens.map((l) => (
                <NavLink key={l.to} to={l.to} end={l.to === "/"} onClick={() => setOuvert(false)}>
                  <Icone nom={l.icone} taille={18} />
                  <span>{t(l.cle)}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
      </aside>
      <div className="main">
        <header className="topbar">
          <button
            className="menu-btn"
            type="button"
            aria-label={t("nav.menu")}
            aria-controls="side"
            aria-expanded={ouvert}
            onClick={() => setOuvert(!ouvert)}
          >
            <Icone nom="menu" taille={18} />
          </button>
          <nav className="crumbs" aria-label="Fil d'Ariane">
            <span>{t(parent)}</span>
            <span aria-hidden="true">/</span>
            <strong>{t(page)}</strong>
          </nav>
          <div className="top-right">
            <EtatService />
            <label className="sr" htmlFor="zone">
              Zone
            </label>
            <select
              id="zone"
              className="select"
              value={zone}
              onChange={(e) =>
                naviguer(e.target.value === "EXN" ? "/episodes" : "/quartiers", { state: { changementZone: true, depuis: pathname } })
              }
            >
              <option value="DLA">Douala</option>
              <option value="EXN">Extrême-Nord</option>
            </select>
            <div className="seg" role="group" aria-label={t("nav.langue")}>
              {(["fr", "en"] as const).map((l) => (
                <button key={l} type="button" aria-pressed={i18n.language === l} onClick={() => setLanguage(l)}>
                  {l.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        </header>
        <main className="content" id="contenu">
          <ErreurEcran cle={pathname}>
            <Outlet />
          </ErreurEcran>
        </main>
        <footer className="footer">{t("app.pied_sources")}</footer>
      </div>
    </div>
  );
}
