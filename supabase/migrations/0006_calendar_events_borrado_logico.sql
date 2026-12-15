-- calendar_events solo guarda eventos propios del calendario: las tareas y los pagos se leen
-- directo de `tasks`/`transactions`, así que `tipo`, `task_id` y `transaction_id` no se usan.
-- Se suma `eliminado` para borrado lógico (mismo patrón que tasks/transactions, ver 0003).
alter table calendar_events add column if not exists eliminado boolean not null default false;
alter table calendar_events alter column eliminado set not null;

alter table calendar_events drop column if exists tipo;
alter table calendar_events drop column if exists task_id;
alter table calendar_events drop column if exists transaction_id;
