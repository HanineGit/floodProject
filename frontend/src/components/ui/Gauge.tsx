interface GaugeProps {
  value: number;
  max?: number;
  size?: number;
  label?: string;
  niveaux?: { seuil: number; couleur: string }[];
}

const niveauxParDefaut = [
  { seuil: 30, couleur: 'var(--risk-low-text)' },
  { seuil: 60, couleur: 'var(--risk-moderate-text)' },
  { seuil: 100, couleur: 'var(--risk-high-text)' },
];

export function Gauge({
  value,
  max = 100,
  size = 100,
  label,
  niveaux = niveauxParDefaut,
}: GaugeProps) {
  const rayon = size / 2 - 8;
  const circonference = 2 * Math.PI * rayon;
  const pct = Math.min(Math.max(value / max, 0), 1);
  const offset = circonference * (1 - pct);

  const couleur =
    niveaux.find((n) => value <= n.seuil)?.couleur ?? 'var(--accent-blue)';

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 'var(--space-2)',
      }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={rayon}
          fill="none"
          stroke="var(--border-light)"
          strokeWidth={8}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={rayon}
          fill="none"
          stroke={couleur}
          strokeWidth={8}
          strokeLinecap="round"
          strokeDasharray={circonference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset 0.5s' }}
        />
        <text
          x="50%"
          y="50%"
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={size / 4}
          fontWeight={700}
          fill="var(--text-primary)"
        >
          {Math.round(value)}
        </text>
      </svg>
      {label && (
        <span
          style={{
            fontSize: 'var(--font-size-xs)',
            color: 'var(--text-secondary)',
            textAlign: 'center',
          }}
        >
          {label}
        </span>
      )}
    </div>
  );
}
