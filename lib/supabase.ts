// @ts-nocheck
import { createBrowserClient } from '@supabase/ssr'

// Control-plane Supabase client (auth, workspaces, projects, credits)
export const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

// Create a project-scoped client for vertical data reads
// Only anon key — never service role
export function createProjectClient(url: string, anonKey: string) {
  return createBrowserClient(url, anonKey)
}
