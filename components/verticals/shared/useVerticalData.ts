// @ts-nocheck
'use client'

import { useState, useEffect, useCallback } from 'react'
import { createProjectClient } from '@/lib/supabase'
import { getCreditBalance } from '@/lib/credits'
import { supabase as controlPlane } from '@/lib/supabase'
import type { VerticalConfig } from '@/lib/verticals'
import type { ProjectConnection } from '@/lib/types'
import type { ReactNode } from 'react'

export interface UseVerticalDataReturn {
  rows: Record<string, unknown>[]
  unlockedIds: Set<string>
  selectedIds: Set<string>
  loading: boolean
  unlocking: boolean
  error: string | null
  creditBalance: number
  drawerRow: Record<string, unknown> | null
  toggleSelect: (id: string) => void
  selectAll: () => void
  clearSelection: () => void
  handleUnlock: () => Promise<void>
  setDrawerRow: (row: Record<string, unknown> | null) => void
  refresh: () => Promise<void>
}

export function safeRender(value: unknown): ReactNode {
  if (typeof value === 'string') return value
  if (typeof value === 'number') return value
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  if (value === null || value === undefined) return null
  return '—'
}

export function useVerticalData(
  vertical: VerticalConfig,
  userId: string,
  connection: ProjectConnection
): UseVerticalDataReturn {
  const [rows, setRows] = useState<Record<string, unknown>[]>([])
  const [unlockedIds, setUnlockedIds] = useState<Set<string>>(new Set())
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [unlocking, setUnlocking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [creditBalance, setCreditBalance] = useState(0)
  const [drawerRow, setDrawerRow] = useState<Record<string, unknown> | null>(null)

  // Project-scoped client (anon key only — never service role)
  const projectClient = createProjectClient(connection.supabase_url, connection.supabase_anon_key)

  const fetchData = useCallback(async () => {
    if (!userId) return
    setLoading(true)
    setError(null)
    try {
      const [rowsRes, accessRes, balance] = await Promise.all([
        projectClient
          .from(vertical.table)
          .select('*')
          .order(vertical.idField, { ascending: false })
          .limit(200),
        projectClient
          .from(vertical.accessTable)
          .select(vertical.accessIdField)
          .eq('user_id', userId),
        getCreditBalance(userId),
      ])

      if (rowsRes.error) { setError(`Failed to load data: ${rowsRes.error.message}`); setLoading(false); return }

      setRows((rowsRes.data as Record<string, unknown>[]) ?? [])
      const accessRows = (accessRes.data ?? []) as Record<string, unknown>[]
      setUnlockedIds(new Set(accessRows.map(r => String(r[vertical.accessIdField]))))
      setCreditBalance(balance)
    } catch (e) {
      setError('Unexpected error loading data.')
      console.error('[useVerticalData]', e)
    }
    setLoading(false)
  }, [vertical.key, userId, connection.supabase_url])

  useEffect(() => {
    fetchData()
    setSelectedIds(new Set())
    setDrawerRow(null)
  }, [fetchData])

  function toggleSelect(id: string) {
    setSelectedIds(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n })
  }
  function selectAll() {
    setSelectedIds(new Set(rows.map(r => String(r[vertical.idField] ?? r.id))))
  }
  function clearSelection() { setSelectedIds(new Set()) }

  async function handleUnlock() {
    if (!userId || selectedIds.size === 0) return
    const newIds = Array.from(selectedIds).filter(id => !unlockedIds.has(id))
    if (newIds.length === 0) return
    setUnlocking(true)
    try {
      const { error: rpcError } = await projectClient.rpc(vertical.rpc, { [vertical.rpcParam]: newIds })
      if (!rpcError) {
        setUnlockedIds(prev => new Set([...Array.from(prev), ...newIds]))
        setCreditBalance(await getCreditBalance(userId))
        clearSelection()
      } else {
        setError(`Unlock failed: ${rpcError.message}`)
      }
    } catch (e) {
      setError('Unlock failed. Please try again.')
    }
    setUnlocking(false)
  }

  return {
    rows, unlockedIds, selectedIds, loading, unlocking, error, creditBalance,
    drawerRow, toggleSelect, selectAll, clearSelection, handleUnlock, setDrawerRow,
    refresh: fetchData,
  }
}
