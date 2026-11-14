import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchQuartiers } from '../services/api';
import type { QuartierFeature } from '../types/quartier';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { CarteQuartiers } from '../components/cartographie/CarteQuartiers';

function formaterScore(score: number | null): string {
  return score === null || score === undefined ? '—' : score.toFixed(1);
}

function niveauScore(score: number | null): 'faible' | 'modere' | 'eleve' {
  if (score === null || score === undefined) return 'faible';
  if (score >= 80) return 'eleve';
  if (score >= 50) return 'modere';
  return 'faible';
}

export function Quartiers() {
  const [quartierSelectionne, setQuartierSelectionne] = useState<QuartierFeature | null>(null);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['quartiers'],
    queryFn: fetchQuartiers,
  });

  if (isLoading) {
    return <div style={{ padding: 'var(--space-6)' }}>Chargement des quartiers...</div>;
  }

  if (isError || !data) {
    return (
      <div style={{ padding: 'var(--space-6)', color: 'var(--danger)' }}>
        <h2>Erreur de connexion au backend</h2>
        <p>{error instanceof Error ? error.message : 'Erreur inconnue'}</p>
      </div>
    );
  }

  const quartiers = data.features;

  const quartiersTries = [...quartiers].sort((a, b) => {
    const sa = a.properties.score_vulnerabilite ?? -1;
    const sb = b.properties.score_vulnerabilite ?? -1;
    return sb - sa;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      <header>
        <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
          DOUALA · EXPOSITION AUX INONDATIONS
        </div>
        <h1 style={{ fontSize: 'var(--font-size-3xl)', fontWeight: 700 }}>Quartiers</h1>
        <p style={{ color: 'var(--text-secondary)', marginTop: 'var(--space-2)', maxWidth: '800px' }}>
          Le score (0 à 100) est la probabilité qu'un quartier soit touché lors d'un épisode de fortes pluies.
        </p>
        <div style={{ marginTop: 'var(--space-3)', fontSize: 'var(--font-size-xs)', color: 'var(--success)' }}>
          ✓ Connecté au backend · {quartiers.length} quartiers chargés
        </div>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 'var(--space-4)', alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          
          <Card title="Carte des scores" subtitle="Cliquer sur un quartier pour afficher sa fiche" padding={false}>
            <CarteQuartiers
              quartiers={quartiers}
              quartierSelectionne={quartierSelectionne}
              onSelectQuartier={setQuartierSelectionne}
            />
            <div style={{ padding: 'var(--space-3)', borderTop: '1px solid var(--border-light)', display: 'flex', gap: 'var(--space-4)', fontSize: 'var(--font-size-xs)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                <span style={{ width: 12, height: 12, backgroundColor: '#0b57d0', borderRadius: 2 }}></span> Faible
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                <span style={{ width: 12, height: 12, backgroundColor: '#b06000', borderRadius: 2 }}></span> Modéré
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                <span style={{ width: 12, height: 12, backgroundColor: '#c5221f', borderRadius: 2 }}></span> Élevé
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                <span style={{ width: 12, height: 12, backgroundColor: '#c8d0d8', borderRadius: 2 }}></span> Non évalué
              </div>
            </div>
          </Card>

          <Card title="Classement des quartiers" actions={<span style={{fontSize: '12px'}}>{quartiers.length} quartiers</span>} padding={false}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--font-size-sm)' }}>
              <thead style={{ backgroundColor: 'var(--bg-app)', borderBottom: '1px solid var(--border-light)' }}>
                <tr>
                  <th style={{ padding: 'var(--space-2)', textAlign: 'left', color: 'var(--text-secondary)' }}>RANG</th>
                  <th style={{ padding: 'var(--space-2)', textAlign: 'left', color: 'var(--text-secondary)' }}>QUARTIER</th>
                  <th style={{ padding: 'var(--space-2)', textAlign: 'left', color: 'var(--text-secondary)' }}>ARRONDISSEMENT</th>
                  <th style={{ padding: 'var(--space-2)', textAlign: 'left', color: 'var(--text-secondary)' }}>POPULATION</th>
                  <th style={{ padding: 'var(--space-2)', textAlign: 'left', color: 'var(--text-secondary)' }}>SCORE</th>
                </tr>
              </thead>
              <tbody>
                {quartiersTries.map((q, index) => (
                  <tr
                    key={q.properties.id}
                    onClick={() => setQuartierSelectionne(q)}
                    style={{
                      borderBottom: '1px solid var(--border-light)',
                      cursor: 'pointer',
                      backgroundColor: quartierSelectionne?.properties.id === q.properties.id ? 'var(--accent-light)' : 'transparent'
                    }}
                  >
                    <td style={{ padding: 'var(--space-2)' }}>{index + 1}</td>
                    <td style={{ padding: 'var(--space-2)', fontWeight: 600 }}>{q.properties.nom}</td>
                    <td style={{ padding: 'var(--space-2)', color: 'var(--text-secondary)' }}>{q.properties.arrondissement}</td>
                    <td style={{ padding: 'var(--space-2)', color: 'var(--text-secondary)' }}>{q.properties.population.toLocaleString('fr-FR')}</td>
                    <td style={{ padding: 'var(--space-2)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                      <div style={{ flex: 1, height: '6px', backgroundColor: 'var(--border-light)', borderRadius: '3px', overflow: 'hidden', minWidth: '60px' }}>
                        <div style={{ width: `${q.properties.score_vulnerabilite ?? 0}%`, height: '100%', backgroundColor: 'var(--accent-blue)' }}></div>
                      </div>
                      <span style={{ fontWeight: 600, width: '40px', textAlign: 'right' }}>{formaterScore(q.properties.score_vulnerabilite)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>

        <div>
          {quartierSelectionne ? (
            <Card title={quartierSelectionne.properties.nom} subtitle={quartierSelectionne.properties.arrondissement} padding={true}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                  <div style={{ fontSize: 'var(--font-size-3xl)', fontWeight: 700, color: 'var(--accent-blue)' }}>
                    {formaterScore(quartierSelectionne.properties.score_vulnerabilite)}
                  </div>
                  <div>
                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Score d'exposition</div>
                    <Badge niveau={niveauScore(quartierSelectionne.properties.score_vulnerabilite)} />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)' }}>
                  <div style={{ backgroundColor: 'var(--bg-app)', padding: 'var(--space-3)', borderRadius: 'var(--radius-md)' }}>
                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)' }}>Population</div>
                    <div style={{ fontSize: 'var(--font-size-lg)', fontWeight: 600 }}>{quartierSelectionne.properties.population.toLocaleString('fr-FR')}</div>
                  </div>
                  <div style={{ backgroundColor: 'var(--bg-app)', padding: 'var(--space-3)', borderRadius: 'var(--radius-md)' }}>
                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)' }}>Zone</div>
                    <div style={{ fontSize: 'var(--font-size-lg)', fontWeight: 600 }}>{quartierSelectionne.properties.zone}</div>
                  </div>
                  <div style={{ backgroundColor: 'var(--bg-app)', padding: 'var(--space-3)', borderRadius: 'var(--radius-md)' }}>
                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)' }}>ID</div>
                    <div style={{ fontSize: 'var(--font-size-lg)', fontWeight: 600 }}>{quartierSelectionne.properties.id}</div>
                  </div>
                  <div style={{ backgroundColor: 'var(--bg-app)', padding: 'var(--space-3)', borderRadius: 'var(--radius-md)' }}>
                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)' }}>Méthode contour</div>
                    <div style={{ fontSize: 'var(--font-size-sm)', fontWeight: 600 }}>{quartierSelectionne.properties.methode_contour}</div>
                  </div>
                </div>

                <button
                  onClick={() => setQuartierSelectionne(null)}
                  style={{ padding: 'var(--space-2)', backgroundColor: 'var(--bg-app)', border: '1px solid var(--border-medium)', borderRadius: 'var(--radius-md)', cursor: 'pointer' }}
                >
                  Fermer
                </button>
              </div>
            </Card>
          ) : (
            <Card title="Fiche du quartier" padding={true}>
              <div style={{ textAlign: 'center', padding: 'var(--space-8) 0', color: 'var(--text-tertiary)' }}>
                <p>Cliquez sur un quartier dans la carte ou le tableau pour afficher sa fiche détaillée.</p>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
