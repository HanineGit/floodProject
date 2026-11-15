import { useQuery } from '@tanstack/react-query'
import { api } from '../services/api'
import { useZone } from '../context/ZoneContext'

/** Si `code` est omis, on utilise la zone choisie dans l'en-tête. */
function useCode(code?: string): string | undefined {
  const { zone } = useZone()
  return code ?? zone?.code
}

export function useHealth() {
  return useQuery({ queryKey: ['health'], queryFn: api.health, retry: 0, refetchInterval: 60_000 })
}

export function useQuartiers(code?: string) {
  const c = useCode(code)
  return useQuery({
    queryKey: ['quartiers', c],
    queryFn: () => api.quartiers(c!),
    enabled: !!c,
  })
}

export function useQuartierDetail(id: number | null) {
  return useQuery({
    queryKey: ['quartier', id],
    queryFn: () => api.quartier(id!),
    enabled: id !== null,
  })
}

export function usePrevisions(horizon: 24 | 48 | 72, code?: string) {
  const c = useCode(code)
  return useQuery({
    queryKey: ['previsions', c, horizon],
    queryFn: () => api.previsions(c!, horizon),
    enabled: !!c,
  })
}

export function usePrevisionQuartier(id: number | null) {
  return useQuery({
    queryKey: ['prevision-quartier', id],
    queryFn: () => api.previsionQuartier(id!),
    enabled: id !== null,
  })
}

export function useFenetresCritiques(code?: string) {
  const c = useCode(code)
  return useQuery({
    queryKey: ['fenetres', c],
    queryFn: () => api.fenetresCritiques(c!),
    enabled: !!c,
  })
}

export function useEvenements(code?: string) {
  const c = useCode(code)
  return useQuery({
    queryKey: ['evenements', c],
    queryFn: () => api.evenements(c!),
    enabled: !!c,
  })
}

export function useProjections(annee: number, ssp: string, actif: boolean) {
  return useQuery({
    queryKey: ['projections', annee, ssp],
    queryFn: () => api.projections(annee, ssp),
    enabled: actif,
    retry: 0,
  })
}

export function useEmprise(id: number | null) {
  return useQuery({
    queryKey: ['emprise', id],
    queryFn: () => api.emprise(id!),
    enabled: id !== null,
    retry: 0,
  })
}

export function useImagesEvenement(id: number | null) {
  return useQuery({
    queryKey: ['images', id],
    queryFn: () => api.imagesEvenement(id!),
    enabled: id !== null,
    retry: 0,
  })
}

export function useValidation(id: number | null) {
  return useQuery({
    queryKey: ['validation', id],
    queryFn: () => api.validation(id!),
    enabled: id !== null,
    retry: 0,
  })
}
