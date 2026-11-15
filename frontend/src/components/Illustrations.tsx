/** Schéma explicatif de la page Comment ça marche : couleurs pilotées par le thème. */
import { useTranslation } from "react-i18next";

const txt = { fontFamily: "var(--display)", fill: "var(--ink-3)", fontSize: 10.5, letterSpacing: 1 } as const;

/** Hydrogrammes : hauteur d'eau dans le temps et passages du satellite (pourquoi deux zones d'étude). */
export function Hydrogramme({ type }: { type: "eclair" | "lente" }) {
  const { t } = useTranslation();
  const eclair = type === "eclair";
  const courbe = eclair
    ? "M20 138 H205 C214 138 216 40 224 40 C232 40 236 138 246 138 H445"
    : "M20 138 H90 C130 138 140 52 180 50 H330 C370 52 380 138 420 138 H445";
  const aire = eclair
    ? "M205 138 C214 138 216 40 224 40 C232 40 236 138 246 138 Z"
    : "M90 138 C130 138 140 52 180 50 H330 C370 52 380 138 420 138 Z";
  return (
    <svg
      className="illu"
      viewBox="0 0 460 190"
      role="img"
      aria-label={eclair ? t("methode.douala") + " : " + t("methode.douala_v") : t("methode.logone") + " : " + t("methode.logone_v")}
    >
      <rect className="sky" x="0" y="0" width="460" height="160" rx="4" />
      <line x1="20" y1="140" x2="445" y2="140" className="line" strokeWidth="1.5" />
      <path d={courbe} fill="none" className="water" strokeWidth="3" />
      <path d={aire} style={{ fill: "var(--water)", opacity: 0.25 }} />
      {[70, 170, 290, 400].map((x) => (
        <line key={x} x1={x} y1={18} x2={x} y2={140} className="acc" strokeWidth="2" strokeDasharray="3 4" />
      ))}
      {[70, 170, 290, 400].map((x) => (
        <circle key={`c${x}`} cx={x} cy={140} r={5} style={{ fill: "var(--accent)" }} />
      ))}
      {!eclair &&
        [
          [170, 56],
          [290, 50],
        ].map(([x, y]) => <circle key={`v${x}`} cx={x} cy={y} r={7} style={{ fill: "var(--ok)" }} />)}
      <text x="20" y="178" style={{ ...txt, fontSize: 12, fill: "var(--ink)" }}>
        {(eclair ? t("methode.douala") : t("methode.logone")).toUpperCase()}
      </text>
      <text x="445" y="178" textAnchor="end" style={{ ...txt, fontSize: 12, fill: eclair ? "var(--risk-high)" : "var(--ok)" }}>
        {(eclair ? t("methode.douala_v") : t("methode.logone_v")).toUpperCase()}
      </text>
    </svg>
  );
}
