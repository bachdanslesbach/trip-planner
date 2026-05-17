import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Couleurs des membres (récupérées du seed, mais accessibles aussi via DB)
export const VOTE_LABELS: Record<number, string> = {
  0: 'Je ne veux pas',
  1: 'Peu enthousiaste',
  2: 'Neutre',
  3: 'Ça me plaît',
  4: "J'adore, je veux absolument",
}

export const VOTE_SHORT: Record<number, string> = {
  0: '✗',
  1: '–',
  2: '·',
  3: '+',
  4: '★',
}

export const SUBCATEGORY_ORDER = [
  'Mer & pêche',
  'Culture & patrimoine',
  'Nature & jardins',
  'Sensations',
  'Loisirs',
  'Parcs & famille',
  'Villages & promenades',
  'Plages & baignade',
  'Gastronomie & gratuit',
]

export const SLOT_LABELS: Record<string, string> = {
  matin: 'Matin',
  dejeuner: 'Déjeuner',
  midi: 'Midi', // legacy, gardé pour rétrocompatibilité
  apres_midi: 'Après-midi',
  diner: 'Dîner',
  soir: 'Soir',
}

export const SLOTS: Array<'matin' | 'dejeuner' | 'apres_midi' | 'diner' | 'soir'> = [
  'matin',
  'dejeuner',
  'apres_midi',
  'diner',
  'soir',
]

/**
 * Catégories d'items autorisées par créneau.
 * - Matin / après-midi : activités uniquement
 * - Déjeuner / dîner : plats (cuisine maison) ou restaurants (dehors)
 *   — gérés via un picker dédié MealPicker
 * - Soir : activités, films et jeux de société
 */
export function allowedCategoriesForSlot(
  slot: 'matin' | 'dejeuner' | 'apres_midi' | 'diner' | 'soir',
): Array<'activity' | 'film' | 'dish' | 'game' | 'restaurant'> {
  switch (slot) {
    case 'dejeuner':
    case 'diner':
      return ['dish', 'restaurant']
    case 'soir':
      return ['activity', 'film', 'game']
    case 'matin':
    case 'apres_midi':
    default:
      return ['activity']
  }
}

/**
 * Limite d'items par créneau. Pas de limite pour les repas (un déjeuner
 * "à la maison" peut avoir entrée + plat + fromage + dessert).
 */
export function maxItemsForSlot(slot: string): number | null {
  if (slot === 'dejeuner' || slot === 'diner') return null
  return 2
}

export const MAX_ITEMS_PER_SLOT = 2

/**
 * Default fallback home coordinates if the trip config has none set.
 * Pages should use trip_config.home_latitude / home_longitude when available.
 */
export const DEFAULT_HOME_COORDS = { latitude: 48.8566, longitude: 2.3522 } as const

/**
 * Builds the array of ISO dates from start to end (inclusive).
 * Replaces the old hardcoded TRIP_DAYS — each deployment computes its own
 * days from the trip_config row.
 */
export function computeTripDays(startIso: string, endIso: string): string[] {
  const days: string[] = []
  const [sy, sm, sd] = startIso.split('-').map(Number)
  const [ey, em, ed] = endIso.split('-').map(Number)
  const start = new Date(Date.UTC(sy, sm - 1, sd))
  const end = new Date(Date.UTC(ey, em - 1, ed))
  const cursor = new Date(start)
  while (cursor.getTime() <= end.getTime()) {
    const y = cursor.getUTCFullYear()
    const m = String(cursor.getUTCMonth() + 1).padStart(2, '0')
    const d = String(cursor.getUTCDate()).padStart(2, '0')
    days.push(`${y}-${m}-${d}`)
    cursor.setUTCDate(cursor.getUTCDate() + 1)
  }
  return days
}

/**
 * Tente d'extraire des coordonnées GPS depuis un texte. Supporte :
 * - URL Google Maps avec @lat,lng (place page, format le plus courant)
 * - URL Google Maps avec query=lat,lng ou q=lat,lng ou ll=lat,lng
 * - Coordonnées brutes "49.929, 1.083" (ou avec point-virgule)
 *
 * Renvoie null si rien d'exploitable. Les liens courts (maps.app.goo.gl)
 * ne contiennent pas les coordonnées et nécessitent un appel HTTP que
 * le navigateur bloque par CORS — détectés mais retournent null.
 */
