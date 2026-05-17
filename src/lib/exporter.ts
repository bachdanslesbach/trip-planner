import { supabase } from '@/lib/supabase'
import { VOTE_LABELS } from '@/lib/helpers'

interface MemberRow {
  id: string
  name: string
  display_color: string | null
  is_voter: boolean
}

interface ItemRow {
  id: string
  category: string
  subcategory: string | null
  title: string
  description: string | null
  location: string | null
  distance_minutes: number | null
  price: string | null
  duration: string | null
  baby_friendly: string | null
  reservation_needed: boolean
  reservation_note: string | null
  closures: string | null
  external_link: string | null
  added_by: string | null
  is_seed: boolean
  meta: Record<string, unknown>
  created_at: string
}

interface VoteRow {
  id: string
  member_id: string
  item_id: string
  score: number
  comment: string | null
  created_at: string
  updated_at: string
}

interface SlotRow {
  id: string
  day: string
  slot: string
  item_id: string | null
  note: string | null
  is_locked: boolean
  created_at: string
}

interface StatsRow {
  item_id: string
  vote_count: number
  avg_score: number
  loves: number
  nopes: number
  positives: number
}

interface FullSnapshot {
  exported_at: string
  trip: { start: string; end: string; location: string }
  members: MemberRow[]
  items: Array<ItemRow & {
    added_by_name: string | null
    stats: Omit<StatsRow, 'item_id'>
    votes: Array<{
      member_name: string
      member_color: string | null
      score: number
      score_label: string
      comment: string | null
      updated_at: string
    }>
  }>
  schedule: Array<{
    day: string
    slot: string
    item_id: string | null
    item_title: string | null
    note: string | null
    is_locked: boolean
  }>
}

async function fetchAll() {
  const [m, i, v, s, st] = await Promise.all([
    supabase.from('family_members').select('*'),
    supabase.from('items').select('*'),
    supabase.from('votes').select('*'),
    supabase.from('schedule_slots').select('*').order('day').order('slot'),
    supabase.from('item_vote_stats').select('*'),
  ])
  for (const r of [m, i, v, s, st]) {
    if (r.error) throw r.error
  }
  return {
    members: (m.data ?? []) as MemberRow[],
    items: (i.data ?? []) as ItemRow[],
    votes: (v.data ?? []) as VoteRow[],
    slots: (s.data ?? []) as SlotRow[],
    stats: (st.data ?? []) as StatsRow[],
  }
}

export async function buildFullSnapshot(): Promise<FullSnapshot> {
  const { members, items, votes, slots, stats } = await fetchAll()
  const memberById = new Map(members.map((m) => [m.id, m]))
  const itemById = new Map(items.map((i) => [i.id, i]))
  const statsById = new Map(stats.map((s) => [s.item_id, s]))
  const votesByItem = new Map<string, VoteRow[]>()
  for (const v of votes) {
    if (!votesByItem.has(v.item_id)) votesByItem.set(v.item_id, [])
    votesByItem.get(v.item_id)!.push(v)
  }

  return {
    exported_at: new Date().toISOString(),
    trip: { start: '2026-08-08', end: '2026-08-14', location: 'Meulers, Seine-Maritime, Normandie' },
    members,
    items: items.map((it) => {
      const s = statsById.get(it.id)
      const itemVotes = (votesByItem.get(it.id) ?? []).map((v) => {
        const member = memberById.get(v.member_id)
        return {
          member_name: member?.name ?? '?',
          member_color: member?.display_color ?? null,
          score: v.score,
          score_label: VOTE_LABELS[v.score] ?? '',
          comment: v.comment,
          updated_at: v.updated_at,
        }
      }).sort((a, b) => b.score - a.score)
      return {
        ...it,
        added_by_name: it.added_by ? memberById.get(it.added_by)?.name ?? null : null,
        stats: {
          vote_count: s?.vote_count ?? 0,
          avg_score: s?.avg_score ?? 0,
          loves: s?.loves ?? 0,
          nopes: s?.nopes ?? 0,
          positives: s?.positives ?? 0,
        },
        votes: itemVotes,
      }
    }),
    schedule: slots.map((s) => ({
      day: s.day,
      slot: s.slot,
      item_id: s.item_id,
      item_title: s.item_id ? itemById.get(s.item_id)?.title ?? null : null,
      note: s.note,
      is_locked: s.is_locked,
    })),
  }
}

