-- Funciones nuevas del panel: consultas de la web + fotos y papeles por auto.
-- Pegar en Supabase > SQL Editor > Run (una sola vez).

-- 1) Consultas que llegan del formulario "Cotizá tu auto"
create table if not exists public.consultas (
  id bigint generated always as identity primary key,
  creado timestamptz not null default now(),
  tipo text, marca text, modelo text, anio text, km text, nombre text, telefono text,
  estado text not null default 'nueva',
  notas text
);
alter table public.consultas enable row level security;
-- cualquiera puede ENVIAR una consulta desde la página (pero no leer ninguna)
create policy "la web puede enviar consultas" on public.consultas
  for insert to anon with check (estado = 'nueva' and notas is null);
-- solo ustedes, logueados, las ven y las editan
create policy "solo usuarios logueados ven consultas" on public.consultas
  for all to authenticated using (true) with check (true);

-- 2) Espacio privado para fotos y papeles (cédula, título, VTV...)
insert into storage.buckets (id, name, public) values ('autos', 'autos', false)
  on conflict (id) do nothing;
create policy "fotos: solo logueados leen" on storage.objects
  for select to authenticated using (bucket_id = 'autos');
create policy "fotos: solo logueados suben" on storage.objects
  for insert to authenticated with check (bucket_id = 'autos');
create policy "fotos: solo logueados borran" on storage.objects
  for delete to authenticated using (bucket_id = 'autos');
