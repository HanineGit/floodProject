import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

interface Props {
  serie: { heure: string; pluie_mm: number; maree_m: number }[];
}

function formatHeure(iso: string): string {
  const d = new Date(iso);
  const jours = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
  return `${jours[d.getDay()]} ${d.getHours().toString().padStart(2, '0')}h`;
}

export function GraphiquePluieMaree({ serie }: Props) {
  const data = serie.map((p) => ({
    heure: formatHeure(p.heure),
    pluie: Number(p.pluie_mm.toFixed(1)),
    maree: Number(p.maree_m.toFixed(2)),
  }));

  return (
    <div style={{ width: '100%', height: 300 }}>
      <ResponsiveContainer>
        <ComposedChart data={data} margin={{ top: 20, right: 20, left: 20, bottom: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border-light)" />
          <XAxis dataKey="heure" tick={{ fontSize: 10, fill: 'var(--text-secondary)' }} interval={Math.floor(data.length / 8)} />
          <YAxis
            yAxisId="pluie"
            orientation="left"
            tick={{ fontSize: 10, fill: 'var(--accent-blue)' }}
            label={{ value: 'Pluie (mm/h)', angle: -90, position: 'insideLeft', fill: 'var(--accent-blue)', fontSize: 11 }}
          />
          <YAxis
            yAxisId="maree"
            orientation="right"
            tick={{ fontSize: 10, fill: '#b06000' }}
            label={{ value: 'Marée (m)', angle: 90, position: 'insideRight', fill: '#b06000', fontSize: 11 }}
          />
          <Tooltip contentStyle={{ fontSize: 12 }} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar yAxisId="pluie" dataKey="pluie" name="Pluie (mm)" fill="var(--accent-blue)" radius={[2, 2, 0, 0]} />
          <Line yAxisId="maree" type="monotone" dataKey="maree" name="Marée (m)" stroke="#b06000" strokeWidth={2} dot={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
