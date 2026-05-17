import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string

if (!url || !key) {
  throw new Error(
    'Variables Supabase manquantes : VITE_SUPABASE_URL et VITE_SUPABASE_PUBLISHABLE_KEY (vérifier .env.local).',
  )
}

// Typage explicite côté hooks (cf. types/db.ts) plutôt qu'au niveau du client.
// Plus permissif que createClient<Database> mais évite les erreurs de strict generics
// avec supabase-js v2.105 sans types générés par la CLI.
export const supabase = createClient(url, key, {
  auth: { persistSession: false },
  realtime: { params: { eventsPerSecond: 5 } },
})
