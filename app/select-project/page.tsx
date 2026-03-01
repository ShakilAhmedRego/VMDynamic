// @ts-nocheck
'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { getUserProjects, setActiveProject } from '@/lib/projects'
import { VERTICALS } from '@/lib/verticals'
import { LogOut, Plus, ArrowRight } from 'lucide-react'
import type { Project } from '@/lib/types'

export default function SelectProjectPage() {
  const router = useRouter()
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [userId, setUserId] = useState<string | null>(null)

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      const uid = data.session?.user?.id
      if (!uid) { router.replace('/login'); return }
      setUserId(uid)
      const ps = await getUserProjects(uid)
      setProjects(ps)
      setLoading(false)
    })
  }, [router])

  async function selectProject(project: Project) {
    if (!userId) return
    await setActiveProject(userId, project.id)
    const vertical = VERTICALS[project.vertical_id]
    router.push(`/app/${project.slug}/${project.vertical_id}`)
  }

  async function signOut() {
    await supabase.auth.signOut()
    router.replace('/login')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center animate-pulse">
          <span className="text-white font-bold text-sm">VM</span>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <header className="border-b border-white/5 px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center font-black text-white text-xs">VM</div>
          <span className="font-bold text-white">VerifiedMeasure</span>
        </div>
        <button onClick={signOut} className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-white transition-colors">
          <LogOut className="w-4 h-4" /> Sign out
        </button>
      </header>

      <main className="max-w-4xl mx-auto px-8 py-16">
        <div className="mb-12">
          <h1 className="text-3xl font-bold text-white mb-2">Select a project</h1>
          <p className="text-gray-400">Choose the data vertical you want to access.</p>
        </div>

        {projects.length === 0 ? (
          <div className="text-center py-24 bg-gray-900/50 rounded-2xl border border-white/5">
            <div className="text-5xl mb-4">📭</div>
            <h3 className="text-lg font-semibold text-white mb-2">No projects yet</h3>
            <p className="text-gray-400 text-sm mb-6">Contact your administrator to get access to a project.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {projects.map(project => {
              const vertical = VERTICALS[project.vertical_id]
              return (
                <button
                  key={project.id}
                  onClick={() => selectProject(project)}
                  className="group text-left bg-gray-900/60 hover:bg-gray-800/80 border border-white/5 hover:border-white/20 rounded-2xl p-6 transition-all hover:scale-[1.01] animate-slide-up"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{vertical?.icon ?? '📊'}</span>
                      <div>
                        <div className="text-sm font-bold text-white">{project.name}</div>
                        <div className="text-xs text-gray-500">{project.slug}</div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-gray-600 group-hover:text-blue-400 group-hover:translate-x-1 transition-all mt-1" />
                  </div>
                  <div className="text-xs text-gray-400 leading-relaxed">{vertical?.description}</div>
                  <div className="mt-4 flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium"
                      style={{ background: (vertical?.accentColor ?? '#6366f1') + '20', color: vertical?.accentColor ?? '#6366f1' }}>
                      {vertical?.shortLabel ?? project.vertical_id}
                    </span>
                    {project.status === 'active' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-900/30 text-emerald-400">
                        Active
                      </span>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
