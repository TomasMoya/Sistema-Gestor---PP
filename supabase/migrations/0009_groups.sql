-- Grupos de gestión: compartir tareas, finanzas, calendario, metas y categorías con otras
-- personas. Cada fila sigue teniendo su `user_id` (quién la creó); se agrega `group_id`
-- NULLABLE (mismo patrón que `es_pago`/`savings_goal_id`: una columna nueva en la tabla que ya
-- existe, no una tabla aparte): null = personal (comportamiento de siempre), seteado = visible y
-- editable por todos los miembros del grupo.

create table groups (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  created_by uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Quién pertenece a cada grupo. Por ahora solo se agrega el creador (como admin) al crear el
-- grupo; el flujo para invitar a otras personas queda para después, pero la tabla ya soporta
-- más de un miembro.
create table group_members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'member' check (role in ('admin', 'member')),
  created_at timestamptz not null default now(),
  unique (group_id, user_id)
);

create index on group_members (user_id);

alter table tasks add column group_id uuid references groups (id) on delete set null;
alter table transactions add column group_id uuid references groups (id) on delete set null;
alter table calendar_events add column group_id uuid references groups (id) on delete set null;
alter table savings_goals add column group_id uuid references groups (id) on delete set null;
alter table categories add column group_id uuid references groups (id) on delete set null;

create index on tasks (group_id);
create index on transactions (group_id);
create index on calendar_events (group_id);
create index on savings_goals (group_id);
create index on categories (group_id);

alter table groups enable row level security;
alter table group_members enable row level security;

create policy "groups_member_select" on groups
  for select using (
    exists (select 1 from group_members m where m.group_id = groups.id and m.user_id = auth.uid())
  );

create policy "groups_insert_self" on groups
  for insert with check (created_by = auth.uid());

create policy "group_members_select" on group_members
  for select using (
    user_id = auth.uid()
    or exists (select 1 from group_members m2 where m2.group_id = group_members.group_id and m2.user_id = auth.uid())
  );

create policy "group_members_insert_self" on group_members
  for insert with check (user_id = auth.uid());

-- Las políticas "_own" existentes solo dejaban pasar al dueño; ahora también a cualquier
-- miembro del grupo cuando el ítem está compartido (`group_id` no nulo). El service-role client
-- que usa `app/api/*` sigue bypasseando RLS (filtra a mano, ver `getUserGroupIds` en
-- `lib/supabase-server.ts`); esto queda como defensa en profundidad, igual que las políticas
-- originales de 0001_init.sql.
drop policy "tasks_own" on tasks;
create policy "tasks_own_or_group" on tasks
  for all using (
    auth.uid() = user_id
    or (group_id is not null and exists (select 1 from group_members m where m.group_id = tasks.group_id and m.user_id = auth.uid()))
  )
  with check (
    auth.uid() = user_id
    or (group_id is not null and exists (select 1 from group_members m where m.group_id = tasks.group_id and m.user_id = auth.uid()))
  );

drop policy "transactions_own" on transactions;
create policy "transactions_own_or_group" on transactions
  for all using (
    auth.uid() = user_id
    or (group_id is not null and exists (select 1 from group_members m where m.group_id = transactions.group_id and m.user_id = auth.uid()))
  )
  with check (
    auth.uid() = user_id
    or (group_id is not null and exists (select 1 from group_members m where m.group_id = transactions.group_id and m.user_id = auth.uid()))
  );

drop policy "calendar_events_own" on calendar_events;
create policy "calendar_events_own_or_group" on calendar_events
  for all using (
    auth.uid() = user_id
    or (group_id is not null and exists (select 1 from group_members m where m.group_id = calendar_events.group_id and m.user_id = auth.uid()))
  )
  with check (
    auth.uid() = user_id
    or (group_id is not null and exists (select 1 from group_members m where m.group_id = calendar_events.group_id and m.user_id = auth.uid()))
  );

drop policy "savings_goals_own" on savings_goals;
create policy "savings_goals_own_or_group" on savings_goals
  for all using (
    auth.uid() = user_id
    or (group_id is not null and exists (select 1 from group_members m where m.group_id = savings_goals.group_id and m.user_id = auth.uid()))
  )
  with check (
    auth.uid() = user_id
    or (group_id is not null and exists (select 1 from group_members m where m.group_id = savings_goals.group_id and m.user_id = auth.uid()))
  );

drop policy "categories_own" on categories;
create policy "categories_own_or_group" on categories
  for all using (
    auth.uid() = user_id
    or (group_id is not null and exists (select 1 from group_members m where m.group_id = categories.group_id and m.user_id = auth.uid()))
  )
  with check (
    auth.uid() = user_id
    or (group_id is not null and exists (select 1 from group_members m where m.group_id = categories.group_id and m.user_id = auth.uid()))
  );
