-- Marca los movimientos (ingresos/gastos) que el usuario eligió mostrar también en Calendario.
alter table transactions add column en_calendario boolean not null default false;

create index on transactions (user_id, en_calendario);
