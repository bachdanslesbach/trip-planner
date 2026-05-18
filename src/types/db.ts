// Minimal DB types (hand-written to avoid Supabase CLI dependency).
// Regenerate with:
//   npx supabase gen types typescript --project-id <ref> > src/types/db.ts

export type BabyFriendly = 'yes' | 'no' | 'partial' | 'unknown'
export type Category = 'activity' | 'film' | 'dish' | 'game' | 'restaurant' | 'custom'
export type Slot = 'matin' | 'dejeuner' | 'midi' | 'apres_midi' | 'diner' | 'soir'

export interface TripConfig {
  id: string
  name: string
  start_date: string
  end_date: string
  location: string | null
  home_latitude: number | null
  home_longitude: number | null
  language: 'fr' | 'en'
  singleton: boolean
}

export interface FamilyMember {
  id: string
  name: string
  display_color: string | null
  is_voter: boolean
  is_admin: boolean
  email: string | null
  created_at: string
}

export interface Item {
  id: string
  category: Category
  subcategory: string | null
  title: string
  description: string | null
  location: string | null
  distance_minutes: number | null
  latitude: number | null
  longitude: number | null
  price: string | null
  duration: string | null
  baby_friendly: BabyFriendly | null
  reservation_needed: boolean
  reservation_note: string | null
  closures: string | null
  external_link: string | null
  added_by: string | null
  is_seed: boolean
  meta: Record<string, unknown>
  created_at: string
}

export interface Vote {
  id: string
  member_id: string
  item_id: string
  score: number
  comment: string | null
  created_at: string
  updated_at: string
}

export interface ScheduleSlot {
  id: string
  day: string
  slot: Slot
  item_id: string | null
  note: string | null
  is_locked: boolean
  created_at: string
}

export interface SlotParticipant {
  id: string
  schedule_slot_id: string
  member_id: string
  created_at: string
}

export interface ItemComment {
  id: string
  item_id: string
  member_id: string
  body: string
  created_at: string
  updated_at: string
}

export interface ItemVoteStats {
  item_id: string
  vote_count: number
  avg_score: number
  loves: number
  nopes: number
  positives: number
}

// Types Insert (subset des champs requis)
export type ItemInsert = Omit<Item, 'id' | 'created_at' | 'meta'> & {
  id?: string
  created_at?: string
  meta?: Record<string, unknown>
}

export type VoteInsert = Omit<Vote, 'id' | 'created_at' | 'updated_at'> & {
  id?: string
  created_at?: string
  updated_at?: string
}

export type ScheduleSlotInsert = Omit<ScheduleSlot, 'id' | 'created_at'> & {
  id?: string
  created_at?: string
}

export type FamilyMemberInsert = Omit<FamilyMember, 'id' | 'created_at'> & {
  id?: string
  created_at?: string
}

// Interface Database minimale compatible avec @supabase/supabase-js
export interface Database {
  public: {
    Tables: {
      family_members: {
        Row: FamilyMember
        Insert: FamilyMemberInsert
        Update: Partial<FamilyMemberInsert>
      }
      items: {
        Row: Item
        Insert: ItemInsert
        Update: Partial<ItemInsert>
      }
      votes: {
        Row: Vote
        Insert: VoteInsert
        Update: Partial<VoteInsert>
      }
      schedule_slots: {
        Row: ScheduleSlot
        Insert: ScheduleSlotInsert
        Update: Partial<ScheduleSlotInsert>
      }
    }
    Views: {
      item_vote_stats: {
        Row: ItemVoteStats
      }
    }
  }
}
