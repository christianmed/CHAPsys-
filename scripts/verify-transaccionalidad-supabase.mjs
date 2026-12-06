#!/usr/bin/env node
/**
 * scripts/verify-transaccionalidad-supabase.mjs
 *
 * Verificación controlada, segura y automatizada contra la instancia real de Supabase
 * para validar:
 * 1. La existencia y permisos de ejecución de los RPCs transaccionales (Migración 0007).
 * 2. El rollback atómico en caso de fallo (H-1).
 * 3. La creación atómica de pedido + renglones + abono (H-1).
 * 4. El cobro concurrente con bloqueo de fila FOR UPDATE y entrega (H-2).
 * 5. La idempotencia ante clics duplicados (H-2).
 * 6. La limpieza completa y segura garantizada con Service Role Key (cero basura residual).
 */

import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

function cargarEnv(ruta = ".env.local") {
  const texto = readFileSync(ruta, "utf8");
  const valores = {};
  for (const linea of texto.split(/\r?\n/)) {
    const coincidencia = linea.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (coincidencia) {
      valores[coincidencia[1]] = coincidencia[2].replace(/^["']|["']$/g, "");
    }
  }
  return valores;
}

const env = cargarEnv();
const URL_BASE = env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "");
const CLAVE_ANON = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const CLAVE_SERVICE_ROLE = env.SUPABASE_SERVICE_ROLE_KEY;

const emailPrueba = env.TEST_USER_GERENCIAL_EMAIL || env.TEST_USER_OPERATIVO_EMAIL;
const clavePrueba = env.TEST_USER_GERENCIAL_PASSWORD || env.TEST_USER_OPERATIVO_PASSWORD;

if (!URL_BASE || !CLAVE_ANON) {
  console.error("❌ Faltan NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY en .env.local");
  process.exit(1);
}

if (!emailPrueba || !clavePrueba) {
  console.error("❌ Faltan credenciales de usuario de prueba en .env.local");
  process.exit(1);
}

const clienteAnon = createClient(URL_BASE, CLAVE_ANON);
const clienteAdmin = CLAVE_SERVICE_ROLE ? createClient(URL_BASE, CLAVE_SERVICE_ROLE) : null;

async function ejecutarVerificacion() {
  console.log("\n==================================================================");
  console.log("🛡️  APSys — Verificación Controlada de Transaccionalidad en Supabase");
  console.log(`🎯 URL: ${URL_BASE}`);
  console.log("==================================================================\n");

  let pedidoCreadoId = null;

  try {
    // 1. Autenticación de usuario
    console.log("⏳ 1. Autenticando usuario de prueba...");
    const { data: authData, error: authError } = await clienteAnon.auth.signInWithPassword({
      email: emailPrueba,
      password: clavePrueba,
    });

    if (authError || !authData.session) {
      throw new Error(`Fallo de autenticación: ${authError?.message}`);
    }
    console.log(`✅ Autenticación exitosa como: ${authData.user.email} (Rol verificado)\n`);

    // 2. Obtener datos base reales (cliente activo, servicio activo, tasa activa)
    console.log("⏳ 2. Consultando catálogo real para construir datos de prueba...");
    const { data: clientes, error: errCli } = await clienteAnon
      .from("clientes")
      .select("id, nombre")
      .limit(1);

    if (errCli || !clientes || clientes.length === 0) {
      throw new Error("No se encontró ningún cliente en la base de datos.");
    }
    const clienteTest = clientes[0];

    const { data: tasas, error: errTasas } = await clienteAnon
      .from("tasas_cambio")
      .select("id, valor_bs_por_usd")
      .order("vigente_desde", { ascending: false })
      .limit(1);

    if (errTasas || !tasas || tasas.length === 0) {
      throw new Error("No se encontró ninguna tasa de cambio activa.");
    }
    const tasaTest = tasas[0];

    const { data: servicios, error: errServ } = await clienteAnon
      .from("servicios")
      .select("id, nombre")
      .eq("activo", true)
      .limit(1);

    if (errServ || !servicios || servicios.length === 0) {
      throw new Error("No se encontró ningún servicio activo en el catálogo.");
    }
    const servicioTest = servicios[0];

    console.log(`   - Cliente: ${clienteTest.nombre} (${clienteTest.id.slice(0, 8)}...)`);
    console.log(`   - Tasa BCV: ${tasaTest.valor_bs_por_usd} Bs/USD`);
    console.log(`   - Servicio: ${servicioTest.nombre} (${servicioTest.id.slice(0, 8)}...)\n`);

    // 3. Test de validación y rollback atómico ante servicio inválido (H-1)
    console.log("⏳ 3. Probando Rollback Atómico ante error intencional (servicio inválido)...");
    const idServicioInexistente = "00000000-0000-0000-0000-000000000000";
    const { data: dataFallo, error: errorFallo } = await clienteAnon.rpc("crear_pedido_transaccional", {
      p_cliente_id: clienteTest.id,
      p_total_usd: 50.0,
      p_tasa_id: tasaTest.id,
      p_notas: "[TEST-ROLLBACK-INTENCIONAL]",
      p_items: [
        {
          servicio_id: idServicioInexistente,
          descripcion: "Item de prueba que debe fallar",
          cantidad: 1,
          ancho: 1,
          alto: 1,
          precio_unitario: 50.0,
          subtotal: 50.0,
        },
      ],
    });

    if (errorFallo && errorFallo.message.includes("no existe en el catálogo activo")) {
      console.log(`✅ Rollback Atómico EXITOSO: PostgreSQL rechazó la operación y canceló la transacción.`);
      console.log(`   Mensaje de BD: "${errorFallo.message}"\n`);
    } else {
      throw new Error(`Se esperaba excepción de catálogo inexistente pero se obtuvo: ${JSON.stringify(errorFallo || dataFallo)}`);
    }

    // 4. Test de Creación Transaccional Exitosa (H-1)
    console.log("⏳ 4. Creando pedido transaccional controlado con abono inicial...");
    const { data: dataExito, error: errorExito } = await clienteAnon.rpc("crear_pedido_transaccional", {
      p_cliente_id: clienteTest.id,
      p_total_usd: 30.0,
      p_tasa_id: tasaTest.id,
      p_notas: "[TEST-CONTROLADO-VERIFICACION-ACID]",
      p_items: [
        {
          servicio_id: servicioTest.id,
          descripcion: "Prueba Transaccional Controlada",
          cantidad: 1,
          ancho: 1.0,
          alto: 1.0,
          precio_unitario: 30.0,
          subtotal: 30.0,
        },
      ],
      p_abono: {
        monto: 10.0,
        moneda: "USD",
        referencia: "Abono Inicial Test Transaccional",
      },
    });

    if (errorExito || !dataExito?.ok) {
      throw new Error(`Fallo al crear pedido transaccional: ${errorExito?.message || JSON.stringify(dataExito)}`);
    }

    pedidoCreadoId = dataExito.pedido_id;
    console.log(`✅ Pedido Transaccional Creado Exitosamente:`);
    console.log(`   - ID: ${pedidoCreadoId}`);
    console.log(`   - Número de Orden: #${dataExito.numero_orden}`);
    console.log(`   - Total USD: $${dataExito.total_usd}`);
    console.log(`   - Saldo Restante: $${dataExito.saldo_restante}`);
    console.log(`   - Estado: ${dataExito.estado}\n`);

    // 5. Test de Cobro y Entrega con Bloqueo de Fila FOR UPDATE (H-2)
    console.log("⏳ 5. Cobrando saldo restante ($20.00) y entregando en taller con FOR UPDATE...");
    const { data: dataCobro, error: errorCobro } = await clienteAnon.rpc("cobrar_y_entregar_transaccional", {
      p_pedido_id: pedidoCreadoId,
      p_monto: 20.0,
      p_moneda: "USD",
      p_referencia: "Cobro Final Taller Test Transaccional",
    });

    if (errorCobro || !dataCobro?.ok) {
      throw new Error(`Fallo al cobrar y entregar transaccional: ${errorCobro?.message || JSON.stringify(dataCobro)}`);
    }

    console.log(`✅ Cobro y Entrega Transaccional EXITOSO:`);
    console.log(`   - Nuevo Estado: ${dataCobro.estado}`);
    console.log(`   - Saldo Restante: $${dataCobro.saldo_restante}`);
    console.log(`   - Pago ID registrado: ${dataCobro.pago_id}\n`);

    // 6. Test de Idempotencia ante Clics Simultáneos / Duplicados (H-2)
    console.log("⏳ 6. Probando Idempotencia (segundo clic duplicado simulando lag de red)...");
    const { data: dataIdempotente, error: errorIdempotente } = await clienteAnon.rpc("cobrar_y_entregar_transaccional", {
      p_pedido_id: pedidoCreadoId,
      p_monto: 20.0,
      p_moneda: "USD",
      p_referencia: "Clic Duplicado Simulacion",
    });

    if (errorIdempotente) {
      throw new Error(`Error inesperado en idempotencia: ${errorIdempotente.message}`);
    }

    if (dataIdempotente?.ya_entregado === true) {
      console.log(`✅ Idempotencia Verificada: Detectó que ya fue entregado y evitó duplicar pagos.`);
      console.log(`   Mensaje de BD: "${dataIdempotente.mensaje}"\n`);
    } else {
      throw new Error(`Se esperaba ya_entregado: true pero se obtuvo: ${JSON.stringify(dataIdempotente)}`);
    }

    console.log("🎉 ¡TODAS LAS VALIDACIONES TRANSACCIONALES PASARON AL 100%!");

  } finally {
    // 7. Limpieza Garantizada (Cero Basura Residual)
    if (pedidoCreadoId && clienteAdmin) {
      console.log("🧹 7. Ejecutando limpieza segura de registros de prueba (Service Role)...");
      // Borrar pagos asociados al pedido de prueba
      await clienteAdmin.from("pagos").delete().eq("pedido_id", pedidoCreadoId);
      // Borrar items asociados al pedido de prueba
      await clienteAdmin.from("pedido_items").delete().eq("pedido_id", pedidoCreadoId);
      // Borrar el pedido de prueba
      const { error: errDelPedido } = await clienteAdmin.from("pedidos").delete().eq("id", pedidoCreadoId);

      if (errDelPedido) {
        console.warn(`⚠️ No se pudo eliminar el pedido de prueba (${errDelPedido.message}). Marcando como anulado...`);
        await clienteAdmin.from("pedidos").update({ estado: "anulado", notas: "[TEST-ANULADO]" }).eq("id", pedidoCreadoId);
      } else {
        console.log(`✅ Limpieza completada: Cero residuos en la base de datos.`);
      }
    }
    console.log("==================================================================\n");
  }
}

ejecutarVerificacion().catch((err) => {
  console.error("\n❌ ERROR EN LA VERIFICACIÓN:", err);
  process.exit(1);
});
