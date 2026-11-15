import i18n from "../i18n";

const locale = () => (i18n.language === "en" ? "en-GB" : "fr-FR");

/** Nombre formaté selon la langue (virgule décimale et espace des milliers en français). */
export function fr(v: number | null | undefined, decimales = 0): string {
  if (v === null || v === undefined || Number.isNaN(v)) return "–";
  return v.toLocaleString(locale(), { minimumFractionDigits: decimales, maximumFractionDigits: decimales });
}

/** Date et heure affichées dans le fuseau Africa/Douala (exigence NF-14) ; stockées en UTC. */
export function dateHeure(iso: string | null | undefined): string {
  if (!iso) return "–";
  return new Date(iso).toLocaleString(locale(), {
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Douala",
  });
}

export function date(iso: string | null | undefined): string {
  if (!iso) return "–";
  return new Date(iso).toLocaleDateString(locale(), { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Africa/Douala" });
}
