// @ts-nocheck
'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { resolveProject } from '@/lib/projects'
import { VERTICALS } from '@/lib/verticals'
import TopNav from '@/components/TopNav'
import VerticalRenderer from '@/components/verticals/VerticalRenderer'
import type { ActiveProject } from '@/lib/types'

export default function VerticalPage() {
  const params = useParams()
  const router = useRouter()
  const projectSlug = params.projectSlug as string
  const verticalId = params.verticalId as string

  const [activeProject, setActiveProject] = useState<ActiveProject | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const vertical = VERTICALS[verticalId]

  useEffect(() => {
    async function init() {
      const { data } = await supabase.auth.getSession()
      const uid = data.session?.user?.id
      if (!uid) { router.replace('/login'); return }
      setUserId(uid)

      if (!vertical) { setError('Unknown vertical: ' + verticalId); setLoading(false); return }

      const resolved = await resolveProject(projectSlug, uid)
      if (!resolved) { router.replace('/select-project'); return }
      if (resolved.project.vertical_id !== verticalId) {
        router.replace(`/app/${projectSlug}/${resolved.project.vertical_id}`)
        return
      }
      setActiveProject(resolved)
      setLoading(false)
    }
    init()
  }, [projectSlug, verticalId, router])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center animate-pulse">
            <span className="text-white font-bold text-sm">VM</span>
          </div>
          <div className="text-sm text-gray-400 animate-pulse">Loading project…</div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="text-4xl mb-4">⚠️</div>
          <h2 className="text-lg font-semibold text-gray-800 mb-2">Project Error</h2>
          <p className="text-gray-500 text-sm">{error}</p>
        </div>
      </div>
    )
  }

  if (!activeProject || !userId || !vertical) return null

  return (
    <div className={`min-h-screen flex flex-col ${vertical.forceDark ? 'dark cyber-dark' : 'bg-gray-50 dark:bg-gray-950'}`}>
      <TopNav
        projectSlug={projectSlug}
        verticalId={verticalId}
        userId={userId}
        projectName={activeProject.project.name}
      />
      <main className="flex-1 overflow-auto">
        <VerticalRenderer
          vertical={vertical}
          userId={userId}
          connection={activeProject.connection}
        />
      </main>
    </div>
  )
}
