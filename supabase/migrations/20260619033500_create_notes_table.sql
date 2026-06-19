-- Notes table for NoteTaker
create table public.notes (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  body text not null default '',
  subject text not null default '',
  user_id uuid not null references auth.users (id) on delete cascade,
  favorite boolean not null default false,
  group_id uuid default null
);

create index notes_user_id_idx on public.notes (user_id);
create index notes_group_id_idx on public.notes (group_id) where group_id is not null;

create or replace function public.set_notes_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger notes_set_updated_at
before update on public.notes
for each row
execute function public.set_notes_updated_at();

alter table public.notes enable row level security;

create policy "Users can view their own notes"
on public.notes
for select
to authenticated
using (auth.uid() = user_id);

create policy "Users can create their own notes"
on public.notes
for insert
to authenticated
with check (auth.uid() = user_id);

create policy "Users can update their own notes"
on public.notes
for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can delete their own notes"
on public.notes
for delete
to authenticated
using (auth.uid() = user_id);
