import { useState } from 'react';
import { Card } from '../components/ui/Card';
import { Tabs } from '../components/ui/Tabs';
import { TableauReferences } from '../components/administration/TableauReferences';
import { TableauEpisodes } from '../components/administration/TableauEpisodes';
import { TableauPipeline } from '../components/administration/TableauPipeline';
import { TableauModeles } from '../components/administration/TableauModeles';

export function Admin() {
  const [onglet, setOnglet] = useState('references');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      <header>
        <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
          ESPACE ÉQUIPE
        </div>
        <h1 style={{ fontSize: 'var(--font-size-3xl)', fontWeight: 700 }}>Administration</h1>
        <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-3)' }}>
          <Card padding={true}><div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>RÉFÉRENCES VÉRIFIÉES</div><div style={{ fontSize: '20px', fontWeight: 700 }}>0 / 45</div></Card>
          <Card padding={true}><div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>ÉPISODES</div><div style={{ fontSize: '20px', fontWeight: 700 }}>11</div></Card>
          <Card padding={true}><div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>MODÈLES ACTIFS</div><div style={{ fontSize: '20px', fontWeight: 700 }}>3</div></Card>
          <Card padding={true}><div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>ÉTAPES DU PIPELINE</div><div style={{ fontSize: '20px', fontWeight: 700 }}>9 / 11</div></Card>
        </div>
      </header>

      <Card padding={false}>
        <div style={{ padding: 'var(--space-2) var(--space-4)' }}>
          <Tabs
            tabs={[
              { id: 'references', label: "Références d'impact" },
              { id: 'episodes', label: 'Épisodes' },
              { id: 'pipeline', label: 'Exécutions du pipeline' },
              { id: 'modeles', label: 'Modèles' },
              { id: 'audit', label: "Journal d'audit" },
            ]}
            activeId={onglet}
            onChange={setOnglet}
          />
        </div>
      </Card>

      <Card padding={true}>
        {onglet === 'references' && <TableauReferences />}
        {onglet === 'episodes' && <TableauEpisodes />}
        {onglet === 'pipeline' && <TableauPipeline />}
        {onglet === 'modeles' && <TableauModeles />}
        {onglet === 'audit' && <div style={{ textAlign: 'center', padding: 'var(--space-8)', color: 'var(--text-secondary)' }}>Journal d'audit en construction.</div>}
      </Card>
    </div>
  );
}
