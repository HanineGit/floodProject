import { useState } from 'react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Gauge } from '../components/ui/Gauge';
import { Tabs } from '../components/ui/Tabs';
import { Avertissement } from '../components/ui/Avertissement';

export function Demo() {
  const [onglet, setOnglet] = useState('24h');
  const [count, setCount] = useState(0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      <Avertissement />

      <Card title="Boutons" subtitle="Différentes variantes">
        <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
          <Button variant="primary">Action principale</Button>
          <Button variant="secondary">Secondaire</Button>
          <Button variant="ghost">Lien</Button>
          <Button variant="link">Lien simple</Button>
        </div>
      </Card>

      <Card title="Badges de risque" subtitle="Toujours accompagné d'un libellé">
        <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
          <Badge niveau="faible" />
          <Badge niveau="modere" />
          <Badge niveau="eleve" />
          <Badge niveau="info" />
          <Badge niveau="success" />
          <Badge niveau="warning" />
        </div>
      </Card>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 'var(--space-4)' }}>
        <Card title="Jauge faible">
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <Gauge value={5} label="Score faible" />
          </div>
        </Card>
        <Card title="Jauge modérée">
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <Gauge value={45} label="Score modéré" />
          </div>
        </Card>
        <Card title="Jauge élevée">
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <Gauge value={91} label="Score élevé" />
          </div>
        </Card>
      </div>

      <Card title="Onglets" subtitle="Exemple avec +24h / +48h / +72h">
        <Tabs
          tabs={[
            { id: '24h', label: '+24 h' },
            { id: '48h', label: '+48 h' },
            { id: '72h', label: '+72 h' },
          ]}
          activeId={onglet}
          onChange={setOnglet}
        />
        <p style={{ marginTop: 'var(--space-3)', color: 'var(--text-secondary)' }}>
          Onglet actif : <strong>{onglet}</strong>
        </p>
      </Card>

      <Card title="Compteur de test" subtitle="Vérifie que les événements fonctionnent">
        <Button onClick={() => setCount(count + 1)}>
          Cliquez-moi ({count})
        </Button>
      </Card>
    </div>
  );
}
