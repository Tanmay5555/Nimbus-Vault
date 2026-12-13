import { createBrowserClient } from '@supabase/ssr'

function createUnconfiguredClient(message) {
  const configError = { message }
  const fail = async () => ({ data: null, error: configError })

  return {
    auth: {
      getUser: async () => ({ data: { user: null }, error: configError }),
      getSession: async () => ({ data: { session: null }, error: configError }),
      signInWithPassword: fail,
      signUp: fail,
      updateUser: fail,
      resetPasswordForEmail: fail,
      signOut: async () => ({ error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
    },
    storage: {
      from: () => ({
        list: async () => ({ data: [], error: configError }),
        upload: fail,
        download: fail,
        remove: fail,
        move: fail,
        createSignedUrl: fail,
        getPublicUrl: () => ({ data: { publicUrl: null } }),
      }),
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          single: fail,
          maybeSingle: fail,
        }),
      }),
      insert: fail,
      update: fail,
      delete: fail,
    }),
  }
}

export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

  const isConfigured = Boolean(
    url &&
      key &&
      !url.includes('placeholder') &&
      !key.includes('placeholder')
  )

  if (!isConfigured) {
    return createUnconfiguredClient(
      'Supabase environment variables are not configured.'
    )
  }

  return createBrowserClient(url, key)
}

