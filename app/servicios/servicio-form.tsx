"use client";

import {
  Save,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useId, useState, useTransition } from "react";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import {
  actualizarServicio,
  actualizarServicioRapido,
  crearServicio,
  eliminarServicio,
  type EstadoFormularioServicio,
} from "./actions";

export type ServicioExistente = {
  id: string;
  nombre: string;
  orden: number;
  activo: boolean;
};

type Props =
  | {
      modo: "crear";
      servicio?: undefined;
      pedidosAsociados?: undefined;
      modoInline?: false;
      onGuardado?: undefined;
      onEliminado?: undefined;
    }
  | {
      modo: "editar";
      servicio: ServicioExistente;
      pedidosAsociados?: number;
      modoInline?: boolean;
      onGuardado?: (servicio: ServicioExistente) => void;
      onEliminado?: (id: string) => void;
    };

/**
 * Formulario de alta/edición de servicio (RF-04/T-007b).
 * - En modo estándar (`crear` o ruta standalone) opera vía Server Action con `useActionState`.
 * - En `modoInline` (inspector Master-Detail de `/servicios`) guarda sin recargar la página
 *   y notifica al usuario con Toast.
 * - La eliminación física definitiva (solo con 0 pedidos vinculados) usa `<Modal>` canónico
 *   en lugar de `window.confirm()`.
 */
