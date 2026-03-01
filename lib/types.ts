// @ts-nocheck
export interface Workspace {
  id: string
  name: string
  slug: string
  created_at: string
}

export interface Project {
  id: string
  workspace_id: string
  vertical_id: string
  name: string
  slug: string
  status: 'active' | 'inactive'
  created_at: string
}

export interface ProjectConnection {
  id: string
  project_id: string
  supabase_url: string
  supabase_anon_key: string
}

export interface UserProfile {
  id: string
  email: string
  role: 'admin' | 'user'
  active_project_id: string | null
  created_at: string
}

export interface ActiveProject {
  project: Project
  connection: ProjectConnection
}

export type Row = Record<string, unknown>
