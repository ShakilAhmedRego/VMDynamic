# VerifiedMeasure V6 — Multi-Tenant Data Intelligence Engine

## Required Vercel Environment Variables

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Control plane Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Control plane Supabase anon key (never service role) |

## Setup Order

1. **Control plane DB** — run `supabase/control_plane.sql` in your control plane Supabase project
2. **Each vertical DB** — run `supabase/vertical_portable.sql` in each vertical's Supabase project
3. **GitHub** — push this repo
4. **Vercel** — import repo, add the 2 env vars above, deploy
5. **Create workspace + project** — via Supabase table editor or SQL:
   ```sql
   insert into workspaces (name, slug) values ('My Org', 'my-org');
   insert into projects (workspace_id, vertical_id, name, slug)
   values ('<workspace-id>', 'salesintel', 'Sales Intelligence', 'sales-1');
   insert into project_connections (project_id, supabase_url, supabase_anon_key)
   values ('<project-id>', 'https://xxx.supabase.co', 'eyJ...');
   insert into user_projects (user_id, project_id) values ('<user-id>', '<project-id>');
   ```
6. **Grant credits** — `insert into credit_ledger (user_id, delta, reason) values ('<uid>', 100, 'welcome');`

## Routes

- `/login` — landing + auth
- `/select-project` — workspace project picker
- `/app/[projectSlug]/[verticalId]` — vertical dashboard

## Architecture

One control plane (auth, workspaces, projects, credits). Many isolated vertical databases. All governed by RLS. No service role keys in runtime.
