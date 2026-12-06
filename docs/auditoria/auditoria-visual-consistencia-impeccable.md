# Auditoría de Consistencia Visual y Sistema de Diseño (APSys)

> **Documento Oficial de Seguimiento de Calidad de Interfaz (UI/UX)**  
> **Fecha:** 24 de Octubre de 2026  
> **Metodología:** Impeccable Design System, Taste Skill (Anti-Slop) y Micro-interacciones Emil Kowalski  
> **Entorno:** `http://localhost:3000` (Inspección en vivo con Browser Subagent en Dark Mode Tokyo Night y Light Mode, resoluciones Desktop 1536×826 y Mobile 390×844).

---

## 1. Puntuación y Diagnóstico de Salud Visual

| Dimensión | Puntuación | Estado | Veredicto |
|---|:---:|:---:|---|
| **1. Accesibilidad (A11y)** | **3.8 / 4.0** | Excelente | Contrastes WCAG AA/AAA en ambos modos, roles ARIA y navegación por teclado. |
| **2. Jerarquía Tipográfica y Ritmo** | **3.4 / 4.0** | Bueno | Ritmo vertical unificado con `<SectionHeader>`; pendiente calibrar Ayuda. |
| **3. Consistencia de Componentes** | **3.5 / 4.0** | Bueno | Excelente en Shell y Clientes; disparidad en pestañas de Taller vs. `<Tabs>`. |
| **4. Responsive Móvil (390px)** | **3.7 / 4.0** | Excelente | Master-Detail colapsable impecable; sin desbordes horizontales ni roturas. |
| **5. Integridad de Datos y Formato** | **3.2 / 4.0** | Aceptable | Formateo numérico dispar en Bolívares (miles y decimales estilo EU vs. US). |
| **Puntaje Global** | **17.6 / 20** | **Rango Prémium (Listo para Refinamiento Quirúrgico)** |

---

## 2. Inventario de Hallazgos por Nivel de Severidad

### 🔴 Prioridad 1 (P1 — Inconsistencias Funcionales de Experiencia)

1. **[P1] Pestañas de Estado en Taller con Bajo Contraste Activo (`app/taller/taller-tablero.tsx`)**
   - **Problema:** Las pestañas de filtrado (`Activos en Taller`, `Recibido`, `En Producción`, `Listos`) son botones HTML manuales con clases ad-hoc. En modo oscuro, el botón activo (`bg-zinc-800`) es casi indistinguible de los inactivos (`bg-zinc-900`), impidiendo al operario saber a simple vista qué filtro está activo.
   - **Solución:** Reemplazar por el componente canónico `<Tabs variant="segmented">` con badge numérico integrado.

2. **[P1] Formateo Monetario Dispar en Bolívares (`/cuentas-por-cobrar` vs `/dashboard`)**
   - **Problema:** En Cuentas por Cobrar se muestra `Bs. 52.750,40` (estándar venezolano: punto para miles, coma para céntimos), mientras que en Dashboard se muestra `Bs. 35,071.90` (estándar estadounidense: coma para miles, punto para decimales).
   - **Solución:** Centralizar el formateo contable en `formatearMonedaBs(valor)` dentro de `lib/fechas.ts` o `lib/moneda.ts`.

---

### 🟡 Prioridad 2 (P2 — Jerarquía y Coherencia Estructural)

3. **[P2] Jerarquía Tipográfica en Tarjetas de Ayuda (`app/ayuda/page.tsx`)**
   - **Problema:** Los títulos de las tarjetas de perfil (`1. Mostrador y Recepción...`) adoptaron `<SectionHeader variant="default">`, forzando el texto a mayúsculas y tamaño diminuto (`text-xs font-bold uppercase tracking-wider`). En una tarjeta de lectura, debe lucir como un encabezado natural de tarjeta (`text-base sm:text-lg font-bold`).
   - **Solución:** Ajustar la variante a `variant="form"` en `app/ayuda/page.tsx`.

4. **[P2] Ausencia de Encabezado de Sección y Contador en Pedidos (`app/pedidos/page.tsx`)**
   - **Problema:** La lista de pedidos arranca inmediatamente debajo del campo de búsqueda sin ningún título divisorio ni contador, rompiendo la cadencia visual observada en Clientes (`CONTACTOS (11)`), Cuentas por Cobrar y Dashboard.
   - **Solución:** Incorporar `<SectionHeader title="Órdenes de Trabajo Activas" badge={<Badge>N órdenes</Badge>} />`.

