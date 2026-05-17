import { cn, VOTE_LABELS } from '@/lib/helpers'

interface VoteSliderProps {
  value: number | null
  onChange: (value: number) => void
  disabled?: boolean
}

/**
 * Échelle de vote discrète à 5 boutons (0 → 4).
 * Plus fiable au touch que le slider Radix qui était capricieux sur iOS.
 * Cliquer un autre bouton met à jour le vote, pas besoin de "valider".
 */
export function VoteSlider({ value, onChange, disabled = false }: VoteSliderProps) {
  const hasVoted = value !== null

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs gap-2">
        <span className={cn(
          'font-medium shrink-0',
          hasVoted ? 'text-mer' : 'text-ardoise-soft',
        )}>
          {hasVoted ? `Ton vote : ${value}/4` : 'Note de 0 à 4'}
        </span>
        <span className="text-ardoise-soft italic text-right truncate">
          {hasVoted ? VOTE_LABELS[value!] : '0 = non · 4 = j\'adore'}
        </span>
      </div>
      <div className="grid grid-cols-5 gap-1.5">
        {[0, 1, 2, 3, 4].map((n) => {
          const selected = value === n
          const isReject = n === 0
          return (
            <button
              key={n}
              type="button"
              onClick={() => onChange(n)}
              disabled={disabled}
              aria-label={`Note ${n} : ${VOTE_LABELS[n]}`}
              aria-pressed={selected}
              className={cn(
                'py-2.5 rounded-lg border-2 font-semibold text-base transition-all select-none',
                'active:scale-95',
                selected && isReject && 'bg-terracotta border-terracotta text-white shadow-md',
                selected && !isReject && 'bg-mer border-mer text-white shadow-md',
                !selected && 'bg-white border-sable text-ardoise hover:border-mer/40',
                disabled && 'opacity-50 cursor-not-allowed',
              )}
            >
              {n}
            </button>
          )
        })}
      </div>
    </div>
  )
}
