"use client";

import {
  Bell,
  Lock,
  MessageCircle,
  RotateCcw,
  Save,
} from "lucide-react";
import { useState, useTransition } from "react";
import {
  DESCRIPCION_VARIABLES,
  PLANTILLAS_POR_DEFECTO,
  renderizarPlantilla,
  type TipoPlantilla,
  validarVariablesPlantilla,
  VARIABLES_PERMITIDAS,
} from "@/lib/notificaciones/plantillas";
import { PageHeader } from "@/components/shell/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Tabs } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { SectionHeader } from "@/components/ui/section";
import { useToast } from "@/components/ui/toast";
import { guardarPlantilla } from "./actions";

type Props = {
  plantillasIniciales: Record<TipoPlantilla, string>;
  rolUsuario: string;
};

const TAB_PLANTILLAS = [
  {
    key: "aviso_retiro",
    label: "Aviso de Retiro",
    icon: MessageCircle,
  },
  {
    key: "recordatorio",
    label: "Recordatorio de 48–72 h",
    icon: Bell,
  },
];

/**
 * Convierte marcas de negrita estilo WhatsApp (*texto*) a nodos React seguros sin HTML crudo.
 */
function renderizarTextoWhatsApp(texto: string) {
  const segmentos = texto.split(/(\*[^*\n]+\*)/g);
  return segmentos.map((parte, idx) => {
    if (parte.startsWith("*") && parte.endsWith("*") && parte.length > 2) {
      return (
        <strong key={idx} className="font-bold text-zinc-950 dark:text-white">
          {parte.slice(1, -1)}
        </strong>
      );
    }
    return <span key={idx}>{parte}</span>;
  });
}

