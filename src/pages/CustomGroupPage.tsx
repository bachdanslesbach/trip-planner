import { useMemo, useState } from 'react'
import { useParams, Link, Navigate } from 'react-router-dom'
import { ArrowLeft, Sparkles } from 'lucide-react'
import { ActivityCard } from '@/components/ActivityCard'
import { SortToggle, type SortMode } from '@/components/ui/SortToggle'
import { ActivityListSkeleton } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { useItems } from '@/hooks/useItems'
import { useMember } from '@/hooks/useMember'
import { useMyVotes } from '@/hooks/useVotes'
import { pluralize } from '@/lib/helpers'

export function CustomGroupPage() {
  const { groupName } = useParams<{ groupName: string }>()
  const [sort, setSort] = useState<SortMode>('recent')
  const { memberId } = useMember()
  const { data: items, isLoading } = useItems('custom')
  const { data: myVotes } = useMyVotes(memberId)

  if (!groupName) return <Navigate to="/idees" replace />
  const decoded = decodeURIComponent(groupName)

  const filtered = useMemo(() => {
    if (!items) return []
    return items
      .filter((i) => i.subcategory === decoded)
      .sort((a, b) => {
        if (sort === 'popular') return b.stats.avg_score - a.stats.avg_score
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      })
  }, [items, decoded, sort])

  return (
    <div className="px-4 py-4 space-y-4">
      <Link
        to="/idees"
        className="inline-flex items-center gap-1 text-xs text-ardoise-soft hover:text-mer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Retour aux idées
      </Link>
      <div className="flex items-center gap-3">
        <span className="bg-ardoise text-white p-3 rounded-xl">
          <Sparkles className="w-6 h-6" />
        </span>
        <div>
          <h2 className="font-serif text-2xl text-mer">{decoded}</h2>
          <p className="text-sm text-ardoise-soft mt-0.5">
            {pluralize(filtered.length, 'idée', 'idées')} · groupe perso
          </p>
        </div>
      </div>

      {filtered.length > 1 && <SortToggle value={sort} onChange={setSort} />}

      {isLoading && <ActivityListSkeleton count={3} />}

      <div className="space-y-3">
        {filtered.map((item) => (
          <ActivityCard
            key={item.id}
            item={item}
            myVote={myVotes?.get(item.id)}
            memberId={memberId}
          />
        ))}
      </div>

      {!isLoading && filtered.length === 0 && (
        <EmptyState
          icon={<Sparkles className="w-6 h-6" />}
          title={`Aucun item dans "${decoded}"`}
          message="Le groupe est vide pour le moment."
          cta={{ label: 'Ajouter une idée', to: '/ajouter' }}
        />
      )}
    </div>
  )
}