export function parseGeolocationInput(
  raw: string,
): { latitude: number; longitude: number } | { shortLink: true } | null {
  const text = raw.trim()
  if (!text) return null

  // Lien court Google Maps non résolvable côté browser
  if (/maps\.app\.goo\.gl|goo\.gl\/maps/i.test(text)) {
    return { shortLink: true }
  }

  // Pattern @lat,lng (path GMaps place)
  const m1 = text.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/)
  if (m1) return { latitude: parseFloat(m1[1]), longitude: parseFloat(m1[2]) }

  // Pattern query=lat,lng
  const m2 = text.match(/[?&]query=(-?\d+\.\d+),(-?\d+\.\d+)/)
  if (m2) return { latitude: parseFloat(m2[1]), longitude: parseFloat(m2[2]) }

  // Pattern q=lat,lng
  const m3 = text.match(/[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)/)
  if (m3) return { latitude: parseFloat(m3[1]), longitude: parseFloat(m3[2]) }

  // Pattern ll=lat,lng (vieux Maps / d'autres apps)
  const m4 = text.match(/[?&]ll=(-?\d+\.\d+),(-?\d+\.\d+)/)
  if (m4) return { latitude: parseFloat(m4[1]), longitude: parseFloat(m4[2]) }

  // Coordonnées brutes (lat, lng) éventuellement séparées par , ou ;
  const m5 = text.match(/^\s*(-?\d+\.?\d*)\s*[,;]\s*(-?\d+\.?\d*)\s*$/)
  if (m5) {
    const lat = parseFloat(m5[1])
    const lng = parseFloat(m5[2])
    if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
      return { latitude: lat, longitude: lng }
    }
  }

  return null
}

/**
 * Géocodage via Nominatim (OpenStreetMap) — gratuit, pas de clé API.
 * Politique d'usage : 1 req/s max, User-Agent identifiant requis.
 * Limité à la France métropolitaine pour réduire les faux positifs.
 */
export async function geocodeNominatim(
  query: string,
): Promise<{ latitude: number; longitude: number } | null> {
  const q = query.trim()
  if (!q) return null
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=1&countrycodes=fr`
  try {
    const r = await fetch(url)
    if (!r.ok) return null
    const arr = (await r.json()) as Array<{ lat: string; lon: string }>
    if (!arr.length) return null
    return { latitude: parseFloat(arr[0].lat), longitude: parseFloat(arr[0].lon) }
  } catch {
    return null
  }
}

/**
 * Distance à vol d'oiseau entre deux points GPS, en km (formule Haversine).
 * Utile pour grouper "ce qui est proche" sans avoir besoin d'un service externe.
 */
export function haversineKm(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
): number {
  const R = 6371
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(b.latitude - a.latitude)
  const dLon = toRad(b.longitude - a.longitude)
  const lat1 = toRad(a.latitude)
  const lat2 = toRad(b.latitude)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

/**
 * @deprecated TRIP_DAYS as a constant doesn't exist anymore. Use
 * computeTripDays(config.start_date, config.end_date) instead, where
 * `config` is the trip_config row from useTripConfig().
 *
 * This empty placeholder array is exported only to ease the gradual
 * migration of pages that previously imported TRIP_DAYS. Each page
 * should be refactored to read its days from the trip config.
 */
export const TRIP_DAYS: readonly string[] = []

const DAY_NAMES_FR = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']
const MONTH_NAMES_FR = [
  'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
  'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
]

export function formatDayFr(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number)
  // Date construite en UTC pour éviter les décalages de timezone
  const dt = new Date(Date.UTC(y, m - 1, d))
  const dayName = DAY_NAMES_FR[dt.getUTCDay()]
  const monthName = MONTH_NAMES_FR[m - 1]
  return `${dayName} ${d} ${monthName}`
}

export function formatDayShortFr(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  const dayName = DAY_NAMES_FR[dt.getUTCDay()].slice(0, 3)
  return `${dayName.charAt(0).toUpperCase()}${dayName.slice(1)} ${d}/${m}`
}

/**
 * Date du jour au format YYYY-MM-DD en heure locale du navigateur
 * (la famille est en France, donc Europe/Paris).
 */
export function todayIso(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function pluralize(count: number, singular: string, plural?: string): string {
  const word = count <= 1 ? singular : plural ?? `${singular}s`
  return `${count} ${word}`
}

export function babyFriendlyLabel(value: string | null): string | null {
  switch (value) {
    case 'yes': return 'Bébé OK'
    case 'partial': return 'Bébé : partiel'
    case 'no': return 'Pas bébé'
    case 'unknown': return null
    default: return null
  }
}
