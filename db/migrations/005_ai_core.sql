-- 005: shared counters for multi-instance limits, and pgvector for section embeddings.
-- Apply to a scratch/staging project first. Idempotent (safe to run twice).
-- Written only by the server (service role); nothing here is readable by browsers.

-- ── Shared counters ───────────────────────────────────────────────────────────
-- Fixed-window counters, incremented atomically in one statement, so every server
-- instance sees the same AI allowance and the same strict request limits.
create table if not exists public.ll_counters (
  key         text primary key,
  n           bigint not null default 0,
  expires_at  timestamptz not null
);
create index if not exists ll_counters_expires on public.ll_counters (expires_at);
alter table public.ll_counters enable row level security;

-- Adds p_by (0 reads without counting) and returns the count in the current window.
create or replace function public.ll_incr(p_key text, p_window_seconds integer, p_by integer default 1)
returns bigint
language sql
security invoker
set search_path = public
as $$
  insert into public.ll_counters as c (key, n, expires_at)
  values (p_key, greatest(p_by, 0), now() + make_interval(secs => p_window_seconds))
  on conflict (key) do update set
    n = case when c.expires_at <= now() then greatest(p_by, 0) else c.n + greatest(p_by, 0) end,
    expires_at = case when c.expires_at <= now() then now() + make_interval(secs => p_window_seconds) else c.expires_at end
  returning n;
$$;

-- Housekeeping: call from a daily cron (Supabase scheduled function) or by hand.
create or replace function public.ll_counters_gc()
returns bigint
language sql
security invoker
set search_path = public
as $$
  with gone as (delete from public.ll_counters where expires_at < now() - interval '1 day' returning 1)
  select count(*) from gone;
$$;

grant select, insert, update, delete on public.ll_counters to service_role;
grant execute on function public.ll_incr(text, integer, integer) to service_role;
grant execute on function public.ll_counters_gc() to service_role;
revoke execute on function public.ll_incr(text, integer, integer) from anon, authenticated;
revoke execute on function public.ll_counters_gc() from anon, authenticated;

-- ── Section embeddings (pgvector) ─────────────────────────────────────────────
-- One row per reviewed tutorial section (scripts/build-embeddings.ts --pgvector).
-- The server fuses this vector ranking with its BM25 ranking (Reciprocal Rank Fusion).
create extension if not exists vector with schema extensions;

create table if not exists public.ll_section_embeddings (
  id          text primary key,
  model       text not null,
  hash        text not null,
  embedding   extensions.vector(768) not null,
  updated_at  timestamptz not null default now()
);
create index if not exists ll_section_embeddings_hnsw
  on public.ll_section_embeddings using hnsw (embedding extensions.vector_cosine_ops);
alter table public.ll_section_embeddings enable row level security;

create or replace function public.ll_match_sections(p_query extensions.vector(768), p_model text, p_limit integer default 20)
returns table (id text, similarity double precision)
language sql stable
security invoker
set search_path = public, extensions
as $$
  select e.id, 1 - (e.embedding <=> p_query) as similarity
  from public.ll_section_embeddings e
  where e.model = p_model
  order by e.embedding <=> p_query
  limit least(greatest(p_limit, 1), 200);
$$;

grant select, insert, update, delete on public.ll_section_embeddings to service_role;
grant execute on function public.ll_match_sections(extensions.vector, text, integer) to service_role;
revoke execute on function public.ll_match_sections(extensions.vector, text, integer) from anon, authenticated;
