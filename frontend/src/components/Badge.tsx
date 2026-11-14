import { NIVEAU_LABEL, type Niveau } from '../lib/format'

const STYLES: Record<Niveau, string> = {
  faible: 'bg-risk-faibleBg text-slate-700 border-risk-faibleBorder',
  modere: 'bg-risk-modereBg text-amber-900 border-risk-modereBorder',
  eleve: 'bg-risk-eleveBg text-red-900 border-risk-eleveBorder',
}

/** Niveau de risque : libellé + motif, jamais la couleur seule. */
export default function Badge({ niveau }: { niveau: Niveau }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs font-semibold ${STYLES[niveau]}`}
    >
      <span className={`h-2.5 w-2.5 rounded-sm pattern-${niveau}`} aria-hidden="true" />
      {NIVEAU_LABEL[niveau]}
    </span>
  )
}
