// @ts-nocheck
'use client'
import { useState, useMemo } from 'react'
import { useVerticalData, safeRender } from '../shared/useVerticalData'
import UnlockBar from '../shared/UnlockBar'
import Drawer, { DrawerField, DrawerSection } from '../shared/Drawer'
import KPICard from '../shared/KPICard'
import { Search, Filter, TrendingUp, Star, Zap } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import type { ReactNode } from 'react'

const STAGES = ['Seed', 'Series A', 'Series B', 'Series C', 'Growth', 'Pre-IPO', 'Unknown']
const STAGE_COLORS: Record<string, string> = {
  'Seed': '#a78bfa', 'Series A': '#818cf8', 'Series B': '#6366f1',
  'Series C': '#4f46e5', 'Growth': '#4338ca', 'Pre-IPO': '#10b981', 'Unknown': '#9ca3af'
}

export default function DealflowDashboard({ vertical, userId, connection }) {
  const d = useVerticalData(vertical, userId, connection)
  const [search, setSearch] = useState('')
  const [stageFilter, setStageFilter] = useState('all')
  const [sectorFilter, setSectorFilter] = useState('all')

  const sectors = useMemo(() => ['all', ...Array.from(new Set(d.rows.map(r => String(r.sector || '')).filter(Boolean))).slice(0, 8)], [d.rows])
  const filtered = useMemo(() => d.rows.filter(r =>
    (!search || String(r.company_name || '').toLowerCase().includes(search.toLowerCase())) &&
    (stageFilter === 'all' || r.round_stage === stageFilter || r.stage === stageFilter) &&
    (sectorFilter === 'all' || r.sector === sectorFilter)
  ), [d.rows, search, stageFilter, sectorFilter])

  const stageData = useMemo(() => STAGES.map(s => ({
    stage: s, count: d.rows.filter(r => r.round_stage === s || r.stage === s).length
  })).filter(x => x.count > 0), [d.rows])

  const hotDeals = useMemo(() => d.rows.filter(r => Number(r.intelligence_score || r.score || 0) > 70).slice(0, 5), [d.rows])

  function tabs(row: Record<string, unknown>, unlocked: boolean): { label: string; content: ReactNode }[] {
    const m = !unlocked
    return [
      { label: 'Company', content: <div className="space-y-5"><DrawerSection title="Profile"><DrawerField label="Company" value={safeRender(row.company_name)} /><DrawerField label="Sector" value={safeRender(row.sector)} /><DrawerField label="HQ" value={safeRender(row.hq_location)} /><DrawerField label="Founded" value={safeRender(row.founded_year)} /></DrawerSection><DrawerSection title="Contact"><DrawerField label="Website" value={safeRender(row.website)} masked={m} /><DrawerField label="Email" value={safeRender(row.contact_email)} masked={m} /></DrawerSection></div> },
      { label: 'Funding', content: <div className="space-y-5"><DrawerSection title="Round"><DrawerField label="Stage" value={safeRender(row.round_stage || row.stage)} /><DrawerField label="Total Raised" value={safeRender(row.total_raised)} masked={m} /><DrawerField label="Valuation" value={safeRender(row.valuation)} masked={m} /><DrawerField label="Lead Investors" value={safeRender(row.lead_investors)} masked={m} /></DrawerSection></div> },
    ]
  }

  if (d.loading) return <div className="flex items-center justify-center h-96"><div className="animate-pulse text-gray-400">Loading deal flow…</div></div>

  return (
    <div className="flex h-[calc(100vh-56px)]">
      {/* Left: Main table */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Stage bar */}
        <div className="bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 px-6 py-4">
          <div className="flex gap-2 flex-wrap">
            {['all', ...STAGES].map(s => (
              <button key={s} onClick={() => setStageFilter(s)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${stageFilter === s ? 'bg-indigo-600 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'}`}>
                {s === 'all' ? 'All Stages' : s}
              </button>
            ))}
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 px-6 py-3 flex items-center gap-3">
          <div className="flex items-center gap-2 flex-1 max-w-xs bg-gray-50 dark:bg-gray-800 rounded-xl px-3 py-2">
            <Search className="w-4 h-4 text-gray-400 shrink-0" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search companies…"
              className="bg-transparent text-sm text-gray-700 dark:text-gray-200 placeholder:text-gray-400 outline-none w-full" />
          </div>
          <select value={sectorFilter} onChange={e => setSectorFilter(e.target.value)}
            className="text-sm border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 outline-none">
            {sectors.map(s => <option key={s} value={s}>{s === 'all' ? 'All Sectors' : s}</option>)}
          </select>
          <span className="text-xs text-gray-400">{filtered.length} companies</span>
        </div>

        {/* Table */}
        <div className="flex-1 overflow-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-gray-50 dark:bg-gray-900/80 border-b border-gray-100 dark:border-gray-800">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider w-8">
                  <input type="checkbox" onChange={e => e.target.checked ? d.selectAll() : d.clearSelection()} className="rounded" />
                </th>
                {['Company', 'Stage', 'Sector', 'Score', 'Status'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
              {filtered.map(row => {
                const id = String(row.id ?? '')
                const unlocked = d.unlockedIds.has(id)
                const selected = d.selectedIds.has(id)
                const stage = String(row.round_stage || row.stage || 'Unknown')
                return (
                  <tr key={id} onClick={() => d.setDrawerRow(row)}
                    className={`cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors ${selected ? 'bg-indigo-50/50 dark:bg-indigo-900/10' : ''}`}>
                    <td className="px-4 py-3" onClick={e => { e.stopPropagation(); d.toggleSelect(id) }}>
                      <input type="checkbox" checked={selected} readOnly className="rounded" />
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-900 dark:text-gray-100">
                      <div className="flex items-center gap-2">
                        {unlocked && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />}
                        {safeRender(row.company_name) || '—'}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium"
                        style={{ background: (STAGE_COLORS[stage] ?? '#9ca3af') + '20', color: STAGE_COLORS[stage] ?? '#9ca3af' }}>
                        {stage}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-500">{safeRender(row.sector) || '—'}</td>
                    <td className="px-4 py-3">
                      {row.intelligence_score || row.score
                        ? <div className="flex items-center gap-1"><div className="h-1.5 w-16 bg-gray-200 rounded-full overflow-hidden"><div className="h-full bg-indigo-500 rounded-full" style={{ width: `${Math.min(100, Number(row.intelligence_score || row.score || 0))}%` }} /></div><span className="text-xs text-gray-500">{row.intelligence_score || row.score}</span></div>
                        : <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{safeRender(row.status) || '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {filtered.length === 0 && <div className="text-center py-16 text-gray-400">No companies match your filters</div>}
        </div>
        <UnlockBar selectedCount={d.selectedIds.size} newCount={Array.from(d.selectedIds).filter(id => !d.unlockedIds.has(id)).length} unlocking={d.unlocking} creditBalance={d.creditBalance} onUnlock={d.handleUnlock} onClear={d.clearSelection} />
      </div>

      {/* Right: Hot Deals panel */}
      <div className="w-72 shrink-0 border-l border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-indigo-500" />
            <span className="text-sm font-semibold text-gray-800 dark:text-gray-100">Hot Deals</span>
          </div>
        </div>
        <div className="flex-1 overflow-auto p-4 space-y-3">
          {hotDeals.length === 0 && <p className="text-xs text-gray-400 text-center pt-8">No hot deals yet</p>}
          {hotDeals.map(row => {
            const id = String(row.id ?? '')
            return (
              <button key={id} onClick={() => d.setDrawerRow(row)}
                className="w-full text-left p-3 rounded-xl bg-gray-50 dark:bg-gray-800 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-colors border border-transparent hover:border-indigo-200 dark:hover:border-indigo-700">
                <div className="flex items-center gap-2 mb-1">
                  <Star className="w-3 h-3 text-amber-500 shrink-0" />
                  <span className="text-xs font-semibold text-gray-800 dark:text-gray-100 truncate">{safeRender(row.company_name) || '—'}</span>
                </div>
                <div className="text-[10px] text-gray-400">{safeRender(row.sector)} · Score {safeRender(row.intelligence_score || row.score)}</div>
              </button>
            )
          })}
        </div>
        <div className="p-4 border-t border-gray-100 dark:border-gray-800">
          <div className="text-xs text-gray-400 mb-3">Stage Distribution</div>
          <ResponsiveContainer width="100%" height={120}>
            <BarChart data={stageData} margin={{ top: 0, right: 0, bottom: 0, left: -30 }}>
              <XAxis dataKey="stage" tick={{ fontSize: 9 }} />
              <YAxis tick={{ fontSize: 9 }} />
              <Tooltip contentStyle={{ fontSize: 11 }} />
              <Bar dataKey="count" radius={[3, 3, 0, 0]}>
                {stageData.map((entry, i) => <Cell key={i} fill={STAGE_COLORS[entry.stage] ?? '#6366f1'} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {d.drawerRow && <Drawer open={!!d.drawerRow} onClose={() => d.setDrawerRow(null)}
        title={String(d.drawerRow.company_name ?? '—')}
        isUnlocked={d.unlockedIds.has(String(d.drawerRow.id))}
        onUnlock={() => { d.toggleSelect(String(d.drawerRow!.id)); d.handleUnlock() }}
        unlocking={d.unlocking}
        tabs={tabs(d.drawerRow, d.unlockedIds.has(String(d.drawerRow.id)))} />}
    </div>
  )
}