5. **[P2] Fragmentación en Tarjetas de Período y Exportación en Dashboard (`app/dashboard/page.tsx`)**
   - **Problema:** Se renderizan dos tarjetas contiguas: una para los botones de período (`Hoy`, `Esta semana`, etc.) y otra estrecha de solo 50px de alto para los botones de CSV y PDF.
   - **Solución:** Fusionar ambas en una sola barra de herramientas coherente.

---

### 🟢 Prioridad 3 (P3 — Pulido Fino y Micro-Detalles)

6. **[P3] Disparidad en Botón de Acción Principal en Pedidos (`app/pedidos/page.tsx`)**
   - **Problema:** En el Home el botón de creación es `variant="primary"`, mientras que en `/pedidos` el botón `+ Nueva Orden` es `variant="outline"`.
   - **Solución:** Estandarizar a `variant="primary"` para que la acción principal de la pantalla sea clara.

7. **[P3] Disparidad de Decimales en Tasas Oficiales (`app/tasas/page.tsx` vs Sidebar)**
   - **Problema:** En `/tasas` se muestran 4 decimales (`Bs. 886,2271`), mientras que en el Sidebar y formularios se redondea a 2 (`Bs. 886.23`).
   - **Solución:** Etiquetar formalmente en `/tasas` como `Tasa Oficial BCV (4 decimales)` y documentar la regla comercial de 2 decimales para totales.

8. **[P3] Espacio de Seguridad Inferior en Móvil con Barra de Navegación Flotante**
   - **Problema:** En pantallas móviles, la barra fija inferior (`BottomNav`) puede tapar el último elemento si el contenedor no aplica `pb-24`.
   - **Solución:** Fijas `pb-24 sm:pb-8` en el contenedor de las páginas operativas.

---

## 3. Estado de Pantallas del Sistema

| Pantalla | Calificación | Estado |
|---|:---:|:---:|
| **Página de Inicio (Cockpit Operativo)** | **10 / 10** | ⭐ **Impecable** |
| **Nuevo Pedido (`/pedidos/nuevo`)** | **9.5 / 10** | ⭐ **Impecable** |
| **Directorio de Clientes (`/clientes`)** | **9.7 / 10** | ⭐ **Impecable** |
| **Cuentas por Cobrar (`/cuentas-por-cobrar`)** | **9.2 / 10** | 🛡️ **Sólido** |
| **Tasas de Cambio (`/tasas`)** | **9.0 / 10** | 🛡️ **Sólido** |
| **Listado de Pedidos (`/pedidos`)** | **8.5 / 10** | 🛡️ **Sólido** (Candidato a Vista Dividida) |
| **Tablero de Taller (`/taller`)** | **8.2 / 10** | 🛡️ **Sólido** (Requiere pestañas segmented) |
| **Dashboard Gerencial (`/dashboard`)** | **8.0 / 10** | 🟡 **Mejorable** (Unificar tarjetas de filtro) |
| **Guía Rápida de Ayuda (`/ayuda`)** | **8.0 / 10** | 🟡 **Mejorable** (Ajustar tipografía de títulos) |

---

## 4. Segundo Barrido Integral (`/impeccable` Polish + `/taste-design` + `/browser` — 02/12/2026)

Inspección conjunta sobre **todas las rutas (`20` `page.tsx` en código y `15` rutas activas en navegador)** en Desktop (`1440×900`) y Mobile (`390×844`), modos Claro y Oscuro (Tokyo Night).

### ✅ Correcciones Aplicadas en Este Ciclo
1. **Unificación de Radio en Primeras Tarjetas y Ancho de `<PageHeader />`:**
   - `components/shell/page-header.tsx`: unificado de `rounded-2xl sm:rounded-3xl` a **`rounded-2xl`** (16px exactos, idéntico al `<Card>` de bienvenida en `/`) y padding estandarizado `p-5 sm:p-8`.
   - `app/taller/camara-escaner-modal.tsx`: eliminado último `rounded-3xl` residual → `rounded-2xl`.
   - `app/servicios/nuevo/page.tsx`, `app/servicios/[id]/page.tsx` y `app/ayuda/page.tsx`: retirados wrappers estrechos (`max-w-xl` / `max-w-4xl`) alrededor de `<PageHeader />` para alinear el ancho de la primera tarjeta con `/`, `/clientes/nuevo` y `/pedidos`.

---

### 🔴 Prioridad 0 / Alta (Defectos Visuales, Contraste y Móvil `390×844`)

1. **Botón Primario (`variant="primary"`) sin contraste en Modo Oscuro (`components/ui/button.tsx`)**
   - `primary` usa `dark:bg-[#1f202c]` sobre tarjetas `#1a1b26`, perdiendo jerarquía frente a `outline` y `secondary` (observado en vivo en `/servicios/nuevo`, `/servicios`, `/clientes/nuevo`).
   - **Acción:** Invertir en oscuro siguiendo el patrón de `AP` en `app-shell.tsx` (`dark:bg-[#f8fafc] dark:text-[#16161e] dark:hover:bg-zinc-200`) o un contraste nítido verificable WCAG AA.
