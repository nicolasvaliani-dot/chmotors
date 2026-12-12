-- Todo el panel de CH MOTORS en un solo paso. Pegar en Supabase > SQL Editor > Run. Se puede correr más de una vez.
create table if not exists public.autos (id uuid primary key default gen_random_uuid(), datos jsonb not null, creado timestamptz not null default now(), actualizado timestamptz not null default now());
alter table public.autos enable row level security;
drop policy if exists "solo usuarios logueados" on public.autos;
create policy "solo usuarios logueados" on public.autos for all to authenticated using (true) with check (true);

create table if not exists public.consultas (id bigint generated always as identity primary key, creado timestamptz not null default now(), tipo text, marca text, modelo text, anio text, km text, nombre text, telefono text, estado text not null default 'nueva', notas text);
alter table public.consultas enable row level security;
drop policy if exists "la web puede enviar consultas" on public.consultas;
create policy "la web puede enviar consultas" on public.consultas for insert to anon with check (estado = 'nueva' and notas is null);
drop policy if exists "solo usuarios logueados ven consultas" on public.consultas;
create policy "solo usuarios logueados ven consultas" on public.consultas for all to authenticated using (true) with check (true);

insert into storage.buckets (id, name, public) values ('autos', 'autos', false) on conflict (id) do nothing;
drop policy if exists "fotos leer" on storage.objects;
create policy "fotos leer" on storage.objects for select to authenticated using (bucket_id = 'autos');
drop policy if exists "fotos subir" on storage.objects;
create policy "fotos subir" on storage.objects for insert to authenticated with check (bucket_id = 'autos');
drop policy if exists "fotos borrar" on storage.objects;
create policy "fotos borrar" on storage.objects for delete to authenticated using (bucket_id = 'autos');

-- Permisos (los proyectos nuevos de Supabase no los dan solos)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.autos to authenticated;
grant select, insert, update, delete on public.consultas to authenticated;
grant insert on public.consultas to anon;
grant usage, select on all sequences in schema public to anon, authenticated;
