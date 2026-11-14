import { useState } from 'react';
import { mockProjections } from '../services/mockProjection';
import { Card } from '../components/ui/Card';
import { SelecteurScenario } from '../components/projections/SelecteurScenario';
import { TrajectoireNiveauMer } from '../components/projections/TrajectoireNiveauMer';
import { Avertissement } from '../components/ui/Avertissement';
import { CarteProjection } from '../components/cartographie/CarteProjection';

export function Projection2050() {
  const [annee, setAnnee] = useState(2050);
  const [ssp, setSsp] = useState('SSP2-4.5');

  const cle = `${annee}-${ssp}`;
  const data = mockProjections[cle] || mockProjections['2050-SSP2-4.5'];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      <header>
        <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
          DOUALA · MONTÉE DU NIVEAU DE LA MER
        </div>
        <h1 style={{ fontSize: 'var(--font-size-3xl)', fontWeight: 700 }}>Projection {annee}</h1>
        <p style={{ color: 'var(--text-secondary)', marginTop: 'var(--space-2)', maxWidth: '800px' }}>
          Douala est construite sur l'estuaire du Wouri. Une mer plus haute ralentit l'évacuation des pluies, surtout à marée haute. Valeurs du GIEC (AR6) au point le plus proche de Douala.
        </p>
      </header>

      <Avertissement />

      <Card padding={true}>
        <SelecteurScenario annee={annee} onAnneeChange={setAnnee} ssp={ssp} onSspChange={setSsp} />
      </Card>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 'var(--space-4)' }}>
        <Card padding={true}>
          <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Montée médiane</div>
          <div style={{ fontSize: '28px', fontWeight: 700, marginTop: 'var(--space-1)' }}>+{data.montee_mediane_m.toFixed(2)} <span style={{fontSize: '16px', fontWeight: 500}}>m</span></div>
          <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: 'var(--space-1)' }}>{data.ssp}, année {data.annee}</div>
        </Card>
        <Card padding={true}>
          <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Fourchette probable (17 – 83 %)</div>
          <div style={{ fontSize: '28px', fontWeight: 700, marginTop: 'var(--space-1)' }}>{data.montee_basse_m.toFixed(2)} – {data.montee_haute_m.toFixed(2)} <span style={{fontSize: '16px', fontWeight: 500}}>m</span></div>
          <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: 'var(--space-1)' }}>Incertitude du GIEC, confiance moyenne</div>
        </Card>
        <Card padding={true}>
          <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Hausse depuis 2020</div>
          <div style={{ fontSize: '28px', fontWeight: 700, marginTop: 'var(--space-1)' }}>+{data.montee_mediane_m.toFixed(2)} <span style={{fontSize: '16px', fontWeight: 500}}>m</span></div>
          <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: 'var(--space-1)' }}>Écart entre médianes</div>
        </Card>
        <Card padding={true}>
          <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Surface et population sous le niveau</div>
          <div style={{ fontSize: '28px', fontWeight: 700, marginTop: 'var(--space-1)' }}>{data.surface_exposee_km2} <span style={{fontSize: '16px', fontWeight: 500}}>km²</span></div>
          <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: 'var(--space-1)' }}>{data.population_exposee.toLocaleString('fr-FR')} hab.</div>
        </Card>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 'var(--space-4)' }}>
        <Card title="Zones basses reliées à l'estuaire" subtitle={`Projection ${annee} · ${ssp} · +${data.montee_mediane_m.toFixed(2)} m`} padding={true}>
          <CarteProjection annee={annee} monteeM={data.montee_mediane_m} />
        </Card>

        <Card title="Trajectoires 2020 – 2100" subtitle="m, référence 1995-2014" padding={true}>
          <TrajectoireNiveauMer trajectoire={data.trajectoire} anneeSelectionnee={annee} />
          <div style={{ display: 'flex', gap: 'var(--space-4)', justifyContent: 'center', marginTop: 'var(--space-2)', fontSize: 'var(--font-size-xs)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
              <span style={{ width: 12, height: 2, backgroundColor: 'var(--accent-blue)' }}></span> Médiane
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
              <span style={{ width: 12, height: 8, backgroundColor: 'var(--accent-light)' }}></span> Fourchette probable (17-83 %)
            </div>
          </div>
        </Card>
      </div>

      <Card title="Le niveau de la mer sur le quai" subtitle="GIEC AR6 · point 4,0° N · 10,0° E" padding={true}>
        <div style={{ display: 'flex', gap: 'var(--space-6)', alignItems: 'flex-end', height: '150px', padding: 'var(--space-4)', backgroundColor: 'var(--bg-app)', borderRadius: 'var(--radius-md)' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)' }}>Niveau 1995-2014</div>
            <div style={{ width: '80px', height: '40px', backgroundColor: 'var(--accent-blue)', opacity: 0.3, borderTopLeftRadius: 4, borderTopRightRadius: 4 }}></div>
            <div style={{ fontSize: '11px', marginTop: 'var(--space-1)' }}>0,00 m</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)' }}>{annee} ({ssp})</div>
            <div style={{ width: '80px', height: `${40 + data.montee_mediane_m * 100}px`, backgroundColor: 'var(--accent-blue)', borderTopLeftRadius: 4, borderTopRightRadius: 4 }}></div>
            <div style={{ fontSize: '11px', marginTop: 'var(--space-1)', fontWeight: 700 }}>+{data.montee_mediane_m.toFixed(2)} m</div>
          </div>
        </div>
      </Card>
    </div>
  );
}
