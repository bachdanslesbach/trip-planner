import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import type { Category, Item, ItemVoteStats } from '@/types/db'

export interface ItemWithStats extends Item {
  stats: ItemVoteStats
}

async function fetchItemsWithStats(category?: Category): Promise<ItemWithStats[]> {
  let query = supabase.from('items').select('*')
  if (category) query = query.eq('category', category)
  const { data: itemsRaw, error } = await query
  if (error) throw error
  const items = (itemsRaw ?? []) as Item[]

  const { data: statsRaw, error: statsError } = await supabase
    .from('item_vote_stats')
    .select('*')
  if (statsError) throw statsError
  const stats = (statsRaw ?? []) as ItemVoteStats[]

  const statsMap = new Map(stats.map((s) => [s.item_id, s]))
  return items.map((i) => ({
    ...i,
    stats: statsMap.get(i.id) ?? {
      item_id: i.id,
      vote_count: 0,
      avg_score: 0,
      loves: 0,
      nopes: 0,
      positives: 0,
    },
  }))
}

export function useItems(category?: Category) {
  return useQuery({
    queryKey: ['items', category ?? 'all'],
    queryFn: () => fetchItemsWithStats(category),
  })
}

export function useDeleteItem() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (itemId: string) => {
      const { error } = await supabase.from('items').delete().eq('id', itemId)
      if (error) throw error
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['items'] })
      qc.invalidateQueries({ queryKey: ['schedule_slots'] })
      qc.invalidateQueries({ queryKey: ['unvoted_count'] })
    },
  })
}

/**
 * Abonnement Realtime : invalide les caches items/votes quand un changement arrive.
 * À monter une fois dans l'app, pas dans chaque page.
 */
export function useRealtimeSync() {
  const qc = useQueryClient()
  useEffect(() => {
    const channel = supabase
      .channel('vacances-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'votes' }, () => {
        qc.invalidateQueries({ queryKey: ['items'] })
        qc.invalidateQueries({ queryKey: ['votes'] })
        qc.invalidateQueries({ queryKey: ['unvoted_count'] })
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'items' }, () => {
        qc.invalidateQueries({ queryKey: ['items'] })
        qc.invalidateQueries({ queryKey: ['unvoted_count'] })
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'schedule_slots' }, () => {
        qc.invalidateQueries({ queryKey: ['schedule_slots'] })
      })
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [qc])
}
