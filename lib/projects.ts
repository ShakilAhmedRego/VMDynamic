// @ts-nocheck
import { supabase } from './supabase'
import type { ActiveProject, Project, ProjectConnection } from './types'

// Load all projects accessible to the current user
export async function getUserProjects(userId: string): Promise<Project[]> {
  const { data, error } = await supabase
    .from('user_projects')
    .select('project:projects(*)')
    .eq('user_id', userId)
  if (error || !data) return []
  return data.map((r: any) => r.project).filter(Boolean)
}

// Resolve a project slug → project + connection info
export async function resolveProject(
  projectSlug: string,
  userId: string
): Promise<ActiveProject | null> {
  // Load project
  const { data: project, error: pe } = await supabase
    .from('projects')
    .select('*')
    .eq('slug', projectSlug)
    .single()
  if (pe || !project) return null

  // Verify user has access
  const { data: access, error: ae } = await supabase
    .from('user_projects')
    .select('id')
    .eq('user_id', userId)
    .eq('project_id', project.id)
    .single()
  if (ae || !access) return null

  // Load connection info (anon key only — never service role)
  const { data: conn, error: ce } = await supabase
    .from('project_connections')
    .select('id, project_id, supabase_url, supabase_anon_key')
    .eq('project_id', project.id)
    .single()
  if (ce || !conn) return null

  return { project, connection: conn as ProjectConnection }
}

// Persist active project selection on user profile
export async function setActiveProject(
  userId: string,
  projectId: string
): Promise<void> {
  await supabase
    .from('user_profiles')
    .update({ active_project_id: projectId })
    .eq('id', userId)
}

// Get user's last active project
export async function getActiveProjectId(userId: string): Promise<string | null> {
  const { data } = await supabase
    .from('user_profiles')
    .select('active_project_id')
    .eq('id', userId)
    .single()
  return data?.active_project_id ?? null
}
