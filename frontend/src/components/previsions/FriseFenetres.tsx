interface Props {
  fenetres: { debut: string; fin: string; pluie_mm: number; maree_m: number; niveau: 'faible' | 'modere' | 'eleve' }[];
}

function formatHeure(iso: string): string {
  const d = new Date(iso);
  return `${d.getHours().toString().padStart(2, '0')}h${d.getMinutes().toString().padStart(2, '0')}`;
}

function couleurNiveau(niveau: string): string {
  if (niveau === 'eleve') return 'var(--risk-high-bg)';
  if (niveau === 'modere') return 'var(--risk-moderate-bg)';
  return 'var(--risk-low-bg)';
}

export function FriseFenetres({ fenetres }: Props) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
      {fenetres.map((f, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', padding: 'var(--space-2)', backgroundColor: couleurNiveau(f.niveau), borderRadius: 'var(--radius-md)', fontSize: 'var(--font-size-sm)' }}>
          <div style={{ fontWeight: 600, minWidth: 100 }}>
            {formatHeure(f.debut)} → {formatHeure(f.fin)}
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-4)', color: 'var(--text-secondary)', fontSize: 'var(--font-size-xs)' }}>
            <span>🌧️ {f.pluie_mm.toFixed(1)} mm</span>
            <span>🌊 {f.maree_m.toFixed(2)} m</span>
          </div>
          <div style={{ marginLeft: 'auto' }}>
            <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 700, textTransform: 'uppercase' }}>{f.niveau}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
