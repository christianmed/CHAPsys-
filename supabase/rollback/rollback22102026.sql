drop function if exists public.crear_pedido_transaccional(uuid, numeric, uuid, text, jsonb, jsonb);
drop function if exists public.cobrar_y_entregar_transaccional(uuid, numeric, text, text);
drop function if exists public.siguiente_numero_orden();
alter table public.pedidos alter column numero_orden drop default;
