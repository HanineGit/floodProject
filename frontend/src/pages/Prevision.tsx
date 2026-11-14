import { useState } from 'react';
import { mockPrevisions } from '../services/mockPrevisions';
import { Card } from '../components/ui/Card';
import { Tabs } from '../components/ui/Tabs';
import { Badge } from '../components/ui/Badge';
import { Avertissement } from '../components/ui/Avertissement';
import { GraphiquePluieMaree } from '../components/previsions/GraphiquePluieMaree';
import { FacteursExplicatifs } from '../components/previsions/FacteursExplicatifs';
import { AlerteSimulee } from '../components/previsions/AlerteSimulee';
import { FriseFenetres } from '../components/previsions/FriseFenetres';

export function Prevision() {
  const [onglet, setOnglet] = useState('24h');
  const horizon = onglet === '24h' ? 24 : onglet === '48h' ? 48 : 72;
  const prevision = mockPrevisions.horizons.find((h) => h.horizon === horizon) ?? mockPrevisions.horizons[0];
  
  // Trouver le quartier le plus à risque pour afficher ses facteurs
  const quartierLePlusRisque = [...prevision.quartiers].sort((a, b) => b.probabilite - a.probabilite)[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      <header>
        <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
          DOUALA · RISQUE D'INONDATION
        </div>
        <h1 style={{ fontSize: 'var(--font-size-3xl)', fontWeight: 700 }}>Prévision à 72 heures</h1>
      </header>

      <Avertissement />

      <Card padding={false}>
        <div style={{ padding: 'var(--space-2) var(--space-4)' }}>
          <Tabs
            tabs={[
              { id: '24h', label: '+24 h' },
              { id: '48h', label: '+48 h' },
              { id: '72h', label: '+72 h' },
            ]}
            activeId={onglet}
            onChange={setOnglet}
          />
        </div>
      </Card>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 'var(--space-4)' }}>
        <Card title="Niveau pour la ville" padding={true}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-3)' }}>
            <div style={{ fontSize: '48px', fontWeight: 700 }}>
              {prevision.niveau_global === 'eleve' ? '0,86' : prevision.niveau_global === 'modere' ? '0,65' : '0,05'}
            </div>
            <Badge niveau={prevision.niveau_global} />
            <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)' }}>
              Échéance : +{prevision.horizon}h
            </div>
          </div>
        </Card>

        <Card title="92 quartiers" padding={true}>
          <div style={{ display: 'flex', gap: 'var(--space-4)' }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)' }}>Élevé</div>
              <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700, color: 'var(--risk-high-text)' }}>{prevision.nb_quartiers_eleves}</div>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)' }}>Modéré</div>
              <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700, color: 'var(--risk-moderate-text)' }}>{prevision.nb_quartiers_moderes}</div>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)' }}>Faible</div>
              <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700, color: 'var(--risk-low-text)' }}>{prevision.nb_quartiers_faibles}</div>
            </div>
          </div>
        </Card>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 'var(--space-4)' }}>
        <Card title="Pluie et marée sur 72 heures" padding={true}>
          <GraphiquePluieMaree serie={prevision.serie_pluie} />
        </Card>

        <Card title="Facteurs explicatifs" subtitle={quartierLePlusRisque.quartier_nom} padding={true}>
          <FacteursExplicatifs facteurs={quartierLePlusRisque.facteurs} />
        </Card>
      </div>

      <Card title="Fenêtres critiques pluie et marée" padding={true}>
        <FriseFenetres fenetres={prevision.fenetres_critiques} />
      </Card>

      <Card title="Alerte simulée" padding={true}>
        <AlerteSimulee quartier={quartierLePlusRisque} />
      </Card>
    </div>
  );
}
