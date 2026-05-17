import { useMemo, useState } from 'react'
import { useItems } from '@/hooks/useItems'
import { useMember } from '@/hooks/useMember'
import { useMyVotes, useCastVote, useVotesForItem } from '@/hooks/useVotes'
import { useFamilyMembers } from '@/hooks/useMember'
import { VoteSlider } from '@/components/ui/VoteSlider'
import { MemberBadge } from '@/components/ui/MemberBadge'
import { SortToggle, type SortMode } from '@/components/ui/SortToggle'
import { ActivityListSkeleton } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { EditItemDialog } from '@/components/EditItemDialog'
import { useToast } from '@/components/ui/Toast'
import { pluralize } from '@/lib/helpers'
import { Dice5, Pencil } from 'lucide-react'
import { Users, Clock, Brain } from 'lucide-react'
import type { ItemWithStats } from '@/hooks/useItems'
import type { Vote } from '@/types/db'

export function GamesPage() {
  const [sort, setSort] = useState<SortMode>('recent')
  const { memberId } = useMember()
  const { data: items, isLoading } = useItems('game')
  const { data: myVotes } = useMyVotes(memberId)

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
        <h2 className="font-serif text-2xl text-mer">Jeux de société</h2>
        <p className="text-sm text-ardoise-soft mt-0.5">
          {pluralize(items?.length ?? 0, 'jeu', 'jeux')} · Pour les soirées
        </p>
      </div>

      {(items?.length ?? 0) > 1 && <SortToggle value={sort} onChange={setSort} />}

      {isLoading && <ActivityListSkeleton count={3} />}

      <div className="space-y-3">
        {sorted.map((item) => (
          <GameCard key={item.id} item={item} myVote={myVotes?.get(item.id)} memberId={memberId} />
        ))}
      </div>

      {!isLoading && sorted.length === 0 && (
        <EmptyState
          icon={<Dice5 className="w-6 h-6" />}
          title="Aucun jeu proposé"
          message="Ajoute un jeu que la famille pourrait apprécier."
          cta={{ label: 'Ajouter un jeu', to: '/ajouter' }}
        />
      )}
    </div>
  )
}

function GameCard({ item, myVote, memberId }: { item: ItemWithStats; myVote: Vote | undefined; memberId: string | null }) {
  const cast = useCastVote()
  const { data: votes } = useVotesForItem(item.id)
  const { data: members } = useFamilyMembers()
  const toast = useToast()
  const [editOpen, setEditOpen] = useState(false)

  const membersById = new Map((members ?? []).map((m) => [m.id, m]))
  const votesByScore = new Map<number, NonNullable<ReturnType<typeof membersById.get>>[]>()
  for (const v of (votes ?? [])) {
    const m = membersById.get(v.member_id)
    if (!m) continue
    if (!votesByScore.has(v.score)) votesByScore.set(v.score, [])
    votesByScore.get(v.score)!.push(m)
  }
  const sortedScores = Array.from(votesByScore.keys()).sort((a, b) => b - a)
  const addedByMember = item.added_by ? membersById.get(item.added_by) : null

  const players = item.meta?.players as string | undefined
  const difficulty = item.meta?.difficulty as string | undefined

  const colorForScore = (score: number) => {
    if (score === 4) return 'bg-bocage text-white border-bocage'
    if (score === 3) return 'bg-mer text-white border-mer'
    if (score === 2) return 'bg-sable text-ardoise border-sable'
    if (score === 1) return 'bg-terracotta/30 text-ardoise border-terracotta/40'
    return 'bg-terracotta text-white border-terracotta'
  }

  return (
    <article className="bg-white rounded-2xl p-4 shadow-sm border border-sable/40">
      <h3 className="font-serif text-lg leading-snug text-ardoise">{item.title}</h3>
      {addedByMember && (
        <div className="mt-1 inline-flex items-center gap-1 text-[10px] text-ardoise-soft">
          <span>Ajouté par</span>
          <MemberBadge name={addedByMember.name} color={addedByMember.display_color} size="sm" />
          <span className="font-medium" style={{ color: addedByMember.display_color ?? undefined }}>
            {addedByMember.name}
          </span>
        </div>
      )}
      {item.description && (
        <p className="text-sm text-ardoise-soft mt-1 mb-3 leading-relaxed">{item.description}</p>
      )}
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-ardoise-soft mb-3">
        {players && (
          <span className="inline-flex items-center gap-1">
            <Users className="w-3 h-3" /> {players}
          </span>
        )}
        {item.duration && (
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3 h-3" /> {item.duration}
          </span>
        )}
        {difficulty && (
          <span className="inline-flex items-center gap-1">
            <Brain className="w-3 h-3" /> {difficulty}
          </span>
        )}
      </div>

      <div className="pt-3 border-t border-sable/40 space-y-3">
        {memberId ? (
          <VoteSlider
            value={myVote?.score ?? null}
            onChange={(score) =>
              cast.mutate(
                { memberId, itemId: item.id, score },
                { onError: () => toast.show({ title: 'Erreur', variant: 'error' }) },
              )
            }
          />
        ) : (
          <p className="text-xs text-ardoise-soft italic">Choisis ton prénom pour voter.</p>
        )}
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="text-ardoise-soft">
            {item.stats.vote_count > 0 ? (
              <>
                <span className="font-semibold text-ardoise">{item.stats.avg_score.toFixed(1)}</span>
                <span className="text-ardoise-soft/70"> / 4 · {item.stats.vote_count} vote{item.stats.vote_count > 1 ? 's' : ''}</span>
              </>
            ) : (
              <span className="italic">Pas encore de votes</span>
            )}
          </span>
        </div>
        {sortedScores.length > 0 && (
          <div className="flex flex-col gap-1.5 text-[11px]">
            {sortedScores.map((score) => (
              <div
                key={score}
                className={`inline-flex items-center gap-1.5 rounded-full border pl-1.5 pr-2 py-1 self-start max-w-full flex-wrap ${colorForScore(score)}`}
              >
                <span className="font-bold w-3.5 text-center shrink-0">{score}</span>
                {votesByScore.get(score)!.map((m) => (
                  <span key={m.id} className="inline-flex items-center gap-1 shrink-0">
                    <MemberBadge name={m.name} color={m.display_color} size="sm" />
                    <span>{m.name}</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        )}
        {memberId && (
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="inline-flex items-center gap-1 text-xs text-ardoise-soft hover:text-mer transition-colors"
            title="Modifier ce jeu"
          >
            <Pencil className="w-3.5 h-3.5" />
            Modifier
          </button>
        )}
      </div>
      {editOpen && (
        <EditItemDialog item={item} open={editOpen} onOpenChange={setEditOpen} />
      )}
    </article>
  )
}
