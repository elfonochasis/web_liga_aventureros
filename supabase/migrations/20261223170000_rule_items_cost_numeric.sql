-- El catálogo Foundry y el seed usan precios fraccionarios (0,5 mo).
-- La columna integer redondeaba y el upsert de Foundry fallaba.

alter table public.rule_items
  alter column cost type numeric
  using cost::numeric;

comment on column public.rule_items.cost is 'Coste en piezas de oro; admite fracciones (p. ej. 0,5).';

-- Recupera el coste exacto guardado en jsonb cuando el integer lo había redondeado.
update public.rule_items
set cost = (data->>'costGold')::numeric
where data ? 'costGold'
  and (data->>'costGold') ~ '^[0-9]+(\\.[0-9]+)?$';
