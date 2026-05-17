import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { ScheduleSlot, Slot } from '@/types/db'

export function useScheduleSlots() {
  return useQuery({
    queryKey: ['schedule_slots'],
    queryFn: async (): Promise<ScheduleSlot[]> => {
      const { data, error } = await supabase
        .from('schedule_slots')
        .select('*')
        .order('day')
        .order('slot')
      if (error) throw error
      return (data ?? []) as ScheduleSlot[]
    },
  })
}

export function useAssignItemToSlot() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (params: { day: string; slot: Slot; itemId: string }) => {
      const row = {
        day: params.day,
        slot: params.slot,
        item_id: params.itemId,
      }
      const { data, error } = await supabase
        .from('schedule_slots')
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .insert(row as any)
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['schedule_slots'] })
    },
  })
}

/**
 * Ajoute plusieurs items au même créneau en une seule mutation (menu maison).
 */
export function useAssignItemsToSlot() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (params: { day: string; slot: Slot; itemIds: string[] }) => {
      const rows = params.itemIds.map((itemId) => ({
        day: params.day,
        slot: params.slot,
        item_id: itemId,
      }))
      const { error } = await supabase
        .from('schedule_slots')
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .insert(rows as any)
      if (error) throw error
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['schedule_slots'] })
    },
  })
}

/**
 * Crée un créneau "note" (sans item_id) — utilisé pour les pique-niques.
 */
export function useAddNoteToSlot() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (params: { day: string; slot: Slot; note: string }) => {
      const row = {
        day: params.day,
        slot: params.slot,
        note: params.note,
        item_id: null,
      }
      const { error } = await supabase
        .from('schedule_slots')
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .insert(row as any)
      if (error) throw error
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['schedule_slots'] })
    },
  })
}

export function useRemoveSlotEntry() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('schedule_slots').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['schedule_slots'] })
    },
  })
}
