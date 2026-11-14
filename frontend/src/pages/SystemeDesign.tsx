import { useState } from 'react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Gauge } from '../components/ui/Gauge';
import { Tabs } from '../components/ui/Tabs';
import { Avertissement } from '../components/ui/Avertissement';

export function SystemeDesign() {
  const [onglet, setOnglet] = useState('tab1');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-8)' }}>
      <header>
        <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
          RÉFÉRENCE · SYSTÈME DE DESIGN
        </div>
        <h1 style={{ fontSize: 'var(--font-size-3xl)', fontWeight: 700 }}>Système de design</h1>
      </header>

      {/* Couleurs */}
      <Card title="Couleurs" subtitle="variables CSS" padding={true}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 'var(--space-4)' }}>
          <div>
            <div style={{ height: '60px', backgroundColor: 'var(--bg-sidebar)', borderRadius: 'var(--radius-md)' }}></div>
            <div style={{ fontSize: '11px', marginTop: 'var(--space-1)', fontWeight: 600 }}>Sidebar</div>
            
          </div>
          <div>
            <div style={{ height: '60px', backgroundColor: 'var(--bg-panel)', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-md)' }}></div>
            <div style={{ fontSize: '11px', marginTop: 'var(--space-1)', fontWeight: 600 }}>Panneau</div>
            
          </div>
          <div>
            <div style={{ height: '60px', backgroundColor: 'var(--accent-blue)', borderRadius: 'var(--radius-md)' }}></div>
            <div style={{ fontSize: '11px', marginTop: 'var(--space-1)', fontWeight: 600 }}>Accent / Action</div>
          </div>
          <div>
            <div style={{ height: '60px', backgroundColor: 'var(--accent-light)', borderRadius: 'var(--radius-md)' }}></div>
            <div style={{ fontSize: '11px', marginTop: 'var(--space-1)', fontWeight: 600 }}>Fond sélection</div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 'var(--space-4)', marginTop: 'var(--space-4)' }}>
          <div>
            <div style={{ height: '40px', backgroundColor: 'var(--risk-low-bg)', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-md)' }}></div>
            <div style={{ fontSize: '11px', marginTop: 'var(--space-1)', fontWeight: 600 }}>Risque faible</div>
          </div>
          <div>
            <div style={{ height: '40px', backgroundColor: 'var(--risk-moderate-bg)', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-md)' }}></div>
            <div style={{ fontSize: '11px', marginTop: 'var(--space-1)', fontWeight: 600 }}>Risque modéré</div>
          </div>
          <div>
            <div style={{ height: '40px', backgroundColor: 'var(--risk-high-bg)', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-md)' }}></div>
            <div style={{ fontSize: '11px', marginTop: 'var(--space-1)', fontWeight: 600 }}>Risque élevé</div>
          </div>
          <div>
            <div style={{ height: '40px', backgroundColor: 'var(--warning)', borderRadius: 'var(--radius-md)' }}></div>
            <div style={{ fontSize: '11px', marginTop: 'var(--space-1)', fontWeight: 600 }}>Avertissement</div>
          </div>
        </div>
      </Card>

      {/* Typographie */}
      <Card title="Typographie" subtitle="Barlow Semi Condensed · IBM Plex Sans" padding={true}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <div>
            
            <div style={{ fontSize: 'var(--font-size-3xl)', fontWeight: 700 }}>Prévision à 72 heures</div>
          </div>
          <div>
            
            <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 600 }}>Quartiers concernés</div>
          </div>
          <div>
            
            <div style={{ fontSize: 'var(--font-size-xl)', fontWeight: 600 }}>DOUALA · RISQUE D'INONDATION</div>
          </div>
          <div>
            <div style={{ fontSize: 'var(--font-size-base)' }}>Le score est la probabilité qu'un quartier soit touché lors d'un épisode de fortes pluies.</div>
          </div>
          <div>
            <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>Contours approchés à partir d'OpenStreetMap.</div>
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: 'var(--space-1)' }}>Chiffre clé / 48 / 700</div>
            <div style={{ fontSize: '48px', fontWeight: 700 }}>66,1</div>
          </div>
        </div>
      </Card>

      {/* Boutons */}
      <Card title="Boutons" padding={true}>
        <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap', alignItems: 'center' }}>
          <Button variant="primary">Action principale</Button>
          <Button variant="secondary">Action secondaire</Button>
          <Button variant="ghost">Lien action</Button>
          <Button variant="link">Lien simple</Button>
          <Button variant="primary" disabled style={{ opacity: 0.5, cursor: 'not-allowed' }}>Désactivé</Button>
        </div>
      </Card>

      {/* Badges */}
      <Card title="Badges et étiquettes" subtitle="Toujours accompagné d'un libellé" padding={true}>
        <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
          <Badge niveau="faible" />
          <Badge niveau="modere" />
          <Badge niveau="eleve" />
          <Badge niveau="info" />
          <Badge niveau="success" />
          <Badge niveau="warning" />
        </div>
      </Card>

      {/* Jauges */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 'var(--space-4)' }}>
        <Card title="Jauge faible" padding={true}>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <Gauge value={5} label="Score d'exposition" />
          </div>
        </Card>
        <Card title="Jauge modérée" padding={true}>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <Gauge value={45} label="Score d'exposition" />
          </div>
        </Card>
        <Card title="Jauge élevée" padding={true}>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <Gauge value={91} label="Score d'exposition" />
          </div>
        </Card>
      </div>

      {/* Onglets */}
      <Card title="Onglets" padding={true}>
        <Tabs
          tabs={[
            { id: 'tab1', label: '+24 h' },
            { id: 'tab2', label: '+48 h' },
            { id: 'tab3', label: '+72 h' },
          ]}
          activeId={onglet}
          onChange={setOnglet}
        />
        <p style={{ marginTop: 'var(--space-3)', color: 'var(--text-secondary)', fontSize: 'var(--font-size-sm)' }}>
          Onglet actif : <strong>{onglet}</strong>
        </p>
      </Card>

      {/* Avertissement */}
      <Card title="Avertissement" padding={true}>
        <Avertissement />
      </Card>

      {/* Couleurs de risque */}
      <Card title="Niveaux de risque et cartographie" padding={true}>
        <div style={{ display: 'flex', gap: 'var(--space-4)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <span style={{ width: 16, height: 16, backgroundColor: '#0b57d0', borderRadius: 2 }}></span>
            <Badge niveau="faible" />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <span style={{ width: 16, height: 16, backgroundColor: '#b06000', borderRadius: 2 }}></span>
            <Badge niveau="modere" />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <span style={{ width: 16, height: 16, backgroundColor: '#c5221f', borderRadius: 2 }}></span>
            <Badge niveau="eleve" />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <span style={{ width: 16, height: 16, backgroundColor: '#c8d0d8', borderRadius: 2 }}></span>
            <span style={{ fontSize: 'var(--font-size-xs)' }}>Non évalué</span>
          </div>
        </div>
      </Card>
    </div>
  );
}
