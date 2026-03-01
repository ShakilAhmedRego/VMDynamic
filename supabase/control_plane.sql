-- =====================================================================
-- VERIFIEDMEASURE V6 — CONTROL PLANE SCHEMA
-- Run this in your CONTROL PLANE Supabase project SQL editor
-- =====================================================================

-- ─── USER PROFILES ───────────────────────────────────────────────────
create table if not exists user_profiles (
  id                uuid primary key references auth.users(id) on delete cascade,
  email             text,
  role              text not null default 'user' check (role in ('admin', 'user')),
  active_project_id uuid,
  created_at        timestamptz not null default now()
);

-- Auto-provision profile on signup
create or replace function handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.user_profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ─── CREDIT LEDGER (APPEND-ONLY) ─────────────────────────────────────
create table if not exists credit_ledger (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  delta       integer not null,   -- positive = credit, negative = debit
  reason      text,
  project_id  uuid,
  created_at  timestamptz not null default now()
);

create index if not exists idx_credit_ledger_user on credit_ledger(user_id);

-- ─── WORKSPACES ───────────────────────────────────────────────────────
create table if not exists workspaces (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  slug       text not null unique,
  created_at timestamptz not null default now()
);

-- ─── WORKSPACE MEMBERS ────────────────────────────────────────────────
create table if not exists workspace_members (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  role         text not null default 'member' check (role in ('owner', 'admin', 'member')),
  created_at   timestamptz not null default now(),
  unique (workspace_id, user_id)
);

-- ─── PROJECTS ─────────────────────────────────────────────────────────
create table if not exists projects (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  vertical_id  text not null,
  name         text not null,
  slug         text not null unique,
  status       text not null default 'active' check (status in ('active', 'inactive')),
  created_at   timestamptz not null default now()
);

create index if not exists idx_projects_slug on projects(slug);

-- ─── USER ↔ PROJECT ACCESS ────────────────────────────────────────────
create table if not exists user_projects (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references projects(id) on delete cascade,
  role       text not null default 'viewer' check (role in ('owner', 'editor', 'viewer')),
  created_at timestamptz not null default now(),
  unique (user_id, project_id)
);

create index if not exists idx_user_projects_user on user_projects(user_id);
create index if not exists idx_user_projects_project on user_projects(project_id);

-- ─── PROJECT CONNECTIONS (ANON KEY ONLY — NEVER SERVICE ROLE) ─────────
create table if not exists project_connections (
  id               uuid primary key default gen_random_uuid(),
  project_id       uuid not null unique references projects(id) on delete cascade,
  supabase_url     text not null,
  supabase_anon_key text not null,
  created_at       timestamptz not null default now()
);

-- ─── CENTRAL AUDIT LOG ────────────────────────────────────────────────
create table if not exists audit_log (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references auth.users(id),
  project_id uuid,
  action     text not null,
  entity     text,
  entity_id  text,
  meta       jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_log_user on audit_log(user_id);
create index if not exists idx_audit_log_created on audit_log(created_at desc);

-- ─── RLS POLICIES ─────────────────────────────────────────────────────
alter table user_profiles       enable row level security;
alter table credit_ledger        enable row level security;
alter table workspaces           enable row level security;
alter table workspace_members    enable row level security;
alter table projects             enable row level security;
alter table user_projects        enable row level security;
alter table project_connections  enable row level security;
alter table audit_log            enable row level security;

-- user_profiles: own row only
create policy "users read own profile"  on user_profiles for select using (auth.uid() = id);
create policy "users update own profile" on user_profiles for update using (auth.uid() = id);

-- credit_ledger: own rows only
create policy "users read own credits" on credit_ledger for select using (auth.uid() = user_id);

-- workspaces: members can read
create policy "workspace members read" on workspaces for select
  using (id in (select workspace_id from workspace_members where user_id = auth.uid()));

-- workspace_members: own rows
create policy "members read own" on workspace_members for select using (auth.uid() = user_id);

-- projects: users with user_projects access
create policy "users read accessible projects" on projects for select
  using (id in (select project_id from user_projects where user_id = auth.uid()));

-- user_projects: own rows
create policy "users read own project access" on user_projects for select using (auth.uid() = user_id);

-- project_connections: only if user has project access
create policy "users read project connections" on project_connections for select
  using (project_id in (select project_id from user_projects where user_id = auth.uid()));

-- audit_log: own entries
create policy "users read own audit" on audit_log for select using (auth.uid() = user_id);

-- ─── HELPER: is_admin() ───────────────────────────────────────────────
create or replace function is_admin()
returns boolean language plpgsql security definer set search_path = public as $$
begin
  return exists (select 1 from user_profiles where id = auth.uid() and role = 'admin');
end;
$$;

-- ─── HELPER: grant_credits (admin only) ──────────────────────────────
create or replace function grant_credits(
  p_user_id uuid,
  p_amount   integer,
  p_reason   text default 'admin_grant'
) returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Unauthorized'; end if;
  insert into credit_ledger (user_id, delta, reason) values (p_user_id, p_amount, p_reason);
end;
$$;
