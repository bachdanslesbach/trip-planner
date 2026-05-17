import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo } from 'react'
import { supabase } from '@/lib/supabase'
import { computeTripDays, DEFAULT_HOME_COORDS } from '@/lib/helpers'
import type { TripConfig } from '@/types/db'

/**
 * Loads the single trip config row. If none exists, returns null
 * (the SetupWizard will be shown).
 */
export function useTripConfig() {
  return useQuery({
    queryKey: ['trip_config'],
    queryFn: async (): Promise<TripConfig | null> => {
      const { data, error } = await supabase
        .from('trip_config')
        .select('*')
        .limit(1)
        .maybeSingle()
      if (error) throw error
      return (data ?? null) as TripConfig | null
    },
    staleTime: 60 * 1000,
  })
}

export interface CreateTripInput {
  name: string
  start_date: string
  end_date: string
  location?: string
  home_latitude?: number
  home_longitude?: number
  language: 'fr' | 'en'
}

export function useCreateTrip() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: CreateTripInput) => {
      const row = {
        name: input.name,
        start_date: input.start_date,
        end_date: input.end_date,
        location: input.location ?? null,
        home_latitude: input.home_latitude ?? null,
        home_longitude: input.home_longitude ?? null,
        language: input.language,
        singleton: true,
      }
      const { data, error } = await supabase
        .from('trip_config')
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .insert(row as any)
        .select()
        .single()
      if (error) throw error
      return data as TripConfig
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['trip_config'] })
    },
  })
}

export function useUpdateTrip() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (params: { id: string; patch: Partial<CreateTripInput> }) => {
      const { error } = await supabase
        .from('trip_config')
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .update(params.patch as any)
        .eq('id', params.id)
      if (error) throw error
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['trip_config'] })
    },
  })
}

/** Trip day list computed from the configured start/end dates. */
export function useTripDays(): string[] {
  const { data: config } = useTripConfig()
  return useMemo(
    () => (config ? computeTripDays(config.start_date, config.end_date) : []),
    [config?.start_date, config?.end_date],
  )
}

/** Home base coordinates (config-provided or fallback default). */
export function useHomeCoords(): { latitude: number; longitude: number } {
  const { data: config } = useTripConfig()
  return useMemo(() => {
    if (config?.home_latitude != null && config?.home_longitude != null) {
      return { latitude: config.home_latitude, longitude: config.home_longitude }
    }
    return DEFAULT_HOME_COORDS
  }, [config?.home_latitude, config?.home_longitude])
}

/** Realtime sync on trip_config (mount once at app root). */
export function useTripConfigRealtime() {
  const qc = useQueryClient()
  useEffect(() => {
    const ch = supabase
      .channel('trip-config-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'trip_config' }, () => {
        qc.invalidateQueries({ queryKey: ['trip_config'] })
      })
      .subscribe()
    return () => {
      supabase.removeChannel(ch)
    }
  }, [qc])
}
