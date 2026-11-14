import type { ReactNode } from 'react'

type Props<T> = {
  query: { isLoading: boolean; isError: boolean; error: unknown; data: T | undefined }
  vide?: (data: T) => boolean
  children: (data: T) => ReactNode
}

/** Gère les trois états obligatoires (chargement, vide, erreur) pour toute requête. */
export default function Etat<T>({ query, vide, children }: Props<T>) {
  if (query.isLoading) {
    return (
      <p role="status" className="p-4 text-xs text-brand-ink3">
        Chargement…
      </p>
    )
  }
  if (query.isError) {
    const msg = query.error instanceof Error ? query.error.message : 'Erreur inconnue'
    return (
      <p role="alert" className="p-4 text-xs text-risk-eleve">
        Impossible de charger les données : {msg}. Vérifiez que l’API est démarrée.
      </p>
    )
  }
  if (query.data === undefined || (vide && vide(query.data))) {
    return <p className="p-4 text-xs text-brand-ink3">Aucune donnée disponible pour le moment.</p>
  }
  return <>{children(query.data)}</>
}