2. **Colisión en Topbar Móvil cuando existen 2 tasas BCV (`components/shell/app-shell.tsx`)**
   - En `390×844`, mostrar USD + EUR (`Bs. 932.09` + `€ Bs. 1012.29`) junto al logo y los 3 botones (`Search`, `Theme`, `Menu`) empuja y recorta el botón hamburguesa derecho.
   - **Acción:** Ocultar la píldora EUR secundaria en `< sm` (`hidden sm:inline-flex`, dejando USD en topbar y ambas tasas en el menú/sidebar) o compactar a formato abreviado con `min-w-0`.
3. **Desbordamiento de `<Tabs>` y Tablas HTML anchas en Móvil (`390×844`)**
   - Pestañas segmentadas se cortan fuera del viewport en `/pedidos`, `/recordatorios`, `/cuentas-por-cobrar`, `/dashboard`, `/dashboard/rotacion` y `/plantillas`.
   - Tablas de `/cuentas-por-cobrar` (`866px`) y `/dashboard/rotacion` (`691px`) obligan a scroll horizontal en móvil en lugar de colapsar a tarjetas táctiles (`hidden md:block` / `md:hidden`).
   - En desarrollo, el badge flotante de Next.js (`N`) ocluye el botón `Menú` de la barra inferior móvil (`bottom-16` sugerido o ajuste en CSS de dev).
4. **Enlaces Rotos a Ruta Inexistente `/pedidos/[id]`**
   - `app/clientes/[id]/historial-cliente-view.tsx` y `app/cuentas-por-cobrar/cuentas-view.tsx` enlazan a `/pedidos/${id}`, ruta sin `page.tsx` (404). Redirigir a `/pedidos?q=${numeroOrden}` o `/comanda/${id}`.

---

### 🟠 Prioridad Media (Pantallas "Sin Rediseñar" y Coherencia `/taste-design`)

5. **Tablero de Taller (`/taller`) y Modales Artesanales**
   - `app/taller/taller-tablero.tsx` sigue sin usar `<Tabs>`, `<Card>`, `<Badge>`, `<Button>` ni `<SectionHeader>`; conserva clases Zinc legacy (`dark:bg-zinc-800/60`), `border-l-4` coloreado y texto meta de desarrollo en la barra superior.
   - `CamaraEscanerModal`, `EstadoControl`, `AuditoriaModal` y `AnularPedidoModal` usan modales artesanales (`dark:bg-zinc-900`, `bg-black`) fuera de `<Modal />`.
6. **Catálogo de Servicios (`/servicios` y `/servicios/nuevo`)**
   - `/servicios` renderiza tarjetas sueltas de ancho completo con 2 líneas por ítem; requiere tabla estructurada dentro de `<Card>` (Posición `font-mono`, Servicio, `<Badge>`, Editar) o vista dividida.
   - `/servicios/nuevo`: título en *sentence case* (`"Nuevo servicio"`) y botón de creación etiquetado `"Guardar cambios"` en lugar de `"Registrar servicio"`.
7. **Ficha de Pedidos (`pedido-detalle-vivo.tsx`) y Clientes (`clientes-directorio-view.tsx`)**
   - `pedido-detalle-vivo.tsx`: anida 3 mini-KPIs manuales dentro de `<Card>` (*card-in-a-card*) en lugar de reutilizar `<KpiCard size="sm">`, y usa `bg-violet-100 / #bb9af7` en el tab *Entregados* (fuera de paleta `DESIGN.md`).
   - `clientes-directorio-view.tsx`: avatar usa `bg-blue-600` (prohibido en claro por `DESIGN.md §1.2`), pestaña *Editar* no usa `<Input>` ni `<Alert>`, y lista de órdenes muestra slugs crudos (`en_produccion`).
8. **Ayuda (`/ayuda`), Plantillas (`/plantillas`), Tasas (`/tasas`) y Login (`/login`)**
   - `/ayuda`: anida subcajas dentro de `<Card>`, grilla de 3 columnas iguales, versión desactualizada (`v0.9.1`), estados obsoletos (*Por Imprimir / En Impresión*) y ruta antigua (*Pedidos → Nuevo*).
   - `/plantillas`: expone IDs internos `(T-015)`, `(T-016)` en pestañas y muestra asteriscos literales `*...*` en la burbuja WhatsApp.
   - `/tasas`: `bcv-sync-panel.tsx` anida cajas con relleno completo verde/azul dentro de `<Card>` y mezcla coma decimal (`932,0864`) vs punto decimal (`934.2954`).
   - `/login`: `app/login/page.tsx` no usa `<Card>`, carece de isotipo `AP` y `ThemeToggleButton`, y usa `min-h-screen` en vez de `min-h-[100dvh]`.
