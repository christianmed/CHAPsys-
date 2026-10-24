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
