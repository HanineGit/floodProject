import { useState } from 'react';
import { mockRadar } from '../services/mockRadar';
import { Card } from '../components/ui/Card';
import { Tabs } from '../components/ui/Tabs';
import { Gauge } from '../components/ui/Gauge';
import { ComparateurAvantApres } from '../components/cartographie/ComparateurAvantApres';
import { Badge } from '../components/ui/Badge';

export function ObservationRadar() {
  const [evenementSelectionne, setEvenementSelectionne] = useState(mockRadar.evenements[0]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      <header>
        <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
          EXTRÊME-NORD · YAGOUA · PLAINE DU LOGONE
        </div>
        <h1 style={{ fontSize: 'var(--font-size-3xl)', fontWeight: 700 }}>{evenementSelectionne.nom}</h1>
        <p style={{ color: 'var(--text-secondary)', marginTop: 'var(--space-2)', maxWidth: '800px' }}>
          Comparaison d'une image radar sans crue, prise à la même saison, et d'une image pendant la crue. Sur le radar, l'eau calme apparaît en noir.
        </p>
      </header>

      <Card padding={false}>
        <div style={{ padding: 'var(--space-2) var(--space-4)' }}>
          <Tabs
            tabs={mockRadar.evenements.map((e) => ({ id: e.id.toString(), label: e.date }))}
            activeId={evenementSelectionne.id.toString()}
            onChange={(id) => {
              const ev = mockRadar.evenements.find((e) => e.id.toString() === id);
              if (ev) setEvenementSelectionne(ev);
            }}
          />
        </div>
      </Card>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 'var(--space-4)' }}>
        
        {/* Colonne de gauche : Comparateur */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <Card title="Comparateur avant / après" subtitle="Sentinel-1 · OPERA RTC-S1 · polarisation VV · pixel 30 m" padding={true}>
            <ComparateurAvantApres
              imageAvant={evenementSelectionne.image_avant_url}
              imageApres={evenementSelectionne.image_apres_url}
              labelAvant="Sans crue"
              labelApres="Pendant la crue"
            />
          </Card>
        </div>

        {/* Colonne de droite : Statistiques */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <Card title="Face à la carte officielle" subtitle={`Copernicus EMS`} padding={true}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)', alignItems: 'center' }}>
              
              <div style={{ display: 'flex', justifyContent: 'space-around', width: '100%', textAlign: 'center' }}>
                <div>
                  <Gauge value={evenementSelectionne.precision} size={80} label="PRÉCISION" />
                  <div style={{ fontSize: '10px', color: 'var(--text-tertiary)', marginTop: '4px' }}>du détecté est confirmé</div>
                </div>
                <div>
                  <Gauge value={evenementSelectionne.rappel} size={80} label="RAPPEL" />
                  <div style={{ fontSize: '10px', color: 'var(--text-tertiary)', marginTop: '4px' }}>de l'officiel est retrouvé</div>
                </div>
              </div>

              <div style={{ width: '100%', padding: 'var(--space-3)', backgroundColor: 'var(--bg-app)', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
                <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)' }}>Score F1 global</div>
                <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700 }}>{evenementSelectionne.f1_score.toFixed(2)}</div>
              </div>

              <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)', textAlign: 'center' }}>
                Trois quarts de ce que le radar détecte sont confirmés par la carte officielle.
              </div>
            </div>
          </Card>

          <Card title="Deux crues, deux résultats" subtitle="Copernicus EMS" padding={true}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ fontWeight: 600 }}>{evenementSelectionne.date}</div>
                <Badge niveau={evenementSelectionne.surface_detectee_km2 > 30 ? 'eleve' : 'modere'} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--font-size-sm)' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Surface détectée</span>
                <span style={{ fontWeight: 600 }}>{evenementSelectionne.surface_detectee_km2} km²</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--font-size-sm)' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Surface officielle</span>
                <span style={{ fontWeight: 600 }}>{evenementSelectionne.surface_officielle_km2} km²</span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
