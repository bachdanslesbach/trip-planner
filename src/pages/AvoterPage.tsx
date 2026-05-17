import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Sparkles } from 'lucide-react'
import { ActivityCard } from '@/components/ActivityCard'
import { Chip } from '@/components/ui/Chip'
import { ActivityListSkeleton } from '@/components/ui/Skeleton'
import { useItems } from '@/hooks/useItems'
import { useMember } from '@/hooks/useMember'
import { useMyVotes } from '@/hooks/useVotes'
import { pluralize } from '@/lib/helpers'
import type { Category } from '@/types/db'

const CATEGORY_LABELS: Record<Category, string> = {
  activity: 'Activités',
  restaurant: 'Restaurants',
  dish: 'Cuisine',
  game: 'Jeux',
  film: 'Films',
  custom: 'Groupes perso',
}

const CATEGORY_ORDER: Category[] = ['activity', 'restaurant', 'dish', 'game', 'film', 'custom']

export function AvoterPage() {
  const { memberId } = useMember()
  const { data: items, isLoading } = useItems()
  const { data: myVotes } = useMyVotes(memberId)
  const [filter, setFilter] = useState<Category | 'all'>('all')

  const unvoted = useMemo(() => {
    if (!items || !memberId) return []
    return items
      .filter((i) => !myVotes?.has(i.id))
      .sort((a, b) => {
        // Activités d'abord, puis restaurants, puis cuisine, etc., et par date desc à l'intérieur
        const ai = CATEGORY_ORDER.indexOf(a.category)
        const bi = CATEGORY_ORDER.indexOf(b.category)
        if (ai !== bi) return ai - bi
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      })
  }, [items, myVotes, memberId])

  const filtered = useMemo(() => {
    if (filter === 'all') return unvoted
    return unvoted.filter((i) => i.category === filter)
  }, [unvoted, filter])

  const countsByCategory = useMemo(() => {
    const m: Partial<Record<Category, number>> = {}
    for (const i of unvoted) {
      m[i.category] = (m[i.category] ?? 0) + 1
    }
    return m
  }, [unvoted])

  if (!memberId) {
    return (
      <div className="px-4 py-8 text-center text-ardoise-soft">Choisis ton prénom.</div>
    )
  }

  return (
    <div className="px-4 py-4 space-y-4">
      <div>
        <h2 className="font-serif text-2xl text-mer">À noter</h2>
        <p className="text-sm text-ardoise-soft mt-0.5">
          {unvoted.length === 0
            ? 'Tu as voté sur tout — bravo !'
            : `${pluralize(unvoted.length, 'idée', 'idées')} qui ${unvoted.length > 1 ? 'attendent' : 'attend'} ton avis`}
        </p>
      </div>

      {unvoted.length > 0 && CATEGORY_ORDER.filter((c) => (countsByCategory[c] ?? 0) > 0).length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 scrollbar-none">
          <Chip active={filter === 'all'} onClick={() => setFilter('all')}>
            Tout · {unvoted.length}
          </Chip>
          {CATEGORY_ORDER.filter((c) => (countsByCategory[c] ?? 0) > 0).map((c) => (
            <Chip key={c} active={filter === c} onClick={() => setFilter(c)}>
              {CATEGORY_LABELS[c]} · {countsByCategory[c]}
            </Chip>
          ))}
        </div>
      )}

      {isLoading && <ActivityListSkeleton count={3} />}

      {!isLoading && unvoted.length === 0 && (
        <div className="text-center py-12 space-y-3">
          <div className="mx-auto w-16 h-16 rounded-full bg-bocage/10 flex items-center justify-center text-bocage">
            <Sparkles className="w-8 h-8" />
          </div>
          <h3 className="font-serif text-xl text-mer">Tout est noté</h3>
          <p className="text-sm text-ardoise-soft">
            Tu peux <Link to="/calendrier" className="text-mer underline">remplir le calendrier</Link>{' '}
            ou <Link to="/ajouter" className="text-mer underline">proposer une idée</Link>.
          </p>
        </div>
      )}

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

      {!isLoading && filtered.length === 0 && unvoted.length > 0 && (
        <p className="text-center text-ardoise-soft py-8 italic text-sm">
          Aucun item à noter dans cette catégorie.
        </p>
      )}
    </div>
  )
}
