import { useState, useRef, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import * as Popover from '@radix-ui/react-popover'
import { MessageSquare, X } from 'lucide-react'
import { cn } from '@/lib/helpers'

interface VoteCommentPopoverProps {
  current: string | null
  onSave: (comment: string | null) => void
  disabled?: boolean
}

export function VoteCommentPopover({ current, onSave, disabled }: VoteCommentPopoverProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(current ?? '')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (open) {
      setDraft(current ?? '')
      requestAnimationFrame(() => textareaRef.current?.focus())
    }
  }, [open, current])

  const hasComment = !!current
  const handleSave = () => {
    const trimmed = draft.trim()
    onSave(trimmed === '' ? null : trimmed)
    setOpen(false)
  }

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild disabled={disabled}>
        <button
          type="button"
          className={cn(
            'inline-flex items-center gap-1 text-xs transition-colors',
            hasComment ? 'text-bocage hover:text-bocage/80' : 'text-ardoise-soft hover:text-mer',
            disabled && 'opacity-40 cursor-not-allowed',
          )}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          {hasComment ? t('vote.editNote') : t('vote.addNote')}
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="top"
          align="start"
          sideOffset={4}
          className={cn(
            'bg-white rounded-xl shadow-lg border border-sable/60 p-3 w-80 max-w-[calc(100vw-2rem)] z-30',
            'data-[state=open]:animate-in data-[state=closed]:animate-out',
          )}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-ardoise">{t('vote.yourComment')}</span>
            <Popover.Close className="text-ardoise-soft hover:text-ardoise">
              <X className="w-3.5 h-3.5" />
            </Popover.Close>
          </div>
          <textarea
            ref={textareaRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={t('vote.commentPlaceholder')}
            className="w-full text-sm p-2 border border-sable rounded-lg focus:outline-none focus:ring-2 focus:ring-mer/30 resize-none"
            rows={3}
            maxLength={300}
          />
          <div className="flex justify-between items-center mt-2">
            <span className="text-[10px] text-ardoise-soft">{draft.length}/300</span>
            <button
              type="button"
              onClick={handleSave}
              className="px-3 py-1.5 bg-mer text-white text-xs rounded-lg font-medium"
            >
              {t('common.save')}
            </button>
          </div>
          <Popover.Arrow className="fill-white" />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
