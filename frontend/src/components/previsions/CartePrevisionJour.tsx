import { Badge } from '../ui/Badge';
import { IconeMeteo } from '../ui/IconeMeteo';

interface Props {
  horizon: string;
  date: string;
  niveau: 'faible' | 'modere' | 'eleve';
  pluieMm: number;
  mareeM: number;
}

export function CartePrevisionJour({ horizon, date, niveau, pluieMm, mareeM }: Props) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-3)',
        padding: 'var(--space-4)',
        backgroundColor: 'var(--bg-panel)',
        border: '1px solid var(--border-light)',
        borderRadius: 'var(--radius-lg)',
        flex: 1,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 600 }}>{horizon}</span>
        <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)' }}>{date}</span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
        <Badge niveau={niveau} />
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)', marginTop: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
          <IconeMeteo type="pluie" size={14} />
          {pluieMm.toFixed(1)} mm
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
          <IconeMeteo type="maree" size={14} />
          {mareeM.toFixed(2)} m
        </div>
      </div>
    </div>
  );
}
