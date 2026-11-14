export type AxeRadar = { label: string; valeur: number } // valeur entre 0 et 1

/** Radar SVG à N axes (N ≥ 3). Construit à partir des composantes de l'indice de vulnérabilité. */
export default function RadarChart({ axes }: { axes: AxeRadar[] }) {
  const n = axes.length
  if (n < 3) return null
  const R = 80
  const point = (i: number, ratio: number): [number, number] => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / n
    return [Math.cos(a) * R * ratio, Math.sin(a) * R * ratio]
  }
  const poly = (ratio: (i: number) => number) =>
    axes.map((_, i) => point(i, ratio(i)).map((v) => v.toFixed(1)).join(',')).join(' ')

  return (
    <svg
      viewBox="-125 -105 250 215"
      className="h-48 w-56 overflow-visible"
      role="img"
      aria-label={`Composantes de l’indice : ${axes
        .map((a) => `${a.label} ${Math.round(a.valeur * 100)} sur 100`)
        .join(', ')}`}
    >
      {[1, 0.66, 0.33].map((r) => (
        <polygon
          key={r}
          points={poly(() => r)}
          fill="none"
          stroke="#CBD5E1"
          strokeWidth="0.8"
          strokeDasharray={r === 0.33 ? undefined : '2,2'}
        />
      ))}
      {axes.map((_, i) => {
        const [x, y] = point(i, 1)
        return <line key={i} x1="0" y1="0" x2={x} y2={y} stroke="#CBD5E1" strokeWidth="0.8" />
      })}
      <polygon
        points={poly((i) => Math.min(1, Math.max(0, axes[i].valeur)))}
        fill="#0F58B6"
        fillOpacity="0.18"
        stroke="#0F58B6"
        strokeWidth="2"
      />
      {axes.map((a, i) => {
        const [x, y] = point(i, Math.min(1, Math.max(0, a.valeur)))
        const [lx, ly] = point(i, 1.2)
        const ancre = Math.abs(lx) < 6 ? 'middle' : lx > 0 ? 'start' : 'end'
        return (
          <g key={a.label}>
            <circle cx={x} cy={y} r="2.5" fill="#0F58B6" />
            <text
              x={lx}
              y={ly + 3}
              textAnchor={ancre}
              fontSize="8"
              fontWeight="600"
              fill="#334155"
            >
              {a.label}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
