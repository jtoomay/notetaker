-- Storage bucket for images pasted/dropped into note bodies.
-- Public read (so <img src> keeps working from stored note HTML without
-- refreshing signed URLs); writes/deletes are restricted to the user's own
-- folder, named after their auth uid.
insert into storage.buckets (id, name, public)
values ('note-images', 'note-images', true)
on conflict (id) do nothing;

create policy "Users can upload their own note images"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'note-images'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "Users can update their own note images"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'note-images'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'note-images'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "Users can delete their own note images"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'note-images'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "Anyone can view note images"
on storage.objects
for select
to public
using (bucket_id = 'note-images');
