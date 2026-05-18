import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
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
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { memberId, member } = useMember()
  const toast = useToast()
  const qc = useQueryClient()

  if (!memberId) {
    return (
      <div className="px-4 py-8 text-center">
        <p>{t('welcome.pickYourName')}</p>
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
      toast.show({ title: t('common.error'), description: error.message, variant: 'error' })
      return
    }
    toast.show({
      title: t('addItem.saved'),
      description: t('addItem.savedDescription', {
        title: values.title,
        by: member ? t('addItem.by', { name: member.name }) : '',
      }),
    })
    qc.invalidateQueries({ queryKey: ['items'] })
    const target = CATEGORY_PATHS[values.category] ?? '/activites'
    navigate(target)
  }

  return (
    <div className="px-4 py-4 space-y-4">
      <div>
        <h2 className="font-serif text-2xl text-mer">{t('addItem.title')}</h2>
        <p className="text-sm text-ardoise-soft mt-0.5">{t('addItem.subtitle')}</p>
      </div>

      <div className="bg-white rounded-2xl p-4 border border-sable/40">
        <ItemForm submitLabel={t('addItem.submit')} onSubmit={handleSubmit} />
      </div>
    </div>
  )
}
