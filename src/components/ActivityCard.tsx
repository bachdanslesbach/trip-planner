import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ExternalLink, MapPin, Clock, Euro, Lock, BabyIcon, Trash2, Pencil, MessageCircle } from 'lucide-react'
import { VoteSlider } from '@/components/ui/VoteSlider'
import { MemberBadge } from '@/components/ui/MemberBadge'
import { VoteCommentPopover } from '@/components/ui/VoteCommentPopover'
import { EditItemDialog } from '@/components/EditItemDialog'
import { babyFriendlyLabel, cn } from '@/lib/helpers'
import { useCastVote, useVotesForItem, useSetVoteComment } from '@/hooks/useVotes'
import { useFamilyMembers } from '@/hooks/useMember'
import { useDeleteItem } from '@/hooks/useItems'
import { useToast } from '@/components/ui/Toast'
import type { ItemWithStats } from '@/hooks/useItems'
import type { Vote } from '@/types/db'

interface ActivityCardProps {
  item: ItemWithStats
  myVote: Vote | undefined
  memberId: string | null
  compact?: boolean
  /** Sur la page détail, on n'affiche pas le lien "Voir / discuter" qui boucle. */
  hideDiscussLink?: boolean
}

export function ActivityCard({ item, myVote, memberId, compact = false, hideDiscussLink = false }: ActivityCardProps) {
  const { t } = useTranslation()
  const cast = useCastVote()
  const setComment = useSetVoteComment()
  const deleteItem = useDeleteItem()
  const { data: votes } = useVotesForItem(item.id)
  const { data: members } = useFamilyMembers()
  const toast = useToast()
  const canDelete = !item.is_seed && item.added_by === memberId
  const [editOpen, setEditOpen] = useState(false)

  const membersById = new Map((members ?? []).map((m) => [m.id, m]))

  // Grouper les votes par score décroissant pour la visualisation
  // "qui a voté quoi"
  const votesByScore = new Map<number, NonNullable<ReturnType<typeof membersById.get>>[]>()
  for (const v of (votes ?? [])) {
    const m = membersById.get(v.member_id)
    if (!m) continue
    if (!votesByScore.has(v.score)) votesByScore.set(v.score, [])
    votesByScore.get(v.score)!.push(m)
  }
  const sortedScores = Array.from(votesByScore.keys()).sort((a, b) => b - a)

  const comments = (votes ?? [])
    .filter((v) => v.comment && v.member_id !== memberId)
    .map((v) => ({ vote: v, member: membersById.get(v.member_id) }))
    .filter((c): c is { vote: Vote; member: NonNullable<typeof c.member> } => !!c.member)

  const addedByMember = item.added_by ? membersById.get(item.added_by) : null
  const babyLabel = babyFriendlyLabel(item.baby_friendly)

  const handleVote = (score: number) => {
    if (!memberId) return
    cast.mutate(
      { memberId, itemId: item.id, score },
      {
        onError: () => toast.show({ title: t('common.error'), description: t('errors.voteFailed'), variant: 'error' }),
      },
    )
  }

  const handleSaveComment = (comment: string | null) => {
    if (!memberId || !myVote) return
    setComment.mutate(
      { memberId, itemId: item.id, comment },
      {
        onError: () => toast.show({ title: t('common.error'), description: t('discussion.saveError'), variant: 'error' }),
      },
    )
  }

  const handleDelete = () => {
    if (!confirm(t('item.deleteConfirm', { title: item.title }))) return
    deleteItem.mutate(item.id, {
      onSuccess: () => toast.show({ title: t('item.deleted') }),
      onError: () => toast.show({ title: t('common.error'), description: t('item.deleteError'), variant: 'error' }),
    })
  }

  const unvoted = memberId !== null && !myVote
  return (
    <article className={cn(
      'bg-white rounded-2xl p-4 shadow-sm border border-sable/40',
      'transition-shadow hover:shadow-md',
      unvoted && 'border-l-4 border-l-terracotta/70 pl-3',
    )}>
      <header className="mb-2">
        <div className="flex items-baseline justify-between gap-2">
          {item.subcategory && (
            <div className="text-[10px] uppercase tracking-wider text-mer-soft font-semibold">
              {item.subcategory}
            </div>
          )}
          {unvoted && (
            <span className="text-[10px] text-terracotta font-semibold uppercase tracking-wider">
              {t('item.toVote')}
            </span>
          )}
        </div>
        {hideDiscussLink ? (
          <h3 className="font-serif text-lg leading-snug text-ardoise mt-1">{item.title}</h3>
        ) : (
          <Link
            to={`/item/${item.id}`}
            className="block font-serif text-lg leading-snug text-ardoise mt-1 hover:text-mer transition-colors"
          >
            {item.title}
          </Link>
        )}
        {addedByMember && (
          <div className="mt-1 inline-flex items-center gap-1 text-[10px] text-ardoise-soft">
            <span>{t('item.addedBy')}</span>
            <MemberBadge name={addedByMember.name} color={addedByMember.display_color} size="sm" />
            <span className="font-medium" style={{ color: addedByMember.display_color ?? undefined }}>
              {addedByMember.name}
            </span>
          </div>
        )}
      </header>

      {item.description && !compact && (
        <p className="text-sm text-ardoise-soft mb-3 leading-relaxed">{item.description}</p>
      )}

      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-ardoise-soft mb-3">
        {item.location && (
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3 h-3" />
            {item.location}
            {item.distance_minutes != null && (
              <span className="text-ardoise-soft/70">· {item.distance_minutes} min</span>
            )}
          </span>
        )}
        {item.duration && (
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {item.duration}
          </span>
        )}
        {item.price && (
          <span className="inline-flex items-center gap-1">
            <Euro className="w-3 h-3" />
            {item.price}
          </span>
        )}
        {babyLabel && (
          <span className="inline-flex items-center gap-1">
            <BabyIcon className="w-3 h-3" />
            {babyLabel}
          </span>
        )}
      </div>

      {(item.closures || item.reservation_note) && (
        <div className="bg-pierre rounded-lg p-2 mb-3 text-[11px] text-ardoise-soft space-y-0.5">
          {item.reservation_needed && (
            <div className="inline-flex items-center gap-1 text-terracotta font-medium">
              <Lock className="w-3 h-3" /> {t('addItem.reservationNeeded')}
            </div>
          )}
          {item.reservation_note && <p>{item.reservation_note}</p>}
          {item.closures && <p>{item.closures}</p>}
        </div>
      )}

      {item.external_link && (
        <a
          href={item.external_link}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs text-mer hover:underline mb-3"
        >
          {t('addItem.externalLink')} <ExternalLink className="w-3 h-3" />
        </a>
      )}

      <div className="pt-3 border-t border-sable/40 space-y-3">
        {memberId ? (
          <VoteSlider value={myVote?.score ?? null} onChange={handleVote} />
        ) : (
          <p className="text-xs text-ardoise-soft italic">{t('welcome.pickYourName')}</p>
        )}

        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="text-ardoise-soft">
            {item.stats.vote_count > 0 ? (
              <>
                <span className="font-semibold text-ardoise">{item.stats.avg_score.toFixed(1)}</span>
                <span className="text-ardoise-soft/70"> / 4</span>
                <span className="text-ardoise-soft/70 ml-1">({t('vote.aggregate', { score: '', count: item.stats.vote_count }).replace(' / 4 · ', '').trim()})</span>
              </>
            ) : (
              <span className="italic">{t('vote.noVotesYet')}</span>
            )}
          </span>
        </div>

        {sortedScores.length > 0 && (
          <VotesByScoreRow groups={sortedScores.map((s) => ({ score: s, members: votesByScore.get(s)! }))} />
        )}

        {memberId && (
          <div className="flex items-center justify-between gap-2 flex-wrap">
            {myVote ? (
              <VoteCommentPopover current={myVote.comment} onSave={handleSaveComment} />
            ) : <span />}
            <div className="flex items-center gap-3 text-xs">
              {!hideDiscussLink && (
                <Link
                  to={`/item/${item.id}`}
                  className="inline-flex items-center gap-1 text-ardoise-soft hover:text-mer transition-colors"
                  title={t('item.discuss')}
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  {t('item.discuss')}
                </Link>
              )}
              <button
                type="button"
                onClick={() => setEditOpen(true)}
                className="inline-flex items-center gap-1 text-ardoise-soft hover:text-mer transition-colors"
                title={t('item.modify')}
              >
                <Pencil className="w-3.5 h-3.5" />
                {t('item.edit')}
              </button>
              {canDelete && (
                <button
                  type="button"
                  onClick={handleDelete}
                  className="inline-flex items-center gap-1 text-ardoise-soft hover:text-terracotta transition-colors"
                  title={t('item.delete')}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {t('item.delete')}
                </button>
              )}
            </div>
          </div>
        )}

        {(comments.length > 0 || myVote?.comment) && (
          <div className="space-y-1.5 pt-2 border-t border-sable/40">
            {myVote?.comment && memberId && (
              <CommentRow
                name={membersById.get(memberId)?.name ?? 'Toi'}
                color={membersById.get(memberId)?.display_color ?? null}
                text={myVote.comment}
                mine
              />
            )}
            {comments.map(({ vote, member }) => (
              <CommentRow
                key={vote.id}
                name={member.name}
                color={member.display_color}
                text={vote.comment!}
              />
            ))}
          </div>
        )}
      </div>
      {editOpen && (
        <EditItemDialog item={item} open={editOpen} onOpenChange={setEditOpen} />
      )}
    </article>
  )
}

