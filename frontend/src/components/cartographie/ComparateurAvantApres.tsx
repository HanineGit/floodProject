import { useState } from 'react';

interface Props {
  imageAvant: string;
  imageApres: string;
  labelAvant?: string;
  labelApres?: string;
}

export function ComparateurAvantApres({ imageAvant, imageApres, labelAvant = 'Avant', labelApres = 'Après' }: Props) {
  const [position, setPosition] = useState(50);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '400px',
          borderRadius: 'var(--radius-lg)',
          overflow: 'hidden',
          backgroundColor: '#000',
        }}
      >
        {/* Image "Avant" (pleine largeur, en fond) */}
        <img
          src={imageAvant}
          alt="Image avant"
          style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover' }}
        />

        {/* Image "Après" (dans un conteneur dont la largeur est contrôlée) */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: `${position}%`,
            height: '100%',
            overflow: 'hidden',
            borderRight: '3px solid white',
            boxShadow: '2px 0 5px rgba(0,0,0,0.5)',
          }}
        >
          <img
            src={imageApres}
            alt="Image après"
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              // L'image doit avoir la largeur du conteneur parent (le div à 100%), pas du sous-conteneur
              width: `${10000 / position}%`, // On contre le fait que le parent est réduit
              height: '100%',
              objectFit: 'cover',
              maxWidth: 'none',
            }}
          />
        </div>

        {/* Étiquettes */}
        <div style={{ position: 'absolute', top: 'var(--space-3)', left: 'var(--space-3)', backgroundColor: 'rgba(0,0,0,0.7)', color: 'white', padding: '2px 8px', borderRadius: '4px', fontSize: 'var(--font-size-xs)', fontWeight: 600 }}>
          {labelAvant}
        </div>
        <div style={{ position: 'absolute', top: 'var(--space-3)', right: 'var(--space-3)', backgroundColor: 'rgba(0,0,0,0.7)', color: 'white', padding: '2px 8px', borderRadius: '4px', fontSize: 'var(--font-size-xs)', fontWeight: 600 }}>
          {labelApres}
        </div>

        {/* Poignée du curseur */}
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: `${position}%`,
            transform: 'translate(-50%, -50%)',
            width: '32px',
            height: '32px',
            backgroundColor: 'white',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 2px 6px rgba(0,0,0,0.3)',
            pointerEvents: 'none',
          }}
        >
          <span style={{ fontSize: '14px', color: '#333' }}>↔</span>
        </div>

        {/* Input de type range (invisible mais cliquable sur toute la zone) */}
        <input
          type="range"
          min="0"
          max="100"
          value={position}
          onChange={(e) => setPosition(Number(e.target.value))}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            opacity: 0,
            cursor: 'ew-resize',
          }}
        />
      </div>

      {/* Barre de contrôle visible */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
        <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)', minWidth: 60 }}>Position</span>
        <input
          type="range"
          min="0"
          max="100"
          value={position}
          onChange={(e) => setPosition(Number(e.target.value))}
          style={{ flex: 1, cursor: 'ew-resize' }}
        />
        <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)', minWidth: 40, textAlign: 'right' }}>{position} %</span>
      </div>
    </div>
  );
}
