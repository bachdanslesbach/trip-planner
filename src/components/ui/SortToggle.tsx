import { cn } from '@/lib/helpers'

export type SortMode = 'recent' | 'popular'

interface SortToggleProps {
  value: SortMode
  onChange: (mode: SortMode) => void
}

export function SortToggle({ value, onChange }: SortToggleProps) {
  return (
    <div className="flex gap-2 text-xs">
      <button
        onClick={() => onChange('recent')}
        className={cn(value === 'recent' ? 'text-mer font-medium' : 'text-ardoise-soft')}
      >
        Récents
      </button>
      <span className="text-ardoise-soft/40">·</span>
      <button
        onClick={() => onChange('popular')}
        className={cn(value === 'popular' ? 'text-mer font-medium' : 'text-ardoise-soft')}
      >
        Plus populaires
      </button>
    </div>
  )
}
