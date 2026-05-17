import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { MapContainer, TileLayer, Marker, Popup, CircleMarker, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
// (icons not currently used here, popups have inline content)
import { useItems } from '@/hooks/useItems'
import { useMember } from '@/hooks/useMember'
import { useMyVotes } from '@/hooks/useVotes'
import { Chip } from '@/components/ui/Chip'
import { cn } from '@/lib/helpers'
import { useHomeCoords, useTripConfig } from '@/hooks/useTripConfig'
import type { Category } from '@/types/db'

// Fix Leaflet's default marker icons (Vite doesn't import them correctly by default)
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png'
import iconUrl from 'leaflet/dist/images/marker-icon.png'
import shadowUrl from 'leaflet/dist/images/marker-shadow.png'

const defaultIcon = L.icon({
  iconUrl,
  iconRetinaUrl,
  shadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
})
L.Marker.prototype.options.icon = defaultIcon

const CATEGORY_COLORS: Record<Category, string> = {
  activity: '#1F4E78',
  restaurant: '#C97B5E',
  dish: '#7E3F8F',
  game: '#5B7C3E',
  film: '#2D6BA0',
  custom: '#3A3A3A',
}

const CATEGORY_LABELS: Record<Category, string> = {
  activity: 'Activités',
  restaurant: 'Restaurants',
  dish: 'Cuisine',
  game: 'Jeux',
  film: 'Films',
  custom: 'Autres',
}

type Filter = 'all' | 'mine_loves' | 'unvoted' | Category

/**
 * Recentre la carte au montage, force le layout recalculé
 * (Leaflet bug fréquent dans les containers à hauteur dynamique).
 */
function MapReady() {
  const map = useMap()
  useEffect(() => {
    setTimeout(() => map.invalidateSize(), 50)
  }, [map])
  return null
}

export function MapPage() {
  const { memberId } = useMember()
  const { data: items } = useItems()
  const { data: myVotes } = useMyVotes(memberId)
  const { data: config } = useTripConfig()
  const home = useHomeCoords()
  const [filter, setFilter] = useState<Filter>('all')

  const geocoded = useMemo(() => (items ?? []).filter((i) => i.latitude != null && i.longitude != null), [items])

  const visible = useMemo(() => {
    return geocoded.filter((i) => {
      if (filter === 'all') return true
      if (filter === 'mine_loves') {
        const v = myVotes?.get(i.id)
        return v && v.score >= 3
      }
      if (filter === 'unvoted') {
        return !myVotes?.has(i.id)
      }
      return i.category === filter
    })
  }, [geocoded, filter, myVotes])

  return (
    <div className="flex flex-col h-[calc(100vh-7rem)]">
      <div className="px-4 py-3 space-y-2 shrink-0 bg-pierre">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-serif text-2xl text-mer">Carte</h2>
          <p className="text-xs text-ardoise-soft">
            {visible.length} sur {geocoded.length} géolocalisés
          </p>
        </div>
        <div className="flex gap-1.5 overflow-x-auto -mx-4 px-4 pb-1 scrollbar-none">
          <Chip active={filter === 'all'} onClick={() => setFilter('all')}>Tout</Chip>
          <Chip active={filter === 'mine_loves'} onClick={() => setFilter('mine_loves')}>★ Mes coups de cœur</Chip>
          <Chip active={filter === 'unvoted'} onClick={() => setFilter('unvoted')}>À noter</Chip>
          {(['activity', 'restaurant', 'dish', 'game', 'film'] as Category[]).map((c) => (
            <Chip key={c} active={filter === c} onClick={() => setFilter(c)}>
              {CATEGORY_LABELS[c]}
            </Chip>
          ))}
        </div>
      </div>

      <div className="flex-1 relative">
        <MapContainer
          center={[home.latitude, home.longitude]}
          zoom={10}
          className="absolute inset-0 z-0"
          scrollWheelZoom
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          />
          <MapReady />

          {/* Point d'attache du séjour */}
          <Marker position={[home.latitude, home.longitude]}>
            <Popup>
              <div className="font-sans">
                <div className="font-semibold text-mer">{config?.location ?? config?.name ?? 'Point d\'attache'}</div>
                <div className="text-xs text-ardoise-soft">Notre base</div>
              </div>
            </Popup>
          </Marker>

          {/* Items géolocalisés — cercles colorés par catégorie */}
          {visible.map((item) => (
            <CircleMarker
              key={item.id}
              center={[item.latitude!, item.longitude!]}
              radius={8}
              pathOptions={{
                color: CATEGORY_COLORS[item.category],
                fillColor: CATEGORY_COLORS[item.category],
                fillOpacity: 0.7,
                weight: 2,
              }}
            >
              <Popup>
                <div className="font-sans space-y-1">
                  <div className="font-semibold text-ardoise">{item.title}</div>
                  {item.subcategory && (
                    <div className="text-[10px] uppercase tracking-wider text-mer-soft">
                      {item.subcategory}
                    </div>
                  )}
                  {item.location && (
                    <div className="text-xs text-ardoise-soft">{item.location}</div>
                  )}
                  {item.stats.vote_count > 0 && (
                    <div className="text-xs">
                      <span className="font-semibold">{item.stats.avg_score.toFixed(1)}</span>
                      <span className="text-ardoise-soft"> / 4 · {item.stats.vote_count} vote{item.stats.vote_count > 1 ? 's' : ''}</span>
                    </div>
                  )}
                  <Link
                    to={categoryPath(item.category)}
                    className="text-xs text-mer underline inline-block mt-1"
                  >
                    Voir détail →
                  </Link>
                </div>
              </Popup>
            </CircleMarker>
          ))}
        </MapContainer>
      </div>

      {/* Légende couleurs */}
      <div className="px-4 py-2 border-t border-sable/40 bg-white shrink-0">
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-ardoise-soft">
          <Legend color="#C71585" label="Maison" filled />
          {(['activity', 'restaurant', 'dish', 'game', 'film'] as Category[]).map((c) => (
            <Legend key={c} color={CATEGORY_COLORS[c]} label={CATEGORY_LABELS[c]} />
          ))}
        </div>
      </div>
    </div>
  )
}

function Legend({ color, label, filled }: { color: string; label: string; filled?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span
        className={cn('inline-block w-3 h-3 rounded-full', filled ? '' : 'border-2')}
        style={{
          backgroundColor: filled ? color : 'transparent',
          borderColor: color,
        }}
      />
      {label}
    </span>
  )
}

function categoryPath(c: Category): string {
  switch (c) {
    case 'activity': return '/activites'
    case 'film': return '/films'
    case 'dish': return '/cuisine'
    case 'game': return '/jeux'
    case 'restaurant': return '/restaurants'
    case 'custom': return '/idees'
  }
}
