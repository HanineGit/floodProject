import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";
import { Icone } from "./Icone";

/**
 * Après un changement de zone, explique pourquoi l'écran change.
 * Idée reprise du frontend de Marissa (ModuleIndisponible) : la chaîne de traitement est la même pour les deux
 * zones, seules les données disponibles diffèrent.
 */
export function ZoneChangee({ vers }: { vers: "DLA" | "EXN" }) {
  const { t } = useTranslation();
  const { state } = useLocation() as { state: { changementZone?: boolean; depuis?: string } | null };
  if (!state?.changementZone || !state.depuis) return null;
  return (
    <div className="notice info" role="status">
      <Icone nom="info" taille={18} />
      <span>
        {t(vers === "EXN" ? "zone.vers_exn" : "zone.vers_dla")} <Link to={state.depuis}>{t("zone.revenir")}</Link>
      </span>
    </div>
  );
}
