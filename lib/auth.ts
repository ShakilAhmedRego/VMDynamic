// @ts-nocheck
import { supabase } from './supabase'

export async function getUserRole(userId: string): Promise<'admin' | 'user'> {
  const { data } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', userId)
    .single()
  return (data?.role as 'admin' | 'user') ?? 'user'
}
