import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL as string,
  import.meta.env.VITE_SUPABASE_ANON_KEY as string
)

export type Category = { id: string; name: string; emoji: string; has_units: boolean; position: number }
export type Item = {
  id: string; category_id: string; name: string; qty: number | null; unit: string | null
  done: boolean; done_by: string | null; done_at: string | null; price: number | null; hidden: boolean; added_by: string | null; created_at: string
}
