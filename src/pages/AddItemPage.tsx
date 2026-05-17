import { useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { useMember } from '@/hooks/useMember'
import { useToast } from '@/components/ui/Toast'
import { useQueryClient } from '@tanstack/react-query'
import { ItemForm, payloadFromValues, type ItemFormValues } from '@/components/ItemForm'

const CATEGORY_PATHS: Record<string, string> = {
  activity: '/activites',
  restaurant: '/restaurants',
  film: '/films',
  dish: '/cuisine',
  game: '/jeux',
}

export function AddItemPage() {
  const navigate = useNavigate()
  const { memberId, member } = useMember()
  const toast = useToast()
  const qc = useQueryClient()

  if (!memberId) {
    return (
      <div className="px-4 py-8 text-center">
        <p>Choisis d'abord ton prénom.</p>
      </div>
    )
  }

  const handleSubmit = async (values: ItemFormValues) => {
    const payload = {
      ...payloadFromValues(values),
      added_by: memberId,
      is_seed: false,
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await supabase.from('items').insert(payload as any)
    if (error) {
      toast.show({ title: 'Erreur', description: error.message, variant: 'error' })
      return
    }
    toast.show({
      title: 'Ajouté !',
      description: `${values.title} a été ajouté${member ? ' par ' + member.name : ''}.`,
    })
    qc.invalidateQueries({ queryKey: ['items'] })
    const target = CATEGORY_PATHS[values.category] ?? '/activites'
    navigate(target)
  }

  return (
    <div className="px-4 py-4 space-y-4">
      <div>
        <h2 className="font-serif text-2xl text-mer">Ajouter une idée</h2>
        <p className="text-sm text-ardoise-soft mt-0.5">
          Une activité, un restaurant, un film, un plat, un jeu — tout est bienvenu.
        </p>
      </div>

      <div className="bg-white rounded-2xl p-4 border border-sable/40">
        <ItemForm submitLabel="Ajouter" onSubmit={handleSubmit} />
      </div>
    </div>
  )
}
