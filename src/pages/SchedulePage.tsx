import { useEffect, useMemo, useRef, useState } from 'react'
import { Lock, Plus, Trash2, X, Printer, Check, Home, Utensils, Sandwich, CalendarArrowDown } from 'lucide-react'
import * as Dialog from '@radix-ui/react-dialog'
import { Link } from 'react-router-dom'
import {
  useScheduleSlots,
  useAssignItemToSlot,
  useAssignItemsToSlot,
  useAddNoteToSlot,
  useRemoveSlotEntry,
} from '@/hooks/useSchedule'
import { useItems } from '@/hooks/useItems'
import { useFamilyMembers, useMember } from '@/hooks/useMember'
import { useAllSlotParticipants, useToggleParticipation } from '@/hooks/useSlotParticipants'
import { useToast } from '@/components/ui/Toast'
import { MemberBadge } from '@/components/ui/MemberBadge'
import { downloadScheduleIcs } from '@/lib/icalExport'
import {
  TRIP_DAYS,
  SLOTS,
  SLOT_LABELS,
  formatDayFr,
  todayIso,
  cn,
  allowedCategoriesForSlot,
  maxItemsForSlot,
} from '@/lib/helpers'
import type { Slot, ScheduleSlot, Item, Category, FamilyMember } from '@/types/db'

type MealEntryKind = 'maison' | 'dehors' | 'picnic' | 'empty' | 'mixed'

function classifyMealEntries(entries: ScheduleSlot[], itemsById: Map<string, Item>): MealEntryKind {
  if (entries.length === 0) return 'empty'
  const kinds = new Set<string>()
  for (const e of entries) {
    if (e.is_locked) {
      kinds.add('locked')
      continue
    }
    if (e.item_id) {
      const item = itemsById.get(e.item_id)
      if (!item) continue
      if (item.category === 'dish') kinds.add('maison')
      else if (item.category === 'restaurant') kinds.add('dehors')
      else kinds.add('other')
    } else if (e.note?.toLowerCase().includes('pique')) {
      kinds.add('picnic')
    }
  }
  if (kinds.size === 1) {
    const only = kinds.values().next().value
    if (only === 'maison') return 'maison'
    if (only === 'dehors') return 'dehors'
    if (only === 'picnic') return 'picnic'
  }
  return 'mixed'
}

