import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
  padding?: boolean;
}

export function Card({ children, title, subtitle, actions, padding = true }: CardProps) {
  return (
    <section
      style={{
        backgroundColor: 'var(--bg-panel)',
        border: '1px solid var(--border-light)',
        borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-sm)',
        overflow: 'hidden',
      }}
    >
      {(title || actions) && (
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: 'var(--space-3) var(--space-4)',
            borderBottom: '1px solid var(--border-light)',
          }}
        >
          <div>
            {title && (
              <h2 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 600 }}>
                {title}
              </h2>
            )}
            {subtitle && (
              <p
                style={{
                  fontSize: 'var(--font-size-xs)',
                  color: 'var(--text-secondary)',
                  marginTop: '2px',
                }}
              >
                {subtitle}
              </p>
            )}
          </div>
          {actions && <div>{actions}</div>}
        </header>
      )}
      <div style={{ padding: padding ? 'var(--space-4)' : 0 }}>{children}</div>
    </section>
  );
}
