import { useState, useRef, useEffect } from 'react'
import { MessageCircle, Send, Pencil, Trash2, X, Check } from 'lucide-react'
import { useFamilyMembers, useMember } from '@/hooks/useMember'
import {
  useItemComments,
  useAddComment,
  useEditComment,
  useDeleteComment,
} from '@/hooks/useItemComments'
import { useToast } from '@/components/ui/Toast'
import { MemberBadge } from '@/components/ui/MemberBadge'
import { cn } from '@/lib/helpers'

interface ItemDiscussionProps {
  itemId: string
}

function formatTime(iso: string): string {
  const d = new Date(iso)
  const now = new Date()
  const sameDay = d.toDateString() === now.toDateString()
  if (sameDay) {
    return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
  }
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export function ItemDiscussion({ itemId }: ItemDiscussionProps) {
  const { memberId } = useMember()
  const { data: members } = useFamilyMembers()
  const { data: comments = [], isLoading } = useItemComments(itemId)
  const add = useAddComment()
  const edit = useEditComment()
  const del = useDeleteComment()
  const toast = useToast()

  const membersById = new Map((members ?? []).map((m) => [m.id, m]))

  const [draft, setDraft] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editDraft, setEditDraft] = useState('')
  const composeRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    // Auto-grow du textarea de compose
    const ta = composeRef.current
    if (ta) {
      ta.style.height = 'auto'
      ta.style.height = `${Math.min(ta.scrollHeight, 200)}px`
    }
  }, [draft])

  const handlePost = () => {
    const body = draft.trim()
    if (!body || !memberId) return
    add.mutate(
      { itemId, memberId, body },
      {
        onSuccess: () => setDraft(''),
        onError: () => toast.show({ title: 'Erreur', variant: 'error' }),
      },
    )
  }

  const handleSaveEdit = (commentId: string) => {
    const body = editDraft.trim()
    if (!body) return
    edit.mutate(
      { commentId, itemId, body },
      {
        onSuccess: () => setEditingId(null),
        onError: () => toast.show({ title: 'Erreur', variant: 'error' }),
      },
    )
  }

  const handleDelete = (commentId: string) => {
    if (!confirm('Supprimer ce message ?')) return
    del.mutate(
      { commentId, itemId },
      {
        onError: () => toast.show({ title: 'Erreur', variant: 'error' }),
      },
    )
  }

  return (
    <section className="space-y-3">
      <h3 className="font-serif text-lg text-mer inline-flex items-center gap-1.5">
        <MessageCircle className="w-4 h-4" />
        Discussion · {comments.length}
      </h3>

      {isLoading && (
        <p className="text-xs text-ardoise-soft italic">Chargement des messages…</p>
      )}

      {!isLoading && comments.length === 0 && (
        <p className="text-xs text-ardoise-soft italic bg-white/50 rounded-xl p-3 border border-sable/40">
          Pas encore de discussion. Lance le débat — pose une question, partage une info ou un retour d'expérience.
        </p>
      )}

      <div className="space-y-2">
        {comments.map((c) => {
          const m = membersById.get(c.member_id)
          const mine = c.member_id === memberId
          const isEditing = editingId === c.id
          const edited = c.updated_at && c.updated_at !== c.created_at
          return (
            <div
              key={c.id}
              className={cn(
                'bg-white rounded-2xl p-3 border border-sable/40',
                mine && 'border-l-4 border-l-mer',
              )}
            >
              <div className="flex items-start gap-2">
                <MemberBadge name={m?.name ?? '?'} color={m?.display_color ?? null} size="md" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-1.5 flex-wrap">
                    <span
                      className="text-sm font-medium"
                      style={{ color: m?.display_color ?? undefined }}
                    >
                      {m?.name ?? 'Inconnu'}
                    </span>
                    <span className="text-[10px] text-ardoise-soft">
                      {formatTime(c.created_at)}
                      {edited && <span className="ml-1 italic">(modifié)</span>}
                    </span>
                  </div>
                  {isEditing ? (
                    <div className="mt-1.5 space-y-2">
                      <textarea
                        value={editDraft}
                        onChange={(e) => setEditDraft(e.target.value)}
                        className="w-full text-sm p-2 border border-sable rounded-lg focus:outline-none focus:ring-2 focus:ring-mer/30 resize-none"
                        rows={3}
                        maxLength={2000}
                        autoFocus
                      />
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="inline-flex items-center gap-1 text-xs text-ardoise-soft px-2 py-1 rounded hover:bg-pierre"
                        >
                          <X className="w-3.5 h-3.5" /> Annuler
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(c.id)}
                          disabled={!editDraft.trim() || edit.isPending}
                          className="inline-flex items-center gap-1 text-xs bg-mer text-white px-2 py-1 rounded disabled:opacity-50"
                        >
                          <Check className="w-3.5 h-3.5" /> Enregistrer
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-ardoise whitespace-pre-wrap break-words mt-0.5">
                      {c.body}
                    </p>
                  )}
                </div>
                {mine && !isEditing && (
                  <div className="flex flex-col gap-1 shrink-0 -mr-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(c.id)
                        setEditDraft(c.body)
                      }}
                      className="text-ardoise-soft hover:text-mer p-1"
                      title="Modifier"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(c.id)}
                      className="text-ardoise-soft hover:text-terracotta p-1"
                      title="Supprimer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {memberId ? (
        <div className="bg-white rounded-2xl p-3 border border-sable/40">
          <div className="flex items-start gap-2">
            <MemberBadge
              name={membersById.get(memberId)?.name ?? '?'}
              color={membersById.get(memberId)?.display_color ?? null}
              size="md"
            />
            <textarea
              ref={composeRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Écrire un message à la famille…"
              className="flex-1 text-sm p-2 border border-sable rounded-lg focus:outline-none focus:ring-2 focus:ring-mer/30 resize-none min-h-[40px]"
              rows={1}
              maxLength={2000}
            />
          </div>
          <div className="flex justify-between items-center mt-2">
            <span className="text-[10px] text-ardoise-soft">{draft.length}/2000</span>
            <button
              type="button"
              onClick={handlePost}
              disabled={!draft.trim() || add.isPending}
              className="inline-flex items-center gap-1 bg-mer text-white text-xs font-medium px-3 py-1.5 rounded-lg disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" /> Publier
            </button>
          </div>
        </div>
      ) : (
        <p className="text-xs text-ardoise-soft italic">Choisis ton prénom pour participer à la discussion.</p>
      )}
    </section>
  )
}
