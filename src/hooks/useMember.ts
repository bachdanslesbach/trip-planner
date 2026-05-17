import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { FamilyMember } from '@/types/db'

const STORAGE_KEY = 'vacances_member_id'

export function getStoredMemberId(): string | null {
  return localStorage.getItem(STORAGE_KEY)
}

export function setStoredMemberId(id: string) {
  localStorage.setItem(STORAGE_KEY, id)
}

export function clearStoredMemberId() {
  localStorage.removeItem(STORAGE_KEY)
}

export function useFamilyMembers() {
  return useQuery({
    queryKey: ['family_members'],
    queryFn: async (): Promise<FamilyMember[]> => {
      const { data, error } = await supabase
        .from('family_members')
        .select('*')
        .order('created_at', { ascending: true })
      if (error) throw error
      return (data ?? []) as FamilyMember[]
    },
    staleTime: 5 * 60 * 1000,
  })
}

export function useMember() {
  const [memberId, setMemberId] = useState<string | null>(() => getStoredMemberId())

  useEffect(() => {
    const onStorage = () => setMemberId(getStoredMemberId())
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const { data: members } = useFamilyMembers()
  const member = members?.find((m) => m.id === memberId) ?? null

  return {
    memberId,
    member,
    setMember: (id: string) => {
      setStoredMemberId(id)
      setMemberId(id)
    },
    clearMember: () => {
      clearStoredMemberId()
      setMemberId(null)
    },
  }
}
