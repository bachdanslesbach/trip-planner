import { cn } from '@/lib/helpers'
import type { ReactNode } from 'react'

interface ChipProps {
  children: ReactNode
  active?: boolean
  onClick?: () => void
  variant?: 'default' | 'subtle'
}

export function Chip({ children, active = false, onClick, variant = 'default' }: ChipProps) {
  const interactive = onClick !== undefined
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!interactive}
      className={cn(
        'px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors',
        interactive && 'cursor-pointer',
        active
          ? 'bg-mer text-white'
          : variant === 'subtle'
            ? 'bg-pierre text-ardoise-soft border border-sable/60'
            : 'bg-white text-ardoise border border-sable hover:bg-pierre',
        !interactive && 'cursor-default',
      )}
    >
      {children}
    </button>
  )
}
