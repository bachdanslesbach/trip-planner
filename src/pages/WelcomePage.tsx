import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useFamilyMembers, useMember } from '@/hooks/useMember'
import { useTripConfig } from '@/hooks/useTripConfig'
import { MemberBadge } from '@/components/ui/MemberBadge'
import { supabase } from '@/lib/supabase'
import { useQueryClient } from '@tanstack/react-query'
import { cn, formatDayFr } from '@/lib/helpers'

export function WelcomePage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { data: members, isLoading } = useFamilyMembers()
  const { data: config } = useTripConfig()
  const { setMember } = useMember()
  const [adding, setAdding] = useState(false)
  const [newName, setNewName] = useState('')
  const [newColor, setNewColor] = useState('#1F4E78')
  const qc = useQueryClient()

  const voters = members?.filter((m) => m.is_voter) ?? []

  const pick = (id: string) => {
    setMember(id)
    navigate('/activites')
  }

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newName.trim()) return
    const row = { name: newName.trim(), display_color: newColor, is_voter: true }
    const { data, error } = await supabase
      .from('family_members')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .insert(row as any)
      .select()
      .single()
    if (error) {
      alert(error.message)
      return
    }
    qc.invalidateQueries({ queryKey: ['family_members'] })
    setMember((data as { id: string }).id)
    navigate('/activites')
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 py-12 bg-pierre">
      <div className="max-w-md w-full space-y-8">
        <header className="text-center space-y-2">
          <h1 className="font-serif text-4xl text-mer">{config?.name ?? t('welcome.appName')}</h1>
          {config && (
            <p className="text-ardoise-soft text-sm">
              {formatDayFr(config.start_date)} → {formatDayFr(config.end_date)}
              {config.location && ` · ${config.location}`}
            </p>
          )}
          <p className="text-ardoise mt-4">{t('welcome.pickYourName')}</p>
        </header>

        {isLoading ? (
          <p className="text-center text-ardoise-soft">{t('common.loading')}</p>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {voters.map((m) => (
              <button
                key={m.id}
                onClick={() => pick(m.id)}
                className={cn(
                  'flex items-center gap-3 p-3 rounded-xl bg-white border border-sable/60',
                  'hover:shadow-md hover:border-mer/40 transition-all text-left',
                )}
              >
                <MemberBadge name={m.name} color={m.display_color} size="lg" />
                <span className="font-medium text-ardoise">{m.name}</span>
              </button>
            ))}
          </div>
        )}

        <div className="text-center pt-4">
          {adding ? (
            <form onSubmit={handleAdd} className="bg-white p-4 rounded-xl border border-sable/60 space-y-3 text-left">
              <label className="block text-sm">
                {t('welcome.addNew.firstName')}
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="mt-1 w-full px-3 py-2 border border-sable rounded-lg text-sm"
                  required
                  autoFocus
                />
              </label>
              <label className="block text-sm">
                {t('welcome.addNew.color')}
                <input
                  type="color"
                  value={newColor}
                  onChange={(e) => setNewColor(e.target.value)}
                  className="mt-1 w-full h-10 rounded-lg border border-sable"
                />
              </label>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAdding(false)}
                  className="flex-1 px-3 py-2 text-sm border border-sable rounded-lg text-ardoise-soft"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  className="flex-1 px-3 py-2 text-sm bg-mer text-white rounded-lg"
                >
                  {t('welcome.addMe')}
                </button>
              </div>
            </form>
          ) : (
            <button
              onClick={() => setAdding(true)}
              className="text-sm text-mer hover:underline"
            >
              {t('welcome.notInList')}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
