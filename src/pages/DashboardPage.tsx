import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Lock, Download, FileSpreadsheet, FileJson, Map as MapIcon, Sparkles } from 'lucide-react'
import { useItems } from '@/hooks/useItems'
import { useMember } from '@/hooks/useMember'
import { useMyVotes } from '@/hooks/useVotes'
import { useScheduleSlots } from '@/hooks/useSchedule'
import { MemberBadge } from '@/components/ui/MemberBadge'
import { useToast } from '@/components/ui/Toast'
import { SLOTS, SLOT_LABELS, formatDayFr, todayIso } from '@/lib/helpers'
import { useTripDays } from '@/hooks/useTripConfig'
import { downloadJson, downloadVotesCsv, downloadItemsCsv } from '@/lib/exporter'
import type { Category, Item, ScheduleSlot } from '@/types/db'

const CATEGORY_LABELS: Record<Category, string> = {
  activity: 'Activités',
  film: 'Films',
  dish: 'Plats',
  game: 'Jeux',
  restaurant: 'Restaurants',
  custom: 'Autres',
}

export function DashboardPage() {
  const { memberId, member } = useMember()
  const activities = useItems('activity')
  const films = useItems('film')
  const dishes = useItems('dish')
  const games = useItems('game')
  const restaurants = useItems('restaurant')
  const { data: myVotes } = useMyVotes(memberId)
  const { data: slots } = useScheduleSlots()
  const today = todayIso()
  const TRIP_DAYS = useTripDays()
  const isDuringTrip = TRIP_DAYS.includes(today)

  const allItems = useMemo(() => [
    ...(activities.data ?? []),
    ...(restaurants.data ?? []),
    ...(films.data ?? []),
    ...(dishes.data ?? []),
    ...(games.data ?? []),
  ], [activities.data, restaurants.data, films.data, dishes.data, games.data])

  const myVotesArray = useMemo(() => Array.from(myVotes?.values() ?? []), [myVotes])

  const stats = useMemo(() => {
    if (!myVotes || myVotes.size === 0) return null
    const total = myVotes.size
    const avg = myVotesArray.reduce((s, v) => s + v.score, 0) / total
    return { total, avg }
  }, [myVotes, myVotesArray])

  const loves = useMemo(() => {
    return myVotesArray
      .filter((v) => v.score === 4)
      .map((v) => allItems.find((i) => i.id === v.item_id))
      .filter((i): i is NonNullable<typeof i> => !!i)
  }, [myVotesArray, allItems])

  const nopes = useMemo(() => {
    return myVotesArray
      .filter((v) => v.score === 0)
      .map((v) => allItems.find((i) => i.id === v.item_id))
      .filter((i): i is NonNullable<typeof i> => !!i)
  }, [myVotesArray, allItems])

  const unvotedAll = useMemo(() => {
    if (!memberId) return []
    return allItems.filter((i) => !myVotes?.has(i.id))
  }, [allItems, myVotes, memberId])
  const unvoted = useMemo(() => unvotedAll.slice(0, 8), [unvotedAll])

  const mineAdded = useMemo(() => {
    return allItems.filter((i) => i.added_by === memberId)
  }, [allItems, memberId])

  const topByCategory = useMemo(() => {
    const result: Record<Category, typeof allItems> = {
      activity: [], film: [], dish: [], game: [], restaurant: [], custom: [],
    }
    for (const cat of Object.keys(result) as Category[]) {
      result[cat] = allItems
        .filter((i) => i.category === cat && i.stats.vote_count > 0)
        .sort((a, b) => b.stats.avg_score - a.stats.avg_score)
        .slice(0, 5)
    }
    return result
  }, [allItems])

  const todaySlots = useMemo(() => {
    if (!isDuringTrip || !slots) return []
    return slots.filter((s) => s.day === today)
  }, [slots, today, isDuringTrip])

  if (!memberId || !member) {
    return <div className="px-4 py-8 text-center text-ardoise-soft">Choisis ton prénom.</div>
  }

  return (
    <div className="px-4 py-4 space-y-5">
      <header className="flex items-center gap-3">
        <MemberBadge name={member.name} color={member.display_color} size="lg" />
        <div>
          <h2 className="font-serif text-2xl text-mer">{member.name}</h2>
          <p className="text-sm text-ardoise-soft">
            {stats
              ? `${stats.total} vote${stats.total > 1 ? 's' : ''} · moyenne ${stats.avg.toFixed(1)}/4`
              : 'Tu n\'as pas encore voté.'}
          </p>
        </div>
      </header>

      {isDuringTrip && (
        <TodayCard today={today} todaySlots={todaySlots} allItems={allItems} />
      )}

      <div className="grid grid-cols-2 gap-2">
        <Link
          to="/carte"
          className="bg-white rounded-2xl p-3 border border-sable/40 flex items-center gap-2.5 hover:shadow-sm transition-shadow"
        >
          <span className="bg-mer text-white p-2 rounded-lg shrink-0">
            <MapIcon className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <div className="font-serif text-base text-ardoise leading-tight">Carte</div>
            <div className="text-[11px] text-ardoise-soft">Tous les lieux sur la côte d'Albâtre</div>
          </div>
        </Link>
        <Link
          to="/analyse"
          className="bg-white rounded-2xl p-3 border border-sable/40 flex items-center gap-2.5 hover:shadow-sm transition-shadow"
        >
          <span className="bg-bocage text-white p-2 rounded-lg shrink-0">
            <Sparkles className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <div className="font-serif text-base text-ardoise leading-tight">Analyse</div>
            <div className="text-[11px] text-ardoise-soft">Consensus, clivages, suggestions</div>
          </div>
        </Link>
      </div>

      {unvotedAll.length > 0 && (
        <Section title={`À noter · ${unvotedAll.length}`}>
          <div className="bg-white rounded-2xl border border-sable/40 overflow-hidden">
            <div className="p-3 space-y-1.5">
              {unvoted.map((i) => (
                <Link
                  key={i.id}
                  to={categoryPath(i.category)}
                  className="block text-sm text-ardoise hover:text-mer"
                >
                  · {i.title} <span className="text-xs text-ardoise-soft">— {CATEGORY_LABELS[i.category]}</span>
                </Link>
              ))}
            </div>
            <Link
              to="/a-noter"
              className="block text-center px-3 py-2.5 bg-mer/5 text-mer text-xs font-medium border-t border-sable/40 hover:bg-mer/10 transition-colors"
            >
              {unvotedAll.length > unvoted.length
                ? `Voir les ${unvotedAll.length} idées à noter →`
                : 'Voter sur tous →'}
            </Link>
          </div>
        </Section>
      )}

      {loves.length > 0 && (
        <Section title={`Tes coups de cœur · ${loves.length}`}>
          <ul className="bg-white rounded-2xl p-3 border border-sable/40 space-y-1.5">
            {loves.map((i) => (
              <li key={i.id} className="text-sm text-ardoise">
                ★ {i.title}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {nopes.length > 0 && (
        <Section title={`Ce que tu refuses · ${nopes.length}`}>
          <ul className="bg-white rounded-2xl p-3 border border-sable/40 space-y-1.5">
            {nopes.map((i) => (
              <li key={i.id} className="text-sm text-ardoise-soft">
                ✗ {i.title}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {mineAdded.length > 0 && (
        <Section title={`Tes ajouts · ${mineAdded.length}`}>
          <ul className="bg-white rounded-2xl p-3 border border-sable/40 space-y-1.5">
            {mineAdded.map((i) => (
              <li key={i.id} className="text-sm text-ardoise">
                + {i.title}
              </li>
            ))}
          </ul>
        </Section>
      )}

      <ExportSection />

      <div>
        <h3 className="font-serif text-lg text-mer mb-2">Top 5 collectif</h3>
        {(['activity', 'restaurant', 'film', 'dish', 'game'] as Category[]).map((cat) => (
          topByCategory[cat].length > 0 && (
            <div key={cat} className="mb-3">
              <div className="text-xs uppercase tracking-wider text-ardoise-soft mb-1">
                {CATEGORY_LABELS[cat]}
              </div>
              <ul className="bg-white rounded-2xl p-3 border border-sable/40 space-y-1">
                {topByCategory[cat].map((i, idx) => (
                  <li key={i.id} className="text-sm flex items-center justify-between gap-2">
                    <span className="text-ardoise">
                      <span className="text-ardoise-soft mr-1">{idx + 1}.</span>
                      {i.title}
                    </span>
                    <span className="text-xs font-semibold text-mer">
                      {i.stats.avg_score.toFixed(1)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )
        ))}
      </div>
    </div>
  )
}

function ExportSection() {
  const toast = useToast()
  const [busy, setBusy] = useState<string | null>(null)

  const run = async (label: string, fn: () => Promise<void>) => {
    setBusy(label)
    try {
      await fn()
      toast.show({ title: 'Téléchargé', description: `Fichier ${label} prêt.` })
    } catch (e) {
      toast.show({ title: 'Erreur export', description: String(e), variant: 'error' })
    } finally {
      setBusy(null)
    }
  }

  return (
    <div>
      <h3 className="font-serif text-lg text-mer mb-2">Exporter les données</h3>
      <div className="bg-white rounded-2xl p-3 border border-sable/40 space-y-2">
        <p className="text-xs text-ardoise-soft px-1 pb-1">
          Pour analyser hors-ligne ou avec une IA. Snapshot des votes, items et planning à l'instant T.
        </p>
        <ExportBtn
          icon={<FileSpreadsheet className="w-4 h-4" />}
          label="Votes (CSV)"
          hint="Une ligne par vote, contexte complet. Pivots Excel/Sheets."
          busy={busy === 'votes.csv'}
          onClick={() => run('votes.csv', downloadVotesCsv)}
        />
        <ExportBtn
          icon={<FileSpreadsheet className="w-4 h-4" />}
          label="Items + notes par personne (CSV)"
          hint="Une ligne par item, colonne par votant. Tableau croisé direct."
          busy={busy === 'items.csv'}
          onClick={() => run('items.csv', downloadItemsCsv)}
        />
        <ExportBtn
          icon={<FileJson className="w-4 h-4" />}
          label="Tout (JSON)"
          hint="Snapshot structuré complet. À donner à un LLM pour analyse."
          busy={busy === 'tout.json'}
          onClick={() => run('tout.json', downloadJson)}
        />
      </div>
    </div>
  )
}

function ExportBtn({ icon, label, hint, busy, onClick }: {
  icon: React.ReactNode
  label: string
  hint: string
  busy: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className="w-full flex items-start gap-3 p-2 rounded-lg hover:bg-pierre transition-colors text-left disabled:opacity-50"
    >
      <span className="text-mer mt-0.5">
        {busy ? <Download className="w-4 h-4 animate-pulse" /> : icon}
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-medium text-ardoise">{label}</span>
        <span className="block text-[11px] text-ardoise-soft">{hint}</span>
      </span>
    </button>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="font-serif text-lg text-mer mb-2">{title}</h3>
      {children}
    </div>
  )
}

function TodayCard({ today, todaySlots, allItems }: {
  today: string
  todaySlots: ScheduleSlot[]
  allItems: Array<Item & { stats: { vote_count: number; avg_score: number; loves: number; nopes: number; positives: number; item_id: string } }>
}) {
  const itemsById = useMemo(() => {
    const m = new Map<string, Item>()
    allItems.forEach((i) => m.set(i.id, i))
    return m
  }, [allItems])

  return (
    <Link
      to="/calendrier"
      className="block bg-mer text-white rounded-2xl p-4 shadow-md hover:shadow-lg transition-shadow"
    >
      <div className="text-[10px] uppercase tracking-wider font-semibold opacity-80">
        Aujourd'hui
      </div>
      <div className="font-serif text-xl capitalize mb-3">
        {formatDayFr(today)}
      </div>
      <div className="space-y-1.5">
        {SLOTS.map((slot) => {
          const entries = todaySlots.filter((s) => s.slot === slot)
          if (entries.length === 0) return null
          return (
            <div key={slot} className="flex items-start gap-2 text-sm">
              <span className="font-semibold w-20 shrink-0 opacity-90">
                {SLOT_LABELS[slot]}
              </span>
              <div className="flex-1 min-w-0 space-y-0.5">
                {entries.map((entry) => {
                  const item = entry.item_id ? itemsById.get(entry.item_id) : null
                  return (
                    <div key={entry.id} className="flex items-start gap-1">
                      {entry.is_locked && <Lock className="w-3 h-3 mt-0.5 shrink-0 opacity-70" />}
                      <span>{item ? item.title : entry.note}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
        {todaySlots.length === 0 && (
          <p className="text-sm opacity-80 italic">Rien de prévu aujourd'hui — toucher pour planifier.</p>
        )}
      </div>
    </Link>
  )
}

function categoryPath(c: Category): string {
  switch (c) {
    case 'activity': return '/activites'
    case 'film': return '/films'
    case 'dish': return '/cuisine'
    case 'game': return '/jeux'
    case 'restaurant': return '/restaurants'
    case 'custom': return '/idees'
  }
}
