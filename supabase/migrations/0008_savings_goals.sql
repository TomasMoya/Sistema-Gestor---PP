-- Metas de ahorro: completa `savings_goals` (ya existía desde 0001, sin usar todavía) y modela
-- los depósitos como transacciones normales de gasto (mismo patrón que las tareas-pago: una sola
-- entidad, nunca dos filas que puedan desincronizarse) en vez de la tabla `savings_contributions`
-- original, que nunca se llegó a usar.

alter table savings_goals
  add column icono text not null default 'directions_car',
  add column moneda text not null default 'EUR',
  add column logrado_at timestamptz,
  add column eliminado boolean not null default false;

-- `ahorrado_actual` queda reemplazado por la suma en vivo de sus depósitos (transacciones); no
-- hay flujo que la mantenga al día (ni falta: no hay edición/borrado de depósitos en este alcance).
alter table savings_goals drop column ahorrado_actual;
alter table savings_goals drop column es_principal;
-- `plazo` (date) se reutiliza como "fecha objetivo" (mes/año; se guarda siempre con día 01).

-- Categoría auto-creada para cada meta (así sus depósitos aparecen en "Gastos por categoría" con
-- el nombre de la meta): se filtra del selector de categorías normal por tener este campo seteado.
alter table categories add column savings_goal_id uuid references savings_goals (id) on delete cascade;

-- Un depósito a una meta ES una transacción de gasto (como un pago próximo ES una tarea con
-- `es_pago`): esta columna la vincula a su meta, sin tabla aparte.
alter table transactions add column savings_goal_id uuid references savings_goals (id) on delete set null;
create index on transactions (savings_goal_id);

drop table if exists savings_contributions;
