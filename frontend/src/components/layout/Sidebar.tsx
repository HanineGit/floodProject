import { NavLink } from 'react-router-dom';
import {
  Home,
  Map,
  TrendingUp,
  Globe,
  Radar,
  FileText,
  Palette,
  Shield,
} from 'lucide-react';

const sections = [
  {
    title: 'Vue générale',
    items: [{ label: 'Accueil', to: '/', icon: Home }],
  },
  {
    title: 'Douala',
    items: [
      { label: 'Quartiers', to: '/quartiers', icon: Map },
      { label: 'Prévision 72 h', to: '/prevision', icon: TrendingUp },
      { label: 'Projection 2050', to: '/projection', icon: Globe },
    ],
  },
  {
    title: 'Extrême-Nord',
    items: [{ label: 'Observation radar', to: '/radar', icon: Radar }],
  },
  {
    title: 'Référence',
    items: [
      { label: 'Méthode et données', to: '/methodologie', icon: FileText },
      { label: 'Système de design', to: '/design', icon: Palette },
    ],
  },
  {
    title: 'Équipe',
    items: [{ label: 'Administration', to: '/admin', icon: Shield }],
  },
];

export function Sidebar() {
  return (
    <aside
      style={{
        width: 'var(--sidebar-width)',
        backgroundColor: 'var(--bg-sidebar)',
        color: 'var(--text-inverse)',
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100vh',
        padding: 'var(--space-4) 0',
        flexShrink: 0,
      }}
    >
      <div
        style={{
          padding: '0 var(--space-4) var(--space-6)',
          borderBottom: '1px solid rgba(255,255,255,0.1)',
          marginBottom: 'var(--space-4)',
        }}
      >
        <div style={{ fontSize: 'var(--font-size-xl)', fontWeight: 700 }}>
          floodProject
        </div>
        <div
          style={{
            fontSize: 'var(--font-size-xs)',
            color: 'var(--text-sidebar)',
            marginTop: '2px',
          }}
        >
          Douala · Extrême-Nord
        </div>
      </div>

      <nav style={{ flex: 1, overflowY: 'auto' }}>
        {sections.map((section) => (
          <div key={section.title} style={{ marginBottom: 'var(--space-4)' }}>
            <div
              style={{
                fontSize: '11px',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                color: 'var(--text-tertiary)',
                padding: '0 var(--space-4) var(--space-2)',
                fontWeight: 600,
              }}
            >
              {section.title}
            </div>
            {section.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  style={({ isActive }) => ({
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-3)',
                    padding: 'var(--space-2) var(--space-4)',
                    color: isActive ? 'var(--text-inverse)' : 'var(--text-sidebar)',
                    backgroundColor: isActive
                      ? 'rgba(11, 87, 208, 0.3)'
                      : 'transparent',
                    borderLeft: isActive
                      ? '3px solid var(--accent-blue)'
                      : '3px solid transparent',
                    fontSize: 'var(--font-size-sm)',
                    transition: 'background-color 0.15s',
                  })}
                >
                  <Icon size={16} />
                  {item.label}
                </NavLink>
              );
            })}
          </div>
        ))}
      </nav>
    </aside>
  );
}
