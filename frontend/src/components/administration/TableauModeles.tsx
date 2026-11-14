import { mockModeles } from '../../services/mockAdmin';
import { Badge } from '../ui/Badge';

export function TableauModeles() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 'var(--space-4)' }}>
        {mockModeles.filter(m => m.statut === 'Actif').map((m, i) => (
          <div key={i} style={{ padding: 'var(--space-4)', backgroundColor: 'var(--bg-app)', borderRadius: 'var(--radius-md)' }}>
            <div style={{ fontWeight: 600 }}>{m.nom}</div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: 'var(--space-1)' }}>Version {m.version}</div>
            <div style={{ marginTop: 'var(--space-2)', fontSize: 'var(--font-size-sm)' }}>
              <div>{m.metrique}</div>
              <div style={{ color: 'var(--text-secondary)' }}>{m.valeur}</div>
            </div>
            <Badge niveau="success" label="Actif" />
          </div>
        ))}
      </div>

      <h3 style={{ fontSize: 'var(--font-size-sm)', fontWeight: 600, marginTop: 'var(--space-4)' }}>Historique des versions</h3>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--font-size-sm)' }}>
        <thead style={{ backgroundColor: 'var(--bg-app)', borderBottom: '1px solid var(--border-light)' }}>
          <tr>
            <th style={{ padding: 'var(--space-2)', textAlign: 'left', color: 'var(--text-secondary)' }}>USAGE</th>
            <th style={{ padding: 'var(--space-2)', textAlign: 'left', color: 'var(--text-secondary)' }}>VERSION</th>
            <th style={{ padding: 'var(--space-2)', textAlign: 'left', color: 'var(--text-secondary)' }}>MÉTRIQUE</th>
            <th style={{ padding: 'var(--space-2)', textAlign: 'left', color: 'var(--text-secondary)' }}>STATUT</th>
          </tr>
        </thead>
        <tbody>
          {mockModeles.map((m, i) => (
            <tr key={i} style={{ borderBottom: '1px solid var(--border-light)' }}>
              <td style={{ padding: 'var(--space-2)', fontWeight: 600 }}>{m.nom}</td>
              <td style={{ padding: 'var(--space-2)' }}>{m.version}</td>
              <td style={{ padding: 'var(--space-2)' }}>{m.metrique}</td>
              <td style={{ padding: 'var(--space-2)' }}>
                <Badge niveau={m.statut === 'Actif' ? 'success' : 'faible'}>{m.statut}</Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
