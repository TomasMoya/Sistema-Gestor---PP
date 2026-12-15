-- Perfil de usuario completado después del primer login (nombre, contacto, país y moneda base).
-- No existe una tabla "usuarios" editable (Supabase guarda la cuenta en auth.users, no modificable),
-- así que el perfil vive en esta tabla aparte, 1:1 con auth.users.
create table user_data (
  user_id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null,
  apellido text not null,
  email text not null,
  celular_codigo text,
  celular_numero text,
  pais text not null,
  moneda text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table user_data enable row level security;

create policy "user_data_own" on user_data
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
