import { useState } from 'react'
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
      toast.show({ title: 'Renseigne un lieu d\'abord', variant: 'error' })
      return
    }
    const result = await geocodeNominatim(location)
    if (result) {
      setLatitude(String(result.latitude))
      setLongitude(String(result.longitude))
      toast.show({ title: 'Coordonnées trouvées' })
    } else {
      toast.show({ title: 'Lieu non trouvé', description: 'Saisis le lien Google Maps à la place.', variant: 'error' })
    }
  }

  const handleParseLink = (raw: string) => {
    if (!raw.trim()) return
    const parsed = parseGeolocationInput(raw)
    if (parsed && 'latitude' in parsed) {
      setLatitude(String(parsed.latitude))
      setLongitude(String(parsed.longitude))
      toast.show({ title: 'Coordonnées extraites' })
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
      const rows = validMembers.map((m) => ({
        name: m.name.trim(),
        display_color: m.color,
        is_voter: m.is_voter,
      }))
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await supabase.from('family_members').insert(rows as any)
      if (error) throw error
      qc.invalidateQueries({ queryKey: ['family_members'] })
      toast.show({ title: 'C\'est parti !', description: 'Tu peux maintenant ajouter des activités.' })
    } catch (e) {
      toast.show({ title: 'Erreur', description: String(e), variant: 'error' })
    }
  }

  return (
    <div className="min-h-screen flex items-start justify-center px-4 py-8 bg-pierre">
      <div className="w-full max-w-md space-y-6">
        <header className="text-center space-y-2">
          <h1 className="font-serif text-3xl text-mer">Trip Planner</h1>
          <p className="text-sm text-ardoise-soft">
            Configure ton séjour en deux étapes. Tout reste modifiable plus tard.
          </p>
        </header>

        <div className="flex items-center justify-center gap-2 text-xs">
          <span className={cn('px-2 py-1 rounded', step === 1 ? 'bg-mer text-white' : 'bg-pierre text-ardoise-soft border border-sable')}>
            1. Séjour
          </span>
          <span className="text-ardoise-soft">→</span>
          <span className={cn('px-2 py-1 rounded', step === 2 ? 'bg-mer text-white' : 'bg-pierre text-ardoise-soft border border-sable')}>
            2. Participants
          </span>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-sable/40 space-y-4">
          {step === 1 && (
            <>
              <Field label="Nom du séjour" required>
                <input
                  type="text"
                  value={tripName}
                  onChange={(e) => setTripName(e.target.value)}
                  className={inputCls}
                  placeholder="Vacances famille 2026"
                  required
                  autoFocus
                />
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Date de début" required>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className={inputCls}
                    required
                  />
                </Field>
                <Field label="Date de fin" required>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className={inputCls}
                    required
                  />
                </Field>
              </div>

              <Field label="Lieu (optionnel)">
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className={inputCls}
                  placeholder="Ex : Marseille, ou nom de la maison"
                />
              </Field>

              <Field label="Lien Google Maps ou coordonnées (optionnel)">
                <input
                  type="text"
                  onChange={(e) => handleParseLink(e.target.value)}
                  className={inputCls}
                  placeholder="Colle un lien GMaps de ton point d'attache"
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
                  Géolocaliser depuis le lieu
                </button>
                {latitude && longitude && (
                  <span className="inline-flex items-center gap-1 text-bocage">
                    <MapPin className="w-3 h-3" />
                    {Number(latitude).toFixed(4)}, {Number(longitude).toFixed(4)}
                  </span>
                )}
              </div>

              <Field label="Langue de l'app">
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as 'fr' | 'en')}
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
                Suivant →
              </button>
            </>
          )}

          {step === 2 && (
            <>
              <p className="text-sm text-ardoise-soft">
                Ajoute au moins une personne (1 à N). Tout le monde pourra voter.
              </p>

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
                      placeholder={`Prénom ${i + 1}`}
                    />
                    {members.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeMember(m.id)}
                        className="p-2 text-ardoise-soft hover:text-terracotta shrink-0"
                        title="Retirer"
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
                <Plus className="w-4 h-4" /> Ajouter une personne
              </button>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="flex-1 py-3 border border-sable rounded-xl text-ardoise-soft"
                >
                  ← Retour
                </button>
                <button
                  type="button"
                  onClick={handleFinish}
                  disabled={!canFinish || create.isPending}
                  className="flex-1 py-3 bg-mer text-white rounded-xl font-medium disabled:opacity-50"
                >
                  {create.isPending ? 'Création…' : 'C\'est parti !'}
                </button>
              </div>
            </>
          )}
        </div>

        <p className="text-center text-[11px] text-ardoise-soft">
          Tu peux toujours ajouter / modifier les membres plus tard depuis l'app.
        </p>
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
