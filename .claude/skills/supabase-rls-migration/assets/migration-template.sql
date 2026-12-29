-- Migration: <short description>
-- Requirements: FR-XXX-NNN, NFR-SEC-NNN
-- Replace APP with the project error prefix (harness.config.json -> supabase.errorPrefix).

-- 1. Schema -----------------------------------------------------------------
create table public.example_items (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references auth.users (id) on delete cascade,
  title       text not null check (char_length(title) between 1 and 200),
  created_at  timestamptz not null default now()
);

create index example_items_owner_id_idx on public.example_items (owner_id);

-- 2. Security ---------------------------------------------------------------
alter table public.example_items enable row level security;
revoke all on table public.example_items from anon, authenticated;
grant select on table public.example_items to authenticated;

create policy example_items_select_own
  on public.example_items for select to authenticated
  using (owner_id = (select auth.uid()));

-- 3. Write path via RPC -----------------------------------------------------
create or replace function public.create_example_item(p_title text)
returns public.example_items
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.example_items;
begin
  if (select auth.uid()) is null then
    raise exception using errcode = 'APP00', message = 'not_authenticated';
  end if;

  insert into public.example_items (owner_id, title)
  values ((select auth.uid()), p_title)
  returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.create_example_item(text) from public, anon;
grant execute on function public.create_example_item(text) to authenticated;