export function SchedulePage() {
  const { data: slots, isLoading } = useScheduleSlots()
  const { data: items } = useItems()
  const { data: members } = useFamilyMembers()
  const { data: allParticipants } = useAllSlotParticipants()
  const remove = useRemoveSlotEntry()
  const toast = useToast()
  const today = todayIso()
  const todayRef = useRef<HTMLElement>(null)
  const totalVoters = useMemo(() => (members ?? []).filter((m) => m.is_voter).length, [members])

  // Index participations par schedule_slot_id
  const participantsBySlot = useMemo(() => {
    const m = new Map<string, number>()
    for (const p of allParticipants ?? []) {
      m.set(p.schedule_slot_id, (m.get(p.schedule_slot_id) ?? 0) + 1)
    }
    return m
  }, [allParticipants])

  useEffect(() => {
    if ((TRIP_DAYS as readonly string[]).includes(today)) {
      requestAnimationFrame(() => {
        todayRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      })
    }
  }, [today])

  const byCell = useMemo(() => {
    const m = new Map<string, ScheduleSlot[]>()
    slots?.forEach((s) => {
      const key = `${s.day}|${s.slot}`
      if (!m.has(key)) m.set(key, [])
      m.get(key)!.push(s)
    })
    return m
  }, [slots])

  const itemsById = useMemo(() => {
    const m = new Map<string, Item>()
    items?.forEach((i) => m.set(i.id, i))
    return m
  }, [items])

  const [picker, setPicker] = useState<{ day: string; slot: Slot } | null>(null)
  const isMealSlot = (s: Slot) => s === 'dejeuner' || s === 'diner'

  return (
    <div className="px-4 py-4 space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-serif text-2xl text-mer">Calendrier</h2>
          <p className="text-sm text-ardoise-soft mt-0.5">
            Samedi 8 au vendredi 14 août · 5 créneaux/jour
          </p>
        </div>
        <div className="flex items-center gap-1.5 mt-1 shrink-0">
          <button
            type="button"
            onClick={async () => {
              try {
                await downloadScheduleIcs()
                toast.show({ title: 'Calendrier .ics téléchargé', description: 'Importe-le dans Google Cal, Apple Cal ou Outlook.' })
              } catch (e) {
                toast.show({ title: 'Erreur', description: String(e), variant: 'error' })
              }
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-mer border border-mer/40 rounded-lg hover:bg-mer/5"
            title="Exporter en .ics pour Google Cal / Apple Cal"
          >
            <CalendarArrowDown className="w-3.5 h-3.5" />
            iCal
          </button>
          <Link
            to="/calendrier/imprimer"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-mer border border-mer/40 rounded-lg hover:bg-mer/5"
            title="Vue imprimable du planning"
          >
            <Printer className="w-3.5 h-3.5" />
            Imprimer
          </Link>
        </div>
      </div>

      {isLoading && <p className="text-center text-ardoise-soft py-8">Chargement…</p>}

      <div className="space-y-5">
        {TRIP_DAYS.map((day) => {
          const isToday = day === today
          const dayEntries = SLOTS.flatMap((s) => byCell.get(`${day}|${s}`) ?? [])
          return (
            <section
              key={day}
              ref={isToday ? todayRef : undefined}
              className={cn(
                'bg-white rounded-2xl overflow-hidden border',
                isToday ? 'border-mer ring-2 ring-mer/20' : 'border-sable/40',
              )}
            >
              <div className="px-4 pt-3 pb-1 flex items-baseline justify-between">
                <h3 className="font-serif text-base text-mer capitalize">
                  {formatDayFr(day)}
                </h3>
                {isToday && (
                  <span className="text-[10px] uppercase tracking-wider text-mer bg-mer/10 px-2 py-0.5 rounded-full font-semibold">
                    Aujourd'hui
                  </span>
                )}
              </div>
              <DayParticipationHint
                entries={dayEntries}
                totalVoters={totalVoters}
                itemsById={itemsById}
                participantsBySlot={participantsBySlot}
              />
              <div className="divide-y divide-sable/40">
                {SLOTS.map((slot) => {
                  const entries = byCell.get(`${day}|${slot}`) ?? []
                  const locked = entries.some((e) => e.is_locked)
                  const maxItems = maxItemsForSlot(slot)
                  const full = maxItems !== null && entries.length >= maxItems
                  // Pour les créneaux repas, l'ajout est désactivé si on est sur
                  // "dehors" ou "pique-nique" (qui sont exclusifs).
                  const mealKind = isMealSlot(slot) ? classifyMealEntries(entries, itemsById) : 'empty'
                  const mealLocked = isMealSlot(slot) && (mealKind === 'dehors' || mealKind === 'picnic')
                  const showAdd = !locked && !full && !mealLocked
                  return (
                    <div key={slot} className="px-4 py-3">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[11px] uppercase tracking-wider text-ardoise-soft font-semibold">
                          {SLOT_LABELS[slot]}
                        </span>
                        {showAdd && (
                          <button
                            onClick={() => setPicker({ day, slot })}
                            className="text-xs text-mer inline-flex items-center gap-1 hover:underline"
                          >
                            <Plus className="w-3 h-3" />
                            {isMealSlot(slot) && mealKind === 'maison' ? 'Ajouter un plat' : 'Ajouter'}
                          </button>
                        )}
                        {full && !locked && !isMealSlot(slot) && (
                          <span className="text-[10px] text-ardoise-soft italic">2 max</span>
                        )}
                        {mealLocked && (
                          <span className="text-[10px] text-ardoise-soft italic">
                            {mealKind === 'dehors' ? 'Au restaurant' : 'Pique-nique'}
                          </span>
                        )}
                      </div>
                      {entries.length === 0 && !locked && (
                        <p className="text-sm text-ardoise-soft italic">Libre</p>
                      )}
                      <div className="space-y-2">
                        {entries.map((entry) => (
                          <ScheduleEntryRow
                            key={entry.id}
                            entry={entry}
                            item={entry.item_id ? itemsById.get(entry.item_id) : undefined}
                            onRemove={() => {
                              if (confirm('Retirer cet item du créneau ?')) {
                                remove.mutate(entry.id, {
                                  onError: () => toast.show({ title: 'Erreur', variant: 'error' }),
                                })
                              }
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          )
        })}
      </div>

      {picker && (isMealSlot(picker.slot) ? (
        <MealPicker
          day={picker.day}
          slot={picker.slot}
          existingKind={classifyMealEntries(byCell.get(`${picker.day}|${picker.slot}`) ?? [], itemsById)}
          onClose={() => setPicker(null)}
        />
      ) : (
        <ItemPicker
          day={picker.day}
          slot={picker.slot}
          onClose={() => setPicker(null)}
        />
      ))}
    </div>
  )
}

function ScheduleEntryRow({
  entry,
  item,
  onRemove,
}: {
  entry: ScheduleSlot
  item: Item | undefined
  onRemove: () => void
}) {
  return (
    <div className="flex items-start gap-2">
      {entry.is_locked && <Lock className="w-3.5 h-3.5 text-terracotta mt-1 shrink-0" />}
      <div className="flex-1 min-w-0 space-y-1.5">
        {item ? (
          <div>
            <div className="text-sm font-medium text-ardoise leading-snug">
              {item.title}
              <CategoryBadge category={item.category} />
            </div>
            {item.location && (
              <div className="text-xs text-ardoise-soft">{item.location}</div>
            )}
          </div>
        ) : (
          <p className="text-sm text-ardoise">{entry.note}</p>
        )}
        {!entry.is_locked && <ParticipantsRow slotEntryId={entry.id} />}
      </div>
      {!entry.is_locked && (
        <button
          onClick={onRemove}
          className="text-ardoise-soft hover:text-terracotta p-1 shrink-0"
          title="Retirer du planning"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  )
}

function CategoryBadge({ category }: { category: Category }) {
  if (category === 'activity') return null
  const label = category === 'film' ? 'film' : category === 'dish' ? 'cuisine' : 'jeu'
  const color =
    category === 'film' ? 'bg-mer-soft/10 text-mer-soft'
    : category === 'dish' ? 'bg-terracotta/10 text-terracotta'
    : 'bg-bocage/10 text-bocage'
  return (
    <span className={cn('ml-1.5 text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded font-semibold align-middle', color)}>
      {label}
    </span>
  )
}

function ParticipantsRow({ slotEntryId }: { slotEntryId: string }) {
  const { data: members } = useFamilyMembers()
  const { data: allParticipants } = useAllSlotParticipants()
  const { memberId } = useMember()
  const toggle = useToggleParticipation()
  const toast = useToast()

  const participantsHere = (allParticipants ?? []).filter((p) => p.schedule_slot_id === slotEntryId)
  const participantIds = new Set(participantsHere.map((p) => p.member_id))
  const iParticipate = !!memberId && participantIds.has(memberId)

  const voters: FamilyMember[] = (members ?? []).filter((m) => m.is_voter)

  const handleToggleMe = () => {
    if (!memberId) return
    toggle.mutate(
      { schedule_slot_id: slotEntryId, member_id: memberId, currentlyParticipating: iParticipate },
      { onError: () => toast.show({ title: 'Erreur', variant: 'error' }) },
    )
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleToggleMe}
        disabled={!memberId}
        className={cn(
          'inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-medium transition-colors',
          iParticipate
            ? 'bg-bocage text-white'
            : 'bg-pierre text-ardoise-soft border border-sable hover:border-bocage/40',
        )}
      >
        {iParticipate ? <><Check className="w-3 h-3" /> Je participe</> : 'Je participe ?'}
      </button>
      {participantsHere.length > 0 && (
        <div className="flex -space-x-1.5">
          {voters
            .filter((m) => participantIds.has(m.id))
            .map((m) => (
              <MemberBadge
                key={m.id}
                name={m.name}
                color={m.display_color}
                size="sm"
                title={`${m.name} participe`}
              />
            ))}
        </div>
      )}
      {participantsHere.length > 0 && (
        <span className="text-[10px] text-ardoise-soft">
          {participantsHere.length}/{voters.length}
        </span>
      )}
    </div>
  )
}

function ItemPicker({ day, slot, onClose }: { day: string; slot: Slot; onClose: () => void }) {
  const { data: items } = useItems()
  const assign = useAssignItemToSlot()
  const toast = useToast()
  const allowed = allowedCategoriesForSlot(slot as Exclude<Slot, 'midi'>)
  const [categoryFilter, setCategoryFilter] = useState<'all' | Category>('all')

  const filtered = useMemo(() => {
    if (!items) return []
    return items
      .filter((i) => (allowed as Category[]).includes(i.category))
      .filter((i) => categoryFilter === 'all' || i.category === categoryFilter)
      .sort((a, b) => b.stats.avg_score - a.stats.avg_score)
  }, [items, allowed, categoryFilter])

  return (
    <Dialog.Root open onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/50 z-30" />
        <Dialog.Content className="fixed inset-x-4 bottom-4 top-20 z-40 bg-white rounded-2xl flex flex-col shadow-xl max-w-md mx-auto">
          <div className="px-4 py-3 border-b border-sable/40 flex items-start justify-between gap-2 shrink-0">
            <div>
              <Dialog.Title className="font-serif text-lg text-mer capitalize">
                {formatDayFr(day)} · {SLOT_LABELS[slot]}
              </Dialog.Title>
              <Dialog.Description className="text-xs text-ardoise-soft">
                Choisis un item (trié par score moyen)
              </Dialog.Description>
            </div>
            <Dialog.Close className="p-1 text-ardoise-soft hover:text-ardoise">
              <X className="w-5 h-5" />
            </Dialog.Close>
          </div>
          {allowed.length > 1 && (
            <div className="px-4 py-2 border-b border-sable/40 flex gap-1.5 overflow-x-auto shrink-0">
              <CategoryFilterChip active={categoryFilter === 'all'} onClick={() => setCategoryFilter('all')}>
                Tout
              </CategoryFilterChip>
              {allowed.map((c) => (
                <CategoryFilterChip
                  key={c}
                  active={categoryFilter === c}
                  onClick={() => setCategoryFilter(c)}
                >
                  {categoryLabel(c)}
                </CategoryFilterChip>
              ))}
            </div>
          )}
          <div className="flex-1 overflow-y-auto p-2">
            {filtered.length === 0 && (
              <p className="text-center text-ardoise-soft py-8 italic text-sm">
                Aucun item dans cette catégorie.
              </p>
            )}
            {filtered.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  assign.mutate(
                    { day, slot, itemId: item.id },
                    {
                      onSuccess: () => {
                        toast.show({ title: 'Ajouté au planning' })
                        onClose()
                      },
                      onError: () => toast.show({ title: 'Erreur', variant: 'error' }),
                    },
                  )
                }}
                className="w-full text-left p-3 rounded-lg hover:bg-pierre flex items-start justify-between gap-2"
              >
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-ardoise truncate">
                    {item.title}
                    <CategoryBadge category={item.category} />
                  </div>
                  {item.location && (
                    <div className="text-xs text-ardoise-soft truncate">{item.location}</div>
                  )}
                </div>
                <span className="text-xs text-mer font-semibold shrink-0">
                  {item.stats.vote_count > 0 ? item.stats.avg_score.toFixed(1) : '–'}
                </span>
              </button>
            ))}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function CategoryFilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors',
        active ? 'bg-mer text-white' : 'bg-pierre text-ardoise border border-sable',
      )}
    >
      {children}
    </button>
  )
}

/**
 * Indice par jour : selon la composition des participations sur les
 * créneaux activités (matin / après-midi / soir), suggère un mode
 * pour les repas (dehors si famille au complet, maison si sous-groupes).
 */
function DayParticipationHint({
  entries,
  totalVoters,
  itemsById,
  participantsBySlot,
}: {
  entries: ScheduleSlot[]
  totalVoters: number
  itemsById: Map<string, Item>
  participantsBySlot: Map<string, number>
}) {
  if (totalVoters === 0) return null

  // On ne regarde que les créneaux activités (pas les repas)
  const activityEntries = entries.filter(
    (e) =>
      ['matin', 'apres_midi', 'soir'].includes(e.slot) &&
      !e.is_locked &&
      e.item_id != null &&
      itemsById.get(e.item_id)?.category !== 'film' &&
      itemsById.get(e.item_id)?.category !== 'game',
  )
  if (activityEntries.length === 0) return null

  // Aucune participation déclarée → pas d'info exploitable, on n'affiche rien
  const totalParticipations = activityEntries.reduce(
    (sum, e) => sum + (participantsBySlot.get(e.id) ?? 0),
    0,
  )
  if (totalParticipations === 0) return null

  const maxParticipants = Math.max(
    ...activityEntries.map((e) => participantsBySlot.get(e.id) ?? 0),
  )
  const minParticipants = Math.min(
    ...activityEntries
      .map((e) => participantsBySlot.get(e.id) ?? 0)
      .filter((n) => n > 0),
  )

  const fullGroupThreshold = Math.max(2, totalVoters - 1) // tolère 1 absent
  const subsetThreshold = Math.floor(totalVoters / 2)

  if (maxParticipants >= fullGroupThreshold) {
    return (
      <div className="mx-4 mt-1 mb-2 bg-mer/10 text-mer rounded-lg px-2.5 py-1.5 text-[11px]">
        <span className="font-semibold">Famille au complet</span> · suggérer un repas <span className="font-semibold">dehors</span> ou pique-nique
      </div>
    )
  }
  if (minParticipants > 0 && maxParticipants <= subsetThreshold) {
    return (
      <div className="mx-4 mt-1 mb-2 bg-terracotta/10 text-terracotta rounded-lg px-2.5 py-1.5 text-[11px]">
        <span className="font-semibold">Sous-groupe en sortie</span> · les autres peuvent cuisiner <span className="font-semibold">à la maison</span>
      </div>
    )
  }
  return null
}

function categoryLabel(c: Category): string {
  switch (c) {
    case 'activity': return 'Activités'
    case 'film': return 'Films'
    case 'dish': return 'Cuisine'
    case 'game': return 'Jeux'
    case 'restaurant': return 'Restaurants'
    case 'custom': return 'Autre'
  }
}

/**
 * Picker dédié aux repas (déjeuner / dîner) :
 * - "À la maison" → multi-sélection de plats (cuisine)
 * - "Dehors" → restaurant unique OU pique-nique
 */
function MealPicker({
  day,
  slot,
  existingKind,
  onClose,
}: {
  day: string
  slot: Slot
  existingKind: MealEntryKind
  onClose: () => void
}) {
  // Si on a déjà des plats maison, on saute l'écran de choix pour ajouter
  // directement à la sélection cuisine.
  const initialMode: 'choice' | 'maison' | 'dehors' =
    existingKind === 'maison' ? 'maison' : 'choice'
  const [mode, setMode] = useState<'choice' | 'maison' | 'dehors'>(initialMode)

  const { data: items } = useItems()
  const assignMany = useAssignItemsToSlot()
  const assignOne = useAssignItemToSlot()
  const addNote = useAddNoteToSlot()
  const toast = useToast()

  const dishItems = useMemo(
    () => (items ?? []).filter((i) => i.category === 'dish').sort((a, b) => b.stats.avg_score - a.stats.avg_score),
    [items],
  )
  const restoItems = useMemo(
    () => (items ?? []).filter((i) => i.category === 'restaurant').sort((a, b) => b.stats.avg_score - a.stats.avg_score),
    [items],
  )

  const [selectedDishes, setSelectedDishes] = useState<Set<string>>(new Set())

  const handleConfirmMaison = () => {
    if (selectedDishes.size === 0) {
      onClose()
      return
    }
    assignMany.mutate(
      { day, slot, itemIds: Array.from(selectedDishes) },
      {
        onSuccess: () => {
          toast.show({ title: `${selectedDishes.size} plat${selectedDishes.size > 1 ? 's' : ''} ajouté${selectedDishes.size > 1 ? 's' : ''}` })
          onClose()
        },
        onError: () => toast.show({ title: 'Erreur', variant: 'error' }),
      },
    )
  }

  const handlePickRestaurant = (itemId: string) => {
    assignOne.mutate(
      { day, slot, itemId },
      {
        onSuccess: () => {
          toast.show({ title: 'Restaurant ajouté' })
          onClose()
        },
        onError: () => toast.show({ title: 'Erreur', variant: 'error' }),
      },
    )
  }

  const handlePicnic = () => {
    addNote.mutate(
      { day, slot, note: 'Pique-nique' },
      {
        onSuccess: () => {
          toast.show({ title: 'Pique-nique ajouté' })
          onClose()
        },
        onError: () => toast.show({ title: 'Erreur', variant: 'error' }),
      },
    )
  }

  return (
    <Dialog.Root open onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/50 z-30" />
        <Dialog.Content className="fixed inset-x-4 bottom-4 top-20 z-40 bg-white rounded-2xl flex flex-col shadow-xl max-w-md mx-auto">
          <div className="px-4 py-3 border-b border-sable/40 flex items-start justify-between gap-2 shrink-0">
            <div>
              <Dialog.Title className="font-serif text-lg text-mer capitalize">
                {formatDayFr(day)} · {SLOT_LABELS[slot]}
              </Dialog.Title>
              <Dialog.Description className="text-xs text-ardoise-soft">
                {mode === 'choice' && 'On mange où ?'}
                {mode === 'maison' && 'Choisis les plats du menu'}
                {mode === 'dehors' && 'Choisis un restaurant ou un pique-nique'}
              </Dialog.Description>
            </div>
            <div className="flex items-center gap-1">
              {mode !== 'choice' && existingKind !== 'maison' && (
                <button
                  type="button"
                  onClick={() => setMode('choice')}
                  className="text-xs text-ardoise-soft hover:text-ardoise px-2 py-1"
                >
                  ← Retour
                </button>
              )}
              <Dialog.Close className="p-1 text-ardoise-soft hover:text-ardoise">
                <X className="w-5 h-5" />
              </Dialog.Close>
            </div>
          </div>

          {mode === 'choice' && (
            <div className="p-4 grid grid-cols-2 gap-3 shrink-0">
              <button
                onClick={() => setMode('maison')}
                className="aspect-square flex flex-col items-center justify-center gap-2 bg-terracotta/10 border-2 border-terracotta/30 text-terracotta rounded-2xl p-4 hover:bg-terracotta/15 transition-colors"
              >
                <Home className="w-10 h-10" />
                <span className="font-serif text-lg">À la maison</span>
                <span className="text-[10px] text-center px-2">Cuisine maison · menu à composer</span>
              </button>
              <button
                onClick={() => setMode('dehors')}
                className="aspect-square flex flex-col items-center justify-center gap-2 bg-mer/10 border-2 border-mer/30 text-mer rounded-2xl p-4 hover:bg-mer/15 transition-colors"
              >
                <Utensils className="w-10 h-10" />
                <span className="font-serif text-lg">Dehors</span>
                <span className="text-[10px] text-center px-2">Restaurant ou pique-nique</span>
              </button>
            </div>
          )}

          {mode === 'maison' && (
            <>
              <div className="flex-1 overflow-y-auto p-2">
                {dishItems.length === 0 && (
                  <p className="text-center text-ardoise-soft py-8 italic text-sm">
                    Aucun plat dans la liste. Ajoute-en via "Ajouter" en bas de l'app.
                  </p>
                )}
                {dishItems.map((item) => {
                  const selected = selectedDishes.has(item.id)
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        const next = new Set(selectedDishes)
                        if (selected) next.delete(item.id)
                        else next.add(item.id)
                        setSelectedDishes(next)
                      }}
                      className={cn(
                        'w-full text-left p-3 rounded-lg flex items-start justify-between gap-2 transition-colors',
                        selected ? 'bg-terracotta/10' : 'hover:bg-pierre',
                      )}
                    >
                      <div className="flex-1 min-w-0 flex items-start gap-2">
                        <span
                          className={cn(
                            'w-5 h-5 rounded border-2 mt-0.5 shrink-0 flex items-center justify-center',
                            selected ? 'bg-terracotta border-terracotta text-white' : 'border-sable',
                          )}
                        >
                          {selected && <Check className="w-3 h-3" />}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-ardoise">{item.title}</div>
                          {item.description && (
                            <div className="text-xs text-ardoise-soft line-clamp-2">{item.description}</div>
                          )}
                        </div>
                      </div>
                      <span className="text-xs text-mer font-semibold shrink-0">
                        {item.stats.vote_count > 0 ? item.stats.avg_score.toFixed(1) : '–'}
                      </span>
                    </button>
                  )
                })}
              </div>
              <div className="p-3 border-t border-sable/40 shrink-0">
                <button
                  type="button"
                  onClick={handleConfirmMaison}
                  disabled={selectedDishes.size === 0}
                  className="w-full py-3 bg-terracotta text-white rounded-xl font-medium disabled:opacity-50"
                >
                  Valider{selectedDishes.size > 0 ? ` (${selectedDishes.size})` : ''}
                </button>
              </div>
            </>
          )}

          {mode === 'dehors' && (
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              <button
                onClick={handlePicnic}
                className="w-full text-left p-3 rounded-lg hover:bg-pierre flex items-center gap-3 border-b border-sable/40"
              >
                <span className="text-mer-soft">
                  <Sandwich className="w-5 h-5" />
                </span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-ardoise">Pique-nique</div>
                  <div className="text-xs text-ardoise-soft">Spot et menu à improviser ensemble</div>
                </div>
              </button>
              {restoItems.length === 0 && (
                <p className="text-center text-ardoise-soft py-8 italic text-sm">
                  Aucun restaurant proposé. Ajoute-en via "Ajouter" → catégorie Restaurant.
                </p>
              )}
              {restoItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handlePickRestaurant(item.id)}
                  className="w-full text-left p-3 rounded-lg hover:bg-pierre flex items-start justify-between gap-2"
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-ardoise truncate">{item.title}</div>
                    {item.location && (
                      <div className="text-xs text-ardoise-soft truncate">{item.location}</div>
                    )}
                    {item.subcategory && (
                      <div className="text-[10px] text-mer-soft uppercase tracking-wider mt-0.5">
                        {item.subcategory}
                      </div>
                    )}
                  </div>
                  <span className="text-xs text-mer font-semibold shrink-0">
                    {item.stats.vote_count > 0 ? item.stats.avg_score.toFixed(1) : '–'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
