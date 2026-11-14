import type { ReactNode } from 'react';

type Niveau = 'faible' | 'modere' | 'eleve' | 'info' | 'success' | 'warning';

const styleParNiveau: Record<Niveau, { bg: string; color: string; label: string }> = {
  faible: {
    bg: 'var(--risk-low-bg)',
    color: 'var(--risk-low-text)',
    label: 'Faible',
  },
  modere: {
    bg: 'var(--risk-moderate-bg)',
    color: 'var(--risk-moderate-text)',
    label: 'Modéré',
  },
  eleve: {
    bg: 'var(--risk-high-bg)',
    color: 'var(--risk-high-text)',
    label: 'Élevé',
  },
  info: {
    bg: 'var(--accent-light)',
    color: 'var(--accent-blue)',
    label: 'Info',
  },
  success: {
    bg: '#e6f4ea',
    color: 'var(--success)',
    label: 'OK',
  },
  warning: {
    bg: '#fef7e0',
    color: 'var(--warning)',
    label: 'Attention',
  },
};

interface BadgeProps {
  niveau: Niveau;
  label?: string;
  children?: ReactNode;
}

export function Badge({ niveau, label, children }: BadgeProps) {
  const config = styleParNiveau[niveau];
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 'var(--space-1)',
        padding: '2px var(--space-2)',
        borderRadius: 'var(--radius-sm)',
        backgroundColor: config.bg,
        color: config.color,
        fontSize: 'var(--font-size-xs)',
        fontWeight: 600,
        textTransform: 'uppercase',
        letterSpacing: '0.3px',
      }}
    >
      {children ?? label ?? config.label}
    </span>
  );
}
