import {
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import type { PointProjection } from '../../types/projection';

interface Props {
  trajectoire: PointProjection[];
  anneeSelectionnee: number;
}

export function TrajectoireNiveauMer({ trajectoire, anneeSelectionnee }: Props) {
  const data = trajectoire.map((p) => ({
    annee: p.annee,
    mediane: p.montee_mediane_m,
    basse: p.montee_basse_m,
    haute: p.montee_haute_m,
    incertitude: p.montee_haute_m,
    baseIncertitude: p.montee_basse_m,
  }));

  return (
    <div style={{ width: '100%', height: 280 }}>
      <ResponsiveContainer>
        <ComposedChart data={data} margin={{ top: 20, right: 20, left: 10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border-light)" />
          <XAxis dataKey="annee" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
          <YAxis
            tick={{ fontSize: 11, fill: 'var(--text-secondary)' }}
            label={{ value: 'm', angle: -90, position: 'insideLeft', fill: 'var(--text-secondary)', fontSize: 11 }}
          />
          <Tooltip
            formatter={(value: unknown, name: unknown) => {
              const v = typeof value === 'number' ? value : 0;
              const n = String(name);
              if (n === 'mediane') return [`${v} m`, 'Médiane'];
              if (n === 'incertitude') return [`${v} m`, 'Haute'];
              return [`${v}`, n];
            }}
            labelFormatter={(annee) => `Année ${annee}`}
            contentStyle={{ fontSize: 12 }}
          />
          <Area
            type="monotone"
            dataKey="incertitude"
            stroke="none"
            fill="var(--accent-light)"
            fillOpacity={0.6}
          />
          <Line
            type="monotone"
            dataKey="mediane"
            stroke="var(--accent-blue)"
            strokeWidth={2}
            dot={false}
            name="mediane"
          />
          <ReferenceLine x={anneeSelectionnee} stroke="var(--text-primary)" strokeDasharray="4 4" label={{ value: `${anneeSelectionnee}`, position: 'top', fontSize: 11 }} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
