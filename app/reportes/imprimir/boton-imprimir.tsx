"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function BotonImprimir() {
  return (
    <Button
      type="button"
      variant="primary"
      size="md"
      icon={Printer}
      onClick={() => window.print()}
      className="print:hidden"
    >
      Imprimir / Guardar en PDF
    </Button>
  );
}
