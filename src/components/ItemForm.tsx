import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import * as RadioGroup from '@radix-ui/react-radio-group'
import { MapPin, Search } from 'lucide-react'
import { cn, parseGeolocationInput, geocodeNominatim } from '@/lib/helpers'
import { useItems } from '@/hooks/useItems'
import type { Category, Item } from '@/types/db'

export interface ItemFormValues {
  category: Category
  title: string
  description: string
  subcategory: string
  location: string
  distance_minutes: string
  latitude: string
  longitude: string
  price: string
  duration: string
  baby_friendly: 'yes' | 'no' | 'partial' | 'unknown'
  reservation_needed: boolean
  reservation_note: string
  external_link: string
  players: string
  difficulty: string
}

function emptyValues(): ItemFormValues {
  return {
    category: 'activity',
    title: '',
    description: '',
    subcategory: '',
    location: '',
    distance_minutes: '',
    latitude: '',
    longitude: '',
    price: '',
    duration: '',
    baby_friendly: 'unknown',
    reservation_needed: false,
    reservation_note: '',
    external_link: '',
    players: '',
    difficulty: '',
  }
}

export function valuesFromItem(item: Item): ItemFormValues {
  const meta = item.meta ?? {}
  return {
    category: item.category,
    title: item.title,
    description: item.description ?? '',
    subcategory: item.subcategory ?? '',
    location: item.location ?? '',
    distance_minutes: item.distance_minutes != null ? String(item.distance_minutes) : '',
    latitude: item.latitude != null ? String(item.latitude) : '',
    longitude: item.longitude != null ? String(item.longitude) : '',
    price: item.price ?? '',
    duration: item.duration ?? '',
    baby_friendly: (item.baby_friendly ?? 'unknown') as ItemFormValues['baby_friendly'],
    reservation_needed: item.reservation_needed,
    reservation_note: item.reservation_note ?? '',
    external_link: item.external_link ?? '',
    players: typeof meta.players === 'string' ? meta.players : '',
    difficulty: typeof meta.difficulty === 'string' ? meta.difficulty : '',
  }
}

export function payloadFromValues(form: ItemFormValues): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    category: form.category,
    title: form.title.trim(),
    description: form.description.trim() || null,
  }
  if (form.category === 'activity' || form.category === 'restaurant') {
    Object.assign(payload, {
      subcategory: form.subcategory || null,
      location: form.location || null,
      distance_minutes: form.distance_minutes ? Number(form.distance_minutes) : null,
      latitude: form.latitude ? Number(form.latitude) : null,
      longitude: form.longitude ? Number(form.longitude) : null,
      price: form.price || null,
      duration: form.duration || null,
      baby_friendly: form.baby_friendly,
      reservation_needed: form.reservation_needed,
      reservation_note: form.reservation_note || null,
      external_link: form.external_link || null,
    })
  } else if (form.category === 'game') {
    payload.duration = form.duration || null
    payload.meta = { players: form.players, difficulty: form.difficulty }
  } else if (form.category === 'custom') {
    payload.subcategory = form.subcategory || null
  }
  return payload
}

interface ItemFormProps {
  initial?: ItemFormValues
  lockCategory?: boolean
  submitLabel: string
  onSubmit: (values: ItemFormValues) => Promise<void> | void
  onCancel?: () => void
}

