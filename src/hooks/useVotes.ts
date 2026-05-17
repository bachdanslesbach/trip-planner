import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Vote } from '@/types/db'

export function useMyVotes(memberId: string | null) {
  return useQuery({
    queryKey: ['votes', 'mine', memberId],
    queryFn: async (): Promise<Map<string, Vote>> => {
      if (!memberId) return new Map()
      const { data, error } = await supabase
        .from('votes')
        .select('*')
        .eq('member_id', memberId)
      if (error) throw error
      const votes = (data ?? []) as Vote[]
      return new Map(votes.map((v) => [v.item_id, v]))
    },
    enabled: !!memberId,
  })
}

export function useVotesForItem(itemId: string) {
  return useQuery({
    queryKey: ['votes', 'item', itemId],
    queryFn: async (): Promise<Vote[]> => {
      const { data, error } = await supabase
        .from('votes')
        .select('*')
        .eq('item_id', itemId)
      if (error) throw error
      return (data ?? []) as Vote[]
    },
  })
}

export function useAllVotes() {
  return useQuery({
    queryKey: ['votes', 'all'],
    queryFn: async (): Promise<Vote[]> => {
      const { data, error } = await supabase.from('votes').select('*')
      if (error) throw error
      return (data ?? []) as Vote[]
    },
  })
}

interface CastVoteInput {
  memberId: string
  itemId: string
  score: number
}

interface SetCommentInput {
  memberId: string
  itemId: string
  comment: string | null
}

export function useCastVote() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ memberId, itemId, score }: CastVoteInput) => {
      const payload = {
        member_id: memberId,
        item_id: itemId,
        score,
        updated_at: new Date().toISOString(),
      }
      const { data, error } = await supabase
        .from('votes')
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .upsert(payload as any, { onConflict: 'member_id,item_id' })
        .select()
        .single()
      if (error) throw error
      return data as Vote
    },
    onMutate: async ({ memberId, itemId, score }) => {
      await qc.cancelQueries({ queryKey: ['votes', 'mine', memberId] })
      const previous = qc.getQueryData<Map<string, Vote>>(['votes', 'mine', memberId])
      const next = new Map(previous ?? [])
      const existing = next.get(itemId)
      next.set(itemId, {
        id: existing?.id ?? 'optimistic',
        member_id: memberId,
        item_id: itemId,
        score,
        comment: existing?.comment ?? null,
        created_at: existing?.created_at ?? new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      qc.setQueryData(['votes', 'mine', memberId], next)
      return { previous }
    },
    onError: (_err, vars, ctx) => {
      if (ctx?.previous) {
        qc.setQueryData(['votes', 'mine', vars.memberId], ctx.previous)
      }
    },
    onSettled: (_data, _err, vars) => {
      qc.invalidateQueries({ queryKey: ['votes', 'mine', vars.memberId] })
      qc.invalidateQueries({ queryKey: ['items'] })
      qc.invalidateQueries({ queryKey: ['unvoted_count', vars.memberId] })
    },
  })
}

/**
 * Met à jour le commentaire d'un vote existant. Suppose qu'un vote a déjà
 * été enregistré pour ce (member, item) — pour l'instant l'UI n'expose la
 * popover qu'après le premier slide.
 */
export function useSetVoteComment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ memberId, itemId, comment }: SetCommentInput) => {
      const trimmed = comment?.trim() || null
      const { data, error } = await supabase
        .from('votes')
        .update({ comment: trimmed, updated_at: new Date().toISOString() })
        .eq('member_id', memberId)
        .eq('item_id', itemId)
        .select()
        .single()
      if (error) throw error
      return data as Vote
    },
    onSettled: (_data, _err, vars) => {
      qc.invalidateQueries({ queryKey: ['votes', 'mine', vars.memberId] })
      qc.invalidateQueries({ queryKey: ['votes', 'item', vars.itemId] })
    },
  })
}
