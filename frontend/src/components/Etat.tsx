/*
 * Copyright (c) - All Rights Reserved.
 * 
 * See the LICENSE file for more information.
 */

import type { ReactNode } from 'react'

type Props<T> = {
  query: { isLoading: boolean; isError: boolean; error: unknown; data: T | undefined }
  vide?: (data: T) => boolean
  children: (data: T) => ReactNode
}

export default function Etat<T>({ query, vide, children }: Props<T>) {
  if (query.isLoading) return <p role="status">Chargement…</p>
  if (query.isError) {
    const msg = query.error instanceof Error ? query.error.message : 'Erreur inconnue'
    return <p role="alert">Une erreur est survenue : {msg}</p>
  }
  if (query.data === undefined || (vide && vide(query.data))) {
    return <p>Aucune donnée disponible.</p>
  }
  return <>{children(query.data)}</>
}