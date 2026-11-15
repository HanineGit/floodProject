/** Éléments communs : niveaux de risque (couleur + motif + libellé), états, avertissement, panneaux. */
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { Niveau } from "../services/api";
import { Icone } from "./Icone";

export const NIVEAUX: Niveau[] = ["faible", "modere", "eleve"];
export const RANG: Record<Niveau, number> = { faible: 0, modere: 1, eleve: 2 };

export function asNiveau(v: string | null | undefined): Niveau {
  return v === "eleve" || v === "modere" ? v : "faible";
}

/** Niveau de risque : jamais la couleur seule (exigence NF-06). */
export function NiveauTag({ niveau }: { niveau: Niveau }) {
  const { t } = useTranslation();
  return (
    <span className={`lvl ${niveau}`}>
      <i className={`sw-${niveau}`} aria-hidden="true" />
      {t(`commun.${niveau}`)}
    </span>
  );
}

export function Chargement() {
  const { t } = useTranslation();
  return (
    <div className="etat" aria-busy="true" role="status">
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
        <div className="skel" style={{ width: "40%" }} />
        <div className="skel" style={{ width: "85%" }} />
        <span className="sr">{t("commun.chargement")}</span>
      </div>
    </div>
  );
}

export function Erreur({ onRetry }: { onRetry?: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="etat erreur" role="alert">
      <Icone nom="alerte" />
      <span>{t("commun.erreur")}</span>
      {onRetry && (
        <button type="button" className="btn-lien" onClick={onRetry}>
          {t("commun.reessayer")}
        </button>
      )}
    </div>
  );
}

export function Vide({ texte }: { texte?: string }) {
  const { t } = useTranslation();
  return <div className="etat">{texte ?? t("commun.vide")}</div>;
}

/** Affiche le contenu ou l'état correspondant (chargement, erreur, vide) : prévu pour chaque composant (section 11.2). */
export function Etat<T>({
  q,
  vide,
  texteVide,
  children,
}: {
  q: { isLoading: boolean; isError: boolean; data: T | undefined; refetch: () => unknown };
  vide?: (d: T) => boolean;
  texteVide?: string;
  children: (d: T) => ReactNode;
}) {
  if (q.isLoading) return <Chargement />;
  if (q.isError || q.data === undefined) return <Erreur onRetry={() => void q.refetch()} />;
  if (vide?.(q.data)) return <Vide texte={texteVide} />;
  return <>{children(q.data)}</>;
}

/** Avertissement F-19, visible sur les écrans Prévision et Douala 2050. */
export function Avertissement({ texte }: { texte: string }) {
  return (
    <div className="notice warn" role="note">
      <Icone nom="alerte" taille={18} />
      <span>{texte}</span>
    </div>
  );
}

export function Panneau({
  titre,
  meta,
  children,
  pied,
  className,
}: {
  titre: ReactNode;
  meta?: ReactNode;
  children: ReactNode;
  pied?: ReactNode;
  className?: string;
}) {
  return (
    <section className={`panel ${className ?? ""}`}>
      <div className="panel-h">
        <h2>{titre}</h2>
        {meta && <span className="meta">{meta}</span>}
      </div>
      {children}
      {pied && <div className="panel-f">{pied}</div>}
    </section>
  );
}

export function EnTete({ eyebrow, titre, intro, children }: { eyebrow: string; titre: ReactNode; intro?: string; children?: ReactNode }) {
  return (
    <div className="page-head">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{titre}</h1>
        {intro && <p>{intro}</p>}
      </div>
      {children}
    </div>
  );
}

/** Lien externe sûr (section 12.8). */
export function LienExterne({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}
