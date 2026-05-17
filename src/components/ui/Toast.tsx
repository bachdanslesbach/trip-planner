import * as ToastPrimitive from '@radix-ui/react-toast'
import { createContext, useContext, useState, type ReactNode } from 'react'
import { cn } from '@/lib/helpers'

interface ToastItem {
  id: number
  title: string
  description?: string
  variant?: 'success' | 'error'
}

interface ToastCtx {
  show: (t: Omit<ToastItem, 'id'>) => void
}

const Ctx = createContext<ToastCtx | null>(null)

export function useToast() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])

  const show: ToastCtx['show'] = (t) => {
    const id = Date.now() + Math.random()
    setItems((prev) => [...prev, { ...t, id }])
    setTimeout(() => setItems((prev) => prev.filter((x) => x.id !== id)), 4000)
  }

  return (
    <Ctx.Provider value={{ show }}>
      <ToastPrimitive.Provider swipeDirection="right">
        {children}
        {items.map((t) => (
          <ToastPrimitive.Root
            key={t.id}
            className={cn(
              'bg-white shadow-lg rounded-lg p-4 border-l-4',
              t.variant === 'error' ? 'border-terracotta' : 'border-bocage',
              'data-[state=open]:animate-[slideIn_150ms_ease-out]',
              'data-[state=closed]:animate-[fadeOut_100ms_ease-in]',
            )}
            open
            onOpenChange={(open) => !open && setItems((prev) => prev.filter((x) => x.id !== t.id))}
          >
            <ToastPrimitive.Title className="font-medium text-ardoise">
              {t.title}
            </ToastPrimitive.Title>
            {t.description && (
              <ToastPrimitive.Description className="text-sm text-ardoise-soft mt-1">
                {t.description}
              </ToastPrimitive.Description>
            )}
          </ToastPrimitive.Root>
        ))}
        <ToastPrimitive.Viewport className="fixed bottom-24 right-4 left-4 sm:left-auto sm:bottom-6 sm:right-6 sm:max-w-sm z-50 flex flex-col gap-2 outline-none" />
      </ToastPrimitive.Provider>
    </Ctx.Provider>
  )
}
