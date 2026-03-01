// @ts-nocheck
import { supabase } from './supabase'

export async function getCreditBalance(userId: string): Promise<number> {
  const { data, error } = await supabase
    .from('credit_ledger')
    .select('delta')
    .eq('user_id', userId)
  if (error) return 0
  const rows = (data ?? []) as Record<string, unknown>[]
  return rows.reduce((acc, row) => acc + (Number(row.delta) || 0), 0)
}