export function ServicioForm({
  modo,
  servicio,
  pedidosAsociados = 0,
  modoInline = false,
  onGuardado,
  onEliminado,
}: Props) {
  const router = useRouter();
  const { toast } = useToast();
  const idBase = useId();
  const enEdicion = modo === "editar" ? servicio : undefined;

  const [eliminando, setEliminando] = useState(false);
  const [modalEliminarAbierto, setModalEliminarAbierto] = useState(false);
  const [errorEliminacion, setErrorEliminacion] = useState<string | null>(null);

  // Estado para modo inline (Master-Detail)
  const [nombreInline, setNombreInline] = useState(enEdicion?.nombre ?? "");
  const [ordenInline, setOrdenInline] = useState(String(enEdicion?.orden ?? 0));
  const [activoInline, setActivoInline] = useState(enEdicion?.activo ?? true);
  const [erroresInline, setErroresInline] = useState<Record<string, string>>({});
  const [errorGeneralInline, setErrorGeneralInline] = useState<string | null>(null);
  const [guardandoInline, startTransitionInline] = useTransition();

  const [estado, accion, pendienteAction] = useActionState<
    EstadoFormularioServicio,
    FormData
  >(
    enEdicion ? actualizarServicio.bind(null, enEdicion.id) : crearServicio,
    {},
  );

  const pendiente = modoInline ? guardandoInline : pendienteAction;

  const valores = {
    nombre: modoInline
      ? nombreInline
      : (estado.valores?.nombre ?? enEdicion?.nombre ?? ""),
    orden: modoInline
      ? ordenInline
      : (estado.valores?.orden ?? enEdicion?.orden ?? 0),
  };

  const errorNombre = modoInline ? erroresInline.nombre : estado.errores?.nombre;
  const errorOrden = modoInline ? erroresInline.orden : estado.errores?.orden;

  const mensajeError =
    (modoInline ? errorGeneralInline : estado.errores?.general) ??
    errorEliminacion;

  const handleSubmitInline = (e: React.FormEvent<HTMLFormElement>) => {
    if (!modoInline || !enEdicion) return;
    e.preventDefault();
    setErroresInline({});
    setErrorGeneralInline(null);
    setErrorEliminacion(null);

    startTransitionInline(async () => {
      try {
        const res = await actualizarServicioRapido(enEdicion.id, {
          nombre: nombreInline,
          orden: ordenInline,
          activo: activoInline,
        });

        if (!res.ok || !res.servicio) {
          if (res.errores) setErroresInline(res.errores);
          setErrorGeneralInline(
            res.error ?? "No se pudo actualizar el servicio.",
          );
          return;
        }

        toast({
          variant: "success",
          title: "Servicio actualizado",
          description: res.servicio.nombre,
        });
        onGuardado?.(res.servicio);
        router.refresh();
      } catch {
        setErrorGeneralInline(
          "Ocurrió un error inesperado al guardar los cambios.",
        );
      }
    });
  };

  const handleConfirmarEliminar = async () => {
    if (!enEdicion) return;

    setEliminando(true);
    setErrorEliminacion(null);

    try {
      const res = await eliminarServicio(enEdicion.id);
      if (res.ok) {
        setModalEliminarAbierto(false);
        toast({
          variant: "success",
          title: "Servicio eliminado",
          description: enEdicion.nombre,
        });
        if (onEliminado) {
          onEliminado(enEdicion.id);
          router.refresh();
        } else {
          router.push("/servicios");
        }
      } else {
        setModalEliminarAbierto(false);
        setErrorEliminacion(res.error ?? "No se pudo eliminar el servicio.");
        setEliminando(false);
      }
    } catch {
      setModalEliminarAbierto(false);
      setErrorEliminacion(
        "Ocurrió un error inesperado al intentar eliminar el servicio.",
      );
      setEliminando(false);
    }
  };

  const nombreId = `${idBase}-nombre`;
  const ordenId = `${idBase}-orden`;
  const activoId = `${idBase}-activo`;

  return (
    <>
      <form
        action={modoInline ? undefined : accion}
        onSubmit={modoInline ? handleSubmitInline : undefined}
        className="space-y-5"
      >
        {/* Campo Nombre */}
        <div className="space-y-1.5">
          <label
            htmlFor={nombreId}
            className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300"
          >
            Nombre del Servicio
          </label>
          <Input
            id={nombreId}
            name="nombre"
            type="text"
            required
            disabled={pendiente || eliminando}
            error={errorNombre}
            value={modoInline ? nombreInline : undefined}
            defaultValue={modoInline ? undefined : String(valores.nombre)}
            onChange={modoInline ? (e) => setNombreInline(e.target.value) : undefined}
            placeholder="Ej: Pendones, Viniles, Gigantografías..."
            sizeVariant="lg"
          />
        </div>

        {/* Campo Prioridad / Posición en Catálogo */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={ordenId}
              className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300"
            >
              Prioridad en Catálogo (Posición)
            </label>
            <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              Menor número = Más arriba
            </span>
          </div>
          <Input
            id={ordenId}
            name="orden"
            type="number"
            min={0}
            disabled={pendiente || eliminando}
            error={errorOrden}
            value={modoInline ? ordenInline : undefined}
            defaultValue={modoInline ? undefined : String(valores.orden)}
            onChange={modoInline ? (e) => setOrdenInline(e.target.value) : undefined}
            sizeVariant="lg"
          />
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Determina la posición en que aparecerá este servicio en las listas y selectores al crear nuevas órdenes (ej. 1, 2, 3...).
          </p>
        </div>

        {/* Casilla Activo / Baja Lógica */}
        {enEdicion ? (
          <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 dark:border-[#24283b] dark:bg-[#16161e]">
            <div className="flex items-start gap-3">
              <input
                id={activoId}
                name="activo"
                type="checkbox"
                checked={modoInline ? activoInline : undefined}
                defaultChecked={modoInline ? undefined : enEdicion.activo}
                onChange={
                  modoInline ? (e) => setActivoInline(e.target.checked) : undefined
                }
                disabled={pendiente || eliminando}
                className="mt-0.5 size-4 shrink-0 accent-zinc-900 disabled:cursor-not-allowed disabled:opacity-60 dark:accent-[#7aa2f7]"
              />
              <div>
                <label
                  htmlFor={activoId}
                  className="cursor-pointer text-xs font-semibold uppercase tracking-wider text-zinc-900 dark:text-zinc-100"
                >
                  Servicio Activo en Catálogo
                </label>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  Si desmarcas esta opción, el servicio se ocultará al registrar nuevos pedidos (baja lógica), preservando intacto el historial contable de órdenes previas.
                </p>
              </div>
            </div>
          </div>
        ) : null}

        {/* Advertencia de pedidos vinculados si aplica */}
        {enEdicion && pedidosAsociados > 0 ? (
          <Alert
            variant="warning"
            icon={ShieldAlert}
            title="Protección de Integridad Histórica:"
          >
            Este servicio tiene{" "}
            <strong>
              {pedidosAsociados}{" "}
              {pedidosAsociados === 1 ? "pedido registrado" : "pedidos registrados"}
            </strong>
            . Por seguridad contable no se puede eliminar físicamente de la base de datos para no romper comandas ni reportes existentes. Para retirarlo del menú de nuevas órdenes, simplemente desmarca la casilla{" "}
            <strong>&quot;Servicio Activo&quot;</strong> arriba.
          </Alert>
        ) : null}

        {/* Feedback de error */}
        {mensajeError ? <Alert variant="danger">{mensajeError}</Alert> : null}

        {/* Botones de acción principales (alineación horizontal canónica) */}
        <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
          {!modoInline ? (
            <Button href="/servicios" variant="outline" size="md">
              Cancelar
            </Button>
          ) : null}

          <Button
            type="submit"
            variant="primary"
            size="md"
            icon={Save}
            isLoading={pendiente}
            disabled={eliminando}
          >
            {enEdicion ? "Guardar cambios" : "Registrar servicio"}
          </Button>
        </div>

        {/* Botón de Eliminación Segura (Solo disponible si 0 pedidos vinculados) */}
        {enEdicion && pedidosAsociados === 0 ? (
          <div className="border-t border-zinc-200 pt-5 dark:border-[#24283b]">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Este servicio no tiene órdenes asociadas y puede borrarse de forma permanente.
              </p>
              <Button
                type="button"
                variant="danger"
                size="sm"
                icon={Trash2}
                isLoading={eliminando}
                disabled={pendiente}
                onClick={() => setModalEliminarAbierto(true)}
                className="shrink-0"
              >
                {eliminando ? "Eliminando..." : "Eliminar servicio definitivamente"}
              </Button>
            </div>
          </div>
        ) : null}
      </form>

      {/* Modal canónico de confirmación de borrado (reemplaza window.confirm) */}
      {enEdicion ? (
        <Modal
          isOpen={modalEliminarAbierto}
          onClose={() => {
            if (!eliminando) setModalEliminarAbierto(false);
          }}
          title="Eliminar servicio del catálogo"
          description={`¿Deseas eliminar permanentemente "${enEdicion.nombre}"?`}
          maxWidth="sm"
          footer={
            <>
              <Button
                type="button"
                variant="outline"
                size="md"
                disabled={eliminando}
                onClick={() => setModalEliminarAbierto(false)}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                variant="danger"
                size="md"
                icon={Trash2}
                isLoading={eliminando}
                onClick={handleConfirmarEliminar}
              >
                Sí, eliminar
              </Button>
            </>
          }
        >
          <p className="text-sm text-zinc-600 dark:text-zinc-300">
            Al no tener pedidos registrados en el sistema, esta categoría se borrará definitivamente de la base de datos y no podrá recuperarse.
          </p>
        </Modal>
      ) : null}
    </>
  );
}
