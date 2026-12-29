-- Mapa: ubicación opcional en tareas y eventos, categoría en eventos y color propio por categoría.
-- Va entera en una transacción: si algo falla, no queda aplicada a medias.
begin;

-- Ubicación: las coordenadas ubican el punto; `ubicacion` es el nombre que se muestra (puede faltar
-- si el punto se marcó a mano).
alter table tasks add column if not exists ubicacion text;
alter table tasks add column if not exists latitud double precision;
alter table tasks add column if not exists longitud double precision;
alter table calendar_events add column if not exists ubicacion text;
alter table calendar_events add column if not exists latitud double precision;
alter table calendar_events add column if not exists longitud double precision;

alter table tasks add constraint tasks_ubicacion_valida check (
  (latitud is null) = (longitud is null)
  and (latitud is null or (latitud between -90 and 90 and longitud between -180 and 180))
);
alter table calendar_events add constraint calendar_events_ubicacion_valida check (
  (latitud is null) = (longitud is null)
  and (latitud is null or (latitud between -90 and 90 and longitud between -180 and 180))
);

-- Eventos: la fecha pasa a ser opcional, pero sin fecha tiene que haber ubicación (si no, el evento
-- no aparecería ni en Calendario ni en Mapa).
alter table calendar_events alter column fecha drop not null;
alter table calendar_events add constraint calendar_events_fecha_o_ubicacion check (
  fecha is not null or latitud is not null
);
alter table calendar_events add column if not exists category_id uuid references categories (id) on delete set null;

-- Color propio por categoría (#rrggbb). Las de metas de ahorro quedan en null: usan el color primario.
alter table categories add column if not exists color text;
alter table categories add constraint categories_color_valido check (color is null or color ~ '^#[0-9a-f]{6}$');

-- Color inicial de las categorías existentes: las 4 primeras (por nombre, dentro de cada usuario o
-- grupo) conservan el que ya se veía en la app.
with numeradas as (
  select id, (row_number() over (partition by coalesce(group_id, user_id) order by nombre, id) - 1)::int as n
  from categories
  where savings_goal_id is null
)
update categories c
set color = (array[
  '#775930', '#a04a2c', '#52643f', '#4f5f8a',
  '#a83279', '#1f7a8c', '#c98a1b', '#6b4fa0',
  '#2e8b57', '#c0392b', '#3a6ea5', '#8a8d1f'
])[numeradas.n % 12 + 1]
from numeradas
where numeradas.id = c.id and c.color is null;

-- El mapa solo lee filas con ubicación: índices parciales, chicos aunque la tabla crezca.
create index if not exists tasks_mapa_user on tasks (user_id, id) where latitud is not null and eliminado = false;
create index if not exists tasks_mapa_group on tasks (group_id, id) where latitud is not null and eliminado = false;
create index if not exists calendar_events_mapa_user on calendar_events (user_id, id) where latitud is not null and eliminado = false;
create index if not exists calendar_events_mapa_group on calendar_events (group_id, id) where latitud is not null and eliminado = false;

commit;

-- Avisa a la API de Supabase que hay columnas nuevas.
notify pgrst, 'reload schema';
