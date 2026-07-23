-- Folders table for organizing notes
create table public.folders (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  user_id uuid not null references auth.users (id) on delete cascade
);

create index folders_user_id_idx on public.folders (user_id);

alter table public.notes
  add constraint notes_group_id_fkey
  foreign key (group_id) references public.folders (id) on delete set null;

alter table public.folders enable row level security;

create policy "Users can view their own folders"
on public.folders
for select
to authenticated
using (auth.uid() = user_id);

create policy "Users can create their own folders"
on public.folders
for insert
to authenticated
with check (auth.uid() = user_id);

create policy "Users can update their own folders"
on public.folders
for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can delete their own folders"
on public.folders
for delete
to authenticated
using (auth.uid() = user_id);
