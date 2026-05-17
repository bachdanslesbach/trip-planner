import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { Map, Calendar, Plus, Lightbulb, User } from 'lucide-react'
import { MemberBadge } from '@/components/ui/MemberBadge'
import { useMember } from '@/hooks/useMember'
import { useUnvotedCount } from '@/hooks/useUnvotedCount'
import { useTripConfig } from '@/hooks/useTripConfig'
import { cn, formatDayShortFr } from '@/lib/helpers'

const TABS = [
  { to: '/activites', label: 'Activités', icon: Map },
  { to: '/calendrier', label: 'Calendrier', icon: Calendar },
  { to: '/ajouter', label: 'Ajouter', icon: Plus, primary: true },
  { to: '/idees', label: 'Idées', icon: Lightbulb },
  { to: '/mon-tableau', label: 'Moi', icon: User },
]

export function Layout() {
  const { memberId, member, clearMember } = useMember()
  const { data: config } = useTripConfig()
  const location = useLocation()
  const { data: unvoted = 0 } = useUnvotedCount(memberId)

  const subtitle = config
    ? `${formatDayShortFr(config.start_date)} → ${formatDayShortFr(config.end_date)}`
    : ''

  return (
    <div className="min-h-screen flex flex-col bg-pierre">
      <header className="bg-white border-b border-sable/60 pt-safe sticky top-0 z-10">
        <div className="px-4 py-3 flex items-center justify-between max-w-3xl mx-auto">
          <div>
            <h1 className="font-serif text-lg leading-tight text-mer">
              {config?.name ?? 'Trip Planner'}
            </h1>
            {subtitle && <p className="text-[11px] text-ardoise-soft">{subtitle}</p>}
          </div>
          {member && (
            <button
              type="button"
              onClick={() => {
                if (confirm(`Quitter le mode "${member.name}" ?`)) clearMember()
              }}
              className="flex items-center gap-2 px-2 py-1 rounded-full hover:bg-pierre transition-colors"
              title="Changer d'identité"
            >
              <span className="text-sm text-ardoise">{member.name}</span>
              <MemberBadge name={member.name} color={member.display_color} size="md" />
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 pb-24 max-w-3xl mx-auto w-full">
        <Outlet />
      </main>

      <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-sable/60 z-20 pb-safe">
        <div className="grid grid-cols-5 max-w-3xl mx-auto">
          {TABS.map(({ to, label, icon: Icon, primary }) => {
            const isActive = location.pathname.startsWith(to)
            const showBadge = to === '/mon-tableau' && unvoted > 0
            return (
              <NavLink
                key={to}
                to={to}
                className={cn(
                  'relative flex flex-col items-center justify-center gap-0.5 py-2 transition-colors',
                  isActive ? 'text-mer' : 'text-ardoise-soft hover:text-ardoise',
                )}
              >
                <span className={cn(
                  'relative',
                  primary && 'bg-mer text-white p-1.5 rounded-full -mt-1 shadow-md',
                  primary && isActive && 'bg-mer-soft',
                )}>
                  <Icon className={cn(primary ? 'w-5 h-5' : 'w-5 h-5')} />
                  {showBadge && (
                    <span className="absolute -top-1 -right-1.5 min-w-4 h-4 px-1 rounded-full bg-terracotta text-white text-[9px] font-bold flex items-center justify-center">
                      {unvoted > 99 ? '99+' : unvoted}
                    </span>
                  )}
                </span>
                <span className={cn(
                  'text-[10px] font-medium',
                  primary && '-mt-0.5',
                )}>{label}</span>
              </NavLink>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
