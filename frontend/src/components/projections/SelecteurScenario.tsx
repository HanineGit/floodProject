interface Props {
  annee: number;
  onAnneeChange: (annee: number) => void;
  ssp: string;
  onSspChange: (ssp: string) => void;
}

export function SelecteurScenario({ annee, onAnneeChange, ssp, onSspChange }: Props) {
  const annees = [2030, 2050, 2100];
  const ssps = ['SSP2-4.5', 'SSP5-8.5'];

  return (
    <div style={{ display: 'flex', gap: 'var(--space-6)', alignItems: 'center', flexWrap: 'wrap' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
        <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Année</span>
        <div style={{ display: 'flex', gap: '2px', backgroundColor: 'var(--bg-app)', padding: '2px', borderRadius: 'var(--radius-md)' }}>
          {annees.map((a) => (
            <button
              key={a}
              onClick={() => onAnneeChange(a)}
              style={{
                padding: '4px 12px',
                fontSize: 'var(--font-size-sm)',
                fontWeight: a === annee ? 700 : 500,
                backgroundColor: a === annee ? 'var(--accent-blue)' : 'transparent',
                color: a === annee ? 'white' : 'var(--text-secondary)',
                border: 'none',
                borderRadius: 'var(--radius-sm)',
                cursor: 'pointer',
              }}
            >
              {a}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
        <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Scénario</span>
        <div style={{ display: 'flex', gap: '2px', backgroundColor: 'var(--bg-app)', padding: '2px', borderRadius: 'var(--radius-md)' }}>
          {ssps.map((s) => (
            <button
              key={s}
              onClick={() => onSspChange(s)}
              style={{
                padding: '4px 12px',
                fontSize: 'var(--font-size-sm)',
                fontWeight: s === ssp ? 700 : 500,
                backgroundColor: s === ssp ? 'var(--accent-blue)' : 'transparent',
                color: s === ssp ? 'white' : 'var(--text-secondary)',
                border: 'none',
                borderRadius: 'var(--radius-sm)',
                cursor: 'pointer',
              }}
            >
              {s}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
