import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useToast } from '@/components/ui/Toast'
import { ItemForm, valuesFromItem, payloadFromValues, type ItemFormValues } from '@/components/ItemForm'
import type { Item } from '@/types/db'

interface EditItemDialogProps {
  item: Item
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function EditItemDialog({ item, open, onOpenChange }: EditItemDialogProps) {
  const toast = useToast()
  const qc = useQueryClient()

  const update = useMutation({
    mutationFn: async (values: ItemFormValues) => {
      const payload = payloadFromValues(values)
      const { error } = await supabase
        .from('items')
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .update(payload as any)
        .eq('id', item.id)
      if (error) throw error
    },
    onSuccess: () => {
      toast.show({ title: 'Modifications enregistrées' })
      qc.invalidateQueries({ queryKey: ['items'] })
      onOpenChange(false)
    },
    onError: (err) => {
      toast.show({ title: 'Erreur', description: String(err), variant: 'error' })
    },
  })

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/50 z-30" />
        <Dialog.Content className="fixed inset-x-4 bottom-4 top-12 z-40 bg-white rounded-2xl flex flex-col shadow-xl max-w-md mx-auto overflow-hidden">
          <div className="px-4 py-3 border-b border-sable/40 flex items-center justify-between shrink-0">
            <Dialog.Title className="font-serif text-lg text-mer">
              Modifier l'item
            </Dialog.Title>
            <Dialog.Close className="p-1 text-ardoise-soft hover:text-ardoise">
              <X className="w-5 h-5" />
            </Dialog.Close>
          </div>
          <div className="flex-1 overflow-y-auto p-4">
            <Dialog.Description className="sr-only">
              Formulaire pour modifier les champs de cet item.
            </Dialog.Description>
            <ItemForm
              initial={valuesFromItem(item)}
              lockCategory
              submitLabel="Enregistrer"
              onSubmit={(values) => update.mutateAsync(values)}
              onCancel={() => onOpenChange(false)}
            />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
