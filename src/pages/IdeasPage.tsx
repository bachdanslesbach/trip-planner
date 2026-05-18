import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Film, UtensilsCrossed, Dice5, Utensils, Sparkles, Plus } from 'lucide-react'
import { useItems } from '@/hooks/useItems'
import { pluralize } from '@/lib/helpers'

export function IdeasPage() {
  const { t } = useTranslation()
  const films = useItems('film')
  const dishes = useItems('dish')
  const games = useItems('game')
  const restaurants = useItems('restaurant')
  const customs = useItems('custom')

  const builtinCards = [
    { to: '/restaurants', label: t('ideas.restaurants'), icon: Utensils, color: 'bg-mer', count: restaurants.data?.length ?? 0 },
    { to: '/cuisine', label: t('ideas.homeCooking'), icon: UtensilsCrossed, color: 'bg-terracotta', count: dishes.data?.length ?? 0 },
    { to: '/jeux', label: t('ideas.boardGames'), icon: Dice5, color: 'bg-bocage', count: games.data?.length ?? 0 },
    { to: '/films', label: t('ideas.filmsAndShows'), icon: Film, color: 'bg-mer-soft', count: films.data?.length ?? 0 },
  ]

  const customGroups = useMemo(() => {
    const counts = new Map<string, number>()
    for (const i of customs.data ?? []) {
      if (!i.subcategory) continue
      counts.set(i.subcategory, (counts.get(i.subcategory) ?? 0) + 1)
    }
    return Array.from(counts.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([name, count]) => ({ name, count }))
  }, [customs.data])

  return (
    <div className="px-4 py-4 space-y-4">
      <div>
        <h2 className="font-serif text-2xl text-mer">{t('ideas.title')}</h2>
        <p className="text-sm text-ardoise-soft mt-0.5">{t('ideas.subtitle')}</p>
      </div>
      <div className="grid grid-cols-1 gap-3">
        {builtinCards.map(({ to, label, icon: Icon, color, count }) => (
          <Link
            key={to}
            to={to}
            className="bg-white rounded-2xl p-4 shadow-sm border border-sable/40 flex items-center gap-4 hover:shadow-md transition-shadow"
          >
            <span className={`${color} text-white p-3 rounded-xl`}>
              <Icon className="w-6 h-6" />
            </span>
            <div className="flex-1">
              <div className="font-serif text-lg text-ardoise">{label}</div>
              <div className="text-xs text-ardoise-soft">{pluralize(count, 'idée', 'idées')}</div>
            </div>
          </Link>
        ))}

        {customGroups.map(({ name, count }) => (
          <Link
            key={name}
            to={`/groupe/${encodeURIComponent(name)}`}
            className="bg-white rounded-2xl p-4 shadow-sm border border-sable/40 flex items-center gap-4 hover:shadow-md transition-shadow"
          >
            <span className="bg-ardoise text-white p-3 rounded-xl">
              <Sparkles className="w-6 h-6" />
            </span>
            <div className="flex-1">
              <div className="font-serif text-lg text-ardoise">{name}</div>
              <div className="text-xs text-ardoise-soft">{pluralize(count, 'idée', 'idées')} · {t('ideas.customGroup')}</div>
            </div>
          </Link>
        ))}

        <Link
          to="/ajouter"
          className="bg-pierre rounded-2xl p-4 border-2 border-dashed border-sable flex items-center gap-4 text-ardoise-soft hover:border-mer/40 hover:text-mer transition-colors"
        >
          <span className="p-3 rounded-xl border border-current">
            <Plus className="w-6 h-6" />
          </span>
          <div className="flex-1">
            <div className="font-serif text-base">{t('ideas.createGroup')}</div>
            <div className="text-xs">{t('ideas.createGroupHint')}</div>
          </div>
        </Link>
      </div>
    </div>
  )
}
