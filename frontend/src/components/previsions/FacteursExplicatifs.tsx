interface Props {
  facteurs: { nom: string; contribution: number }[];
}

export function FacteursExplicatifs({ facteurs }: Props) {
  const maxContribution = Math.max(...facteurs.map((f) => f.contribution));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
      {facteurs.map((f, i) => (
        <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)' }}>
            <span>{f.nom}</span>
            <span style={{ fontWeight: 600 }}>{(f.contribution * 100).toFixed(0)} %</span>
          </div>
          <div style={{ width: '100%', height: 8, backgroundColor: 'var(--border-light)', borderRadius: 4, overflow: 'hidden' }}>
            <div
              style={{
                width: `${(f.contribution / maxContribution) * 100}%`,
                height: '100%',
                backgroundColor: 'var(--accent-blue)',
                borderRadius: 4,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
