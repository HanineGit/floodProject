import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'link';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  children: ReactNode;
  icon?: ReactNode;
}

const variantStyles: Record<Variant, React.CSSProperties> = {
  primary: {
    backgroundColor: 'var(--accent-blue)',
    color: 'white',
    border: '1px solid var(--accent-blue)',
  },
  secondary: {
    backgroundColor: 'var(--bg-panel)',
    color: 'var(--accent-blue)',
    border: '1px solid var(--accent-blue)',
  },
  ghost: {
    backgroundColor: 'transparent',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-medium)',
  },
  link: {
    backgroundColor: 'transparent',
    color: 'var(--accent-blue)',
    border: 'none',
    padding: 0,
    textDecoration: 'underline',
  },
};

export function Button({
  variant = 'primary',
  children,
  icon,
  style,
  ...rest
}: ButtonProps) {
  return (
    <button
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 'var(--space-2)',
        padding: 'var(--space-2) var(--space-4)',
        borderRadius: 'var(--radius-md)',
        fontSize: 'var(--font-size-sm)',
        fontWeight: 600,
        transition: 'opacity 0.15s',
        ...variantStyles[variant],
        ...style,
      }}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
}
