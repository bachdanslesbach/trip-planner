import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'

/**
 * Renvoie le nombre d'items que l'utilisateur courant n'a pas encore notés.
 * Optimisé : deux comptes head-only au lieu de tout charger.
 */
export function useUnvotedCount(memberId: string | null) {
  return useQuery({
    queryKey: ['unvoted_count', memberId],
    queryFn: async (): Promise<number> => {
      if (!memberId) return 0
      const [itemsResult, votesResult] = await Promise.all([
        supabase.from('items').select('id', { count: 'exact', head: true }),
        supabase.from('votes').select('id', { count: 'exact', head: true }).eq('member_id', memberId),
      ])
      const total = itemsResult.count ?? 0
      const voted = votesResult.count ?? 0
      return Math.max(0, total - voted)
    },
    enabled: !!memberId,
    staleTime: 30 * 1000,
  })
}
