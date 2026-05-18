import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Map, Calendar, Plus, Lightbulb, User, Languages } from 'lucide-react'
import { MemberBadge } from '@/components/ui/MemberBadge'
import { useMember } from '@/hooks/useMember'
import { useUnvotedCount } from '@/hooks/useUnvotedCount'
import { useTripConfig } from '@/hooks/useTripConfig'
import { cn, formatDayShortFr } from '@/lib/helpers'

export function Layout() {
  const { t, i18n } = useTranslation()
  const { memberId, member, clearMember } = useMember()
  const { data: config } = useTripConfig()
  const location = useLocation()
  const { data: unvoted = 0 } = useUnvotedCount(memberId)

  const subtitle = config
    ? `${formatDayShortFr(config.start_date)} → ${formatDayShortFr(config.end_date)}`
    : ''

  const TABS = [
    { to: '/activites', label: t('nav.activities'), icon: Map },
    { to: '/calendrier', label: t('nav.schedule'), icon: Calendar },
    { to: '/ajouter', label: t('nav.add'), icon: Plus, primary: true },
    { to: '/idees', label: t('nav.ideas'), icon: Lightbulb },
    { to: '/mon-tableau', label: t('nav.me'), icon: User },
  ]

  const toggleLanguage = () => {
    i18n.changeLanguage(i18n.language === 'en' ? 'fr' : 'en')
  }

  return (
    <div className="min-h-screen flex flex-col bg-pierre">
      <header className="bg-white border-b border-sable/60 pt-safe sticky top-0 z-10">
        <div className="px-4 py-3 flex items-center justify-between max-w-3xl mx-auto">
          <div>
            <h1 className="font-serif text-lg leading-tight text-mer">
              {config?.name ?? t('welcome.appName')}
            </h1>
            {subtitle && <p className="text-[11px] text-ardoise-soft">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLanguage}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] text-ardoise-soft hover:text-mer border border-sable rounded-full"
              title={i18n.language === 'en' ? 'Switch to French' : 'Passer en anglais'}
            >
              <Languages className="w-3 h-3" />
              {i18n.language === 'en' ? 'EN' : 'FR'}
            </button>
            {member && (
              <button
                type="button"
                onClick={() => {
                  if (confirm(t('common.confirm') + ' ?')) clearMember()
                }}
                className="flex items-center gap-2 px-2 py-1 rounded-full hover:bg-pierre transition-colors"
                title={t('common.edit')}
              >
                <span className="text-sm text-ardoise">{member.name}</span>
                {member.is_admin && (
                  <span className="text-[9px] uppercase tracking-wider bg-bocage text-white px-1.5 py-0.5 rounded">
                    {t('admin.badge')}
                  </span>
                )}
                <MemberBadge name={member.name} color={member.display_color} size="md" />
              </button>
            )}
          </div>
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
