-- =============================================================================
-- APSys — Migración 0007: Funciones Transaccionales Atómicas (H-1 y H-2)
-- =============================================================================
-- Resuelve:
--   1. H-1: Transaccionalidad ACID en creación de pedidos (evita órdenes huérfanas
--      ante fallos en renglones o pagos eliminando rollbacks manuales JS bloqueados por RLS).
--   2. H-2: Concurrencia y bloqueo de fila (FOR UPDATE) en cobranza y entrega
--      (previene duplicación de cobros por doble clic o peticiones concurrentes).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 0. siguiente_numero_orden (Correlativo secuencial sin huecos con advisory lock)
-- -----------------------------------------------------------------------------
create or replace function public.siguiente_numero_orden()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  siguiente integer;
begin
  -- Serializar transacciones concurrentes exclusivamente durante la asignación del correlativo
  perform pg_advisory_xact_lock(hashtext('pedidos_numero_orden'));

  select coalesce(max(numero_orden), 1000) + 1
  into siguiente
  from public.pedidos;

  return siguiente;
end;
$$;

grant execute on function public.siguiente_numero_orden() to authenticated;

-- -----------------------------------------------------------------------------
-- 1. crear_pedido_transaccional
-- -----------------------------------------------------------------------------
create or replace function public.crear_pedido_transaccional(
  p_cliente_id uuid,
  p_total_usd numeric,
  p_tasa_id uuid,
  p_notas text,
  p_items jsonb,
  p_abono jsonb default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pedido_id uuid;
  v_numero_orden integer;
  v_item jsonb;
  v_pago_id uuid;
begin
  -- 1. Validar cliente existente
  if not exists (select 1 from public.clientes where id = p_cliente_id) then
    raise exception 'El cliente seleccionado no existe.';
  end if;

  -- 2. Validar tasa existente
  if not exists (select 1 from public.tasas_cambio where id = p_tasa_id) then
    raise exception 'La tasa de cambio referencial no es válida o no existe.';
  end if;

  -- 3. Validar renglones (items)
  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'El pedido debe contener al menos un ítem de producción.';
  end if;

  -- 3b. Validar que todos los servicios especificados existan en el catálogo activo
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    if not exists (select 1 from public.servicios where id = (v_item->>'servicio_id')::uuid and activo = true) then
      raise exception 'El servicio especificado no existe en el catálogo activo.';
    end if;
  end loop;

  -- 4. Obtener correlativo secuencial sin huecos (RF-05 / T-010)
  v_numero_orden := public.siguiente_numero_orden();

  -- 5. Insertar cabecera de pedido
  insert into public.pedidos (
    numero_orden,
    cliente_id,
    estado,
    total_usd,
    tasa_id,
    notas,
    anulado
  )
  values (
    v_numero_orden,
    p_cliente_id,
    'recibido',
    coalesce(p_total_usd, 0),
    p_tasa_id,
    p_notas,
    false
  )
  returning id into v_pedido_id;

  -- 6. Insertar renglones de producción
  for v_item in select * from jsonb_array_elements(p_items)
  loop

    insert into public.pedido_items (
      pedido_id,
      servicio_id,
      descripcion,
      dimensiones,
      acabados,
      cantidad,
      precio_usd
    )
    values (
      v_pedido_id,
      (v_item->>'servicio_id')::uuid,
      v_item->>'descripcion',
      v_item->>'dimensiones',
      v_item->>'acabados',
      greatest(1, coalesce((v_item->>'cantidad')::integer, 1)),
      coalesce((v_item->>'precio_usd')::numeric, 0)
    );
  end loop;

  -- 6. Insertar abono inicial si aplica (RF-02)
  if p_abono is not null and coalesce((p_abono->>'monto')::numeric, 0) > 0 then
    insert into public.pagos (
      pedido_id,
      monto,
      moneda,
      referencia,
      tasa_id
    )
    values (
      v_pedido_id,
      (p_abono->>'monto')::numeric,
      p_abono->>'moneda',
      p_abono->>'referencia',
      p_tasa_id
    )
    returning id into v_pago_id;
  end if;

  -- 7. Retornar payload atómico
  return jsonb_build_object(
    'ok', true,
    'pedido_id', v_pedido_id,
    'numero_orden', v_numero_orden,
    'total_usd', p_total_usd,
    'abono_id', v_pago_id
  );
end;
$$;

-- Permisos de ejecución para usuarios autenticados
grant execute on function public.crear_pedido_transaccional(uuid, numeric, uuid, text, jsonb, jsonb) to authenticated;

-- -----------------------------------------------------------------------------
-- 2. cobrar_y_entregar_transaccional
-- -----------------------------------------------------------------------------
create or replace function public.cobrar_y_entregar_transaccional(
  p_pedido_id uuid,
  p_monto numeric,
  p_moneda text,
  p_referencia text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pedido record;
  v_tasa_valor numeric;
  v_total_pagado_usd numeric := 0;
  v_pago record;
  v_saldo_usd numeric;
  v_abono_usd numeric;
  v_nuevo_pago_id uuid;
begin
  -- 1. Bloquear exclusivamente la fila del pedido (Row-Level Lock)
  select id, cliente_id, estado, total_usd, tasa_id, anulado
  into v_pedido
  from public.pedidos
  where id = p_pedido_id
  for update;

  if not found then
    raise exception 'El pedido solicitado no existe.';
  end if;

  if v_pedido.anulado or v_pedido.estado = 'cancelado' then
    raise exception 'No se puede cobrar un pedido cancelado o anulado.';
  end if;

  -- Idempotencia: si ya fue entregado por un clic simultáneo, responder éxito sin duplicar cobro
  if v_pedido.estado = 'entregado' then
    return jsonb_build_object(
      'ok', true,
      'cliente_id', v_pedido.cliente_id,
      'ya_entregado', true,
      'mensaje', 'El pedido ya fue cobrado y entregado previamente.'
    );
  end if;

  if p_monto is null or p_monto <= 0 then
    raise exception 'El monto a cobrar debe ser mayor a 0.';
  end if;

  if p_moneda not in ('USD', 'Bs') then
    raise exception 'La moneda debe ser USD o Bs.';
  end if;

  -- 2. Obtener el valor de la tasa asociada al pedido
  select valor_bs_por_usd
  into v_tasa_valor
  from public.tasas_cambio
  where id = v_pedido.tasa_id;

  if v_tasa_valor is null or v_tasa_valor <= 0 then
    v_tasa_valor := 40.0; -- Fallback de seguridad
  end if;

  -- 3. Calcular la suma histórica de pagos
  for v_pago in select monto, moneda from public.pagos where pedido_id = p_pedido_id
  loop
    if v_pago.moneda = 'USD' then
      v_total_pagado_usd := v_total_pagado_usd + v_pago.monto;
    else
      v_total_pagado_usd := v_total_pagado_usd + (v_pago.monto / v_tasa_valor);
    end if;
  end loop;

  v_saldo_usd := greatest(0, round((v_pedido.total_usd - v_total_pagado_usd)::numeric, 2));

  -- 4. Convertir el nuevo abono a USD
  if p_moneda = 'USD' then
    v_abono_usd := p_monto;
  else
    v_abono_usd := p_monto / v_tasa_valor;
  end if;

  -- 5. Validar que el pago cubra el saldo restante (tolerancia de 1 centavo para redondeos)
  if (v_saldo_usd - v_abono_usd) > 0.01 then
    raise exception 'El monto ingresado ($%) no cubre la totalidad del saldo pendiente ($%).',
      round(v_abono_usd, 2), round(v_saldo_usd, 2);
  end if;

  -- 6. Insertar el pago final
  insert into public.pagos (
    pedido_id,
    monto,
    moneda,
    referencia,
    tasa_id
  )
  values (
    p_pedido_id,
    p_monto,
    p_moneda,
    coalesce(nullif(btrim(p_referencia), ''), 'Cobro al entregar en taller'),
    v_pedido.tasa_id
  )
  returning id into v_nuevo_pago_id;

  -- 7. Actualizar el pedido a entregado
  update public.pedidos
  set
    estado = 'entregado',
    entregado_en = coalesce(entregado_en, now())
  where id = p_pedido_id;

  return jsonb_build_object(
    'ok', true,
    'pago_id', v_nuevo_pago_id,
    'cliente_id', v_pedido.cliente_id,
    'estado', 'entregado',
    'saldo_restante', 0.00
  );
end;
$$;

-- Permisos de ejecución para usuarios autenticados
grant execute on function public.cobrar_y_entregar_transaccional(uuid, numeric, text, text) to authenticated;

-- Garantizar valor por defecto de numero_orden en la tabla pedidos
alter table public.pedidos
  alter column numero_orden set default public.siguiente_numero_orden();

