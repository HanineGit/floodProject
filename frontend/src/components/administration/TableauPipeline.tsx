import { mockPipeline } from '../../services/mockAdmin';
import { Badge } from '../ui/Badge';

export function TableauPipeline() {
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-3)' }}>
        <h3 style={{ fontSize: 'var(--font-size-sm)', fontWeight: 600 }}>Exécutions du pipeline</h3>
        <button style={{ padding: '4px 12px', backgroundColor: 'var(--accent-blue)', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Lancer la prévision</button>
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--font-size-sm)' }}>
        <thead style={{ backgroundColor: 'var(--bg-app)', borderBottom: '1px solid var(--border-light)' }}>
          <tr>
            <th style={{ padding: 'var(--space-2)', textAlign: 'left', color: 'var(--text-secondary)' }}>ÉTAPE</th>
            <th style={{ padding: 'var(--space-2)', textAlign: 'left', color: 'var(--text-secondary)' }}>COMMANDE</th>
            <th style={{ padding: 'var(--space-2)', textAlign: 'left', color: 'var(--text-secondary)' }}>ZONE</th>
            <th style={{ padding: 'var(--space-2)', textAlign: 'left', color: 'var(--text-secondary)' }}>SORTIES</th>
            <th style={{ padding: 'var(--space-2)', textAlign: 'left', color: 'var(--text-secondary)' }}>STATUT</th>
          </tr>
        </thead>
        <tbody>
          {mockPipeline.map((p) => (
            <tr key={p.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
              <td style={{ padding: 'var(--space-2)', fontWeight: 600 }}>{p.etape}</td>
              <td style={{ padding: 'var(--space-2)', fontFamily: 'monospace', fontSize: '12px' }}>{p.commande}</td>
              <td style={{ padding: 'var(--space-2)' }}>{p.zone}</td>
              <td style={{ padding: 'var(--space-2)', color: 'var(--text-secondary)' }}>{p.sorties}</td>
              <td style={{ padding: 'var(--space-2)' }}>
                <Badge niveau={p.statut === 'Terminée' ? 'success' : 'warning'}>{p.statut}</Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
