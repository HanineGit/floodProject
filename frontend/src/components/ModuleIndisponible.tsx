import { Link } from 'react-router-dom'
import { useZone } from '../context/ZoneContext'

/** Affiché quand le module n'existe pas pour la zone choisie. */
export default function ModuleIndisponible({
  module,
  zoneCible,
  lien,
}: {
  module: string
  zoneCible: 'DLA' | 'EXN'
  lien: string
}) {
  const { zone, setZoneCode } = useZone()
  const nomCible = zoneCible === 'DLA' ? 'Douala' : 'Extrême-Nord'
  return (
    <div role="status" className="rounded-md border border-brand-line bg-white p-6 text-sm">
      <h2 className="font-barlow text-lg font-bold text-brand-ink">
        « {module} » n’est pas disponible pour {zone?.nom ?? 'cette zone'}
      </h2>
      <p className="mt-2 max-w-xl text-xs leading-relaxed text-brand-ink2">
        Ce module repose sur des données qui n’existent que pour {nomCible}. La chaîne de
        traitement est la même pour les deux zones : seule la configuration change.
      </p>
      <Link
        to={lien}
        onClick={() => setZoneCode(zoneCible)}
        className="mt-4 inline-block rounded bg-brand-blue px-4 py-2 text-xs font-semibold text-white hover:bg-brand-blueHover"
      >
        Passer à {nomCible}
      </Link>
    </div>
  )
}
