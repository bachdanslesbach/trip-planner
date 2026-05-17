import { Link } from 'react-router-dom'
import { Sparkles } from 'lucide-react'
import type { ReactNode } from 'react'

interface EmptyStateProps {
  title: string
  message?: string
  cta?: { label: string; to: string }
  icon?: ReactNode
}

export function EmptyState({ title, message, cta, icon }: EmptyStateProps) {
  return (
    <div className="text-center py-12 px-4">
      <div className="mx-auto w-14 h-14 rounded-full bg-sable/40 flex items-center justify-center text-mer-soft mb-3">
        {icon ?? <Sparkles className="w-6 h-6" />}
      </div>
      <h3 className="font-serif text-lg text-ardoise">{title}</h3>
      {message && <p className="text-sm text-ardoise-soft mt-1 max-w-xs mx-auto">{message}</p>}
      {cta && (
        <Link
          to={cta.to}
          className="inline-block mt-4 px-4 py-2 bg-mer text-white text-sm rounded-lg font-medium"
        >
          {cta.label}
        </Link>
      )}
    </div>
  )
}
