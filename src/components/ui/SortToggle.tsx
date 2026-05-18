import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/helpers'

export type SortMode = 'recent' | 'popular'

interface SortToggleProps {
  value: SortMode
  onChange: (mode: SortMode) => void
}

export function SortToggle({ value, onChange }: SortToggleProps) {
  const { t } = useTranslation()
  return (
    <div className="flex gap-2 text-xs">
      <button
        onClick={() => onChange('recent')}
        className={cn(value === 'recent' ? 'text-mer font-medium' : 'text-ardoise-soft')}
      >
        {t('activities.recent')}
      </button>
      <span className="text-ardoise-soft/40">·</span>
      <button
        onClick={() => onChange('popular')}
        className={cn(value === 'popular' ? 'text-mer font-medium' : 'text-ardoise-soft')}
      >
        {t('activities.popular')}
      </button>
    </div>
  )
}
