/*
 * Copyright (c) - All Rights Reserved.
 * 
 * See the LICENSE file for more information.
 */

import { useQuery } from '@tanstack/react-query'
import { api } from '../services/api'
import { useZone } from '../context/ZoneContext'

export function useQuartiers() {
  const { zone } = useZone()
  return useQuery({
    queryKey: ['quartiers', zone?.code],
    queryFn: () => api.quartiers(zone!.code),
    enabled: !!zone,
  })
}

export function usePrevisions(horizon: 24 | 48 | 72) {
  const { zone } = useZone()
  return useQuery({
    queryKey: ['previsions', zone?.code, horizon],
    queryFn: () => api.previsions(zone!.code, horizon),
    enabled: !!zone,
  })
}

export function useEvenements() {
  const { zone } = useZone()
  return useQuery({
    queryKey: ['evenements', zone?.code],
    queryFn: () => api.evenements(zone!.code),
    enabled: !!zone,
  })
}