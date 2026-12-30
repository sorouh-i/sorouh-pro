import { createClient, SupabaseClient } from '@supabase/supabase-js'

let _c: SupabaseClient | null = null

export function getSupabaseAdmin(): SupabaseClient {
  if (_c) return _c

  const u = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
  const k = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!u) {
    throw new Error('Supabase URL is not configured. Set NEXT_PUBLIC_SUPABASE_URL (or SUPABASE_URL) in the server environment.')
  }
  if (!k) {
    throw new Error('Supabase server key is not configured. Set SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY) in the server environment.')
  }

  let parsedUrl: URL
  try {
    parsedUrl = new URL(u)
  } catch {
    throw new Error('Supabase URL is invalid. Check NEXT_PUBLIC_SUPABASE_URL.')
  }
  if (parsedUrl.protocol !== 'https:' && parsedUrl.hostname !== 'localhost' && parsedUrl.hostname !== '127.0.0.1') {
    throw new Error('Supabase URL must use HTTPS (HTTP is allowed only for localhost).')
  }

  _c = createClient(u, k, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
  return _c
}
