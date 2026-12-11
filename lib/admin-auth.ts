import { createClient } from '@/lib/supabase/server'

// Server actions are reachable as public HTTP endpoints, so the /admin page
// guard in middleware doesn't protect them. Every admin action calls this first.
export async function requireAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const adminEmail = process.env.ADMIN_EMAIL
  if (!user || !adminEmail || user.email !== adminEmail) {
    throw new Error('Unauthorized')
  }
}
