// @ts-nocheck
'use client'
import { useState, useMemo } from 'react'
import { useVerticalData, safeRender } from '../shared/useVerticalData'
import UnlockBar from '../shared/UnlockBar'
import Drawer, { DrawerField, DrawerSection } from '../shared/Drawer'
import KPICard from '../shared/KPICard'
import { Search, Target, Building2, Mail, Phone, Lock } from 'lucide-react'
import type { ReactNode } from 'react'

export default function SalesIntelDashboard({ vertical, userId, connection }) {
  const d = useVerticalData(vertical, userId, connection)
  const [search, setSearch] = useState('')
  const [industryFilter, setIndustryFilter] = useState('all')
  const [previewRow, setPreviewRow] = useState(null)

  const industries = useMemo(() => ['all', ...Array.from(new Set(d.rows.map(r => String(r.industry || '')).filter(Boolean))).slice(0, 10)], [d.rows])
  const filtered = useMemo(() => d.rows.filter(r =>
    (!search || [r.company, r.full_name, r.title].some(v => String(v || '').toLowerCase().includes(search.toLowerCase()))) &&
    (industryFilter === 'all' || r.industry === industryFilter)
  ), [d.rows, search, industryFilter])

  const kpis = useMemo(() => ({
    total: d.rows.length,
    verified: d.rows.filter(r => r.email_status === 'verified' || r.verified).length,
    highIntent: d.rows.filter(r => Number(r.priority_score || 0) > 80).length,
    unlocked: d.unlockedIds.size,
  }), [d.rows, d.unlockedIds])

  function tabs(row, unlocked): { label: string; content: ReactNode }[] {
    const m = !unlocked
    return [
      { label: 'Contact', content: <div className="space-y-5"><DrawerSection title="Personal"><DrawerField label="Full Name" value={safeRender(row.full_name)} masked={m} /><DrawerField label="Email" value={safeRender(row.email)} masked={m} /><DrawerField label="Phone" value={safeRender(row.phone)} masked={m} /><DrawerField label="LinkedIn" value={safeRender(row.linkedin_url)} masked={m} /></DrawerSection></div> },
      { label: 'Company', content: <div className="space-y-5"><DrawerSection title="Firmographics"><DrawerField label="Company" value={safeRender(row.company)} /><DrawerField label="Title" value={safeRender(row.title)} /><DrawerField label="Industry" value={safeRender(row.industry)} /><DrawerField label="Employees" value={safeRender(row.employee_count)} /><DrawerField label="Revenue Est." value={safeRender(row.revenue_estimate)} masked={m} /></DrawerSection></div> },
      { label: 'Signals', content: <div className="space-y-5"><DrawerSection title="Intent"><DrawerField label="Priority Score" value={safeRender(row.priority_score)} /><DrawerField label="Intent Signal" value={safeRender(row.intent_signal)} /><DrawerField label="Email Status" value={safeRender(row.email_status)} /><DrawerField label="Last Activity" value={safeRender(row.last_activity)} /></DrawerSection></div> },
    ]
  }

  if (d.loading) return <div className="flex items-center justify-center h-96"><div className="animate-pulse text-gray-400">Loading leads…</div></div>

  return (
    <div className="flex h-[calc(100vh-56px)]">
      {/* Col 1: Filters + KPIs */}
      <div className="w-56 shrink-0 border-r border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 flex flex-col p-4 gap-4 overflow-auto">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Industries</div>
          {industries.map(ind => (
            <button key={ind} onClick={() => setIndustryFilter(ind)}
              className={`w-full text-left px-3 py-1.5 rounded-lg text-sm transition-colors ${industryFilter === ind ? 'bg-red-50 dark:bg-red-900/20 text-red-600 font-medium' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'}`}>
              {ind === 'all' ? 'All Industries' : ind}
            </button>
          ))}
        </div>
        <div className="border-t border-gray-100 dark:border-gray-800 pt-4 space-y-3">
          <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Stats</div>
          {[
            { label: 'Total Leads', val: kpis.total },
            { label: 'Verified Emails', val: kpis.verified },
            { label: 'High Intent', val: kpis.highIntent },
            { label: 'Unlocked', val: kpis.unlocked },
          ].map(({ label, val }) => (
            <div key={label} className="flex justify-between items-center">
              <span className="text-xs text-gray-500">{label}</span>
              <span className="text-sm font-bold text-gray-800 dark:text-gray-200">{val}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Col 2: Lead list */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 px-4 py-3 flex items-center gap-3">
          <div className="flex items-center gap-2 flex-1 bg-gray-50 dark:bg-gray-800 rounded-xl px-3 py-2">
            <Search className="w-4 h-4 text-gray-400 shrink-0" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search leads…"
              className="bg-transparent text-sm text-gray-700 dark:text-gray-200 placeholder:text-gray-400 outline-none w-full" />
          </div>
          <span className="text-xs text-gray-400 shrink-0">{filtered.length} leads</span>
        </div>
        <div className="flex-1 overflow-auto divide-y divide-gray-50 dark:divide-gray-800">
          {filtered.map(row => {
            const id = String(row.id ?? '')
            const unlocked = d.unlockedIds.has(id)
            const selected = d.selectedIds.has(id)
            const active = previewRow?.id === row.id
            return (
              <div key={id} onClick={() => setPreviewRow(row)}
                className={`flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors ${active ? 'bg-red-50/50 dark:bg-red-900/10 border-l-2 border-red-500' : 'hover:bg-gray-50 dark:hover:bg-gray-800/50'}`}>
                <input type="checkbox" checked={selected} readOnly
                  onClick={e => { e.stopPropagation(); d.toggleSelect(id) }} className="rounded shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    {unlocked ? <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" /> : <Lock className="w-2.5 h-2.5 text-gray-300 shrink-0" />}
                    <span className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">{safeRender(row.full_name) || safeRender(row.company) || '—'}</span>
                  </div>
                  <div className="text-xs text-gray-400 truncate mt-0.5">{safeRender(row.title)} · {safeRender(row.company)}</div>
                </div>
                {row.priority_score && (
                  <span className={`text-xs font-medium px-1.5 py-0.5 rounded ${Number(row.priority_score) > 80 ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-500'}`}>
                    {row.priority_score}
                  </span>
                )}
              </div>
            )
          })}
          {filtered.length === 0 && <div className="text-center py-16 text-gray-400 text-sm">No leads match filters</div>}
        </div>
        <UnlockBar selectedCount={d.selectedIds.size} newCount={Array.from(d.selectedIds).filter(id => !d.unlockedIds.has(id)).length} unlocking={d.unlocking} creditBalance={d.creditBalance} onUnlock={d.handleUnlock} onClear={d.clearSelection} />
      </div>

      {/* Col 3: Inline preview panel */}
      <div className="w-80 shrink-0 border-l border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 flex flex-col overflow-hidden">
        {previewRow ? (
          <>
            <div className="p-5 border-b border-gray-100 dark:border-gray-800">
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                  <span className="text-red-600 font-bold text-sm">{String(previewRow.full_name || previewRow.company || '?')[0]?.toUpperCase()}</span>
                </div>
                <button onClick={() => d.setDrawerRow(previewRow)} className="text-xs text-blue-600 hover:text-blue-500">Full profile →</button>
              </div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100">{safeRender(previewRow.full_name) || '—'}</h3>
              <p className="text-xs text-gray-500">{safeRender(previewRow.title)}</p>
              <p className="text-xs text-gray-400 mt-0.5">{safeRender(previewRow.company)}</p>
            </div>
            <div className="p-5 space-y-4 overflow-auto flex-1">
              {[
                { icon: <Building2 className="w-3.5 h-3.5" />, label: 'Industry', val: safeRender(previewRow.industry) },
                { icon: <Mail className="w-3.5 h-3.5" />, label: 'Email', val: d.unlockedIds.has(String(previewRow.id)) ? safeRender(previewRow.email) : '●●●●●●@●●●●●●', masked: !d.unlockedIds.has(String(previewRow.id)) },
                { icon: <Phone className="w-3.5 h-3.5" />, label: 'Phone', val: d.unlockedIds.has(String(previewRow.id)) ? safeRender(previewRow.phone) : '●●●●●●●●', masked: !d.unlockedIds.has(String(previewRow.id)) },
                { icon: <Target className="w-3.5 h-3.5" />, label: 'Intent Signal', val: safeRender(previewRow.intent_signal) },
              ].map(({ icon, label, val, masked }) => (
                <div key={label} className="flex items-start gap-3">
                  <span className="text-gray-400 mt-0.5 shrink-0">{icon}</span>
                  <div>
                    <div className="text-[10px] text-gray-400 uppercase tracking-wider">{label}</div>
                    <div className={`text-sm text-gray-800 dark:text-gray-200 mt-0.5 ${masked ? 'blur-sm select-none' : ''}`}>{val || '—'}</div>
                  </div>
                </div>
              ))}
              {!d.unlockedIds.has(String(previewRow.id)) && (
                <button onClick={() => { d.toggleSelect(String(previewRow.id)); d.handleUnlock() }}
                  className="w-full mt-2 flex items-center justify-center gap-2 bg-red-600 hover:bg-red-500 text-white text-sm font-medium py-2.5 rounded-xl transition-colors">
                  <Lock className="w-3.5 h-3.5" /> Unlock · 1 credit
                </button>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <p className="text-sm text-gray-400 text-center px-8">Select a lead to preview contact details</p>
          </div>
        )}
      </div>

      {d.drawerRow && <Drawer open={!!d.drawerRow} onClose={() => d.setDrawerRow(null)} title={String(d.drawerRow.full_name ?? d.drawerRow.company ?? '—')} isUnlocked={d.unlockedIds.has(String(d.drawerRow.id))} onUnlock={() => { d.toggleSelect(String(d.drawerRow!.id)); d.handleUnlock() }} unlocking={d.unlocking} tabs={tabs(d.drawerRow, d.unlockedIds.has(String(d.drawerRow.id)))} />}
    </div>
  )
}
