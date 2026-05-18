import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useCreateTrip } from '@/hooks/useTripConfig'
import { supabase } from '@/lib/supabase'
import { useToast } from '@/components/ui/Toast'
import { useQueryClient } from '@tanstack/react-query'
import { parseGeolocationInput, geocodeNominatim, cn } from '@/lib/helpers'
import { MapPin, Search, Plus, Trash2 } from 'lucide-react'

interface MemberDraft {
  id: string
  name: string
  color: string
  is_voter: boolean
}

const DEFAULT_COLORS = [
  '#1F4E78', '#7E3F8F', '#2E8B57', '#D2691E',
  '#C71585', '#4682B4', '#FF6347', '#6A5ACD',
  '#FFD700', '#3CB371', '#FF8C00', '#8B4513',
]

function randomId(): string {
  return Math.random().toString(36).slice(2, 10)
}

/**
 * Wizard run once when the database is empty (no trip_config row).
 * Creates the trip + an initial list of members, then disappears for
 * future visits.
 */
export function SetupWizard() {
  const { t, i18n } = useTranslation()
  const create = useCreateTrip()
  const toast = useToast()
  const qc = useQueryClient()

  const [step, setStep] = useState<1 | 2>(1)
  const [tripName, setTripName] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [location, setLocation] = useState('')
  const [latitude, setLatitude] = useState('')
  const [longitude, setLongitude] = useState('')
  const [language, setLanguage] = useState<'fr' | 'en'>('fr')
  const [members, setMembers] = useState<MemberDraft[]>([
    { id: randomId(), name: '', color: DEFAULT_COLORS[0], is_voter: true },
    { id: randomId(), name: '', color: DEFAULT_COLORS[1], is_voter: true },
  ])

  const canStep2 = !!tripName.trim() && !!startDate && !!endDate && startDate <= endDate
  const validMembers = members.filter((m) => m.name.trim() !== '')
  const canFinish = validMembers.length >= 1

  const addMember = () => {
    setMembers((prev) => [
      ...prev,
      {
        id: randomId(),
        name: '',
        color: DEFAULT_COLORS[prev.length % DEFAULT_COLORS.length],
        is_voter: true,
      },
    ])
  }

  const removeMember = (id: string) => {
    setMembers((prev) => prev.filter((m) => m.id !== id))
  }

  const updateMember = (id: string, patch: Partial<MemberDraft>) => {
    setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)))
  }

  const handleGeolocate = async () => {
    if (latitude && longitude) return
    if (!location.trim()) {
      toast.show({ title: t('setup.errorLocationFirst'), variant: 'error' })
      return
    }
    const result = await geocodeNominatim(location)
    if (result) {
      setLatitude(String(result.latitude))
      setLongitude(String(result.longitude))
      toast.show({ title: t('setup.coordsFound') })
    } else {
      toast.show({ title: t('setup.locationNotFound'), description: t('setup.locationNotFoundDescription'), variant: 'error' })
    }
  }

  const handleParseLink = (raw: string) => {
    if (!raw.trim()) return
    const parsed = parseGeolocationInput(raw)
    if (parsed && 'latitude' in parsed) {
      setLatitude(String(parsed.latitude))
      setLongitude(String(parsed.longitude))
      toast.show({ title: t('setup.coordsExtracted') })
    }
  }

  const handleFinish = async () => {
    if (!canFinish) return
    try {
      await create.mutateAsync({
        name: tripName.trim(),
        start_date: startDate,
        end_date: endDate,
        location: location.trim() || undefined,
        home_latitude: latitude ? Number(latitude) : undefined,
        home_longitude: longitude ? Number(longitude) : undefined,
        language,
      })
      // First member becomes admin by default (they're the one setting things up).
      // Can be reassigned later from member management.
      const rows = validMembers.map((m, i) => ({
        name: m.name.trim(),
        display_color: m.color,
        is_voter: m.is_voter,
        is_admin: i === 0,
      }))
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await supabase.from('family_members').insert(rows as any)
      if (error) throw error
      qc.invalidateQueries({ queryKey: ['family_members'] })
      // Switch the UI language immediately to match the user's choice
      i18n.changeLanguage(language)
      toast.show({ title: t('setup.done'), description: t('setup.doneDescription') })
    } catch (e) {
      toast.show({ title: t('common.error'), description: String(e), variant: 'error' })
    }
  }

  return (
    <div className="min-h-screen flex items-start justify-center px-4 py-8 bg-pierre">
      <div className="w-full max-w-md space-y-6">
        {/* Language toggle at the top so users can switch right away */}
        <div className="flex justify-end">
          <select
            value={i18n.language === 'en' ? 'en' : 'fr'}
            onChange={(e) => {
              const v = e.target.value as 'fr' | 'en'
              i18n.changeLanguage(v)
              setLanguage(v)
            }}
            className="text-xs bg-white border border-sable rounded-lg px-2 py-1"
          >
            <option value="fr">FR</option>
            <option value="en">EN</option>
          </select>
        </div>

        <header className="text-center space-y-2">
          <h1 className="font-serif text-3xl text-mer">{t('setup.title')}</h1>
          <p className="text-sm text-ardoise-soft">{t('setup.subtitle')}</p>
        </header>

        <div className="flex items-center justify-center gap-2 text-xs">
          <span className={cn('px-2 py-1 rounded', step === 1 ? 'bg-mer text-white' : 'bg-pierre text-ardoise-soft border border-sable')}>
            {t('setup.stepTrip')}
          </span>
          <span className="text-ardoise-soft">→</span>
          <span className={cn('px-2 py-1 rounded', step === 2 ? 'bg-mer text-white' : 'bg-pierre text-ardoise-soft border border-sable')}>
            {t('setup.stepMembers')}
          </span>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-sable/40 space-y-4">
          {step === 1 && (
            <>
              <Field label={t('setup.tripName')} required>
                <input
                  type="text"
                  value={tripName}
                  onChange={(e) => setTripName(e.target.value)}
                  className={inputCls}
                  placeholder={t('setup.tripNamePlaceholder')}
                  required
                  autoFocus
                />
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field label={t('setup.startDate')} required>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className={inputCls}
                    required
                  />
                </Field>
                <Field label={t('setup.endDate')} required>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className={inputCls}
                    required
                  />
                </Field>
              </div>

              <Field label={t('setup.location')}>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className={inputCls}
                  placeholder={t('setup.locationPlaceholder')}
                />
              </Field>

              <Field label={t('setup.gpsLink')}>
                <input
                  type="text"
                  onChange={(e) => handleParseLink(e.target.value)}
                  className={inputCls}
                  placeholder={t('setup.gpsLinkPlaceholder')}
                />
              </Field>

              <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
                <button
                  type="button"
                  onClick={handleGeolocate}
                  disabled={!location.trim()}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-mer border border-mer/40 rounded-lg disabled:opacity-50"
                >
                  <Search className="w-3 h-3" />
                  {t('setup.geolocate')}
                </button>
                {latitude && longitude && (
                  <span className="inline-flex items-center gap-1 text-bocage">
                    <MapPin className="w-3 h-3" />
                    {Number(latitude).toFixed(4)}, {Number(longitude).toFixed(4)}
                  </span>
                )}
              </div>

              <Field label={t('setup.language')}>
                <select
                  value={language}
                  onChange={(e) => {
                    const v = e.target.value as 'fr' | 'en'
                    setLanguage(v)
                    i18n.changeLanguage(v)
                  }}
                  className={inputCls}
                >
                  <option value="fr">Français</option>
                  <option value="en">English</option>
                </select>
              </Field>

              <button
                type="button"
                onClick={() => setStep(2)}
                disabled={!canStep2}
                className="w-full py-3 bg-mer text-white rounded-xl font-medium disabled:opacity-50"
              >
                {t('common.next')} →
              </button>
            </>
          )}

          {step === 2 && (
            <>
              <p className="text-sm text-ardoise-soft">{t('setup.membersIntro')}</p>

              <div className="space-y-2">
                {members.map((m, i) => (
                  <div key={m.id} className="flex items-center gap-2">
                    <input
                      type="color"
                      value={m.color}
                      onChange={(e) => updateMember(m.id, { color: e.target.value })}
                      className="w-10 h-10 rounded-lg border border-sable shrink-0"
                    />
                    <input
                      type="text"
                      value={m.name}
                      onChange={(e) => updateMember(m.id, { name: e.target.value })}
                      className={cn(inputCls, 'mt-0 flex-1')}
                      placeholder={t('setup.namePlaceholder', { n: i + 1 })}
                    />
                    {members.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeMember(m.id)}
                        className="p-2 text-ardoise-soft hover:text-terracotta shrink-0"
                        title={t('common.delete')}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={addMember}
                className="w-full py-2 border border-dashed border-sable rounded-lg text-sm text-ardoise-soft hover:border-mer hover:text-mer inline-flex items-center justify-center gap-1"
              >
                <Plus className="w-4 h-4" /> {t('setup.addPerson')}
              </button>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="flex-1 py-3 border border-sable rounded-xl text-ardoise-soft"
                >
                  ← {t('common.back')}
                </button>
                <button
                  type="button"
                  onClick={handleFinish}
                  disabled={!canFinish || create.isPending}
                  className="flex-1 py-3 bg-mer text-white rounded-xl font-medium disabled:opacity-50"
                >
                  {create.isPending ? t('setup.creating') : t('setup.letsGo')}
                </button>
              </div>
            </>
          )}
        </div>

        <p className="text-center text-[11px] text-ardoise-soft">{t('setup.later')}</p>
      </div>
    </div>
  )
}

const inputCls =
  'mt-1 w-full px-3 py-2 border border-sable rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-mer/30'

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
