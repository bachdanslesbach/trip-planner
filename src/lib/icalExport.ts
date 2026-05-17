import { supabase } from '@/lib/supabase'
import type { ScheduleSlot, Item, FamilyMember, SlotParticipant } from '@/types/db'
import { SLOT_LABELS } from '@/lib/helpers'

/**
 * Horaires conventionnels par créneau, heure locale Europe/Paris.
 * Approximations pour avoir un agenda lisible — pas une vérité absolue.
 */
const SLOT_HOURS: Record<string, [number, number]> = {
  matin: [9, 12],
  dejeuner: [12, 14],
  midi: [12, 14], // legacy
  apres_midi: [14, 18],
  diner: [19, 21],
  soir: [21, 23],
}

/** Échappe un texte pour iCal (RFC 5545) : virgules, points-virgules, retours ligne, antislash. */
function icsEscape(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;')
}

/** Format de date sans timezone (en heure locale) pour DTSTART;TZID=… */
function icsLocal(date: string, hour: number): string {
  const [y, m, d] = date.split('-')
  const hh = String(hour).padStart(2, '0')
  return `${y}${m}${d}T${hh}0000`
}

/** Date UTC compacte (pour DTSTAMP). */
function icsUtc(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return (
    d.getUTCFullYear().toString() +
    pad(d.getUTCMonth() + 1) +
    pad(d.getUTCDate()) +
    'T' +
    pad(d.getUTCHours()) +
    pad(d.getUTCMinutes()) +
    pad(d.getUTCSeconds()) +
    'Z'
  )
}

/**
 * Plie les lignes ICS à 75 caractères max (RFC 5545 line folding) en
 * préfixant les continuations d'un espace.
 */
function fold(line: string): string {
  if (line.length <= 75) return line
  const chunks: string[] = []
  let i = 0
  while (i < line.length) {
    const size = i === 0 ? 75 : 74
    chunks.push((i === 0 ? '' : ' ') + line.slice(i, i + size))
    i += size
  }
  return chunks.join('\r\n')
}

interface BuildIcsInput {
  slots: ScheduleSlot[]
  itemsById: Map<string, Item>
  membersById: Map<string, FamilyMember>
  participantsBySlot: Map<string, FamilyMember[]>
}

export function buildIcs(input: BuildIcsInput): string {
  const { slots, itemsById, membersById, participantsBySlot } = input
  const now = new Date()
  const stamp = icsUtc(now)

  const lines: string[] = []
  lines.push('BEGIN:VCALENDAR')
  lines.push('VERSION:2.0')
  lines.push('PRODID:-//Vacances Meulers 2026//FR')
  lines.push('CALSCALE:GREGORIAN')
  lines.push('METHOD:PUBLISH')
  lines.push('X-WR-CALNAME:Vacances Meulers 2026')
  lines.push('X-WR-TIMEZONE:Europe/Paris')

  // Définition VTIMEZONE Europe/Paris (été 2026 = CEST = UTC+2)
  lines.push('BEGIN:VTIMEZONE')
  lines.push('TZID:Europe/Paris')
  lines.push('BEGIN:DAYLIGHT')
  lines.push('DTSTART:19810329T020000')
  lines.push('TZOFFSETFROM:+0100')
  lines.push('TZOFFSETTO:+0200')
  lines.push('TZNAME:CEST')
  lines.push('RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU')
  lines.push('END:DAYLIGHT')
  lines.push('BEGIN:STANDARD')
  lines.push('DTSTART:19961027T030000')
  lines.push('TZOFFSETFROM:+0200')
  lines.push('TZOFFSETTO:+0100')
  lines.push('TZNAME:CET')
  lines.push('RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU')
  lines.push('END:STANDARD')
  lines.push('END:VTIMEZONE')

  for (const slot of slots) {
    const hours = SLOT_HOURS[slot.slot] ?? [10, 12]
    const item = slot.item_id ? itemsById.get(slot.item_id) : null
    const summary = item?.title ?? slot.note ?? '(Sans titre)'
    const participants = participantsBySlot.get(slot.id) ?? []

    const descLines: string[] = []
    if (item?.description) descLines.push(item.description)
    if (item?.price) descLines.push(`Prix : ${item.price}`)
    if (item?.duration) descLines.push(`Durée prévue : ${item.duration}`)
    if (item?.reservation_needed) descLines.push('⚠ Réservation nécessaire')
    if (item?.reservation_note) descLines.push(item.reservation_note)
    if (participants.length > 0) {
      descLines.push(`Participants : ${participants.map((p) => p.name).join(', ')}`)
    }
    const addedBy = item?.added_by ? membersById.get(item.added_by) : null
    if (addedBy) descLines.push(`Ajouté par ${addedBy.name}`)
    descLines.push(`Créneau : ${SLOT_LABELS[slot.slot] ?? slot.slot}`)

    lines.push('BEGIN:VEVENT')
    lines.push(fold(`UID:${slot.id}@vacances-meulers-2026`))
    lines.push(`DTSTAMP:${stamp}`)
    lines.push(`DTSTART;TZID=Europe/Paris:${icsLocal(slot.day, hours[0])}`)
    lines.push(`DTEND;TZID=Europe/Paris:${icsLocal(slot.day, hours[1])}`)
    lines.push(fold(`SUMMARY:${icsEscape(summary)}`))
    if (item?.location) lines.push(fold(`LOCATION:${icsEscape(item.location)}`))
    if (descLines.length > 0) lines.push(fold(`DESCRIPTION:${icsEscape(descLines.join('\n'))}`))
    if (item?.external_link) lines.push(fold(`URL:${item.external_link}`))
    if (item?.latitude != null && item?.longitude != null) {
      lines.push(`GEO:${item.latitude};${item.longitude}`)
    }
    lines.push('END:VEVENT')
  }

  lines.push('END:VCALENDAR')
  // RFC 5545 : CRLF entre lignes
  return lines.join('\r\n')
}

/** Récupère toutes les données nécessaires et build le .ics. */
export async function buildScheduleIcs(): Promise<string> {
  const [slotsResult, itemsResult, membersResult, partsResult] = await Promise.all([
    supabase.from('schedule_slots').select('*').order('day').order('slot'),
    supabase.from('items').select('*'),
    supabase.from('family_members').select('*'),
    supabase.from('slot_participants').select('*'),
  ])
  for (const r of [slotsResult, itemsResult, membersResult, partsResult]) {
    if (r.error) throw r.error
  }
  const slots = (slotsResult.data ?? []) as ScheduleSlot[]
  const items = (itemsResult.data ?? []) as Item[]
  const members = (membersResult.data ?? []) as FamilyMember[]
  const participants = (partsResult.data ?? []) as SlotParticipant[]

  const itemsById = new Map(items.map((i) => [i.id, i]))
  const membersById = new Map(members.map((m) => [m.id, m]))
  const participantsBySlot = new Map<string, FamilyMember[]>()
  for (const p of participants) {
    const m = membersById.get(p.member_id)
    if (!m) continue
    if (!participantsBySlot.has(p.schedule_slot_id)) participantsBySlot.set(p.schedule_slot_id, [])
    participantsBySlot.get(p.schedule_slot_id)!.push(m)
  }

  return buildIcs({ slots, itemsById, membersById, participantsBySlot })
}

function dateStamp(): string {
  const d = new Date()
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
}

export async function downloadScheduleIcs() {
  const ics = await buildScheduleIcs()
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `vacances-meulers-${dateStamp()}.ics`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
