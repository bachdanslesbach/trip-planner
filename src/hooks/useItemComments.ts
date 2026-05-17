import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import type { ItemComment } from '@/types/db'

export function useItemComments(itemId: string | null) {
  return useQuery({
    queryKey: ['item_comments', itemId],
    queryFn: async (): Promise<ItemComment[]> => {
      if (!itemId) return []
      const { data, error } = await supabase
        .from('item_comments')
        .select('*')
        .eq('item_id', itemId)
        .order('created_at', { ascending: true })
      if (error) throw error
      return (data ?? []) as ItemComment[]
    },
    enabled: !!itemId,
  })
}

export function useAddComment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (params: { itemId: string; memberId: string; body: string }) => {
      const row = {
        item_id: params.itemId,
        member_id: params.memberId,
        body: params.body.trim(),
      }
      const { error } = await supabase
        .from('item_comments')
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .insert(row as any)
      if (error) throw error
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['item_comments', vars.itemId] })
    },
  })
}

export function useEditComment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (params: { commentId: string; itemId: string; body: string }) => {
      const { error } = await supabase
        .from('item_comments')
        .update({ body: params.body.trim(), updated_at: new Date().toISOString() })
        .eq('id', params.commentId)
      if (error) throw error
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['item_comments', vars.itemId] })
    },
  })
}

export function useDeleteComment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (params: { commentId: string; itemId: string }) => {
      const { error } = await supabase
        .from('item_comments')
        .delete()
        .eq('id', params.commentId)
      if (error) throw error
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['item_comments', vars.itemId] })
    },
  })
}

/**
 * Realtime sync sur item_comments (à monter dans App).
 */
export function useItemCommentsRealtime() {
  const qc = useQueryClient()
  useEffect(() => {
    const channel = supabase
      .channel('item-comments-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'item_comments' }, (payload) => {
        const itemId =
          (payload.new as { item_id?: string } | null)?.item_id ??
          (payload.old as { item_id?: string } | null)?.item_id
        if (itemId) {
          qc.invalidateQueries({ queryKey: ['item_comments', itemId] })
        } else {
          qc.invalidateQueries({ queryKey: ['item_comments'] })
        }
      })
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [qc])
}
