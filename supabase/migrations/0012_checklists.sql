-- Checklists: subactividades tildables de una tarea o de un evento (p. ej. "Vuelo a Madrid" →
-- preparar la valija, llevar documentación...). Cada ítem cuelga directo de su padre: no hay una
-- entidad "checklist" con nombre propio. Sin `group_id`: el acceso se hereda del padre, así una
-- tarea compartida con un grupo comparte también su checklist.
begin;

create table checklist_items (
  id uuid primary key default gen_random_uuid(),
  -- Quién agregó el ítem (en un grupo puede no ser el dueño del padre).
  user_id uuid not null references auth.users (id) on delete cascade,
  task_id uuid references tasks (id) on delete cascade,
  event_id uuid references calendar_events (id) on delete cascade,
  texto text not null check (length(trim(texto)) > 0),
  hecho boolean not null default false,
  orden int not null default 0,
  created_at timestamptz not null default now(),
  -- Exactamente un padre: una tarea o un evento.
  constraint checklist_items_un_padre check ((task_id is null) <> (event_id is null))
);

create index checklist_items_task on checklist_items (task_id, orden) where task_id is not null;
create index checklist_items_event on checklist_items (event_id, orden) where event_id is not null;

-- Defensa en profundidad (la API usa el service-role client y filtra a mano, como el resto):
-- se puede ver/editar un ítem si se puede ver/editar su tarea o su evento.
alter table checklist_items enable row level security;

create policy "checklist_items_via_padre" on checklist_items
  for all using (
    exists (
      select 1 from tasks t
      where t.id = checklist_items.task_id
        and (t.user_id = auth.uid()
          or (t.group_id is not null and exists (select 1 from group_members m where m.group_id = t.group_id and m.user_id = auth.uid())))
    )
    or exists (
      select 1 from calendar_events e
      where e.id = checklist_items.event_id
        and (e.user_id = auth.uid()
          or (e.group_id is not null and exists (select 1 from group_members m where m.group_id = e.group_id and m.user_id = auth.uid())))
    )
  )
  with check (
    exists (
      select 1 from tasks t
      where t.id = checklist_items.task_id
        and (t.user_id = auth.uid()
          or (t.group_id is not null and exists (select 1 from group_members m where m.group_id = t.group_id and m.user_id = auth.uid())))
    )
    or exists (
      select 1 from calendar_events e
      where e.id = checklist_items.event_id
        and (e.user_id = auth.uid()
          or (e.group_id is not null and exists (select 1 from group_members m where m.group_id = e.group_id and m.user_id = auth.uid())))
    )
  );

commit;

-- Avisa a la API de Supabase que hay una tabla nueva.
notify pgrst, 'reload schema';
