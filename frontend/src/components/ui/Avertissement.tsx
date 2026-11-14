export function Avertissement() {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--space-2)',
        padding: 'var(--space-3) var(--space-4)',
        backgroundColor: '#fef7e0',
        border: '1px solid #f7d67a',
        borderRadius: 'var(--radius-md)',
        fontSize: 'var(--font-size-sm)',
        color: '#7a5200',
      }}
    >
      <span style={{ fontWeight: 700 }}>⚠</span>
      <span>
        Prévision expérimentale. Elle ne remplace pas les alertes et les
        consignes des autorités.
      </span>
    </div>
  );
}
