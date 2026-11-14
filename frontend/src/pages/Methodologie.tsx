import { Card } from '../components/ui/Card';
import { CarteSource } from '../components/methodologie/CarteSource';

const sources = [
  { code: 'D01', titre: 'NISAR L2 GCOV', fournisseur: 'NASA, ISRO', licence: 'Données ouvertes NASA' },
  { code: 'D02', titre: 'OPERA DSWx-S1', fournisseur: 'NASA JPL', licence: 'Données ouvertes NASA' },
  { code: 'D03', titre: 'OPERA RTC-S1', fournisseur: 'NASA, ESA', licence: 'NASA & Copernicus' },
  { code: 'D04', titre: 'GPM IMERG', fournisseur: 'NASA, JAXA', licence: 'Données ouvertes NASA' },
  { code: 'D05', titre: 'NASA POWER', fournisseur: 'NASA Langley', licence: 'Données ouvertes NASA' },
  { code: 'D06', titre: 'Copernicus DEM GLO-30', fournisseur: 'ESA', licence: 'Licence Copernicus' },
  { code: 'D07', titre: 'HAND GLO-30', fournisseur: 'ASF DAAC', licence: 'Données ouvertes ASF' },
  { code: 'D08', titre: 'Global Mangrove Watch', fournisseur: 'JAXA, Landsat', licence: 'CC BY 4.0' },
  { code: 'D09', titre: 'WorldPop 2025', fournisseur: 'Univ. Southampton', licence: 'CC BY 4.0' },
  { code: 'D10', titre: 'OpenStreetMap', fournisseur: 'Contributeurs OSM', licence: 'ODbL' },
  { code: 'D11', titre: 'Open-Meteo Forecast', fournisseur: 'Open-Meteo', licence: 'CC BY 4.0' },
  { code: 'D12', titre: 'Open-Meteo Marine', fournisseur: 'Open-Meteo', licence: 'CC BY 4.0' },
  { code: 'D13', titre: 'Sea Level Projection', fournisseur: 'NASA', licence: 'Données ouvertes NASA' },
  { code: 'D14', titre: "Références d'impact", fournisseur: 'OCHA, presse', licence: 'Citations publiques' },
  { code: 'D15', titre: 'ESA WorldCover 2021', fournisseur: 'ESA', licence: 'CC BY 4.0' },
  { code: 'D16', titre: 'Copernicus EMS', fournisseur: 'Copernicus', licence: 'Copernicus, avec attribution' },
];

const etapesPipeline = [
  { num: '01', nom: 'Collecte', desc: 'Téléchargement HTTPS, catalogue avec source, date et SHA-256.' },
  { num: '02', nom: 'Prétraitement', desc: 'Grille 30 m, reprojection des couches sur une grille commune.' },
  { num: '03', nom: 'Détection', desc: "Lee, Otsu, log-rapport, OPERA DSWx, masques d'eau habituelle." },
  { num: '04', nom: 'Validation', desc: 'Comparaison pixel à pixel avec Copernicus EMS.' },
  { num: '05', nom: 'Agrégation', desc: 'Indicateurs et modèles de prévision par quartier.' },
  { num: '06', nom: 'Prévision', desc: 'Déclenchement, pluie et marée, risque par quartier.' },
  { num: '07', nom: 'Publication', desc: 'Fichiers de sortie, contrôles de données, chargés en base PostGIS.' },
];

