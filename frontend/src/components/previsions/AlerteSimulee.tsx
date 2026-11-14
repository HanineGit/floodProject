import type { PrevisionQuartier } from '../../types/prevision';

interface Props {
  quartier: PrevisionQuartier;
}

export function AlerteSimulee({ quartier }: Props) {
  if (quartier.niveau !== 'eleve') {
    return (
      <div style={{ padding: 'var(--space-4)', backgroundColor: 'var(--bg-app)', borderRadius: 'var(--radius-md)', fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
        Aucun message. Le niveau est {quartier.niveau} pour cette échéance.
      </div>
    );
  }

  return (
    <div style={{ padding: 'var(--space-4)', backgroundColor: '#fce8e6', border: '1px solid #f5c6c2', borderRadius: 'var(--radius-md)', fontSize: 'var(--font-size-sm)', color: '#7a1f1c' }}>
      <div style={{ fontWeight: 700, marginBottom: 'var(--space-2)' }}>Message simulé (aucun envoi réel)</div>
      <div>
        <strong>floodProject · {quartier.quartier_nom}</strong> : risque <strong>ÉLEVÉ</strong> d'inondation.
        Évitez les bas-fonds et les passages sur les cours d'eau. Prévision expérimentale, suivez les consignes officielles.
      </div>
    </div>
  );
}
