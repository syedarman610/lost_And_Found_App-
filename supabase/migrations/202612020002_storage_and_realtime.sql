-- CampusFind Storage Bucket (item-photos) & Realtime Publications

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'item-photos',
  'item-photos',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Storage RLS: users can upload/delete strictly inside their own UID folder
create policy "Authenticated users can view item photos"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'item-photos');

create policy "Users can upload item photos to own folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'item-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users or security can delete item photos"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'item-photos'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_security_staff()
    )
  );

-- Enable Realtime streaming for feed updates and live 1-on-1 messaging
alter publication supabase_realtime add table public.items;
alter publication supabase_realtime add table public.conversations;
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.reports;
