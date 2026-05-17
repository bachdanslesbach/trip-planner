import { cn } from '@/lib/helpers'

interface MemberBadgeProps {
  name: string
  color: string | null
  size?: 'sm' | 'md' | 'lg'
  className?: string
  title?: string
}

export function MemberBadge({ name, color, size = 'md', className, title }: MemberBadgeProps) {
  const sizes = {
    sm: 'h-5 w-5 text-[10px]',
    md: 'h-7 w-7 text-xs',
    lg: 'h-9 w-9 text-sm',
  }
  const initial = name.charAt(0).toUpperCase()
  return (
    <span
      className={cn(
        'inline-flex items-center justify-center rounded-full font-semibold text-white shrink-0',
        sizes[size],
        className,
      )}
      style={{ backgroundColor: color ?? '#6B6B6B' }}
      title={title ?? name}
      aria-label={name}
    >
      {initial}
    </span>
  )
}
