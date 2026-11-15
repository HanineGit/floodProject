/** Composants illustratifs SVG du système de design : anneau, jauge, profil en radar, pictogrammes. */
import { fr } from "./format";
import { Icone, type NomIcone } from "./Icone";

export function Anneau({
  valeur,
  taille = 90,
  epaisseur = 9,
  couleur = "var(--accent)",
  texte,
  libelle,
}: {
  valeur: number;
  taille?: number;
  epaisseur?: number;
  couleur?: string;
  texte?: string;
  libelle: string;
}) {
  const r = (taille - epaisseur) / 2,
    c = 2 * Math.PI * r,
    v = Math.max(0, Math.min(1, valeur));
  return (
    <svg
      width={taille}
      height={taille}
      style={{ flex: "none" }}
      viewBox={`0 0 ${taille} ${taille}`}
      role="img"
      aria-label={`${libelle} ${fr(v * 100, 0)} %`}
    >
      <circle cx={taille / 2} cy={taille / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={epaisseur} />
      <circle
        cx={taille / 2}
        cy={taille / 2}
        r={r}
        fill="none"
        stroke={couleur}
        strokeWidth={epaisseur}
        strokeLinecap="round"
        strokeDasharray={`${c * v} ${c}`}
        transform={`rotate(-90 ${taille / 2} ${taille / 2})`}
      />
      <text
        x="50%"
        y="50%"
        textAnchor="middle"
        dominantBaseline="central"
        style={{ fontFamily: "var(--mono)", fontSize: taille * 0.22, fill: "var(--ink)" }}
      >
        {texte ?? `${fr(v * 100, 0)}%`}
      </text>
    </svg>
  );
}

/** Jauge demi-cercle à trois zones (faible, modéré, élevé) et aiguille. */
export function Jauge({
  valeur,
  seuils,
  largeur = 250,
  texte,
}: {
  valeur: number;
  seuils: [number, number];
  largeur?: number;
  texte?: string;
}) {
  const W = largeur,
    cx = W / 2,
    cy = W * 0.52,
    R = W * 0.4,
    th = W * 0.075;
  const pt = (v: number, rr: number): [number, number] => {
    const a = Math.PI * (1 - v);
    return [cx + rr * Math.cos(a), cy - rr * Math.sin(a)];
  };
  const arc = (a: number, b: number, col: string) => {
    const [x1, y1] = pt(a, R),
      [x2, y2] = pt(b, R);
    return <path d={`M${x1} ${y1} A${R} ${R} 0 0 1 ${x2} ${y2}`} fill="none" stroke={col} strokeWidth={th} />;
  };
  const [nx, ny] = pt(Math.min(1, Math.max(0, valeur)), R - th * 0.9);
  return (
    <svg width="100%" viewBox={`0 0 ${W} ${W * 0.74}`} role="img" aria-label={texte ?? fr(valeur, 2)}>
      {arc(0, seuils[0] - 0.006, "var(--risk-low)")}
      {arc(seuils[0] + 0.006, seuils[1] - 0.006, "var(--risk-mid)")}
      {arc(seuils[1] + 0.006, 1, "var(--risk-high)")}
      <line x1={cx} y1={cy} x2={nx} y2={ny} stroke="var(--ink)" strokeWidth={3} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={7} fill="var(--ink)" />
      <text x={cx} y={cy + 28} textAnchor="middle" style={{ fontFamily: "var(--mono)", fontSize: 20, fill: "var(--ink)" }}>
        {texte ?? fr(valeur, 2)}
      </text>
    </svg>
  );
}

/** Profil en radar : valeurs de 0 à 1 sur n axes, médiane de la ville en pointillé. */
export function ProfilRadar({
  axes,
  taille = 300,
  libelle,
}: {
  axes: { label: string; v: number; med: number }[];
  taille?: number;
  libelle: string;
}) {
  const c = taille / 2,
    R = taille * 0.33,
    n = Math.max(axes.length, 3);
  const P = (i: number, v: number) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    return [c + R * v * Math.cos(a), c + R * v * Math.sin(a)] as const;
  };
  const poly = (k: "v" | "med") => axes.map((a, i) => P(i, a[k]).join(",")).join(" ");
  return (
    <svg width="100%" viewBox={`0 0 ${taille} ${taille}`} role="img" aria-label={libelle}>
      {[0.25, 0.5, 0.75, 1].map((t) => (
        <polygon key={t} points={axes.map((_, i) => P(i, t).join(",")).join(" ")} fill="none" stroke="var(--line)" />
      ))}
      {axes.map((a, i) => {
        const [x, y] = P(i, 1),
          [lx, ly] = P(i, 1.25);
        return (
          <g key={a.label}>
            <line x1={c} y1={c} x2={x} y2={y} stroke="var(--line)" />
            <text
              x={lx}
              y={ly}
              textAnchor="middle"
              dominantBaseline="central"
              style={{ fontFamily: "var(--display)", fontSize: 11.5, fill: "var(--ink-2)" }}
            >
              {a.label}
            </text>
          </g>
        );
      })}
      <polygon points={poly("med")} fill="none" stroke="var(--ink-3)" strokeWidth={1.5} strokeDasharray="4 3" />
      <polygon points={poly("v")} fill="var(--accent)" fillOpacity={0.22} stroke="var(--accent)" strokeWidth={2} />
    </svg>
  );
}

export function Pictos({
  nom,
  n,
  total,
  couleur = "var(--accent)",
  libelle,
}: {
  nom: NomIcone;
  n: number;
  total: number;
  couleur?: string;
  libelle: string;
}) {
  return (
    <span className="pictos" role="img" aria-label={libelle}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} style={{ color: i < n ? couleur : "var(--line-2)" }}>
          <Icone nom={nom} taille={20} />
        </span>
      ))}
    </span>
  );
}

/** Carte à pictogramme : icône, valeur en chasse fixe, libellé court. */
export function CarteIcone({ icone, valeur, libelle, ton }: { icone: NomIcone; valeur: string; libelle: string; ton?: "warm" | "hot" }) {
  return (
    <div className="icard" style={{ padding: "10px 12px", gap: 10 }}>
      <div className={`ic ${ton ?? ""}`} style={{ width: 36, height: 36 }}>
        <Icone nom={icone} />
      </div>
      <div>
        <div className="v" style={{ fontSize: 17 }}>
          {valeur}
        </div>
        <small>{libelle}</small>
      </div>
    </div>
  );
}
