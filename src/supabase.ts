import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

// Without keys the app still works, saving progress in the browser only. The build-time page render never needs it.
export const supabase: SupabaseClient | null = url && key && !import.meta.env.SSR ? createClient(url, key) : null

export const providers = ((import.meta.env.VITE_AUTH_PROVIDERS as string | undefined) ?? 'google,discord')
  .split(',').map(s => s.trim()).filter(Boolean)
