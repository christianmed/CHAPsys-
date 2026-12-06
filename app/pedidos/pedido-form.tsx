"use client";

import {
  Banknote,
  CheckCircle2,
  CreditCard,
  DollarSign,
  Plus,
  Save,
  Trash2,
  UserPlus,
} from "lucide-react";
import Link from "next/link";
import { useActionState, useId, useMemo, useState, useTransition } from "react";
import { CustomSelect } from "@/components/ui/custom-select";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { SectionHeader } from "@/components/ui/section";
import { useToast } from "@/components/ui/toast";
import { crearClienteRapido } from "@/app/clientes/actions";
import {
  formatearMonedaBs,
  formatearMonedaUSD,
  redondearMonedaHalfUp,
} from "@/lib/moneda";
import { crearPedido, type EstadoFormularioPedido } from "./actions";
import {
  calcularCobranzaInicial,
  type MonedaCobranza,
} from "./cobranza";
import {
  calcularSubtotalItem,
  calcularTotalRenglones,
  formatearMonedaUsd,
} from "@/lib/pedidos/calculos-renglones";
import { type ItemPedidoEntrada } from "./validaciones";

type ClienteOpcion = {
  id: string;
  nombre: string;
  telefono: string | null;
};

type ServicioOpcion = {
  id: string;
  nombre: string;
};

type TasaInfo = {
  id: string | null;
  valor_bs_por_usd: number;
  vigente_desde?: string;
};

type Props = {
  clientes: ClienteOpcion[];
  servicios: ServicioOpcion[];
  clienteInicialId?: string;
  tasaCambio?: number;
  tasaVigente?: TasaInfo;
  tasaProgramada?: TasaInfo | null;
};

type ItemLocal = ItemPedidoEntrada & { localId: string };

/**
 * Formulario interactivo de registro de pedidos y cobranza inicial (RF-01 / RF-02 / T-008 / T-009).
 * Permite seleccionar cliente, desglosar renglones de trabajo, calcular totales y
 * registrar abonos en moneda dual (USD / Bs) con cálculo automático del saldo pendiente.
 */
