-- Tabla de autos del panel de CH MOTORS.
-- Pegar en Supabase > SQL Editor > Run (una sola vez).

create table if not exists public.autos (
  id uuid primary key default gen_random_uuid(),
  datos jsonb not null,
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now()
);

-- Seguridad: nadie puede leer ni escribir sin haber iniciado sesión.
alter table public.autos enable row level security;

drop policy if exists "solo usuarios logueados" on public.autos;
create policy "solo usuarios logueados" on public.autos
  for all to authenticated using (true) with check (true);

-- Importante: en Authentication > Providers > Email, desactivar "Allow new users to sign up"
-- y crear los usuarios de CH a mano (Authentication > Users > Add user).