function VotesByScoreRow({
  groups,
}: {
  groups: Array<{ score: number; members: Array<{ id: string; name: string; display_color: string | null }> }>
}) {
  const colorForScore = (score: number) => {
    if (score === 4) return 'bg-bocage text-white border-bocage'
    if (score === 3) return 'bg-mer text-white border-mer'
    if (score === 2) return 'bg-sable text-ardoise border-sable'
    if (score === 1) return 'bg-terracotta/30 text-ardoise border-terracotta/40'
    return 'bg-terracotta text-white border-terracotta'
  }
  return (
    <div className="flex flex-col gap-1.5 text-[11px]">
      {groups.map(({ score, members }) => (
        <div
          key={score}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border pl-1.5 pr-2 py-1 self-start max-w-full flex-wrap',
            colorForScore(score),
          )}
        >
          <span className="font-bold w-3.5 text-center shrink-0">{score}</span>
          {members.map((m) => (
            <span key={m.id} className="inline-flex items-center gap-1 shrink-0">
              <MemberBadge name={m.name} color={m.display_color} size="sm" />
              <span>{m.name}</span>
            </span>
          ))}
        </div>
      ))}
    </div>
  )
}

function CommentRow({ name, color, text, mine = false }: { name: string; color: string | null; text: string; mine?: boolean }) {
  const { t } = useTranslation()
  return (
    <div className="flex items-start gap-2 text-xs">
      <MemberBadge name={name} color={color} size="sm" />
      <div className="flex-1 min-w-0">
        <span className={cn('font-medium', mine ? 'text-mer' : 'text-ardoise')}>{mine ? t('vote.you') : name}</span>
        <span className="text-ardoise-soft mx-1">·</span>
        <span className="text-ardoise-soft italic">"{text}"</span>
      </div>
    </div>
  )
}