export function Methodologie() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-8)' }}>
      <header>
        <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
          RÉFÉRENCE
        </div>
        <h1 style={{ fontSize: 'var(--font-size-3xl)', fontWeight: 700 }}>Méthode et données</h1>
        <p style={{ color: 'var(--text-secondary)', marginTop: 'var(--space-2)', maxWidth: '800px', fontSize: 'var(--font-size-lg)' }}>
          Toutes les données utilisées sont ouvertes. Chaque fichier est enregistré avec sa source, sa date d'acquisition et son empreinte SHA-256.
        </p>
      </header>

      <Card title="Pourquoi deux zones d'étude" subtitle="Hauteur d'eau dans le temps · passages du satellite radar" padding={true}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-6)' }}>
          <div style={{ padding: 'var(--space-4)', backgroundColor: 'var(--bg-app)', borderRadius: 'var(--radius-md)' }}>
            <div style={{ fontWeight: 600, color: 'var(--accent-blue)', marginBottom: 'var(--space-2)' }}>DOUALA · CRUE ÉCLAIR</div>
            <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
              On explique et on prévoit : exposition des quartiers, pluie et marée. Le radar observe après l'épisode.
            </p>
          </div>
          <div style={{ padding: 'var(--space-4)', backgroundColor: 'var(--bg-app)', borderRadius: 'var(--radius-md)' }}>
            <div style={{ fontWeight: 600, color: 'var(--accent-blue)', marginBottom: 'var(--space-2)' }}>LOGONE · CRUE LENTE</div>
            <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
              On constate et on valide : avant/après radar, comparé à Copernicus EMS. Le radar voit la crue.
            </p>
          </div>
        </div>
      </Card>

      <Card title="Chaîne de traitement" subtitle="python -m pipeline [--zone yagoua] <étape>" padding={true}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 'var(--space-2)' }}>
          {etapesPipeline.map((e) => (
            <div key={e.num} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
              <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--accent-blue)' }}>{e.num}</div>
              <div style={{ fontWeight: 600, fontSize: 'var(--font-size-sm)' }}>{e.nom}</div>
              <div style={{ fontSize: '10px', color: 'var(--text-secondary)', lineHeight: 1.3 }}>{e.desc}</div>
            </div>
          ))}
        </div>
      </Card>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 'var(--space-4)' }}>
        <Card title="Détection radar" subtitle="FUSION" padding={true}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', fontSize: 'var(--font-size-sm)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>F1 octobre 2024</span><strong>0,64</strong></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Filtre de Lee 5x5</span><strong>Seuil d'Otsu</strong></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Log-rapport -3 dB</span><strong>HAND &lt; 15 m</strong></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Objets &gt; 0,5 ha</span><strong>Pixel 30 m</strong></div>
          </div>
        </Card>

        <Card title="Exposition des quartiers" subtitle="r1-20261114" padding={true}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', fontSize: 'var(--font-size-sm)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>AUC sur épisodes non vus</span><strong>0,81</strong></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Régression logistique</span><strong>11 variables</strong></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>828 exemples</span><strong>0,73 arrondissement caché</strong></div>
          </div>
        </Card>

        <Card title="Prévision 72 h" subtitle="prev-20261114" padding={true}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', fontSize: 'var(--font-size-sm)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Rang moyen jour d'inondation</span><strong>79 %</strong></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Pluie 2 j</span><strong>Marée</strong></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Pluie 5 j avant</span><strong>1 353 jours</strong></div>
          </div>
        </Card>
      </div>

      <Card title="Validation" subtitle="chaque épisode est prédit par un modèle qui ne l'a pas vu" padding={true}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--font-size-sm)' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-light)' }}>
              <th style={{ padding: 'var(--space-2)', textAlign: 'left', color: 'var(--text-secondary)' }}>EXPOSITION DES QUARTIERS : AUC PAR ÉPISODE CACHÉ</th>
              <th style={{ padding: 'var(--space-2)', textAlign: 'right', color: 'var(--text-secondary)' }}>AUC</th>
              <th style={{ padding: 'var(--space-2)', textAlign: 'left', color: 'var(--text-secondary)' }}>PRÉVISION : RANG DU JOUR D'INONDATION DANS LA SAISON</th>
              <th style={{ padding: 'var(--space-2)', textAlign: 'right', color: 'var(--text-secondary)' }}>RANG</th>
            </tr>
          </thead>
          <tbody>
            {[
              { date: '29/06/2015', auc: 0.94, date2: '28/06/2015', rang: 73 },
              { date: '28/08/2015', auc: 0.86, date2: '28/08/2015', rang: 91 },
              { date: '01/11/2015', auc: 0.79, date2: '01/11/2015', rang: 92 },
              { date: '21/08/2020', auc: 0.79, date2: '21/08/2020', rang: 73 },
              { date: '16/09/2021', auc: 0.68, date2: '16/09/2021', rang: 75 },
              { date: '23/04/2022', auc: 0.85, date2: '23/04/2022', rang: 84 },
              { date: '19/05/2026', auc: 0.86, date2: '19/05/2026', rang: 86 },
              { date: '11/09/2026', auc: 0.60, date2: '11/09/2026', rang: 98 },
              { date: '13/09/2026', auc: 0.92, date2: '13/09/2026', rang: 54 },
            ].map((r, i) => (
              <tr key={i} style={{ borderBottom: '1px solid var(--border-light)' }}>
                <td style={{ padding: 'var(--space-2)' }}>{r.date}</td>
                <td style={{ padding: 'var(--space-2)', textAlign: 'right' }}>
                  <span style={{ display: 'inline-block', width: 60, height: 8, backgroundColor: 'var(--accent-blue)', borderRadius: 4, marginRight: 8 }}></span>
                  {r.auc.toFixed(2)}
                </td>
                <td style={{ padding: 'var(--space-2)' }}>{r.date2}</td>
                <td style={{ padding: 'var(--space-2)', textAlign: 'right' }}>
                  <span style={{ display: 'inline-block', width: 60, height: 8, backgroundColor: 'var(--accent-blue)', borderRadius: 4, marginRight: 8 }}></span>
                  {r.rang} %
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)', marginTop: 'var(--space-2)' }}>
          Trait vertical : 0,5. Un rang de 90 % signifie que le jour est plus à risque que 90 % des jours de la saison.
        </div>
      </Card>

      <Card title="Détection radar à Yagoua, face à Copernicus EMS" padding={true}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-6)' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontWeight: 600 }}>Octobre 2024 · EMSR772</div>
            <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700 }}>75 % / 56 %</div>
            <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)' }}>PRÉCISION / RAPPEL</div>
            <div style={{ fontSize: 'var(--font-size-sm)', marginTop: 'var(--space-1)' }}>F1 0,64</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontWeight: 600 }}>Novembre 2024 · EMSR779</div>
            <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700 }}>39 % / 26 %</div>
            <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)' }}>PRÉCISION / RAPPEL</div>
            <div style={{ fontSize: 'var(--font-size-sm)', marginTop: 'var(--space-1)' }}>F1 0,31</div>
          </div>
        </div>
      </Card>

      <div>
        <h2 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 700, marginBottom: 'var(--space-4)' }}>Sources et licences</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 'var(--space-3)' }}>
          {sources.map((s) => (
            <CarteSource key={s.code} code={s.code} titre={s.titre} fournisseur={s.fournisseur} licence={s.licence} />
          ))}
        </div>
      </div>

      <Card title="Limites connues" padding={true}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)', fontSize: 'var(--font-size-sm)' }}>
          <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'flex-start' }}>
            <span style={{ fontWeight: 700 }}>!</span>
            <span>Contours de quartier approchés (Voronoi à partir d'OpenStreetMap).</span>
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'flex-start' }}>
            <span style={{ fontWeight: 700 }}>!</span>
            <span>Épisodes connus par la presse : un jour non rapporté compte comme sec.</span>
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'flex-start' }}>
            <span style={{ fontWeight: 700 }}>!</span>
            <span>Pluie IMERG en cas d'environ 11 km : les orages localisés sont lissés.</span>
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'flex-start' }}>
            <span style={{ fontWeight: 700 }}>!</span>
            <span>Le radar confond parfois l'eau avec des sols lisses ; l'eau habituelle est retirée.</span>
          </div>
        </div>
      </Card>

      <div style={{ textAlign: 'center', fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)', padding: 'var(--space-4)' }}>
        <div>Sources : OpenStreetMap (ODbL), WorldPop 2025 (CC BY 4.0), Copernicus DEM GLO-30, HAND GLO-30 (ASF), ESA WorldCover 2021 (CC BY 4.0), Global Mangrove Watch v3 (CC BY 4.0), références d'impact (presse, rapports, Bruckmann et al. 2019). Fond de carte Esri.</div>
        <div style={{ marginTop: 'var(--space-2)' }}>floodProject · NASA Space Apps Challenge Douala 2026 · Défi « Dancing with the SARs ».</div>
      </div>
    </div>
  );
}
