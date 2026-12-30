
import 'server-only'

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

function getSupabaseConfig() {
  const url = (
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    ''
  ).trim()

  const key = (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ''
  ).trim()

  if (!url) {
    throw new Error(
      'SUPABASE_CONFIG_ERROR: Supabase URL is missing. Check NEXT_PUBLIC_SUPABASE_URL.'
    )
  }

  if (!key) {
    throw new Error(
      'SUPABASE_CONFIG_ERROR: Publishable key is missing. Check NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.'
    )
  }

  let parsedUrl: URL

  try {
    parsedUrl = new URL(url)
  } catch {
    throw new Error(
      'SUPABASE_CONFIG_ERROR: Supabase URL is invalid.'
    )
  }

  if (
    parsedUrl.protocol !== 'https:' &&
    parsedUrl.hostname !== 'localhost' &&
    parsedUrl.hostname !== '127.0.0.1'
  ) {
    throw new Error(
      'SUPABASE_CONFIG_ERROR: Supabase URL must use HTTPS.'
    )
  }

  return { url, key }
}

export async function createClient() {
  const { url, key } = getSupabaseConfig()
  const cookieStore = await cookies()

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },

      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options)
          })
        } catch {
          // Cookie updates may not be available in Server Components.
        }
      },
    },
  })
}

