import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Users, Users2, MessageCircleMore, MapPin, TrendingUp, Scale } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useItems } from '@/hooks/useItems'
import { useAllVotes } from '@/hooks/useVotes'
import { useFamilyMembers } from '@/hooks/useMember'
import { useScheduleSlots } from '@/hooks/useSchedule'
import { MemberBadge } from '@/components/ui/MemberBadge'
import { haversineKm } from '@/lib/helpers'
import type { Item, Vote, FamilyMember } from '@/types/db'

interface ItemWithExtras extends Item {
  scores: number[]
  voterIds: Set<string>
  votesByMember: Map<string, number>
  avg: number
  min: number
  max: number
  spread: number
  stats: { vote_count: number; avg_score: number }
}

export function AnalysePage() {
  const { t } = useTranslation()
  const { data: items, isLoading: itemsLoading } = useItems()
  const { data: votes, isLoading: votesLoading } = useAllVotes()
  const { data: members } = useFamilyMembers()
  const { data: scheduleSlots } = useScheduleSlots()
  const [weightByEngagement, setWeightByEngagement] = useState(false)

  const voters: FamilyMember[] = useMemo(() => (members ?? []).filter((m) => m.is_voter), [members])
  const totalVoters = voters.length

  // Engagement weight per member : how many items they've voted on, normalized
  // to the most-engaged member. Clamped to [0.5, 1] so a low-engagement vote
  // still counts noticeably (light weighting, not silencing).
  const engagementWeights = useMemo(() => {
    const counts = new Map<string, number>()
    for (const v of votes ?? []) {
      counts.set(v.member_id, (counts.get(v.member_id) ?? 0) + 1)
    }
    const maxCount = Math.max(1, ...Array.from(counts.values()))
    const w = new Map<string, number>()
    for (const [mid, c] of counts) {
      w.set(mid, 0.5 + 0.5 * (c / maxCount))
    }
    return w
  }, [votes])

  const weightedAvg = (itemVotes: Array<{ member_id: string; score: number }>) => {
    if (itemVotes.length === 0) return 0
    if (!weightByEngagement) {
      return itemVotes.reduce((s, v) => s + v.score, 0) / itemVotes.length
    }
    let total = 0
    let weights = 0
    for (const v of itemVotes) {
      const w = engagementWeights.get(v.member_id) ?? 1
      total += v.score * w
      weights += w
    }
    return weights > 0 ? total / weights : 0
  }

  const itemsByIdEx = useMemo(() => {
    const m = new Map<string, ItemWithExtras>()
    for (const i of items ?? []) {
      const itemVotes = (votes ?? []).filter((v) => v.item_id === i.id)
      const scores = itemVotes.map((v) => v.score)
      const voterIds = new Set(itemVotes.map((v) => v.member_id))
      const votesByMember = new Map(itemVotes.map((v) => [v.member_id, v.score]))
      const avg = weightedAvg(itemVotes)
      m.set(i.id, {
        ...i,
        scores,
        voterIds,
        votesByMember,
        avg,
        min: scores.length > 0 ? Math.min(...scores) : 0,
        max: scores.length > 0 ? Math.max(...scores) : 0,
        spread: scores.length > 0 ? Math.max(...scores) - Math.min(...scores) : 0,
        stats: { vote_count: scores.length, avg_score: avg },
      })
    }
    return m
  }, [items, votes, weightByEngagement, engagementWeights])

  const allEx: ItemWithExtras[] = useMemo(() => Array.from(itemsByIdEx.values()), [itemsByIdEx])

  // Tous ensemble : tout le monde a voté ET personne en dessous de 3
  // → idéal pour journées en groupe complet (suggérer repas dehors)
  const tousEnsemble = useMemo(() => {
    return allEx
      .filter((i) => i.scores.length === totalVoters && i.min >= 3)
      .sort((a, b) => b.avg - a.avg)
  }, [allEx, totalVoters])

  // Sous-groupe enthousiaste : au moins 3 personnes ont mis 4
  // → idéal pour scinder le groupe (les autres restent à la maison cuisiner)
  const sousGroupes = useMemo(() => {
    return allEx
      .filter((i) => i.scores.filter((s) => s === 4).length >= 3)
      .filter((i) => !tousEnsemble.includes(i))
      .sort((a, b) => {
        const aLoves = a.scores.filter((s) => s === 4).length
        const bLoves = b.scores.filter((s) => s === 4).length
        if (aLoves !== bLoves) return bLoves - aLoves
        return b.avg - a.avg
      })
      .slice(0, 15)
  }, [allEx, tousEnsemble])

  // À diviser : ≥1 vote à 4 ET ≥1 vote à 0
  // → pas un drame, mais à clarifier qui vient
  const aDiviser = useMemo(() => {
    return allEx
      .filter((i) => i.scores.length >= 3 && i.max === 4 && i.min === 0)
      .filter((i) => !sousGroupes.includes(i))
      .sort((a, b) => b.spread - a.spread)
  }, [allEx, sousGroupes])

  // Localisation : items proches qui ne sont pas encore au planning
  const scheduledItemIds = useMemo(() => {
    const s = new Set<string>()
    scheduleSlots?.forEach((sl) => sl.item_id && s.add(sl.item_id))
    return s
  }, [scheduleSlots])

  const proximityHints = useMemo(() => {
    const hints: Array<{
      base: ItemWithExtras
      nearby: Array<{ item: ItemWithExtras; km: number }>
    }> = []
    const scheduledWithCoords = allEx.filter(
      (i) => scheduledItemIds.has(i.id) && i.latitude != null && i.longitude != null,
    )
    const candidates = allEx.filter(
      (i) =>
        !scheduledItemIds.has(i.id) &&
        i.latitude != null &&
        i.longitude != null &&
        i.category !== 'film' &&
        i.category !== 'dish' &&
        i.category !== 'game',
    )
    for (const base of scheduledWithCoords) {
      const nearby = candidates
        .map((c) => ({
          item: c,
          km: haversineKm(
            { latitude: base.latitude!, longitude: base.longitude! },
            { latitude: c.latitude!, longitude: c.longitude! },
          ),
        }))
        .filter(({ km }) => km <= 8 && km > 0.1) // ≤ 8 km, exclu même endroit
        .sort((a, b) => b.item.avg - a.item.avg || a.km - b.km)
        .slice(0, 3)
      if (nearby.length > 0) {
        hints.push({ base, nearby })
      }
    }
    return hints
  }, [allEx, scheduledItemIds])

  // Items bien notés non encore programmés (Top à programmer)
  const topToSchedule = useMemo(() => {
    return allEx
      .filter(
        (i) =>
          !scheduledItemIds.has(i.id) &&
          i.scores.length >= 3 &&
          i.avg >= 3 &&
          i.category !== 'film' &&
          i.category !== 'dish' &&
          i.category !== 'game',
      )
      .sort((a, b) => b.avg - a.avg)
      .slice(0, 8)
  }, [allEx, scheduledItemIds])

  if (itemsLoading || votesLoading) {
    return (
      <div className="px-4 py-8 text-center text-ardoise-soft text-sm">{t('common.loading')}</div>
    )
  }

  return (
    <div className="px-4 py-4 space-y-6">
      <div>
        <h2 className="font-serif text-2xl text-mer">{t('analyse.title')}</h2>
        <p className="text-sm text-ardoise-soft mt-0.5">{t('analyse.subtitle')}</p>
      </div>

      <label className="flex items-start gap-2 bg-white rounded-xl p-3 border border-sable/40 cursor-pointer">
        <input
          type="checkbox"
          checked={weightByEngagement}
          onChange={(e) => setWeightByEngagement(e.target.checked)}
          className="mt-0.5"
        />
        <span className="flex-1">
          <span className="inline-flex items-center gap-1.5 font-medium text-ardoise text-sm">
            <Scale className="w-3.5 h-3.5 text-mer" />
            {t('analyse.weightByEngagement')}
          </span>
          <span className="block text-[11px] text-ardoise-soft mt-0.5">
            {t('analyse.weightByEngagementHint')}
          </span>
        </span>
      </label>

      <Section
        icon={<Users className="w-4 h-4" />}
        title={`Tous ensemble · ${tousEnsemble.length}`}
        subtitle="Toute la famille est partante — programmer ensemble, repas dehors envisageable"
      >
        {tousEnsemble.length === 0 ? (
          <Empty>
            Aucun item pour l'instant. Il faut que les {totalVoters} votants aient tous noté ≥ 3.
          </Empty>
        ) : (
          <ItemList items={tousEnsemble} accent="bocage" votes={votes} members={members} />
        )}
      </Section>

      <Section
        icon={<Users2 className="w-4 h-4" />}
        title={`Sous-groupe enthousiaste · ${sousGroupes.length}`}
        subtitle="≥ 3 personnes ont noté 4 → l'équipe peut y aller, les autres restent à la maison cuisiner"
      >
        {sousGroupes.length === 0 ? (
          <Empty>Pas encore d'équipe identifiée. Il faut au moins 3 votes à 4 sur le même item.</Empty>
        ) : (
          <ItemList items={sousGroupes} accent="mer" votes={votes} members={members} showTeam />
        )}
      </Section>

      <Section
        icon={<MessageCircleMore className="w-4 h-4" />}
        title={`À diviser · ${aDiviser.length}`}
        subtitle="Désaccord net — clarifier qui vient ou laisser les enthousiastes y aller"
      >
        {aDiviser.length === 0 ? (
          <Empty>Pas de désaccord franc actuellement.</Empty>
        ) : (
          <ItemList items={aDiviser} accent="terracotta" votes={votes} members={members} showSpread showTeam />
        )}
      </Section>

      <Section
        icon={<MapPin className="w-4 h-4" />}
        title="À grouper sur le même jour"
        subtitle="Activités proches d'un item déjà programmé"
      >
        {proximityHints.length === 0 ? (
          <Empty>
            Programme d'abord quelques activités au calendrier — je te suggérerai ensuite ce qui est à côté.
          </Empty>
        ) : (
          <div className="space-y-3">
            {proximityHints.map(({ base, nearby }) => (
              <div key={base.id} className="bg-white rounded-2xl p-3 border border-sable/40">
                <div className="text-xs text-ardoise-soft">À côté de</div>
                <div className="font-medium text-ardoise">{base.title}</div>
                <div className="mt-2 space-y-1.5">
                  {nearby.map(({ item, km }) => (
                    <Link
                      key={item.id}
                      to={`/item/${item.id}`}
                      className="flex items-center justify-between gap-2 text-sm group"
                    >
                      <span className="flex-1 min-w-0 text-ardoise group-hover:text-mer truncate">
                        · {item.title}
                      </span>
                      <span className="text-[10px] text-ardoise-soft shrink-0">
                        {km.toFixed(1)} km
                        {item.stats.vote_count > 0 && (
                          <span className="ml-1.5 font-semibold text-mer">{item.stats.avg_score.toFixed(1)}</span>
                        )}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>

      <Section
        icon={<TrendingUp className="w-4 h-4" />}
        title="Top à programmer"
        subtitle="Activités bien notées qui ne sont pas encore au planning"
      >
        {topToSchedule.length === 0 ? (
          <Empty>Soit tout est déjà programmé, soit les votes ne sont pas assez denses.</Empty>
        ) : (
          <ItemList items={topToSchedule} accent="mer" votes={votes} members={members} />
        )}
      </Section>
    </div>
  )
}

function Section({
  icon,
  title,
  subtitle,
  children,
}: {
  icon: React.ReactNode
  title: string
  subtitle?: string
  children: React.ReactNode
}) {
  return (
    <section>
      <div className="mb-2">
        <h3 className="font-serif text-lg text-mer inline-flex items-center gap-1.5">
          <span className="text-mer">{icon}</span>
          {title}
        </h3>
        {subtitle && <p className="text-xs text-ardoise-soft">{subtitle}</p>}
      </div>
      {children}
    </section>
  )
}

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-white/50 rounded-xl p-3 text-xs text-ardoise-soft italic border border-sable/40">
      {children}
    </div>
  )
}

function ItemList({
  items,
  accent,
  votes,
  members,
  showSpread,
  showTeam,
}: {
  items: ItemWithExtras[]
  accent: 'bocage' | 'mer' | 'terracotta'
  votes: Vote[] | undefined
  members: FamilyMember[] | undefined
  showSpread?: boolean
  /** Affiche les membres qui ont noté 4 comme "équipe potentielle". */
  showTeam?: boolean
}) {
  const membersById = new Map((members ?? []).map((m) => [m.id, m]))
  const accentClass =
    accent === 'bocage' ? 'border-l-bocage' :
    accent === 'mer' ? 'border-l-mer' :
    'border-l-terracotta'
  return (
    <div className="space-y-2">
      {items.map((item) => {
        const itemVotes = (votes ?? []).filter((v) => v.item_id === item.id).sort((a, b) => b.score - a.score)
        const team = showTeam
          ? itemVotes
              .filter((v) => v.score === 4)
              .map((v) => membersById.get(v.member_id))
              .filter((m): m is FamilyMember => !!m)
          : []
        return (
          <Link
            key={item.id}
            to={`/item/${item.id}`}
            className={`block bg-white rounded-xl p-3 border border-sable/40 border-l-4 ${accentClass} hover:shadow-sm transition-shadow`}
          >
            <div className="flex items-baseline justify-between gap-2">
              <div className="font-medium text-ardoise flex-1 min-w-0">{item.title}</div>
              <div className="text-sm font-semibold text-mer shrink-0">
                {item.avg.toFixed(1)}
                {showSpread && (
                  <span className="text-[10px] text-terracotta font-normal ml-1">
                    écart {item.spread}
                  </span>
                )}
              </div>
            </div>
            {item.location && (
              <div className="text-[11px] text-ardoise-soft mt-0.5">{item.location}</div>
            )}
            {showTeam && team.length > 0 && (
              <div className="mt-2 inline-flex items-center gap-1.5 bg-bocage/10 text-bocage rounded-full pl-1 pr-2 py-0.5 text-[11px]">
                <span className="font-semibold">Équipe :</span>
                <div className="flex -space-x-1.5">
                  {team.map((m) => (
                    <MemberBadge key={m.id} name={m.name} color={m.display_color} size="sm" />
                  ))}
                </div>
                <span>{team.map((m) => m.name).join(', ')}</span>
              </div>
            )}
            <div className="flex flex-wrap gap-1.5 mt-2">
              {itemVotes.map((v) => {
                const m = membersById.get(v.member_id)
                if (!m) return null
                return (
                  <span
                    key={v.id}
                    className="inline-flex items-center gap-1 text-[10px] bg-pierre rounded-full pl-0.5 pr-1.5"
                  >
                    <MemberBadge name={m.name} color={m.display_color} size="sm" />
                    <span>{m.name}</span>
                    <span className="font-semibold ml-0.5">{v.score}</span>
                  </span>
                )
              })}
            </div>
          </Link>
        )
      })}
    </div>
  )
}

