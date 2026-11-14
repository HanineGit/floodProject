import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { CartePrevisionJour } from '../components/previsions/CartePrevisionJour';

export function Accueil() {
  const navigate = useNavigate();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      
      {/* Section Hero */}
      <div
        style={{
          display: 'flex', // Utilisation de flex au lieu de grid
          backgroundColor: 'var(--bg-panel)',
          borderRadius: 'var(--radius-xl)',
          overflow: 'hidden',
          boxShadow: 'var(--shadow-md)',
          minHeight: '420px',
        }}
      >
        {/* Colonne de gauche : Texte (prend 50% de la largeur) */}
        <div style={{ 
          flex: '1 1 50%', 
          padding: 'var(--space-8)', 
          display: 'flex', 
          flexDirection: 'column', 
          justifyContent: 'center', 
          backgroundColor: 'var(--bg-sidebar)', 
          color: 'white' 
        }}>
          <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-sidebar)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: 'var(--space-4)' }}>
            Douala · Littoral, Cameroun
          </div>
          <h1 style={{ fontSize: '48px', fontWeight: 700, lineHeight: 1.1 }}>
            Douala<br />
            <span style={{ color: '#5c9bff' }}>sous l'eau</span>
          </h1>
          <p style={{ fontSize: 'var(--font-size-lg)', color: '#c5d0dd', marginTop: 'var(--space-4)', maxWidth: '400px' }}>
            Voir les crues depuis l'espace, comprendre pourquoi certains quartiers sont touchés, anticiper les 72 prochaines heures.
          </p>
          
          <div style={{ display: 'flex', gap: 'var(--space-4)', marginTop: 'var(--space-8)' }}>
            <div>
              <div style={{ fontSize: '32px', fontWeight: 700 }}>92</div>
              <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-sidebar)' }}>QUARTIERS SUIVIS</div>
            </div>
            <div>
              <div style={{ fontSize: '32px', fontWeight: 700 }}>9</div>
              <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-sidebar)' }}>ÉPISODES ÉTUDIÉS</div>
            </div>
            <div>
              <div style={{ fontSize: '32px', fontWeight: 700 }}>0,81</div>
              <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-sidebar)' }}>AUC DU MODÈLE</div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-8)' }}>
            <Button variant="primary" onClick={() => navigate('/quartiers')}>
              Explorer les quartiers
            </Button>
            <Button variant="secondary" onClick={() => navigate('/prevision')} style={{ backgroundColor: 'transparent', color: 'white', borderColor: 'white' }}>
              Prévision 72 h
            </Button>
          </div>
        </div>

        {/* Colonne de droite : Image de fond (prend l'espace restant) */}
        <div
          style={{
            flex: '1 1 50%',
            backgroundImage: 'url(https://upload.wikimedia.org/wikipedia/commons/thumb/8/8c/Douala%2C_Cameroon.jpg/1200px-Douala%2C_Cameroon.jpg)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            position: 'relative',
          }}
        >
          <div style={{ position: 'absolute', bottom: 0, right: 0, padding: 'var(--space-2)', backgroundColor: 'rgba(0,0,0,0.6)', color: 'white', fontSize: '10px' }}>
            Image satellite · © ESA / Copernicus
          </div>
        </div>
      </div>

      {/* Section Prévisions */}
      <Card title="Vigilance Douala" subtitle="Émise le sam. 14/11 10:00" padding={true}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 'var(--space-4)' }}>
          <CartePrevisionJour horizon="+24 h" date="DIM. 15/11 09:00" niveau="faible" pluieMm={5.5} mareeM={0.67} />
          <CartePrevisionJour horizon="+48 h" date="LUN. 16/11 09:00" niveau="faible" pluieMm={4.4} mareeM={0.59} />
          <CartePrevisionJour horizon="+72 h" date="MAR. 17/11 09:00" niveau="faible" pluieMm={4.9} mareeM={0.59} />
        </div>
      </Card>

    </div>
  );
}
