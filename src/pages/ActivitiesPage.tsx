import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ActivityCard } from '@/components/ActivityCard'
import { Chip } from '@/components/ui/Chip'
import { SortToggle, type SortMode } from '@/components/ui/SortToggle'
import { ActivityListSkeleton } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { useItems } from '@/hooks/useItems'
import { useMember } from '@/hooks/useMember'
import { useMyVotes } from '@/hooks/useVotes'
import { SUBCATEGORY_ORDER } from '@/lib/helpers'

export function ActivitiesPage() {
  const { t } = useTranslation()
  const [subcat, setSubcat] = useState<string | null>(null)
  const [sort, setSort] = useState<SortMode>('recent')
  const { memberId } = useMember()
  const { data: items, isLoading } = useItems('activity')
  const { data: myVotes } = useMyVotes(memberId)

  const subcategories = useMemo(() => {
    const set = new Set<string>()
    items?.forEach((i) => i.subcategory && set.add(i.subcategory))
    const order = SUBCATEGORY_ORDER.filter((s) => set.has(s))
    Array.from(set).forEach((s) => { if (!order.includes(s)) order.push(s) })
    return order
  }, [items])

  const filtered = useMemo(() => {
    if (!items) return []
    let result = subcat ? items.filter((i) => i.subcategory === subcat) : items
    result = [...result].sort((a, b) => {
      if (sort === 'popular') {
        return b.stats.avg_score - a.stats.avg_score
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    })
    return result
  }, [items, subcat, sort])

  return (
    <div className="px-4 py-4 space-y-4">
      <div>
        <h2 className="font-serif text-2xl text-mer">{t('activities.title')}</h2>
        <p className="text-sm text-ardoise-soft mt-0.5">
          {t('activities.subtitle', { count: items?.length ?? 0 })}
        </p>
      </div>

      <div className="space-y-2">
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 scrollbar-none">
          <Chip active={subcat === null} onClick={() => setSubcat(null)}>
            {t('activities.all')}
          </Chip>
          {subcategories.map((s) => (
            <Chip key={s} active={subcat === s} onClick={() => setSubcat(s)}>
              {s}
            </Chip>
          ))}
        </div>

        <SortToggle value={sort} onChange={setSort} />
      </div>

      {isLoading && <ActivityListSkeleton count={4} />}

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
          title={subcat ? t('activities.emptyInSubcat', { subcat }) : t('activities.empty')}
          message={subcat ? t('activities.tryOther') : t('activities.emptyMessage')}
          cta={!subcat ? { label: t('activities.addOne'), to: '/ajouter' } : undefined}
        />
      )}
    </div>
  )
}