export function ItemForm({
  initial,
  lockCategory = false,
  submitLabel,
  onSubmit,
  onCancel,
}: ItemFormProps) {
  const { t } = useTranslation()
  const [form, setForm] = useState<ItemFormValues>(initial ?? emptyValues())
  const [submitting, setSubmitting] = useState(false)
  const { data: allItems } = useItems()

  const CATEGORIES: Array<{ value: Category; label: string }> = [
    { value: 'activity', label: t('addItem.categories.activity') },
    { value: 'restaurant', label: t('addItem.categories.restaurant') },
    { value: 'film', label: t('addItem.categories.film') },
    { value: 'dish', label: t('addItem.categories.dish') },
    { value: 'game', label: t('addItem.categories.game') },
    { value: 'custom', label: t('addItem.categories.custom') },
  ]

  const existingSubcategories = (() => {
    const counts = new Map<string, number>()
    for (const it of allItems ?? []) {
      if (it.category !== form.category) continue
      if (!it.subcategory) continue
      counts.set(it.subcategory, (counts.get(it.subcategory) ?? 0) + 1)
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([name]) => name)
  })()

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!form.title.trim()) return
    setSubmitting(true)
    try {
      await onSubmit(form)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <fieldset>
        <legend className="text-sm font-medium text-ardoise mb-2">{t('addItem.category')}</legend>
        <RadioGroup.Root
          value={form.category}
          onValueChange={(v) => setForm({ ...form, category: v as Category })}
          disabled={lockCategory}
          className="grid grid-cols-2 gap-2"
          aria-label={t('addItem.category')}
        >
          {CATEGORIES.map((c) => (
            <RadioGroup.Item
              key={c.value}
              value={c.value}
              className={cn(
                'px-3 py-2 rounded-lg border text-sm text-left transition-colors',
                'data-[state=checked]:bg-mer data-[state=checked]:text-white data-[state=checked]:border-mer',
                'data-[state=unchecked]:bg-pierre data-[state=unchecked]:border-sable',
                lockCategory && 'opacity-50 cursor-not-allowed',
              )}
            >
              {c.label}
            </RadioGroup.Item>
          ))}
        </RadioGroup.Root>
      </fieldset>

      <Field label={t('addItem.title_')} required>
        <input
          type="text"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          className={inputCls}
          required
          maxLength={200}
        />
      </Field>

      <Field label={t('addItem.description')}>
        <textarea
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className={inputCls}
          rows={3}
        />
      </Field>

      {(form.category === 'activity' || form.category === 'restaurant') && (
        <>
          <Field label={form.category === 'restaurant' ? t('addItem.subcategoryPlaceholderRestaurant') : t('addItem.subcategory')}>
            <input
              type="text"
              value={form.subcategory}
              onChange={(e) => setForm({ ...form, subcategory: e.target.value })}
              className={inputCls}
              list="subcategories-list"
              placeholder={
                existingSubcategories.length > 0
                  ? t('addItem.subcategoryPick')
                  : t('addItem.subcategoryPlaceholder')
              }
              autoComplete="off"
            />
            {existingSubcategories.length > 0 && (
              <datalist id="subcategories-list">
                {existingSubcategories.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            )}
          </Field>
          <Field label={t('addItem.locationField')}>
            <input
              type="text"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className={inputCls}
            />
          </Field>
          <GeolocationField form={form} setForm={setForm} />
          <div className="grid grid-cols-2 gap-3">
            <Field label={t('addItem.travelMinutes')}>
              <input
                type="number"
                value={form.distance_minutes}
                onChange={(e) => setForm({ ...form, distance_minutes: e.target.value })}
                className={inputCls}
                min={0}
              />
            </Field>
            <Field label={t('addItem.duration')}>
              <input
                type="text"
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: e.target.value })}
                className={inputCls}
                placeholder={t('addItem.durationPlaceholder')}
              />
            </Field>
          </div>
          <Field label={t('addItem.price')}>
            <input
              type="text"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              className={inputCls}
              placeholder={t('addItem.pricePlaceholder')}
            />
          </Field>
          <Field label={t('addItem.babyFriendly')}>
            <select
              value={form.baby_friendly}
              onChange={(e) =>
                setForm({ ...form, baby_friendly: e.target.value as ItemFormValues['baby_friendly'] })
              }
              className={inputCls}
            >
              <option value="unknown">{t('addItem.babyFriendlyOptions.unknown')}</option>
              <option value="yes">{t('addItem.babyFriendlyOptions.yes')}</option>
              <option value="partial">{t('addItem.babyFriendlyOptions.partial')}</option>
              <option value="no">{t('addItem.babyFriendlyOptions.no')}</option>
            </select>
          </Field>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.reservation_needed}
              onChange={(e) => setForm({ ...form, reservation_needed: e.target.checked })}
            />
            {t('addItem.reservationNeeded')}
          </label>
          {form.reservation_needed && (
            <Field label={t('addItem.reservationNote')}>
              <input
                type="text"
                value={form.reservation_note}
                onChange={(e) => setForm({ ...form, reservation_note: e.target.value })}
                className={inputCls}
              />
            </Field>
          )}
          <Field label={t('addItem.externalLink')}>
            <input
              type="url"
              value={form.external_link}
              onChange={(e) => setForm({ ...form, external_link: e.target.value })}
              className={inputCls}
              placeholder="https://…"
            />
          </Field>
        </>
      )}

      {form.category === 'custom' && (
        <Field label={t('addItem.groupName')} required>
          <input
            type="text"
            value={form.subcategory}
            onChange={(e) => setForm({ ...form, subcategory: e.target.value })}
            className={inputCls}
            list="custom-groups-list"
            placeholder={t('addItem.groupNamePlaceholder')}
            autoComplete="off"
          />
          {existingSubcategories.length > 0 && (
            <datalist id="custom-groups-list">
              {existingSubcategories.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          )}
        </Field>
      )}

      {form.category === 'game' && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t('addItem.players')}>
              <input
                type="text"
                value={form.players}
                onChange={(e) => setForm({ ...form, players: e.target.value })}
                className={inputCls}
                placeholder={t('addItem.playersPlaceholder')}
              />
            </Field>
            <Field label={t('addItem.duration')}>
              <input
                type="text"
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: e.target.value })}
                className={inputCls}
                placeholder="30 min"
              />
            </Field>
          </div>
          <Field label={t('addItem.difficulty')}>
            <input
              type="text"
              value={form.difficulty}
              onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
              className={inputCls}
              placeholder={t('addItem.difficultyPlaceholder')}
            />
          </Field>
        </>
      )}

      <div className="flex gap-2 pt-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-3 border border-sable rounded-xl text-ardoise-soft font-medium"
          >
            {t('common.cancel')}
          </button>
        )}
        <button
          type="submit"
          disabled={submitting || !form.title.trim() || (form.category === 'custom' && !form.subcategory.trim())}
          className="flex-1 py-3 bg-mer text-white rounded-xl font-medium disabled:opacity-50"
        >
          {submitting ? t('addItem.saving') : submitLabel}
        </button>
      </div>
    </form>
  )
}

