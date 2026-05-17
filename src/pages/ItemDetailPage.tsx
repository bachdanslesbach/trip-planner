import { useMemo } from 'react'
import { Link, useParams, Navigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { ActivityCard } from '@/components/ActivityCard'
import { ItemDiscussion } from '@/components/ItemDiscussion'
import { useItems } from '@/hooks/useItems'
import { useMember } from '@/hooks/useMember'
import { useMyVotes } from '@/hooks/useVotes'

function categoryLabel(c: string): string {
  switch (c) {
    case 'activity': return 'Activités'
    case 'film': return 'Films'
    case 'dish': return 'Cuisine'
    case 'game': return 'Jeux'
    case 'restaurant': return 'Restaurants'
    default: return 'Items'
  }
}

function categoryPath(c: string): string {
  switch (c) {
    case 'activity': return '/activites'
    case 'film': return '/films'
    case 'dish': return '/cuisine'
    case 'game': return '/jeux'
    case 'restaurant': return '/restaurants'
    default: return '/activites'
  }
}

export function ItemDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { memberId } = useMember()
  const { data: items, isLoading } = useItems()
  const { data: myVotes } = useMyVotes(memberId)

  const item = useMemo(() => items?.find((i) => i.id === id), [items, id])

  if (!id) return <Navigate to="/activites" replace />

  return (
    <div className="px-4 py-4 space-y-4">
      {item ? (
        <>
          <Link
            to={categoryPath(item.category)}
            className="inline-flex items-center gap-1 text-xs text-ardoise-soft hover:text-mer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Retour aux {categoryLabel(item.category)}
          </Link>
          <ActivityCard
            item={item}
            myVote={myVotes?.get(item.id)}
            memberId={memberId}
            hideDiscussLink
          />
          <ItemDiscussion itemId={item.id} />
        </>
      ) : isLoading ? (
        <p className="text-center text-ardoise-soft py-8">Chargement…</p>
      ) : (
        <div className="text-center py-12 space-y-2">
          <p className="text-sm text-ardoise-soft">Cet item n'existe pas (ou plus).</p>
          <Link to="/activites" className="text-sm text-mer underline">
            Retour aux activités
          </Link>
        </div>
      )}
    </div>
  )
}
