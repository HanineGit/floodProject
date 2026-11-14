export function Header() {
  return (
    <header
      style={{
        height: 'var(--header-height)',
        backgroundColor: 'var(--bg-panel)',
        borderBottom: '1px solid var(--border-light)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 var(--space-6)',
        flexShrink: 0,
      }}
    >
      <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
        floodProject
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
        <select
          style={{
            padding: 'var(--space-1) var(--space-3)',
            border: '1px solid var(--border-medium)',
            borderRadius: 'var(--radius-md)',
            fontSize: 'var(--font-size-sm)',
          }}
        >
          <option>Douala</option>
          <option>Extrême-Nord</option>
        </select>
        <div style={{ display: 'flex', gap: '4px' }}>
          <button
            style={{
              padding: '4px 12px',
              backgroundColor: 'var(--accent-blue)',
              color: 'white',
              borderRadius: 'var(--radius-sm)',
              fontSize: 'var(--font-size-xs)',
              fontWeight: 600,
            }}
          >
            FR
          </button>
          <button
            style={{
              padding: '4px 12px',
              backgroundColor: 'transparent',
              border: '1px solid var(--border-medium)',
              borderRadius: 'var(--radius-sm)',
              fontSize: 'var(--font-size-xs)',
              fontWeight: 600,
            }}
          >
            EN
          </button>
        </div>
      </div>
    </header>
  );
}