const inputCls =
  'mt-1 w-full px-3 py-2 border border-sable rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-mer/30'

function GeolocationField({
  form,
  setForm,
}: {
  form: ItemFormValues
  setForm: (v: ItemFormValues) => void
}) {
  const { t } = useTranslation()
  const [linkInput, setLinkInput] = useState('')
  const [status, setStatus] = useState<{ kind: 'idle' | 'ok' | 'short' | 'fail' | 'searching'; msg?: string }>({ kind: 'idle' })

  const hasCoords = form.latitude !== '' && form.longitude !== ''

  const applyCoords = (lat: number, lng: number, source: string) => {
    setForm({ ...form, latitude: String(lat), longitude: String(lng) })
    setStatus({ kind: 'ok', msg: `${source}: ${lat.toFixed(5)}, ${lng.toFixed(5)}` })
  }

  const handleLinkChange = (val: string) => {
    setLinkInput(val)
    if (!val.trim()) {
      setStatus({ kind: 'idle' })
      return
    }
    const parsed = parseGeolocationInput(val)
    if (parsed && 'latitude' in parsed) {
      applyCoords(parsed.latitude, parsed.longitude, t('geo.extractedFromLink', { lat: parsed.latitude.toFixed(5), lng: parsed.longitude.toFixed(5) }).split(':')[0])
    } else if (parsed && 'shortLink' in parsed) {
      setStatus({ kind: 'short', msg: t('geo.shortLinkError') })
    } else {
      setStatus({ kind: 'fail', msg: t('geo.formatError') })
    }
  }

  const handleGeocode = async () => {
    if (!form.location.trim()) {
      setStatus({ kind: 'fail', msg: t('setup.errorLocationFirst') })
      return
    }
    setStatus({ kind: 'searching', msg: t('common.loading') })
    const result = await geocodeNominatim(form.location)
    if (result) {
      applyCoords(result.latitude, result.longitude, 'OSM')
    } else {
      setStatus({ kind: 'fail', msg: t('geo.geocodeNotFound') })
    }
  }

  return (
    <div className="space-y-2">
      <Field label={t('setup.gpsLink')}>
        <input
          type="text"
          value={linkInput}
          onChange={(e) => handleLinkChange(e.target.value)}
          className={inputCls}
          placeholder={t('setup.gpsLinkPlaceholder')}
        />
      </Field>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <button
          type="button"
          onClick={handleGeocode}
          disabled={!form.location.trim() || status.kind === 'searching'}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-mer border border-mer/40 rounded-lg hover:bg-mer/5 disabled:opacity-50"
        >
          <Search className="w-3 h-3" />
          {t('geo.geocodeFromLocation')}
        </button>
        {hasCoords && (
          <span className="inline-flex items-center gap-1 text-bocage">
            <MapPin className="w-3 h-3" />
            {Number(form.latitude).toFixed(5)}, {Number(form.longitude).toFixed(5)}
            <button
              type="button"
              onClick={() => {
                setForm({ ...form, latitude: '', longitude: '' })
                setStatus({ kind: 'idle' })
                setLinkInput('')
              }}
              className="text-ardoise-soft hover:text-terracotta ml-1"
              title={t('common.delete')}
            >
              ×
            </button>
          </span>
        )}
      </div>
      {status.kind !== 'idle' && status.kind !== 'ok' && (
        <p
          className={cn(
            'text-[11px]',
            status.kind === 'searching' && 'text-ardoise-soft',
            status.kind === 'short' && 'text-terracotta',
            status.kind === 'fail' && 'text-terracotta',
          )}
        >
          {status.msg}
        </p>
      )}
      {status.kind === 'ok' && (
        <p className="text-[11px] text-bocage">{status.msg}</p>
      )}
    </div>
  )
}

function Field({
  label,
  required,
  children,
}: {
  label: string
  required?: boolean
  children: React.ReactNode
}) {
  return (
    <label className="block text-sm">
      <span className="text-ardoise font-medium">
        {label}
        {required && <span className="text-terracotta"> *</span>}
      </span>
      {children}
    </label>
  )
}
