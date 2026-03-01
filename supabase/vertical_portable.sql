-- =====================================================================
-- VERIFIEDMEASURE V6 — VERTICAL PORTABLE INSTALLER
-- Run in each new vertical Supabase project SQL editor
-- =====================================================================

create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  name text, company text, title text, industry text, location text,
  email text, phone text, linkedin_url text,
  score integer, status text, meta jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_leads_created on leads(created_at desc);
create index if not exists idx_leads_meta on leads using gin(meta);

create table if not exists lead_access (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  lead_id uuid not null references leads(id) on delete cascade,
  granted_at timestamptz not null default now(),
  unique (user_id, lead_id)
);
create index if not exists idx_lead_access_user on lead_access(user_id);
create index if not exists idx_lead_access_user_lead on lead_access(user_id, lead_id);

create table if not exists credit_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  delta integer not null,
  reason text,
  created_at timestamptz not null default now()
);
create index if not exists idx_credit_ledger_user on credit_ledger(user_id);

create table if not exists audit_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  action text not null,
  entity text, entity_id text, meta jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_audit_log_user on audit_log(user_id);
create index if not exists idx_audit_log_created on audit_log(created_at desc);

alter table leads enable row level security;
alter table lead_access enable row level security;
alter table credit_ledger enable row level security;
alter table audit_log enable row level security;

create policy "authenticated preview leads" on leads for select using (auth.role() = 'authenticated');
create policy "users read own access" on lead_access for select using (auth.uid() = user_id);
create policy "users read own credits" on credit_ledger for select using (auth.uid() = user_id);
create policy "users read own audit" on audit_log for select using (auth.uid() = user_id);

create or replace function unlock_leads_secure(p_lead_ids uuid[])
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_user_id uuid := auth.uid();
  v_new_ids uuid[];
  v_cost integer;
  v_balance integer;
  v_lead_id uuid;
begin
  if v_user_id is null then raise exception 'Not authenticated'; end if;
  select array_agg(lid) into v_new_ids from unnest(p_lead_ids) as lid
  where not exists (select 1 from lead_access where user_id = v_user_id and lead_id = lid);
  if v_new_ids is null or array_length(v_new_ids, 1) = 0 then
    return jsonb_build_object('ok', true, 'unlocked', 0, 'charged', 0);
  end if;
  v_cost := array_length(v_new_ids, 1);
  select coalesce(sum(delta), 0) into v_balance from credit_ledger where user_id = v_user_id;
  if v_balance < v_cost then
    insert into audit_log (user_id, action, entity, meta) values (v_user_id, 'unlock_failed', 'lead', jsonb_build_object('reason', 'insufficient_credits', 'balance', v_balance, 'cost', v_cost));
    raise exception 'Insufficient credits: balance=%, cost=%', v_balance, v_cost;
  end if;
  insert into credit_ledger (user_id, delta, reason) values (v_user_id, -v_cost, 'unlock_leads');
  foreach v_lead_id in array v_new_ids loop
    insert into lead_access (user_id, lead_id) values (v_user_id, v_lead_id) on conflict (user_id, lead_id) do nothing;
  end loop;
  insert into audit_log (user_id, action, entity, meta) values (v_user_id, 'unlock_success', 'lead', jsonb_build_object('lead_ids', v_new_ids, 'charged', v_cost));
  return jsonb_build_object('ok', true, 'unlocked', array_length(v_new_ids, 1), 'charged', v_cost);
end;
$$;
