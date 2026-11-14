interface Props {
  code: string;
  titre: string;
  fournisseur: string;
  licence: string;
}

export function CarteSource({ code, titre, fournisseur, licence }: Props) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-2)',
        padding: 'var(--space-3)',
        border: '1px solid var(--border-light)',
        borderRadius: 'var(--radius-md)',
        backgroundColor: 'var(--bg-panel)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '10px', fontWeight: 700, color: 'var(--accent-blue)', backgroundColor: 'var(--accent-light)', padding: '2px 6px', borderRadius: '4px' }}>
          {code}
        </span>
      </div>
      <div style={{ fontWeight: 600, fontSize: 'var(--font-size-sm)' }}>{titre}</div>
      <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{fournisseur}</div>
      <div style={{ fontSize: '10px', color: 'var(--text-tertiary)', marginTop: 'auto' }}>{licence}</div>
    </div>
  );
}
