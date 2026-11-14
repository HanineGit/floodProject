import { mockEpisodes } from '../../services/mockAdmin';

export function TableauEpisodes() {
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-3)' }}>
        <h3 style={{ fontSize: 'var(--font-size-sm)', fontWeight: 600 }}>Épisodes de référence</h3>
        <button style={{ padding: '4px 12px', border: '1px solid var(--border-medium)', borderRadius: '4px', backgroundColor: 'var(--bg-panel)', cursor: 'pointer' }}>Nouvel épisode</button>
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--font-size-sm)' }}>
        <thead style={{ backgroundColor: 'var(--bg-app)', borderBottom: '1px solid var(--border-light)' }}>
          <tr>
            <th style={{ padding: 'var(--space-2)', textAlign: 'left', color: 'var(--text-secondary)' }}>ZONE</th>
            <th style={{ padding: 'var(--space-2)', textAlign: 'left', color: 'var(--text-secondary)' }}>ÉPISODE</th>
            <th style={{ padding: 'var(--space-2)', textAlign: 'left', color: 'var(--text-secondary)' }}>DATE</th>
            <th style={{ padding: 'var(--space-2)', textAlign: 'left', color: 'var(--text-secondary)' }}>RÉFÉRENCES</th>
            <th style={{ padding: 'var(--space-2)', textAlign: 'left', color: 'var(--text-secondary)' }}>OBSERVATION RADAR</th>
            <th style={{ padding: 'var(--space-2)', textAlign: 'left', color: 'var(--text-secondary)' }}>APPRENTISSAGE</th>
            <th style={{ padding: 'var(--space-2)', textAlign: 'left', color: 'var(--text-secondary)' }}>PUBLIÉ</th>
          </tr>
        </thead>
        <tbody>
          {mockEpisodes.map((e) => (
            <tr key={e.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
              <td style={{ padding: 'var(--space-2)' }}>{e.zone}</td>
              <td style={{ padding: 'var(--space-2)', fontWeight: 600 }}>{e.nom}</td>
              <td style={{ padding: 'var(--space-2)' }}>{e.date}</td>
              <td style={{ padding: 'var(--space-2)' }}>{e.nb_references}</td>
              <td style={{ padding: 'var(--space-2)', color: 'var(--text-secondary)' }}>{e.statut_radar}</td>
              <td style={{ padding: 'var(--space-2)' }}>{e.apprentissage}</td>
              <td style={{ padding: 'var(--space-2)' }}>{e.publie ? 'Oui' : 'Non'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