export function PedidoForm({
  clientes,
  servicios,
  clienteInicialId,
  tasaCambio = 40.0,
  tasaVigente,
  tasaProgramada,
}: Props) {
  const { toast } = useToast();
  const formId = useId();
  const [estado, accion, pendiente] = useActionState<
    EstadoFormularioPedido,
    FormData
  >(crearPedido, {});

  const [listaClientes, setListaClientes] = useState<ClienteOpcion[]>(clientes);
  const [clienteId, setClienteId] = useState<string>(() => {
    if (estado.valores?.cliente_id) return estado.valores.cliente_id;
    if (clienteInicialId && clientes.some((c) => c.id === clienteInicialId)) {
      return clienteInicialId;
    }
    return "";
  });
  const [notas, setNotas] = useState<string>(estado.valores?.notas ?? "");

  // Estado de modal de alta rápida de cliente (sin perder borrador de orden)
  const [modalClienteAbierto, setModalClienteAbierto] = useState(false);
  const [nuevoNombre, setNuevoNombre] = useState("");
  const [nuevoTelefono, setNuevoTelefono] = useState("");
  const [nuevoNotas, setNuevoNotas] = useState("");
  const [errorNuevoCliente, setErrorNuevoCliente] = useState<string | null>(null);
  const [avisoDuplicadoCliente, setAvisoDuplicadoCliente] = useState<string | null>(
    null,
  );
  const [guardandoCliente, iniciarGuardadoCliente] = useTransition();

  const servicioDefault = servicios[0]?.id ?? "";

  const opcionesClientes = useMemo(() => {
    return listaClientes.map((c) => ({
      value: c.id,
      label: c.nombre,
      subtitle: c.telefono ? `Tel: ${c.telefono}` : undefined,
    }));
  }, [listaClientes]);

  const opcionesServicios = useMemo(() => {
    return servicios.map((s) => ({
      value: s.id,
      label: s.nombre,
    }));
  }, [servicios]);

  const [items, setItems] = useState<ItemLocal[]>(() => {
    if (estado.valores?.items && estado.valores.items.length > 0) {
      return estado.valores.items.map((item, idx) => ({
        ...item,
        localId: `item-${idx}`,
      }));
    }
    return [
      {
        localId: "item-init-1",
        servicio_id: servicioDefault,
        descripcion: "",
        dimensiones: "",
        acabados: "",
        cantidad: 1,
        precio_usd: 0,
      },
    ];
  });

  // Estado de cobranza inicial (T-009)
  const [registrarAbono, setRegistrarAbono] = useState<boolean>(() => {
    return Number(estado.valores?.abono_monto ?? 0) > 0;
  });
  const [abonoMoneda, setAbonoMoneda] = useState<MonedaCobranza>(
    estado.valores?.abono_moneda ?? "USD",
  );
  const [abonoMonto, setAbonoMonto] = useState<string>(
    estado.valores?.abono_monto ? String(estado.valores.abono_monto) : "",
  );
  const [abonoReferencia, setAbonoReferencia] = useState<string>(
    estado.valores?.abono_referencia ?? "",
  );

  // Manejo de tasa de cambio (Hoy vs Mañana para presupuestos)
  const [tasaElegidaTipo, setTasaElegidaTipo] = useState<"hoy" | "manana">("hoy");

  const tasaActiva =
    tasaElegidaTipo === "manana" && tasaProgramada
      ? tasaProgramada.valor_bs_por_usd
      : tasaVigente?.valor_bs_por_usd ?? tasaCambio;

  const tasaActivaId =
    tasaElegidaTipo === "manana" && tasaProgramada
      ? tasaProgramada.id
      : tasaVigente?.id ?? null;

  const agregarItem = () => {
    setItems((prev) => [
      ...prev,
      {
        localId: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        servicio_id: servicioDefault,
        descripcion: "",
        dimensiones: "",
        acabados: "",
        cantidad: 1,
        precio_usd: 0,
      },
    ]);
  };

  const eliminarItem = (localId: string) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((i) => i.localId !== localId));
  };

  const actualizarItem = (
    localId: string,
    campo: keyof ItemPedidoEntrada,
    valor: string | number,
  ) => {
    setItems((prev) =>
      prev.map((i) => {
        if (i.localId !== localId) return i;
        return { ...i, [campo]: valor };
      }),
    );
  };

  const totalCalculado = calcularTotalRenglones(items);

  const cobranzaCalculo = calcularCobranzaInicial(
    totalCalculado,
    {
      monto: registrarAbono ? abonoMonto : 0,
      moneda: abonoMoneda,
      referencia: abonoReferencia,
    },
    tasaActiva,
  );

  const errorGeneral =
    estado.errores?.general ??
    estado.errores?.items ??
    estado.errores?.cliente_id;

  const abrirModalNuevoCliente = () => {
    setNuevoNombre("");
    setNuevoTelefono("");
    setNuevoNotas("");
    setErrorNuevoCliente(null);
    setAvisoDuplicadoCliente(null);
    setModalClienteAbierto(true);
  };

  const guardarNuevoCliente = (confirmarDuplicado = false) => {
    setErrorNuevoCliente(null);
    iniciarGuardadoCliente(async () => {
      const res = await crearClienteRapido({
        nombre: nuevoNombre,
        telefono: nuevoTelefono,
        notas: nuevoNotas,
        confirmar: confirmarDuplicado,
      });

      if (res.avisoDuplicado) {
        setAvisoDuplicadoCliente(res.avisoDuplicado);
        return;
      }

      if (!res.ok || !res.cliente) {
        setErrorNuevoCliente(res.error ?? "No se pudo registrar el cliente.");
        return;
      }

      const creado = res.cliente;
      setListaClientes((prev) =>
        [...prev, { id: creado.id, nombre: creado.nombre, telefono: creado.telefono }].sort(
          (a, b) => a.nombre.localeCompare(b.nombre, "es"),
        ),
      );
      setClienteId(creado.id);
      setModalClienteAbierto(false);
      toast({
        variant: "success",
        title: "Cliente registrado y seleccionado",
        description: creado.nombre,
      });
    });
  };

  return (
    <>
    <form action={accion} className="space-y-6">
      {/* Mensaje de error general si aplica */}
      {errorGeneral ? (
        <Alert variant="danger">
          {errorGeneral}
        </Alert>
      ) : null}

      {/* Inputs ocultos con datos serializados */}
      <input type="hidden" name="tasa_id" value={tasaActivaId ?? ""} />
      <input
        type="hidden"
        name="items_json"
        value={JSON.stringify(
          items.map((item) => ({
            servicio_id: item.servicio_id,
            descripcion: item.descripcion,
            dimensiones: item.dimensiones,
            acabados: item.acabados,
            cantidad: item.cantidad,
            precio_usd: item.precio_usd,
          })),
        )}
      />
      <input
        type="hidden"
        name="abono_monto"
        value={registrarAbono ? abonoMonto : "0"}
      />
      <input type="hidden" name="abono_moneda" value={abonoMoneda} />
      <input
        type="hidden"
        name="abono_referencia"
        value={registrarAbono ? abonoReferencia : ""}
      />

      {/* SECCIÓN CLIENTE */}
      <Card className="space-y-4 p-6">
        <SectionHeader
          variant="form"
          title={
            <span>
              Cliente <span className="text-red-500">*</span>
            </span>
          }
          action={
            <Button
              type="button"
              onClick={abrirModalNuevoCliente}
              variant="outline"
              size="md"
              icon={UserPlus}
            >
              Nuevo Cliente
            </Button>
          }
        />

        <div>
          <CustomSelect
            id={`${formId}-cliente`}
            name="cliente_id"
            value={clienteId}
            onChange={(val) => setClienteId(val)}
            options={opcionesClientes}
            placeholder="-- Seleccionar cliente --"
            searchable={true}
            searchPlaceholder="Buscar por nombre o teléfono..."
            emptyText="No se encontraron clientes registrados"
            error={Boolean(estado.errores?.cliente_id)}
            size="lg"
            actionButton={{
              label: "Registrar Nuevo Cliente",
              icon: UserPlus,
              onClick: abrirModalNuevoCliente,
            }}
          />
          {estado.errores?.cliente_id ? (
            <p role="alert" className="mt-1.5 text-xs text-red-600 dark:text-red-400">
              {estado.errores.cliente_id}
            </p>
          ) : null}
        </div>
      </Card>

      {/* SECCIÓN SERVICIOS / ÍTEMS */}
      <Card className="space-y-4 p-6">
        <SectionHeader
          variant="form"
          title={
            <span>
              Servicios y acabados <span className="text-red-500">*</span>
            </span>
          }
          badge={
            <span className="text-xs text-zinc-500 dark:text-zinc-400 font-normal">
              {items.length} {items.length === 1 ? "ítem" : "ítems"}
            </span>
          }
        />

        <div className="divide-y divide-zinc-200 dark:divide-[#24283b]">
          {items.map((item, idx) => {
            const subtotal = calcularSubtotalItem(item.cantidad, item.precio_usd);

            const errServicio = estado.errores?.[`items[${idx}].servicio_id`];
            const errCantidad = estado.errores?.[`items[${idx}].cantidad`];
            const errPrecio = estado.errores?.[`items[${idx}].precio_usd`];
            const idBase = `${formId}-item-${item.localId}`;

            return (
              <div
                key={item.localId}
                className="space-y-3 py-5 first:pt-0 last:pb-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                    Renglón #{idx + 1}
                  </span>
                  {items.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => eliminarItem(item.localId)}
                      aria-label={`Eliminar ítem ${idx + 1}`}
                      className="inline-flex items-center gap-1 text-xs text-red-600 transition-colors hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                    >
                      <Trash2 className="size-3.5" />
                      Eliminar
                    </button>
                  ) : null}
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                  {/* Selector de servicio */}
                  <div className="md:col-span-5">
                    <label
                      htmlFor={`${idBase}-servicio`}
                      className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                    >
                      Servicio
                    </label>
                    <CustomSelect
                      id={`${idBase}-servicio`}
                      value={item.servicio_id}
                      onChange={(val) =>
                        actualizarItem(
                          item.localId,
                          "servicio_id",
                          val,
                        )
                      }
                      options={opcionesServicios}
                      placeholder="-- Seleccionar servicio --"
                      searchable={servicios.length > 5}
                      searchPlaceholder="Buscar servicio..."
                      error={Boolean(errServicio)}
                      size="lg"
                    />
                    {errServicio ? (
                      <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                        {errServicio}
                      </p>
                    ) : null}
                  </div>

                  {/* Dimensiones */}
                  <div className="md:col-span-4">
                    <label
                      htmlFor={`${idBase}-dimensiones`}
                      className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                    >
                      Dimensiones
                    </label>
                    <Input
                      id={`${idBase}-dimensiones`}
                      type="text"
                      sizeVariant="lg"
                      placeholder="Ej: 1.20 x 0.80 m"
                      value={item.dimensiones ?? ""}
                      onChange={(e) =>
                        actualizarItem(
                          item.localId,
                          "dimensiones",
                          e.target.value,
                        )
                      }
                    />
                  </div>

                  {/* Cantidad */}
                  <div className="md:col-span-3">
                    <label
                      htmlFor={`${idBase}-cantidad`}
                      className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                    >
                      Cantidad
                    </label>
                    <Input
                      id={`${idBase}-cantidad`}
                      type="number"
                      inputMode="numeric"
                      sizeVariant="lg"
                      min={1}
                      step={1}
                      error={errCantidad}
                      value={item.cantidad}
                      onChange={(e) =>
                        actualizarItem(
                          item.localId,
                          "cantidad",
                          Number.parseInt(e.target.value, 10) || 1,
                        )
                      }
                      className="font-mono tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                  {/* Acabados */}
                  <div className="md:col-span-5">
                    <label
                      htmlFor={`${idBase}-acabados`}
                      className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                    >
                      Acabados / Especificaciones
                    </label>
                    <Input
                      id={`${idBase}-acabados`}
                      type="text"
                      sizeVariant="lg"
                      placeholder="Ej: Ojetes cada 50 cm, corte recto"
                      value={item.acabados ?? ""}
                      onChange={(e) =>
                        actualizarItem(item.localId, "acabados", e.target.value)
                      }
                    />
                  </div>

                  {/* Descripción / Detalle */}
                  <div className="md:col-span-4">
                    <label
                      htmlFor={`${idBase}-descripcion`}
                      className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                    >
                      Detalle adicional
                    </label>
                    <Input
                      id={`${idBase}-descripcion`}
                      type="text"
                      sizeVariant="lg"
                      placeholder="Ej: Logo corporativo"
                      value={item.descripcion ?? ""}
                      onChange={(e) =>
                        actualizarItem(
                          item.localId,
                          "descripcion",
                          e.target.value,
                        )
                      }
                    />
                  </div>

                  {/* Precio USD y subtotal */}
                  <div className="md:col-span-3">
                    <label
                      htmlFor={`${idBase}-precio`}
                      className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                    >
                      Precio unit. (USD)
                    </label>
                    <Input
                      id={`${idBase}-precio`}
                      type="number"
                      inputMode="decimal"
                      sizeVariant="lg"
                      min={0}
                      step="0.01"
                      placeholder="0.00"
                      error={errPrecio}
                      value={item.precio_usd}
                      onChange={(e) =>
                        actualizarItem(
                          item.localId,
                          "precio_usd",
                          e.target.value,
                        )
                      }
                      className="font-mono tabular-nums"
                    />
                    <p className="mt-1 text-right text-xs text-zinc-500 dark:text-zinc-400">
                      Subtotal:{" "}
                      <span className="font-mono font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                        {formatearMonedaUsd(subtotal)}
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {servicios.length === 0 ? (
          <Alert variant="warning">
            No hay servicios activos en el catálogo.{" "}
            <Link
              href="/servicios/nuevo"
              className="font-bold underline hover:opacity-80"
            >
              Registra un nuevo servicio aquí
            </Link>{" "}
            para poder cotizar la orden de trabajo.
          </Alert>
        ) : null}

        <button
          type="button"
          onClick={agregarItem}
          className="inline-flex h-9 items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-300 bg-zinc-50 px-4 text-xs font-semibold text-zinc-700 transition-colors hover:border-zinc-400 hover:bg-zinc-100 hover:text-zinc-900 touch-manipulation active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7aa2f7] dark:border-[#2f3654] dark:bg-[#1f202c] dark:text-zinc-200 dark:hover:bg-[#252b42] dark:hover:border-[#7aa2f7]/50 dark:hover:text-white"
        >
          <Plus className="size-3.5 text-zinc-500 dark:text-zinc-400" />
          Agregar otro ítem
        </button>
      </Card>

      {/* SECCIÓN COBRANZA INICIAL (RF-02 / T-009) */}
      <Card className="space-y-5 p-6">
        {/* Selector de tasa programada (si el BCV ya publicó para mañana) */}
        {tasaProgramada && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 dark:border-amber-900/60 dark:bg-amber-950/20">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900 dark:text-amber-200">
                  <Banknote className="size-4 text-amber-600 dark:text-amber-400" />
                  <span>Tasa de Cambio para esta Orden / Presupuesto</span>
                </div>
                <p className="mt-0.5 text-[11px] text-amber-800/80 dark:text-amber-300/80">
                  El BCV ya emitió la tasa oficial para el siguiente día hábil. Elige con cuál cotizar:
                </p>
              </div>
              <div className="inline-flex rounded-lg border border-amber-300/80 bg-white p-1 dark:border-[#2f3654] dark:bg-[#16161e] shrink-0">
                <button
                  type="button"
                  onClick={() => setTasaElegidaTipo("hoy")}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                    tasaElegidaTipo === "hoy"
                      ? "bg-zinc-900 text-white shadow-sm dark:bg-[#1f202c] dark:border dark:border-[#2f3654] dark:text-[#f8fafc]"
                      : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                  }`}
                >
                  Hoy (Bs. {(tasaVigente?.valor_bs_por_usd ?? tasaCambio).toFixed(2)})
                </button>
                <button
                  type="button"
                  onClick={() => setTasaElegidaTipo("manana")}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                    tasaElegidaTipo === "manana"
                      ? "bg-amber-600 text-white shadow-sm dark:bg-amber-500/90 dark:text-white"
                      : "text-amber-800 hover:text-amber-950 dark:text-amber-300 dark:hover:text-amber-100"
                  }`}
                >
                  Mañana (Bs. {tasaProgramada.valor_bs_por_usd.toFixed(2)})
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="border-b border-zinc-100 pb-3 dark:border-[#24283b]">
          <SectionHeader
            variant="form"
            className="mb-0 sm:mb-0"
            title={
              <span className="flex items-center gap-2.5">
                <CreditCard className="size-5 text-zinc-900 dark:text-[#7aa2f7]" />
                <span>Cobranza inicial (Abono)</span>
              </span>
            }
            action={
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-zinc-700 dark:text-zinc-300">
                <input
                  type="checkbox"
                  checked={registrarAbono}
                  onChange={(e) => {
                    setRegistrarAbono(e.target.checked);
                    if (!e.target.checked) {
                      setAbonoMonto("");
                      setAbonoReferencia("");
                    }
                  }}
                  className="size-4 accent-[#7aa2f7] dark:accent-[#7aa2f7]"
                />
                Registrar abono en recepción
              </label>
            }
          />
        </div>

        {registrarAbono ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-zinc-50 px-3.5 py-2 text-xs text-zinc-600 dark:bg-[#16161e] dark:border dark:border-[#24283b] dark:text-zinc-400">
              <span className="flex items-center gap-1.5 font-medium">
                <Banknote className="size-4 text-[#7aa2f7]" /> Tasa de cambio de referencia:
              </span>
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                1 USD = {tasaActiva.toFixed(2)} Bs. {tasaElegidaTipo === "manana" ? "(Tasa Mañana)" : ""}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
              {/* Selector de moneda */}
              <div className="sm:col-span-3">
                <span className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Moneda
                </span>
                <div className="grid grid-cols-2 gap-1 rounded-xl border border-zinc-200 bg-zinc-100 p-1 dark:border-[#24283b] dark:bg-[#16161e]">
                  <button
                    type="button"
                    onClick={() => setAbonoMoneda("USD")}
                    className={`flex h-[34px] items-center justify-center gap-1 rounded-lg text-xs font-semibold transition-colors ${
                      abonoMoneda === "USD"
                        ? "bg-white text-zinc-900 shadow-sm dark:bg-[#1f202c] dark:border dark:border-[#2f3654] dark:text-[#f8fafc]"
                        : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                    }`}
                  >
                    <DollarSign className="size-3.5" /> USD
                  </button>
                  <button
                    type="button"
                    onClick={() => setAbonoMoneda("Bs")}
                    className={`flex h-[34px] items-center justify-center gap-1 rounded-lg text-xs font-semibold transition-colors ${
                      abonoMoneda === "Bs"
                        ? "bg-white text-zinc-900 shadow-sm dark:bg-[#1f202c] dark:border dark:border-[#2f3654] dark:text-[#f8fafc]"
                        : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                    }`}
                  >
                    Bs.
                  </button>
                </div>
              </div>

              {/* Monto del abono */}
              <div className="sm:col-span-4">
                <label
                  htmlFor={`${formId}-abono-monto`}
                  className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Monto abonado ({abonoMoneda})
                </label>
                <Input
                  id={`${formId}-abono-monto`}
                  type="number"
                  inputMode="decimal"
                  sizeVariant="lg"
                  min={0}
                  step="0.01"
                  placeholder="0.00"
                  error={estado.errores?.monto}
                  value={abonoMonto}
                  onChange={(e) => setAbonoMonto(e.target.value)}
                  className="font-mono tabular-nums"
                />
              </div>

              {/* Referencia */}
              <div className="sm:col-span-5">
                <label
                  htmlFor={`${formId}-abono-referencia`}
                  className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Referencia / Método de pago
                </label>
                <Input
                  id={`${formId}-abono-referencia`}
                  type="text"
                  sizeVariant="lg"
                  placeholder="Ej: Pago Móvil BDV / Efectivo / Zelle"
                  value={abonoReferencia}
                  onChange={(e) => setAbonoReferencia(e.target.value)}
                />
              </div>
            </div>
          </div>
        ) : (
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            El pedido quedará registrado con saldo total pendiente por cobrar al momento del retiro.
          </p>
        )}

        {/* Resumen financiero del pedido */}
        <div className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 dark:border-[#24283b] dark:bg-[#16161e]">
          <div className="flex flex-wrap items-center justify-between text-sm">
            <span className="text-zinc-600 dark:text-zinc-400">
              Total del contrato:
            </span>
            <div className="text-right font-mono tabular-nums">
              <span className="font-bold text-zinc-900 dark:text-zinc-100">
                {formatearMonedaUSD(totalCalculado)} USD
              </span>
              <span className="ml-2 text-xs text-zinc-500 dark:text-zinc-400">
                (~ {formatearMonedaBs(redondearMonedaHalfUp(totalCalculado * tasaActiva))})
              </span>
            </div>
          </div>

          {registrarAbono && cobranzaCalculo.tieneAbono ? (
            <div className="flex flex-wrap items-center justify-between text-sm">
              <span className="text-[#2e6237] dark:text-[#9ece6a]">
                Abono inicial capturado:
              </span>
              <div className="text-right font-mono tabular-nums text-[#2e6237] dark:text-[#9ece6a]">
                <span className="font-bold">
                  -{formatearMonedaUSD(cobranzaCalculo.abonoUsd)} USD
                </span>
                <span className="ml-2 text-xs">
                  ({cobranzaCalculo.abonoMoneda === "USD"
                    ? formatearMonedaUSD(cobranzaCalculo.abonoMontoOriginal)
                    : formatearMonedaBs(cobranzaCalculo.abonoMontoOriginal)})
                </span>
              </div>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between border-t border-zinc-200/60 pt-3 dark:border-[#24283b] text-sm">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                Saldo pendiente al retiro:
              </span>
              {cobranzaCalculo.esPagoCompleto ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-500/15 dark:text-[#9ece6a]">
                  <CheckCircle2 className="size-3" /> Pagado 100%
                </span>
              ) : null}
            </div>
            <div className="text-right font-mono tabular-nums">
              <span className="text-lg font-bold text-zinc-900 dark:text-zinc-50">
                {formatearMonedaUSD(cobranzaCalculo.saldoUsd)} USD
              </span>
              <span className="ml-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                (~ {formatearMonedaBs(cobranzaCalculo.saldoBs)})
              </span>
            </div>
          </div>
        </div>
      </Card>

      {/* SECCIÓN NOTAS */}
      <Card className="space-y-4 p-6">
        <div>
          <label
            htmlFor={`${formId}-notas`}
            className="mb-1.5 block text-sm font-medium text-zinc-900 dark:text-zinc-100"
          >
            Notas u observaciones del pedido (opcional)
          </label>
          <textarea
            id={`${formId}-notas`}
            name="notas"
            rows={3}
            placeholder="Indicaciones para taller o recepción..."
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            className="w-full rounded-xl border border-zinc-300 bg-white p-3 text-sm text-zinc-900 transition-colors placeholder:text-zinc-400 focus:border-[#7aa2f7] focus:ring-2 focus:ring-[#7aa2f7]/20 focus:outline-none dark:border-[#24283b] dark:bg-[#16161e] dark:text-[#f8fafc] dark:placeholder:text-zinc-500 dark:focus:border-[#7aa2f7] dark:focus:ring-[#7aa2f7]/25"
          />
        </div>
      </Card>

      {/* ACCIONES DEL FORMULARIO */}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button
          href="/pedidos"
          variant="outline"
          size="lg"
          className="w-full sm:w-auto px-6"
        >
          Cancelar
        </Button>
        <Button
          type="submit"
          isLoading={pendiente}
          variant="primary"
          size="lg"
          icon={Save}
          className="w-full sm:w-auto px-6"
        >
          {pendiente ? "Guardando pedido..." : "Registrar pedido"}
        </Button>
      </div>
    </form>

    {/* Modal de Alta Rápida de Cliente sin perder el borrador del pedido */}
    <Modal
      isOpen={modalClienteAbierto}
      onClose={() => setModalClienteAbierto(false)}
      maxWidth="md"
      title="Registrar Nuevo Cliente"
      description="El contacto quedará disponible y seleccionado de inmediato en esta orden."
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          guardarNuevoCliente(false);
        }}
        className="space-y-4"
      >
        {errorNuevoCliente && (
          <Alert variant="danger">{errorNuevoCliente}</Alert>
        )}

        {avisoDuplicadoCliente && (
          <Alert variant="warning" title="Teléfono ya registrado">
            <div className="space-y-2.5">
              <p>{avisoDuplicadoCliente}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                isLoading={guardandoCliente}
                onClick={() => guardarNuevoCliente(true)}
              >
                Guardar de todas formas
              </Button>
            </div>
          </Alert>
        )}

        <div className="space-y-1.5">
          <label
            htmlFor={`${formId}-nuevo-nombre`}
            className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
          >
            Nombre completo o razón social <span className="text-red-500">*</span>
          </label>
          <Input
            id={`${formId}-nuevo-nombre`}
            type="text"
            required
            sizeVariant="lg"
            placeholder="Ej: Inversiones Gráficas C.A."
            value={nuevoNombre}
            onChange={(e) => setNuevoNombre(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor={`${formId}-nuevo-telefono`}
            className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
          >
            Teléfono (WhatsApp)
          </label>
          <Input
            id={`${formId}-nuevo-telefono`}
            type="tel"
            sizeVariant="lg"
            placeholder="Ej: 04141234567"
            value={nuevoTelefono}
            onChange={(e) => setNuevoTelefono(e.target.value)}
            className="font-mono"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor={`${formId}-nuevo-notas`}
            className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
          >
            Notas operativas (opcional)
          </label>
          <textarea
            id={`${formId}-nuevo-notas`}
            rows={2}
            placeholder="Acuerdos, preferencias de entrega..."
            value={nuevoNotas}
            onChange={(e) => setNuevoNotas(e.target.value)}
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-xs text-zinc-900 focus:border-[#7aa2f7] focus:outline-none focus:ring-1 focus:ring-[#7aa2f7] dark:border-[#24283b] dark:bg-[#16161e] dark:text-[#f8fafc]"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={() => setModalClienteAbierto(false)}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="md"
            isLoading={guardandoCliente}
          >
            Guardar y seleccionar
          </Button>
        </div>
      </form>
    </Modal>
    </>
  );
}