9. **Dashboard (`/dashboard`), Rotación (`/dashboard/rotacion`), Cuentas (`/cuentas-por-cobrar`) e Imprimir (`/reportes/imprimir`)**
   - Truncamiento de títulos/cifras en KPIs (`Bs. 61.612,...`, `MAYOR DEMANDA (PI...`, `ACTIVAS EN T...` en móvil) y slug `este_mes` visible en `/dashboard`.
   - Errata `"En 6 ordenes activas"` (sin tilde) en `/cuentas-por-cobrar` y duplicación de botones de Aging bajo la barra segmentada.
   - Color de Bolívares inconsistente: azul en `/` vs ámbar en `/dashboard`.
   - `app/reportes/imprimir` no usa `<Button>` ni `dark:bg-[#16161e]` como `/comanda/[id]`.

---

### 🟡 Prioridad Baja (Tokens Base, Tipografía y Pulido Fino)

10. **Fuente Base, `tabular-nums` y Tokens Legacy (`app/globals.css`, `DESIGN.md`, `AppShell`)**
    - `app/globals.css:154` declara `font-family: Arial, Helvetica, sans-serif;` en `body` (detectado también por `impeccable detect`); cambiar a `var(--font-geist-sans)`. Actualizar YAML de `DESIGN.md` (menciona `Inter`).
    - Aplicar `font-mono tabular-nums` de forma uniforme en todas las cifras financieras (`KpiCard`, tablas de pagos, rotación, cuentas por cobrar, tasas, comanda).
    - `AppShell`: cambiar `min-h-screen` por `min-h-[100dvh]`, estilizar/ocultar scrollbar nativo en `<nav>` lateral, y en `/` (*Navegación Rápida*) aumentar `gap-3` para que `Recordatorios` no roce `→`.
    - Crear `<EmptyState />`, `<AccesoGerencialCard />` y evitar `loading.tsx` globales de ruta para preservar estabilidad del Sidebar (Fase 17).

---

## 5. Cierre de Bloque 1 y Bloque 2 — Verificación Final (`feat/unificacion-visual-bloque-1`)

- **Bloque 1 completado y verificado:** Radio unificado `rounded-2xl` en `PageHeader`, `scrollbar-gutter: stable`, `var(--font-geist-sans)` global, contraste invertido en `<Button variant="primary">`, mobile header con botón hamburguesa visible en `390×844`, `flex-wrap` en `<Tabs>`, tarjetas `md:hidden` en `/cuentas-por-cobrar` y `/dashboard/rotacion`, enlaces reparados `/pedidos?q=...` y correcciones de copy/color.
- **Bloque 2 completado y verificado:**
  - Formateador contable unificado `lib/moneda.ts` (`Bs. 00.000,00` / `$0,000.00`, 2 decimales *half-up*) aplicado en todo el sistema (`app/tasas` con paridad BCV de 4 decimales etiquetada explícitamente).
  - Primitivas `<EmptyState />` y `<AccesoGerencialCard />` integradas eliminando cajas vacías y bloques de permisos duplicados.
  - Migración de `/taller` y 4 modales (`AuditoriaModal`, `AnularPedidoModal`, `EstadoControl`, `CamaraEscanerModal`) a `<Modal />` y `<Card>`.
  - Rediseño de `/servicios` (tabla en `<Card>` + vista móvil), `/servicios/nuevo` (`"Nuevo Servicio"` / `"Registrar servicio"`), `/clientes` y `/clientes/[id]` (sin `bg-blue-600`, estados legibles, `<Input>`/`<Alert>`), `/pedidos` (sin violeta ni cajas anidadas, `<KpiCard size="sm">`), `/dashboard` (barra unificada + lista móvil), `/ayuda` (`v1.0.0`), `/plantillas` (sin IDs internos ni `*` crudos), `/tasas`, `/reportes/imprimir` (`dark:bg-[#16161e]`) y `/login` (`<Card>`, isotipo `AP`, `ThemeToggleButton`).
  - Compuerta de calidad en verde: `npm run typecheck` (`0` errores), `npm run lint` (`0` errores), `impeccable detect --json` (`[]`), `npm test` (`71` suites / `404` tests) y auditoría en vivo con Browser Subagent en Desktop (`1440×900`) y Móvil (`390×844`) sin errores de consola ni desbordamiento horizontal.


