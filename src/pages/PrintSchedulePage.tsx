import { useEffect, useMemo } from 'react'
import { Lock, Printer, ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useScheduleSlots } from '@/hooks/useSchedule'
import { useItems } from '@/hooks/useItems'
import { useTripConfig, useTripDays } from '@/hooks/useTripConfig'
import { SLOTS, SLOT_LABELS, formatDayFr } from '@/lib/helpers'
import type { ScheduleSlot, Item, Slot } from '@/types/db'

export function PrintSchedulePage() {
  const { data: slots } = useScheduleSlots()
  const { data: items } = useItems()
  const { data: config } = useTripConfig()
  const TRIP_DAYS = useTripDays()

  const itemsById = useMemo(() => {
    const m = new Map<string, Item>()
    items?.forEach((i) => m.set(i.id, i))
    return m
  }, [items])

  const byCell = useMemo(() => {
    const m = new Map<string, ScheduleSlot[]>()
    slots?.forEach((s) => {
      const key = `${s.day}|${s.slot}`
      if (!m.has(key)) m.set(key, [])
      m.get(key)!.push(s)
    })
    return m
  }, [slots])

  useEffect(() => {
    document.title = config ? `Planning · ${config.name}` : 'Trip Planner — Planning'
  }, [config])

  return (
    <div className="bg-white min-h-screen print:min-h-0">
      {/* Toolbar (cachée à l'impression) */}
      <div className="print:hidden bg-pierre border-b border-sable/60 pt-safe">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-2">
          <Link
            to="/calendrier"
            className="inline-flex items-center gap-1 text-sm text-ardoise-soft hover:text-ardoise"
          >
            <ArrowLeft className="w-4 h-4" /> Retour
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-3 py-2 bg-mer text-white rounded-lg text-sm font-medium"
          >
            <Printer className="w-4 h-4" />
            Imprimer
          </button>
        </div>
      </div>

      <article className="max-w-4xl mx-auto px-6 py-8 print:p-4">
        <header className="text-center mb-6 print:mb-4">
          <h1 className="font-serif text-3xl print:text-2xl text-mer">
            {config?.name ?? 'Trip Planner'}
          </h1>
          {config && (
            <p className="text-ardoise-soft text-sm mt-1">
              {formatDayFr(config.start_date)} → {formatDayFr(config.end_date)}
              {config.location && ` · ${config.location}`}
            </p>
          )}
        </header>

        <div className="space-y-2">
          {TRIP_DAYS.map((day) => (
            <div key={day} className="border border-sable rounded-lg p-3 break-inside-avoid">
              <h3 className="font-serif text-mer text-base capitalize mb-2">{formatDayFr(day)}</h3>
              <div className="grid grid-cols-5 gap-2">
                {SLOTS.map((slot) => {
                  const entries = byCell.get(`${day}|${slot}`) ?? []
                  return (
                    <div key={slot} className="text-xs">
                      <div className="font-semibold text-ardoise-soft uppercase tracking-wider text-[10px] mb-1">
                        {SLOT_LABELS[slot]}
                      </div>
                      {entries.length === 0 ? (
                        <span className="text-ardoise-soft italic">—</span>
                      ) : (
                        <div className="space-y-1">
                          {entries.map((entry) => {
                            const item = entry.item_id ? itemsById.get(entry.item_id) : null
                            return (
                              <div key={entry.id} className="flex items-start gap-1">
                                {entry.is_locked && <Lock className="w-2.5 h-2.5 mt-0.5 shrink-0 text-terracotta" />}
                                <div className="flex-1 min-w-0 leading-tight">
                                  {item ? (
                                    <>
                                      <div className="font-medium">{item.title}</div>
                                      {item.location && <div className="text-ardoise-soft text-[10px]">{item.location}</div>}
                                    </>
                                  ) : (
                                    <div>{entry.note}</div>
                                  )}
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>

        <footer className="text-center text-xs text-ardoise-soft mt-6 print:mt-4">
          Imprimé le {new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
        </footer>
      </article>
    </div>
  )
}


// Type widening pour SLOT_LABELS lookup
export type _slot = Slot