export function PlantillaEditor({ plantillasIniciales, rolUsuario }: Props) {
  const { toast } = useToast();
  const [tipoActivo, setTipoActivo] = useState<TipoPlantilla>("aviso_retiro");
  const [plantillas, setPlantillas] =
    useState<Record<TipoPlantilla, string>>(plantillasIniciales);
  const [mensajeExito, setMensajeExito] = useState<string | null>(null);
  const [mensajeError, setMensajeError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const esGerencial = rolUsuario === "gerencial";
  const contenidoActual = plantillas[tipoActivo];

  const validacionActual = validarVariablesPlantilla(contenidoActual);

  // Simulación de datos para preview en tiempo real
  const previewSimulado = renderizarPlantilla(contenidoActual, {
    cliente: "Corporación Gráfica C.A.",
    orden: "ORD-0042",
    total: 120.0,
    saldo: 40.0,
    saldoBs: 1600.0,
    tasa: 40.0,
    dias: 3,
    horas: 72,
  });

  const handleInsertarVariable = (variable: string) => {
    setPlantillas((prev) => ({
      ...prev,
      [tipoActivo]: `${prev[tipoActivo]} ${variable}`,
    }));
  };

  const handleRestablecerDefecto = () => {
    const porDefecto = PLANTILLAS_POR_DEFECTO[tipoActivo];
    setPlantillas((prev) => ({
      ...prev,
      [tipoActivo]: porDefecto,
    }));
    setMensajeExito(null);
    setMensajeError(null);
  };

  const handleGuardar = () => {
    if (!esGerencial) {
      setMensajeError(
        "Modo solo lectura: solo el perfil gerencial puede guardar cambios en las plantillas.",
      );
      return;
    }

    setMensajeExito(null);
    setMensajeError(null);

    startTransition(async () => {
      const res = await guardarPlantilla(tipoActivo, contenidoActual);
      if (res.ok) {
        setMensajeExito("Plantilla guardada y aplicada con éxito.");
        toast({
          variant: "success",
          title: "Plantilla actualizada",
          description:
            tipoActivo === "aviso_retiro"
              ? "Aviso de Retiro"
              : "Recordatorio de 48–72 h",
        });
      } else {
        setMensajeError(res.error ?? "No se pudo guardar la plantilla.");
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Cabecera unificada */}
      <PageHeader
        title="Gestión de Plantillas de Mensajes"
        description="Personalización de avisos y recordatorios de WhatsApp con variables automáticas."
        actions={
          !esGerencial ? (
            <Badge variant="warning" icon={Lock}>
              Solo lectura (Gerencial requerido para guardar)
            </Badge>
          ) : undefined
        }
      />

      {mensajeExito && (
        <Alert variant="success">{mensajeExito}</Alert>
      )}

      {mensajeError && (
        <Alert variant="danger">{mensajeError}</Alert>
      )}

      {/* Selector de plantilla canónico segmentado */}
      <div className="flex items-center">
        <Tabs
          variant="segmented"
          size="md"
          items={TAB_PLANTILLAS}
          activeKey={tipoActivo}
          onChange={(key) => {
            setTipoActivo(key as TipoPlantilla);
            setMensajeExito(null);
            setMensajeError(null);
          }}
        />
      </div>

      {/* Contenedor en 2 Columnas: Editor a la izquierda, Preview a la derecha */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Editor */}
        <Card className="space-y-4 p-5">
          <SectionHeader
            level={2}
            variant="form"
            title="Contenido de la Plantilla"
            subtitle="Escribe el texto del mensaje e inserta variables dinámicas entre llaves."
          />

          {/* Selector rápido de variables */}
          <div>
            <span className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-300">
              Insertar variable disponible:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {VARIABLES_PERMITIDAS.map((variable) => (
                <button
                  key={variable}
                  type="button"
                  onClick={() => handleInsertarVariable(variable)}
                  title={DESCRIPCION_VARIABLES[variable]}
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 font-mono text-xs font-medium text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-100 active:scale-[0.97] touch-manipulation dark:border-[#24283b] dark:bg-[#1f202c] dark:text-zinc-300 dark:hover:bg-[#252b42]"
                >
                  {variable}
                </button>
              ))}
            </div>
          </div>

          {/* Textarea */}
          <div className="space-y-2">
            <textarea
              rows={12}
              value={contenidoActual}
              onChange={(e) =>
                setPlantillas((prev) => ({
                  ...prev,
                  [tipoActivo]: e.target.value,
                }))
              }
              aria-label="Contenido de plantilla"
              className="w-full rounded-xl border border-zinc-300 bg-zinc-50 p-3.5 font-mono text-xs leading-relaxed text-zinc-900 transition focus:border-[#7aa2f7] focus:bg-white focus:outline-none dark:border-[#24283b] dark:bg-[#16161e] dark:text-zinc-100 dark:focus:border-[#7aa2f7]"
            />

            {!validacionActual.valido && (
              <Alert variant="danger">
                Variables no permitidas detectadas:{" "}
                {validacionActual.variablesDesconocidas.join(", ")}
              </Alert>
            )}
          </div>

          {/* Botonera de acciones */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              icon={RotateCcw}
              onClick={handleRestablecerDefecto}
            >
              Restablecer por defecto
            </Button>

            <Button
              type="button"
              variant="primary"
              icon={Save}
              disabled={!esGerencial || isPending || !validacionActual.valido}
              isLoading={isPending}
              onClick={handleGuardar}
            >
              {isPending ? "Guardando..." : "Guardar Plantilla"}
            </Button>
          </div>
        </Card>

        {/* Preview en vivo */}
        <Card className="space-y-4 p-5">
          <SectionHeader
            level={2}
            variant="form"
            title="Vista Previa en Vivo (Simulador WhatsApp)"
            subtitle="Así visualizará el cliente el mensaje con los datos de ejemplo interpolados."
          />

          {/* Burbuja estilo WhatsApp */}
          <div className="min-h-[300px] rounded-2xl border border-zinc-200 bg-[#EFEAE2] p-4 dark:border-[#24283b] dark:bg-[#16161e]">
            <div className="max-w-[85%] rounded-2xl bg-white p-4 font-sans text-xs leading-relaxed text-zinc-900 shadow-sm whitespace-pre-wrap dark:bg-[#005c4b]/30 dark:text-zinc-100">
              {renderizarTextoWhatsApp(previewSimulado)}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
