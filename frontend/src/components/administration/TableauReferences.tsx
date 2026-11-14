import { mockReferences } from '../../services/mockAdmin';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

export function TableauReferences() {
  return (
    <div style={{ display: 'flex', gap: 'var(--space-4)' }}>
      <div style={{ flex: 2 }}>
        <div style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-3)' }}>
          <select style={{ padding: '4px 8px', border: '1px solid var(--border-medium)', borderRadius: '4px' }}><option>Tous</option></select>
          <select style={{ padding: '4px 8px', border: '1px solid var(--border-medium)', borderRadius: '4px' }}><option>Tous</option></select>
          <input type="text" placeholder="Quartier, source..." style={{ flex: 1, padding: '4px 8px', border: '1px solid var(--border-medium)', borderRadius: '4px' }} />
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--font-size-sm)' }}>
          <thead style={{ backgroundColor: 'var(--bg-app)', borderBottom: '1px solid var(--border-light)' }}>
            <tr>
              <th style={{ padding: 'var(--space-2)', textAlign: 'left', color: 'var(--text-secondary)' }}>ÉPISODE</th>
              <th style={{ padding: 'var(--space-2)', textAlign: 'left', color: 'var(--text-secondary)' }}>QUARTIER</th>
              <th style={{ padding: 'var(--space-2)', textAlign: 'left', color: 'var(--text-secondary)' }}>IMPACT</th>
              <th style={{ padding: 'var(--space-2)', textAlign: 'left', color: 'var(--text-secondary)' }}>SOURCE</th>
              <th style={{ padding: 'var(--space-2)', textAlign: 'left', color: 'var(--text-secondary)' }}>STATUT</th>
            </tr>
          </thead>
          <tbody>
            {mockReferences.map((r) => (
              <tr key={r.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                <td style={{ padding: 'var(--space-2)' }}>{r.episode}</td>
                <td style={{ padding: 'var(--space-2)', fontWeight: 600 }}>{r.quartier}</td>
                <td style={{ padding: 'var(--space-2)' }}>{r.impact}</td>
                <td style={{ padding: 'var(--space-2)', color: 'var(--text-secondary)' }}>{r.source}</td>
                <td style={{ padding: 'var(--space-2)' }}><Badge niveau="warning">{r.statut}</Badge></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div style={{ flex: 1, padding: 'var(--space-4)', backgroundColor: 'var(--bg-app)', borderRadius: 'var(--radius-md)', height: 'fit-content' }}>
        <h3 style={{ fontSize: 'var(--font-size-sm)', fontWeight: 600, marginBottom: 'var(--space-3)' }}>Ajouter une référence</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
          <input type="date" style={{ padding: '6px', border: '1px solid var(--border-medium)', borderRadius: '4px' }} />
          <input type="text" placeholder="Nom du quartier" style={{ padding: '6px', border: '1px solid var(--border-medium)', borderRadius: '4px' }} />
          <select style={{ padding: '6px', border: '1px solid var(--border-medium)', borderRadius: '4px' }}><option>Inondation</option><option>Décès</option></select>
          <input type="text" placeholder="Source" style={{ padding: '6px', border: '1px solid var(--border-medium)', borderRadius: '4px' }} />
          <Button variant="primary" style={{ marginTop: 'var(--space-2)' }}>Enregistrer</Button>
        </div>
      </div>
    </div>
  );
}