/** Échappe une valeur pour CSV (RFC 4180). */
function csvCell(value: unknown): string {
  if (value === null || value === undefined) return ''
  const str = String(value)
  if (/[",\n\r]/.test(str)) {
    return '"' + str.replace(/"/g, '""') + '"'
  }
  return str
}

/**
 * CSV dénormalisé : un vote par ligne, avec contexte item et membre.
 * Format optimal pour Excel / Sheets pivots ou import dans un LLM.
 */
export async function buildVotesCsv(): Promise<string> {
  const { members, items, votes } = await fetchAll()
  const memberById = new Map(members.map((m) => [m.id, m]))
  const itemById = new Map(items.map((i) => [i.id, i]))

  const headers = [
    'member', 'item_category', 'item_subcategory', 'item_title',
    'score', 'score_label', 'comment',
    'item_location', 'item_price', 'item_baby_friendly',
    'updated_at',
  ]
  const lines = [headers.join(',')]

  for (const v of votes) {
    const m = memberById.get(v.member_id)
    const i = itemById.get(v.item_id)
    if (!m || !i) continue
    lines.push([
      csvCell(m.name),
      csvCell(i.category),
      csvCell(i.subcategory),
      csvCell(i.title),
      csvCell(v.score),
      csvCell(VOTE_LABELS[v.score] ?? ''),
      csvCell(v.comment),
      csvCell(i.location),
      csvCell(i.price),
      csvCell(i.baby_friendly),
      csvCell(v.updated_at),
    ].join(','))
  }

  return lines.join('\n')
}

/**
 * CSV par item (agrégat) : un item par ligne avec sa moyenne et le détail
 * des notes par membre en colonnes individuelles. Idéal pour pivot Excel.
 */
export async function buildItemsCsv(): Promise<string> {
  const { members, items, votes, stats } = await fetchAll()
  const voters = members.filter((m) => m.is_voter)
  const statsById = new Map(stats.map((s) => [s.item_id, s]))
  const votesByItem = new Map<string, Map<string, VoteRow>>()
  for (const v of votes) {
    if (!votesByItem.has(v.item_id)) votesByItem.set(v.item_id, new Map())
    votesByItem.get(v.item_id)!.set(v.member_id, v)
  }

  const headers = [
    'category', 'subcategory', 'title', 'description',
    'location', 'price', 'duration', 'baby_friendly',
    'vote_count', 'avg_score', 'nb_4', 'nb_0',
    ...voters.map((m) => `vote_${m.name}`),
  ]
  const lines = [headers.join(',')]

  for (const i of items) {
    const s = statsById.get(i.id)
    const voteMap = votesByItem.get(i.id)
    const cells = [
      csvCell(i.category),
      csvCell(i.subcategory),
      csvCell(i.title),
      csvCell(i.description),
      csvCell(i.location),
      csvCell(i.price),
      csvCell(i.duration),
      csvCell(i.baby_friendly),
      csvCell(s?.vote_count ?? 0),
      csvCell(s?.avg_score ?? 0),
      csvCell(s?.loves ?? 0),
      csvCell(s?.nopes ?? 0),
      ...voters.map((m) => csvCell(voteMap?.get(m.id)?.score ?? '')),
    ]
    lines.push(cells.join(','))
  }

  return lines.join('\n')
}

export function downloadFile(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function dateStamp(): string {
  const d = new Date()
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`
}

export async function downloadJson() {
  const snapshot = await buildFullSnapshot()
  downloadFile(JSON.stringify(snapshot, null, 2), `vacances-meulers-${dateStamp()}.json`, 'application/json')
}

export async function downloadVotesCsv() {
  const csv = await buildVotesCsv()
  // BOM UTF-8 pour qu'Excel ouvre l'accentuation correctement
  downloadFile('﻿' + csv, `votes-${dateStamp()}.csv`, 'text/csv;charset=utf-8')
}

export async function downloadItemsCsv() {
  const csv = await buildItemsCsv()
  downloadFile('﻿' + csv, `items-${dateStamp()}.csv`, 'text/csv;charset=utf-8')
}
