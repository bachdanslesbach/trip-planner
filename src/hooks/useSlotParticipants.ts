import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import type { SlotParticipant } from '@/types/db'

/**
 * Renvoie la liste des participations pour TOUS les créneaux.
 * On charge tout d'un coup (la table reste petite) puis on filtre côté UI.
 */
export function useAllSlotParticipants() {
  return useQuery({
    queryKey: ['slot_participants'],
    queryFn: async (): Promise<SlotParticipant[]> => {
      const { data, error } = await supabase.from('slot_participants').select('*')
      if (error) throw error
      return (data ?? []) as SlotParticipant[]
    },
  })
}

export function useToggleParticipation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (params: {
      schedule_slot_id: string
      member_id: string
      currentlyParticipating: boolean
    }) => {
      if (params.currentlyParticipating) {
        const { error } = await supabase
          .from('slot_participants')
          .delete()
          .eq('schedule_slot_id', params.schedule_slot_id)
          .eq('member_id', params.member_id)
        if (error) throw error
      } else {
        const row = {
          schedule_slot_id: params.schedule_slot_id,
          member_id: params.member_id,
        }
        const { error } = await supabase
          .from('slot_participants')
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          .insert(row as any)
        if (error) throw error
      }
    },
    onMutate: async (params) => {
      await qc.cancelQueries({ queryKey: ['slot_participants'] })
      const previous = qc.getQueryData<SlotParticipant[]>(['slot_participants']) ?? []
      let next: SlotParticipant[]
      if (params.currentlyParticipating) {
        next = previous.filter(
          (p) =>
            !(p.schedule_slot_id === params.schedule_slot_id && p.member_id === params.member_id),
        )
      } else {
        next = [
          ...previous,
          {
            id: 'optimistic-' + Date.now(),
            schedule_slot_id: params.schedule_slot_id,
            member_id: params.member_id,
            created_at: new Date().toISOString(),
          },
        ]
      }
      qc.setQueryData(['slot_participants'], next)
      return { previous }
    },
    onError: (_e, _vars, ctx) => {
      if (ctx?.previous) qc.setQueryData(['slot_participants'], ctx.previous)
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['slot_participants'] })
    },
  })
}

/**
 * Hook pour activer la sync realtime sur la table slot_participants.
 * À monter dans App (en complément de useRealtimeSync).
 */
export function useSlotParticipantsRealtime() {
  const qc = useQueryClient()
  useEffect(() => {
    const channel = supabase
      .channel('slot-participants-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'slot_participants' }, () => {
        qc.invalidateQueries({ queryKey: ['slot_participants'] })
      })
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [qc])
}
