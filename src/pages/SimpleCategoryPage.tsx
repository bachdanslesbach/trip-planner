import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ActivityCard } from '@/components/ActivityCard'
import { SortToggle, type SortMode } from '@/components/ui/SortToggle'
import { ActivityListSkeleton } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { Film, UtensilsCrossed, Utensils } from 'lucide-react'
import { useItems } from '@/hooks/useItems'
import { useMember } from '@/hooks/useMember'
import { useMyVotes } from '@/hooks/useVotes'
import { pluralize } from '@/lib/helpers'
import type { Category } from '@/types/db'

interface SimpleCategoryPageProps {
  category: Category
}

function getCategoryConfig(category: Category): { titleKey: string; emptyKey: string; icon: React.ReactNode } {
  switch (category) {
    case 'film':
      return { titleKey: 'categoryPage.filmsTitle', emptyKey: 'categoryPage.filmsEmpty', icon: <Film className="w-6 h-6" /> }
    case 'dish':
      return { titleKey: 'categoryPage.dishesTitle', emptyKey: 'categoryPage.dishesEmpty', icon: <UtensilsCrossed className="w-6 h-6" /> }
    case 'restaurant':
      return { titleKey: 'categoryPage.restaurantsTitle', emptyKey: 'categoryPage.restaurantsEmpty', icon: <Utensils className="w-6 h-6" /> }
    default:
      return { titleKey: 'categoryPage.generic', emptyKey: 'categoryPage.generic', icon: null }
  }
}

export function SimpleCategoryPage({ category }: SimpleCategoryPageProps) {
  const { t } = useTranslation()
  const [sort, setSort] = useState<SortMode>('recent')
  const { memberId } = useMember()
  const { data: items, isLoading } = useItems(category)
  const { data: myVotes } = useMyVotes(memberId)
  const config = getCategoryConfig(category)

  const sorted = useMemo(() => {
    if (!items) return []
    return [...items].sort((a, b) => {
      if (sort === 'popular') {
        return b.stats.avg_score - a.stats.avg_score
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    })
  }, [items, sort])

  return (
    <div className="px-4 py-4 space-y-4">
      <div>
        <h2 className="font-serif text-2xl text-mer">{t(config.titleKey)}</h2>
        <p className="text-sm text-ardoise-soft mt-0.5">
          {pluralize(items?.length ?? 0, 'idée', 'idées')}
        </p>
      </div>

      {(items?.length ?? 0) > 1 && <SortToggle value={sort} onChange={setSort} />}

      {isLoading && <ActivityListSkeleton count={3} />}

      <div className="space-y-3">
        {sorted.map((item) => (
          <ActivityCard
            key={item.id}
            item={item}
            myVote={myVotes?.get(item.id)}
            memberId={memberId}
          />
        ))}
      </div>

      {!isLoading && sorted.length === 0 && (
        <EmptyState
          icon={config.icon ?? undefined}
          title={t(config.emptyKey)}
          message={t('categoryPage.lance')}
          cta={{ label: t('common.add'), to: '/ajouter' }}
        />
      )}
    </div>
  )
}
