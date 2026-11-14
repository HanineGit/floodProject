/*
 * Copyright (c) - All Rights Reserved.
 * 
 * See the LICENSE file for more information.
 */

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api, type Zone } from '../services/api'

type ZoneCtx = {
  zone: Zone | undefined
  zones: Zone[]
  setZoneCode: (code: string) => void
  isLoading: boolean
  isError: boolean
}

const Ctx = createContext<ZoneCtx | null>(null)

export function ZoneProvider({ children }: { children: ReactNode }) {
  const q = useQuery({ queryKey: ['zones'], queryFn: api.zones })
  const [code, setZoneCode] = useState<string>('DLA')

  const value = useMemo<ZoneCtx>(() => {
    const zones = q.data ?? []
    return {
      zones,
      zone: zones.find((z) => z.code === code) ?? zones[0],
      setZoneCode,
      isLoading: q.isLoading,
      isError: q.isError,
    }
  }, [q.data, q.isLoading, q.isError, code])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useZone(): ZoneCtx {
  const c = useContext(Ctx)
  if (!c) throw new Error('useZone doit être utilisé dans ZoneProvider')
  return c
}