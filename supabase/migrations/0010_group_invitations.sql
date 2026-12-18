-- Invitaciones a un grupo por correo electrónico (botón "Invitar a alguien más" en Hoy, modal
-- de Miembros). El token es lo que viaja en el link del mail; aceptar/rechazar es un endpoint
-- público por token (quien recibe el mail puede no estar logueado todavía al abrirlo).
create table group_invitations (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups (id) on delete cascade,
  invited_email text not null,
  invited_by uuid not null references auth.users (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  token uuid not null default gen_random_uuid() unique,
  created_at timestamptz not null default now(),
  responded_at timestamptz
);

create index on group_invitations (group_id);
create index on group_invitations (invited_email);

alter table group_invitations enable row level security;

-- Defensa en profundidad, igual que el resto de las tablas (el service-role client de `app/api/*`
-- bypassa RLS y filtra a mano).
create policy "group_invitations_member_select" on group_invitations
  for select using (
    exists (select 1 from group_members m where m.group_id = group_invitations.group_id and m.user_id = auth.uid())
  );

create policy "group_invitations_member_insert" on group_invitations
  for insert with check (
    exists (select 1 from group_members m where m.group_id = group_invitations.group_id and m.user_id = auth.uid())
  );
