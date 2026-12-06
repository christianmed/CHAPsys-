# Manual Técnico de Arquitectura e Ingeniería del Sistema (APSys)

> **Documento Técnico Oficial — APSys**  
> **Versión del Documento:** 1.0.0  
> **Última Actualización:** 16 de Octubre de 2026  
> **Estado:** Vigente / Rama `feat/v1.0-blindaje-tecnico`  
> **Audiencia:** Desarrolladores, Arquitectos de Software, Administradores de Base de Datos y Operaciones (DevOps).

---

## 1. Propósito y Rutina Obligatoria de Mantenimiento

Este documento consolida la arquitectura completa, modelo de datos relacional, índices de rendimiento, mecanismos de seguridad, capas de validación, motores de sincronización y decisiones técnicas de **APSys**.

### Rutina Mandatoria de Actualización (Directriz de Ingeniería AGENTS.md)

De acuerdo con la **Regla 6** y la **Definition of Done** estipuladas en `AGENTS.md`:

1. Cada vez que se cree, modifique o elimine una tabla, columna, restricción o índice en PostgreSQL (`supabase/migrations/`), este manual debe actualizarse en la misma rama/commit.
2. Cada vez que se incorpore o ajuste un módulo de validación (`lib/validaciones/`), Server Action, endpoint de API o motor de sincronización de tasas, debe registrarse aquí su contrato y funcionamiento.
3. Todo cambio con impacto en la arquitectura de red, políticas de caché, seguridad RLS o sistema de diseño debe quedar reflejado de inmediato.

---

## 2. Visión General del Stack Tecnológico

APSys está construido sobre una arquitectura moderna orientada a la velocidad de respuesta, resiliencia y desacoplamiento de servicios:

```
[ Navegador Web / Mobile ]
         │
         ▼  (HTTPS / Next.js Proxy)
[ Next.js 16 App Router ] ── (Validación JWT Local < 1ms) ──► Proxy Headers (x-user-id, x-user-role)
         │
         ├── [ Contextos de Cliente (Client-First) ]
         │      ├── AuthContext (Sesión y rol reactivo sin parpadeo)
         │      └── TasasContext (Cálculo multimoneda USD/Bs instantáneo)
         │
         ├── [ Server Actions & API Routes ]
         │      ├── lib/validaciones/ (Sanitización y tipado estricto)
         │      ├── app/api/cron/sincronizar-tasas (Sincronización desatendida)
         │      └── lib/tasas/bcv-service.ts (Consumo DolarVZLA + Fallback)
         │
         ▼  (Conexión SSL Pooler / REST API)
[ Supabase Backend (PostgreSQL 15+) ]
         ├── RLS (Row Level Security por Rol)
         ├── Tablas Principales & Restricciones CHECK
         ├── Índices B-Tree de Alto Rendimiento (0006)
         └── Tabla Inmutable de Auditoría
```

### Componentes Principales:

- **Framework Frontend & SSR:** Next.js 16 (v16.4.0) con React 19 (v19.3.0), compilado de forma nativa con Turbopack.
- **Base de Datos & Auth:** Supabase (PostgreSQL 15 administrado, Supabase Auth con JWTs RFC 7519, Supabase SSR `@supabase/ssr`).
- **Sistema de Diseño:** Tailwind CSS v4, Paleta oficial Zinc, Iconografía Lucide React.
- **Testing & QA:** Vitest + React Testing Library (más de 225 pruebas unitarias automatizadas).

---

## 3. Arquitectura de Navegación y Rendimiento (Client-First)

Para garantizar transiciones de pantalla instantáneas (< 80ms) y eliminar bloqueos o parpadeos en el Sidebar:

### 3.1 Validación Local de JWT en Proxy (`lib/supabase/jwt-session.ts`)

- **Problema previo:** En cada cambio de ruta, el middleware/proxy de Next.js invocaba `supabase.auth.getUser()`, generando una llamada remota de red que añadía entre 1.5s y 2.5s de latencia.
- **Solución implementada:** `jwt-session.ts` decodifica e inspecciona criptográficamente el token JWT almacenado en las cookies del navegador. Si el token no ha expirado (`exp > Date.now() / 1000`), valida la sesión en **< 1ms** en memoria local.
- **Propagación por Cabeceras:** El proxy inyecta cabeceras seguras (`x-user-id`, `x-user-email`, `x-user-role`), permitiendo a las Server Actions y Server Components conocer la identidad del usuario sin consultar nuevamente a Supabase Auth.

### 3.2 Estado Reactivo en el Cliente (`context/`)

- `AuthContext`: Provee el estado del usuario (`usuario`, `rol`, `cargando`) al árbol de componentes.
- `TasasContext`: Almacena en memoria las tasas del día (USD y EUR) y las del siguiente día hábil, hidratadas desde caché local (`localStorage`) y revalidadas en segundo plano contra `/api/tasas/en-vivo`.
- `AuthenticatedShell`: Renderiza el cascarón de navegación una sola vez en el cliente, evitando que el Sidebar se desmonte al cambiar entre pestañas.

---

## 4. Capa de Validación y Sanitización Centralizada (`lib/validaciones/`)

Toda entrada proveniente de formularios, APIs o Server Actions se somete a validación estricta y desinfección antes de tocar la capa de base de datos.

### Estructura de Módulos:

```
lib/validaciones/
├── comun.ts       # Funciones base (UUID, sanitización de strings, teléfonos)
├── cliente.ts     # Validadores de creación y edición de clientes
├── pedido.ts      # Validadores de órdenes, ítems, cambios de estado y anulación
├── pago.ts        # Validadores de transacciones financieras y referencias
└── index.ts       # Re-exportador centralizado
```

### 4.1 Utilidades Base (`comun.ts`)

- **`esUUIDValido(valor)`**: Verifica si un identificador cumple estrictamente con el estándar RFC 4122 (UUID v4 hexadecimal: `^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$`). Previene ataques de inyección en parámetros de consulta.
- **`sanitizarTexto(valor, maxLongitud)`**:
  - Elimina caracteres de control ASCII (`\x00-\x1F` y `\x7F-\x9F`), exceptuando saltos de línea (`\n`, `\r`) y tabuladores en campos de notas.
  - Recorta espacios en blanco en los extremos (`trim`).
  - Trunca preventivamente al límite máximo de caracteres para evitar ataques de denegación de servicio por memoria.
- **`normalizarTelefono(telefono)`**: Limpia caracteres no telefónicos, dejando únicamente dígitos, espacios y el prefijo `+`.

### 4.2 Validadores de Clientes (`cliente.ts`)

- **Nombre:** Obligatorio, longitud entre 1 y 150 caracteres. Rechaza cadenas compuestas únicamente por espacios.
- **Teléfono:** Opcional, pero si se provee debe tener entre 7 y 30 caracteres tras ser normalizado.
- **Notas:** Sanitizadas, longitud máxima de 1000 caracteres.

### 4.3 Validadores de Pedidos (`pedido.ts`)

- **Cliente:** `cliente_id` debe ser un UUID válido.
- **Ítems:** Array obligatorio con al menos 1 ítem.
  - `servicio_id`: UUID válido.
  - `cantidad`: Entero mayor o igual a 1.
  - `precio_usd`: Numérico mayor o igual a 0.
  - `descripcion`, `dimensiones`, `acabados`: Sanitizados, longitud máxima de 300 caracteres cada uno.
- **Estados Permitidos:** `'recibido'`, `'en_produccion'`, `'listo'`, `'entregado'`, `'cancelado'`.
- **Anulación:** Requiere obligatoriamente un `motivo` sanitizado con longitud mínima de 5 caracteres.

### 4.4 Validadores de Pagos (`pago.ts`)

- **`pedido_id`**: UUID válido.
- **`monto`**: Numérico estrictamente mayor a 0 (`monto > 0`). Rechaza montos negativos o en cero.
- **`moneda`**: Debe ser exclusivamente `'USD'` o `'Bs'`.
- **`referencia`**: Sanitizada, alfanumérica, longitud máxima de 100 caracteres.
- **`tasa_id`**: Opcional, pero si se suministra debe ser un UUID válido.

---

## 5. Modelo Relacional de Base de Datos e Índices de Rendimiento

El backend de APSys opera sobre PostgreSQL 15 en Supabase. El esquema está diseñado para garantizar integridad referencial estricta y registros históricos inmutables.

### 5.1 Diagrama Entidad-Relación Conceptual

```
    ┌───────────────┐
    │   clientes    │
    └───────┬───────┘
            │ 1
            │
            │ N
    ┌───────▼───────┐          N ┌───────────────┐
    │    pedidos    ├───────────►│ tasas_cambio  │
    └───────┬───────┘            └───────────────┘
            │ 1
       ┌────┴────────────┐
       │ N               │ N
┌──────▼───────┐  ┌──────▼───────┐
│ pedido_items │  │    pagos     │
└──────┬───────┘  └──────────────┘
       │ N
       │
       │ 1
┌──────▼───────┐
│  servicios   │
└──────────────┘
```

### 5.2 Estructura de Tablas Núcleo

| Tabla          | Columnas Clave                                                                                                                               | Propósito / Reglas de Negocio                                                                                      |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `perfiles`     | `id`, `usuario_id`, `rol`                                                                                                                    | Relaciona `auth.users` con roles `'operativo'` o `'gerencial'`.                                                    |
| `clientes`     | `id`, `nombre`, `telefono`, `notas`, `creado_en`                                                                                             | Catálogo de clientes. Teléfono no tiene restricción `UNIQUE` porque puede compartirse.                             |
| `servicios`    | `id`, `nombre`, `activo`, `orden`                                                                                                            | Catálogo de servicios de impresión. Usa borrado lógico (`activo = false`) para no corromper órdenes históricas.    |
| `tasas_cambio` | `id`, `valor_bs_por_usd`, `vigente_desde`, `creado_en`                                                                                       | Histórico inmutable de tasas. Las filas nunca se actualizan; cada cambio inserta una nueva vigencia.               |
| `pedidos`      | `id`, `numero_orden`, `cliente_id`, `estado`, `total_usd`, `tasa_id`, `anulado`, `motivo_anulacion`, `creado_en`, `listo_en`, `entregado_en` | Cabecera del contrato. `numero_orden` es un entero secuencial único. No se borra físicamente; se anula con motivo. |
| `pedido_items` | `id`, `pedido_id`, `servicio_id`, `descripcion`, `dimensiones`, `acabados`, `cantidad`, `precio_usd`                                         | Renglones del trabajo. `precio_usd` se almacena en moneda base.                                                    |
| `pagos`        | `id`, `pedido_id`, `monto`, `moneda`, `referencia`, `tasa_id`, `creado_en`                                                                   | Abonos y liquidaciones. `moneda in ('USD', 'Bs')`. Congela la `tasa_id` usada en el momento del pago.              |
| `auditoria`    | `id`, `entidad`, `entidad_id`, `accion`, `motivo`, `usuario_id`, `fecha`                                                                     | Bitácora inmutable de eventos sensibles (anulaciones, ajustes).                                                    |

---

### 5.3 Índices de Rendimiento y Optimización (`0006_indices_rendimiento.sql`)

Para garantizar que pantallas críticas como `/dashboard`, `/taller`, `/cuentas-por-cobrar` y `/pedidos` respondan en **< 15ms**, se diseñaron índices especializados B-Tree:

```sql
-- 1. Pedidos: Acelera ordenamiento cronológico en /pedidos y dashboard
CREATE INDEX IF NOT EXISTS pedidos_creado_en_desc_idx
  ON public.pedidos (creado_en DESC);

-- 2. Pedidos Activos: Filtro combinado para consultar órdenes no anuladas rápidamente
CREATE INDEX IF NOT EXISTS pedidos_anulado_creado_en_idx
  ON public.pedidos (anulado, creado_en DESC);

-- 3. Pagos: Agregación cronológica de ingresos en el Dashboard financiero (RF-11)
CREATE INDEX IF NOT EXISTS pagos_creado_en_desc_idx
  ON public.pagos (creado_en DESC);

-- 4. Ítems: Agregaciones de demanda y rotación de servicios (RF-13)
CREATE INDEX IF NOT EXISTS pedido_items_servicio_id_idx
  ON public.pedido_items (servicio_id);

-- 5. Clientes: Búsqueda rápida por nombre insensible a mayúsculas/minúsculas
CREATE INDEX IF NOT EXISTS clientes_nombre_lower_idx
  ON public.clientes (lower(nombre));
```

#### Resumen de Índices Existentes por Tabla:

- **`pedidos`**: `pedidos_cliente_id_idx`, `pedidos_estado_idx` (parcial `where not anulado`), `pedidos_listo_en_idx`, `pedidos_creado_en_desc_idx`, `pedidos_anulado_creado_en_idx`.
- **`pagos`**: `pagos_pedido_id_idx`, `pagos_creado_en_desc_idx`.
- **`pedido_items`**: `pedido_items_pedido_id_idx`, `pedido_items_servicio_id_idx`.
- **`clientes`**: `clientes_telefono_idx`, `clientes_nombre_lower_idx`.
- **`tasas_cambio`**: `tasas_cambio_vigente_desde_idx`.
- **`auditoria`**: `auditoria_entidad_idx` (`entidad, entidad_id`), `auditoria_fecha_idx` (`fecha DESC`).

---

### 5.4 Anatomía de un Fallo SQL y Garantías ACID en PostgreSQL

Durante el proceso de optimización técnica, se ejecutó una sentencia en el SQL Editor que produjo el siguiente error:
`ERROR: 42703: column "creado_en" does not exist` al intentar crear un índice sobre la tabla `auditoria`.

#### ¿Por qué ocurrió?

1. La tabla `auditoria` fue definida en `0001_schema.sql` utilizando la columna `fecha` (`fecha timestamptz not null default now()`) y no `creado_en`.
2. Adicionalmente, el índice `auditoria_fecha_idx` ya existía previamente en la base de datos desde la migración inicial.

#### ¿Por qué la base de datos NO sufrió ningún daño?

- **Propiedad de Atomicidad (ACID):** En PostgreSQL, cada bloque de ejecución o script SQL corre dentro de una transacción implícita o explícita.
- Cuando PostgreSQL encuentra un error de sintaxis o de columna inexistente (`42703`), aborta inmediatamente la transacción completa (`ROLLBACK`).
- Ninguna de las instrucciones erróneas se escribe en disco. El estado de las tablas, relaciones y datos preexistentes permanece exactamente igual al instante previo a la ejecución.
- La migración fue depurada y consolidada en `supabase/migrations/0006_indices_rendimiento.sql` conteniendo únicamente las sentencias limpias y verificadas.

---

### 5.5 Paginación de Alto Rendimiento por Cursor (Keyset Pagination)

Para evitar la sobrecarga de consultas sin límite en `/pedidos` y la restricción arbitraria de `limit(50)` en `/clientes`, se implementó el estándar de **Paginación por Cursor (Keyset Pagination)** con la técnica de sondeo `LIMIT + 1`.

#### Justificación Técnica (Keyset vs. Offset):

- **Evita O(N) Degradation:** En `OFFSET 5000 LIMIT 25`, PostgreSQL lee y descarta 5.000 filas. Con Keyset (`WHERE numero_orden < 1025 ORDER BY numero_orden DESC LIMIT 25`), la consulta utiliza directamente el índice B-Tree ejecutándose en tiempo constante **O(1) (< 2ms)**.
- **Inmunidad ante Inserciones Concurrentes:** Si entran 5 órdenes nuevas mientras el usuario consulta, la paginación tradicional duplica registros entre páginas. La paginación por cursor garantiza que la vista de registros anteriores permanezca inmutable y libre de duplicados o saltos.
- **Cero Sobrecarga de `COUNT(*)`:** La detección de páginas siguientes se realiza consultando `LIMIT 26` (25 registros para mostrar + 1 registro de control). Si se reciben 26 filas, se extrae el cursor del elemento 25 y se descarta el registro extra.

#### Módulos y Componentes:

- **`lib/paginacion/cursor.ts`:**
  - `procesarPaginacionCursor(items, limite, campoCursor)`: Función pura que determina `hayMas`, recorta a `limite` elementos y calcula `siguienteCursor`.
  - `construirUrlPaginacion(ruta, params)`: Serializa parámetros de URL preservando búsquedas (`q`) y descartando valores nulos.
- **`components/ui/cursor-pagination.tsx` (`CursorPagination`):**
  - Componente accesible mobile-first que renderiza:
    - Botón `[ Siguiente → ]`: Cuando `siguienteCursor` está presente.
    - Botón `[ ← Inicio ]`: Cuando el usuario ha avanzado de página (`cursorActivo` presente), permitiendo volver a las órdenes/clientes más recientes con un solo toque.
- **Implementación en Rutas:**
  - `/pedidos`: Cursor sobre la columna indexada `numero_orden` (numérico decreciente).
  - `/clientes`: Cursor sobre la columna indexada `creado_en` (timestamp ISO decreciente).

---

### 5.6 Sistema de Contenedores de Sección y Ritmo Visual Estandarizado (`components/ui/section.tsx`)

Para erradicar la deriva de espaciados verticales (*margin drift*) y garantizar consistencia visual en pantallas de escritorio y teléfonos móviles bajo las directrices de `design-taste-frontend` e `Impeccable`:

#### Justificación y Principios Arquitectónicos:
- **Separación Título → Contenido Estricta:** Bloqueada de forma inmutable a `mb-2.5 sm:mb-3` (10px a 12px), evitando que los encabezados queden despegados o arbitrariamente pegados a sus elementos hijos.
- **Enfoque Compuesto (Compound Pattern):**
  - **`<SectionHeader />`:** Primitiva atómica pura para encabezados contextuales, subcolumnas de grids (ej. Cockpit 8/4 cols), tarjetas complejas y modales sin inyectar contenedores `<div>` no deseados.
  - **`<Section />`:** Contenedor semántico de primer nivel (`<section aria-labelledby="...">`) que asocia automáticamente el id del encabezado con accesibilidad ARIA e integra `<SectionHeader />` con sus hijos.
- **Adaptabilidad Móvil (Anti-Overflow):** Flexbox adaptativo con `flex-wrap` y `gap-2.5` que previene el truncamiento o desborde horizontal de botones o badges cuando se visualiza en pantallas angostas (< 400px).
- **Variantes Semánticas:**
  - `default`: Tipografía en mayúsculas tenues (`text-xs font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500`) para secciones principales.
  - `subtle`: Tipografía neutra de peso intermedio (`text-xs font-bold text-zinc-800 dark:text-zinc-200`) para subencabezados de columnas operativas internas.

---

## 6. Motor de Tasas de Cambio, Doble Vigencia y Automatización (Cron)

APSys cuenta con un motor autónomo de tasas de cambio diseñado específicamente para la dinámica comercial y cambiaria de Venezuela (BCV).

```
[ DolarVZLA API ] ──(Falla de red)──► [ Fallback DolarAPI ]
         │
         ▼
[ lib/tasas/bcv-service.ts ]
         │
         ├── Evaluación de Fecha Oficial BCV vs. Fecha Hoy (Caracas UTC-4)
         │      ├── Fecha BCV <= Hoy   ──► Tasa Vigente para Hoy
         │      └── Fecha BCV > Hoy    ──► Tasa Programada para Mañana (00:00:00-04:00)
         │
         ├── Persistencia en DB (tasas_cambio con SUPABASE_SERVICE_ROLE_KEY)
         └── Revalidación de Caché Next.js (revalidatePath)
```

### 6.1 Lógica de Doble Vigencia (Hoy vs. Mañana)

- A partir de las 3:00 PM o 5:00 PM (hora de Caracas), el BCV publica frecuentemente la tasa que regirá el **siguiente día hábil**.
- Si el sistema actualizara ciegamente la tasa activa, los pedidos del final de la tarde del día actual se cotizarían con el precio del día siguiente, generando discrepancias contables.
- **Solución implementada:**
  - Si la fecha devuelta por la API es mayor a la fecha de hoy en Caracas, el sistema programa la vigencia con fecha del día siguiente a las `00:00:00-04:00`.
  - En `/pedidos/nuevo`, el usuario comercial puede visualizar la tasa de hoy y, opcionalmente, elegir la tasa de mañana si está elaborando un presupuesto diferido.
  - El Sidebar (`SidebarTasasCard`) resalta con un badge ámbar la existencia de una tasa futura lista para entrar en vigor a medianoche.

### 6.2 Automatización Desatendida con Vercel Cron

- **Ruta de Ejecución:** `app/api/cron/sincronizar-tasas/route.ts`.
- **Autenticación del Cron:** Requiere la cabecera `Authorization: Bearer <CRON_SECRET>`.
- **Ejecución con Privilegios Elevados:** Utiliza `SUPABASE_SERVICE_ROLE_KEY` para insertar la nueva tasa en la base de datos saltándose temporalmente las restricciones de RLS que requieren sesión interactiva de usuario.
- **Configuración en `vercel.json`:**
  - `30 22 * * 1-5` (22:30 UTC / 6:30 PM Caracas, Lunes a Viernes): Sincronización vespertina optimizada para capturar la tasa del día siguiente, 100% compatible con el límite de 1 cron diario del plan **Vercel Hobby**.
  - En entornos con Vercel Pro, puede habilitarse adicionalmente el turno de medianoche (`5 4 * * *` / 12:05 AM Caracas).

### 6.2.1 Auto-Sincronización Transparente Post-Medianoche (`/api/tasas/auto-sync`)

Para blindar al negocio en caso de que el operador olvide sincronizar manualmente la tasa antes de las 11:59 PM y ante la ausencia de cron jobs en servidores de desarrollo local o planes limitados:

1. **Ventana Manual (4:00 PM – 11:59 PM):** Durante la tarde, el BCV emite la tasa del día hábil siguiente (`esFutura = true`). El sistema la expone en el acordeón ámbar del Sidebar y en los formularios, pero respeta la ventana manual para que el operador decida cuándo aplicarla.
2. **Corte Estricto a las 12:00 a. m. (Caracas UTC-4):** Al cambiar el día calendario, la nueva tasa se convierte en la oficial y obligatoria por ley para la jornada en curso.
3. **Auto-Adopción en Memoria y Persistencia Silenciosa:** Cuando cualquier cliente abre o navega por la aplicación pasadas las 12:00 a. m.:
   - `context/tasas-context.tsx` detecta si la tasa en base de datos es de una fecha anterior o es inferior a la tasa oficial emitida por el BCV para el día de hoy.
   - Si detecta rezago, adopta de inmediato el valor en memoria y despacha una llamada transparente a `POST /api/tasas/auto-sync`.
   - El endpoint valida con `SUPABASE_SERVICE_ROLE_KEY`, verifica idempotencia para evitar escrituras duplicadas, persiste el nuevo registro en `tasas_cambio`, añade la traza en `auditoria` y revalida las rutas con `revalidatePath`.

### 6.3 Micro-Webhook de Alertas por Telegram (`lib/notificaciones/telegram.ts`)

Para que el personal de gerencia y tecnología tenga visibilidad inmediata ante incidencias sin intervención humana, se integró un micro-cliente HTTP nativo de Telegram:

- **Cero Dependencias de Terceros:** Construido con `fetch` nativo sobre `https://api.telegram.org/bot<TOKEN>/sendMessage`.
- **Comportamiento Fail-Safe:** Si las variables `TELEGRAM_BOT_TOKEN` o `TELEGRAM_CHAT_ID` no están presentes (o si Telegram sufre una caída de red), la función captura el error limpiamente y no bloquea ni rompe la ejecución del cron.
- **Disparadores de Alerta en `app/api/cron/sincronizar-tasas/route.ts`:**
  1. Caída o timeout simultáneo de DolarVZLA y el fallback de DolarApi.
  2. Respuesta malformada o vacía del servicio BCV.
  3. Errores de lectura o escritura en las tablas de Supabase (`tasas_cambio`).
- **Formato del Mensaje:** Alerta en HTML con fecha/hora de Caracas, detalle técnico del error y acción recomendada.

---

## 7. Políticas de Seguridad (RBAC y Row-Level Security)

La seguridad en APSys opera bajo el modelo **Defensa en Profundidad**:

```
[ Capa 1: Proxy / Middleware ] ──► Verificación de JWT activo
         │
         ▼
[ Capa 2: Server Actions ]    ──► Control de Rol (gerencial vs operativo)
         │
         ▼
[ Capa 3: Supabase RLS ]      ──► Reglas PostgreSQL a nivel de fila
```

### 7.1 Matriz de Roles y Permisos

- **Rol `operativo`:**
  - Creación y edición de clientes.
  - Creación de pedidos y comanda de ítems.
  - Transición de estados en el tablero de taller (`recibido` → `en_produccion` → `listo` → `entregado`).
  - Registro de pagos y abonos.
  - Sincronización asistida de tasa BCV a 1 toque (habilitado en Migración 0005).
  - _Prohibido:_ Anular órdenes de trabajo, ver reportes de ingresos en el Dashboard o alterar tablas maestras.
- **Rol `gerencial`:**
  - Acceso total a todas las vistas operativas y administrativas.
  - Visualización del Dashboard Gerencial de Ingresos (RF-11) y Rotación de Servicios (RF-13).
  - Anulación formal de órdenes con registro mandatorio de motivo.
  - Inspección de la bitácora inmutable de auditoría.

### 7.2 Políticas RLS en PostgreSQL (`0002_rls.sql` y `0005_...`)

- **`tasas_cambio`**: Lectura abierta para cualquier usuario autenticado (`auth.uid() IS NOT NULL`). Inserción autorizada para roles `gerencial` y `operativo`. Actualizaciones (`UPDATE`) y eliminaciones (`DELETE`) denegadas globalmente.
- **`auditoria`**: Inserción autorizada para Server Actions; lectura restringida a `gerencial`. Operaciones `UPDATE` y `DELETE` bloqueadas sin excepción (append-only).
- **`pedidos`**: Inserción y lectura para usuarios autenticados. `UPDATE` en columna `anulado` restringido exclusivamente a perfiles con `rol = 'gerencial'`.

---

## 8. Sistema de Diseño, Ergonomía y Directrices Mobile-First

El sistema visual de APSys está optimizado para funcionar tanto en computadoras de escritorio de recepción y gerencia como en teléfonos inteligentes y tablets de operarios en planta.

### 8.1 Viewport y Prevención de Desbordamiento

- En `app/layout.tsx`: Configurado `viewport: { width: 'device-width', initialScale: 1 }`.
- En `components/shell/app-shell.tsx`: Clases `min-w-0 max-w-full overflow-x-hidden` aplicadas al contenedor raíz `<main>`.
- Regla de oro de ingeniería: En ninguna vista ni resolución (desde 360px hasta 4K) `scrollWidth` puede exceder `clientWidth`.

### 8.2 Componente Universal `CustomSelect` (`components/ui/custom-select.tsx`)

- Sustituye selectores `<select>` nativos que presentaban comportamientos inconsistentes entre navegadores y sistemas operativos.
- Implementa atributos WAI-ARIA completos (`role="listbox"`, `role="option"`, `aria-selected`, `aria-expanded`).
- Navegación completa por teclado (`ArrowDown`, `ArrowUp`, `Enter`, `Escape`).
- **Control de Scrollbars:** Diseñado con un solo contenedor con scroll interior (`max-h-60 overflow-y-auto`) para evitar barras de desplazamiento dobles o anidadas.

### 8.3 Utilidad de Scrollbars Ocultas (`app/globals.css`)

- Para carruseles horizontales de botones (filtros de tiempo, pestañas de antigüedad en Cuentas por Cobrar), se diseñaron las clases `.scrollbar-none` y `.no-scrollbar`:
  ```css
  .scrollbar-none {
    -ms-overflow-style: none;
    scrollbar-width: none !important;
  }
  .scrollbar-none::-webkit-scrollbar {
    display: none !important;
    width: 0;
    height: 0;
  }
  ```
- Permite desplazamiento táctil horizontal 100% fluido en móviles sin barras grises que afeen la interfaz.

### 8.4 Arquitectura Visual de Tarjetas de Pedidos y Estandarización Iconográfica

- **Desacoplamiento de `EstadoControl` (`app/pedidos/estado-control.tsx`):**
  - Componente polimórfico que soporta tres modos de presentación: `modo="completo"`, `modo="solo_badge"` y `modo="solo_boton"`.
  - Permite separar el indicador de estado informativo del disparador de mutación transaccional.
- **Layout Ergonómico de Doble Columna (`app/pedidos/page.tsx`):**
  - **Columna Izquierda (Identidad y Operación):** Muestra el número de orden `#` con su badge de estado a su derecha (`solo_badge`), nombre del cliente, teléfono y timestamp. Inmediatamente debajo de la fecha se sitúa el botón de avance operativo (`solo_boton`: `Iniciar producción`, `Listo para Retiro`, `Entregar pedido`) con tokens Tokyo Night (`#1f202c`, borde `#2f3654`, hover `#252b42`) y micro-iconos Lucide (`Play`, `CheckCircle2`, `PackageCheck`).
  - **Columna Derecha (Finanzas y Utilidades):** Despliega el total general en USD, seguido de las píldoras de saldo con iconografía vectorial (`100% Pagado`, `Abonado: $xx.xx`, `Resta: $xx.xx`, `Sin abono`), y justo debajo la botonera utilitaria alineada a la derecha: `[Comanda]`, `[Aviso WhatsApp]`, `[Auditoría]` y `[Anular]`.
- **Estandarización Iconográfica Global (Cero Emoticones):**
  - Se prohíbe el uso de emojis Unicode en la interfaz y en las plantillas de notificación del sistema.
  - Todas las representaciones de estado, moneda, advertencia y acciones emplean exclusivamente iconos SVG vectoriales de la librería `lucide-react`, asegurando coherencia visual, renderizado nítido en pantallas de alta densidad y compatibilidad total entre sistemas operativos y navegadores.

### 8.5 Prevención de Hydration Mismatch en Conmutadores de Tema (`ThemeToggleButton`)

- **Causa Raíz de Desincronización SSR vs. Cliente:** Durante el Server-Side Rendering (SSR) en Next.js, el servidor desconoce el almacenamiento local del cliente (`localStorage`) y genera el HTML asumiendo el tema por defecto (`dark`, renderizando `<Sun />` y `aria-label="Cambiar a tema claro"`). Cuando el usuario navega habiendo configurado el tema claro (`light`), el renderizado inicial en el cliente evaluaba `localStorage` de inmediato, generando un árbol DOM con `<Moon />` y provocando el error `Hydration failed because the server rendered HTML didn't match the client`.
- **Solución Arquitectónica con `React.useSyncExternalStore`:**
  - Se evitó el antipatrón de llamar a `setState` síncrono dentro de un `useEffect` (prohibido por las reglas de rendimiento de React 19 y Next.js 16).
  - Se implementó `React.useSyncExternalStore(emptySubscribe, () => true, () => false)` para determinar el estado de montaje del cliente.
  - Garantiza que durante SSR y el paso de hidratación inicial se renderice un placeholder neutro con dimensiones y clases idénticas, activando el conmutador dinámico de forma determinista y sin parpadeo de layout (_Layout Shift_).

### 8.6 Componente Canónico de Barras de Progreso (`components/ui/progress-bar.tsx`)

- **Centralización y Erradicación de Slop:** Elimina clases utilitarias de color dispersas en cada pantalla, centralizando los tokens cromáticos definidos en `DESIGN.md` para Tokyo Night (modo oscuro) y modo claro equilibrado (regla 3–5% de color en datos).
- **Variantes y Tokens Semánticos (`PROGRESS_VARIANT_STYLES`):**
  - `info`: Azul nítido en claro (`#2563eb`), Tokyo Blue en oscuro (`#7aa2f7`).
  - `warning`: Ámbar equilibrado en claro (`#d97706`), Tokyo Amber en oscuro (`#e0af68`).
  - `orange`: Naranja en claro (`#f97316`), Tokyo Orange en oscuro (`#ff9e64`).
  - `danger`: Rojo en claro (`#dc2626`), Tokyo Red en oscuro (`#f7768e`).
  - `success`: Verde en claro (`#16a34a`), Tokyo Green en oscuro (`#9ece6a`).
- **Modos de Presentación:**
  - `<ProgressBar value={num} variant="info" size="md" />`: Barra individual para métricas de demanda y distribución (ej. Rotación de Servicios).
  - `<SegmentedProgressBar segments={items} size="lg" />`: Barra acumulativa multi-segmento proporcional para análisis de vencimiento y antigüedad de cartera (_Aging_ en Cuentas por Cobrar).

### 8.7 Persistencia de Scroll en Navegación Lateral (`components/shell/app-shell.tsx`)

- **Diagnóstico del Salto:** Debido a que cada vista de página monta su propio contenedor `AuthenticatedShell`, la navegación por defecto en Next.js desmontaba el menú lateral reiniciando el scroll a `0`, obligando al usuario a volver a desplazarse hacia abajo tras hacer clic en enlaces inferiores como _Rotación de Servicios_ o _Cuentas por Cobrar_.
- **Solución Implementada:**
  - Integración de `ref={navDesktopRef}` en el elemento `<nav>` con almacenamiento síncrono de posición en `sessionStorage` (`apsys_sidebar_scroll`).
  - Restauración determinista de `scrollTop` en el hook `useEffect([pathname])`.
  - Configuración de `scroll={false}` en los elementos `<Link>` del menú lateral para evitar saltos forzados de viewport.

---

## 9. Procedimientos Operativos de Base de Datos y Backups

### 9.1 Respaldo Criptográfico de Datos (`scripts/backup-supabase.mjs`)

- Exporta en formato JSON todas las tablas del sistema.
- Calcula y estampa un hash criptográfico **SHA-256** del contenido exportado para garantizar la inmutabilidad y verificar que los archivos de respaldo no hayan sido manipulados.

### 9.2 Restauración Segura (`scripts/restore-supabase.mjs`)

- Valida la integridad del archivo contra el hash SHA-256 antes de iniciar la restauración.
- Inserta los registros respetando el orden estricto de dependencias de clave foránea:
  `perfiles` → `clientes` → `servicios` → `tasas_cambio` → `pedidos` → `pedido_items` → `pagos` → `plantillas` → `auditoria`.

### 9.3 Aplicación de Migraciones en Supabase Studio

Para aplicar scripts de optimización o migraciones estructurales:

1. Acceder al dashboard de Supabase del proyecto.
2. Ingresar a la sección **SQL Editor**.
3. Abrir o pegar el contenido de la migración (ej. `supabase/migrations/0006_indices_rendimiento.sql`).
4. Presionar **Run**.
5. Verificar el mensaje `Success. No rows returned` y constatar la creación de los índices en **Database > Indexes**.

---

## 10. Módulo Autónomo de Tasas BCV y Dinámica de Calendario Bancario

El módulo de tasas de cambio está diseñado como una capacidad autónoma, modular y portable para cualquier sistema transaccional que liquide en Bolívares (VES) y Dólares (USD).

### 10.1 Arquitectura Desacoplada y Componentes

1. **Persistencia e Inmutabilidad (`tasas_cambio`):**  
   Almacena cada vigencia con precisión `NUMERIC(16, 4)` y fecha/hora con zona horaria (`TIMESTAMPTZ`). Los pedidos retienen la tasa histórica exacta de su creación o abono.
2. **Servicio de Integración y Caché (`lib/tasas/bcv-service.ts`):**  
   Consumo unificado de `https://rates.dolarvzla.com/bcv/current.json` (USD + EUR) con fallback automático de alta disponibilidad a `https://ve.dolarapi.com/v1`. Dispone de caché en memoria RAM con TTL de 15 minutos en el servidor para evitar llamadas HTTP redundantes en cada petición SSR.
3. **Lógica Pura y Calendario Bancario (`lib/tasas/tasas.ts`):**
   - `calcularDiferenciaDiasCaracas`: Calcula la distancia exacta en días naturales calendario según la zona horaria `America/Caracas` (UTC-4), blindado contra saltos horarios.
   - `describirEstadoVigencia`: Clasifica dinámicamente cada registro histórico (`vigente_hoy`, `vigente_fin_de_semana`, `programada_manana`, `programada_proximo_dia_habil`, `historica`).
   - `formatearEtiquetaSidebar`: Genera las etiquetas de los acordeones del Sidebar (`Hoy`, `Vigente • DD/MM`, `Mañana`, `Lunes, DD/MM`).
4. **Automatización Desatendida (`app/api/cron/sincronizar-tasas/route.ts`):**  
   Vercel Cron ejecutado a las 6:30 p. m. (detección vespertina) y 12:05 a. m. (inicio de jornada) con cabecera `CRON_SECRET` y webhook de contingencia por Telegram.
5. **Blueprint para Replicación con IA (`docs/arquitectura/modulo-tasas-bcv-blueprint.md`):**  
   Documento rector que contiene el **Prompt Maestro** para clonar este módulo íntegro en otros proyectos mediante herramientas de IA (Claude, Gemini, ChatGPT, Antigravity) con un solo comando.

---

## 11. Blindaje Estricto de Entregas (Saldo $0 Obligatorio) y Catálogo de Servicios

### 11.1 Regla de Negocio: Entrega Física Exclusiva con Saldo Cero ($0.00)

Para garantizar la integridad financiera del taller y erradicar entregas con saldo pendiente por error humano:

1. **Máquina de Estados de Pedidos (`lib/pedidos/estados.ts`):**
   - La función `validarCambioEstado` evalúa el parámetro `saldoPendienteUsd`.
   - Si `nuevoEstado === "entregado"` y `saldoPendienteUsd > 0.005`, la transición es rechazada formalmente:
     `{ valido: false, error: "No se puede entregar el pedido: tiene un saldo pendiente de $X.XX. Debe liquidarse el pago antes de realizar la entrega física." }`.
   - Transiciones a estados operativos anteriores (`recibido` → `en_produccion` → `listo`) están permitidas aún con saldo pendiente, garantizando que el flujo de manufactura no se detenga.
2. **Server Action `cambiarEstadoPedido` (`app/pedidos/actions.ts`):**
   - Cuando se solicita avanzar a `"entregado"`, consulta la tabla `pagos` y `tasas_cambio`, calcula la sumatoria de pagos recibidos en USD o Bs y computa el `saldoPendienteUsd`.
   - Si existe saldo pendiente, aborta inmediatamente antes de actualizar la tabla `pedidos`.
3. **Acción Atómica `cobrarYEntregarPedido` (`app/pedidos/actions.ts`):**
   - Diseñada para la agilidad de mostrador y taller (≤ 3 segundos).
   - Recibe `{ pedidoId, datosPago: { monto, moneda, referencia } }`.
   - Valida que el monto satisfaga la totalidad de la deuda pendiente (con tolerancia de 1 centavo para redondeos).
   - Inserta el registro correspondiente en la tabla `pagos` y actualiza el pedido a `estado = "entregado"`, fijando `entregado_en = now()`.
   - Revalida instantáneamente las rutas `/pedidos`, `/taller`, `/clientes`, `/clientes/[id]`, `/cuentas-por-cobrar` y `/dashboard`.

### 11.2 Experiencia en Tablero Kanban de Taller (`app/taller/taller-tablero.tsx`)

- **Pedidos en columna "Listo" con Saldo Pendiente (`saldo_usd > 0`):**
  - El botón principal verde de entrega se transmuta dinámicamente en un botón ámbar de alta visibilidad:
    `[ 💵 Cobrar Saldo y Entregar (Resta: $X.XX) ]`.
  - Al presionarlo, despliega el componente modal `CobrarYEntregarModal` (`app/taller/cobrar-entregar-modal.tsx`), el cual calcula en tiempo real la deuda en USD y Bs a la tasa del pedido, permitiendo registrar la cobranza y entregar la orden sin abandonar el tablero.
- **Pedidos en columna "Listo" 100% Pagados (`saldo_usd === 0`):**
  - Presenta el botón verde directo: `[ 📦 1 TOQUE: Entregar al Cliente ]`.

### 11.3 Supresión de Enlace de Cobro en Historial de Cliente (`/clientes/[id]`)

- En la ficha de detalle e historial del cliente (`app/clientes/[id]/historial-cliente-view.tsx`), el botón WhatsApp **"Cobrar"** queda condicionado a `pedido.estado !== 'entregado'`.
- Dado que un pedido entregado ya está completamente saldado, se evita enviar mensajes de cobro extemporáneos o erróneos a los clientes.

### 11.4 Catálogo de Servicios: Prioridad, Baja Lógica y Borrado Seguro

1. **Prioridad en Catálogo (Posición):**
   - El campo `orden` en la tabla `servicios` se expone en la interfaz como `Prioridad en Catálogo (Posición)` con texto explicativo. Los números menores (1, 2, 3...) priorizan la visibilidad del servicio en los selectores desplegables al crear órdenes.
2. **Baja Lógica (`activo: boolean`):**
   - Desactivar un servicio lo oculta inmediatamente de `/pedidos/nuevo` sin alterar ni borrar las filas de `pedido_items` vinculadas a órdenes históricas.
3. **Eliminación Física Segura (`eliminarServicio` en `app/servicios/actions.ts`):**
   - Solo autorizada para perfil `gerencial`.
   - Consulta el conteo de registros en `pedido_items` asociados al `servicio_id`.
   - **Si `COUNT(pedido_items) === 0`:** Permite la eliminación permanente del registro en la tabla `servicios` (ideal para depurar servicios de prueba).
   - **Si `COUNT(pedido_items) > 0`:** Bloquea la acción invocando `validarEliminacionServicio` (`lib/validaciones/servicio.ts`), explicando al operador la imposibilidad técnica de borrado físico y sugiriendo la baja lógica.
   - En el formulario `ServicioForm`, los servicios con pedidos asociados ocultan el botón de eliminación y muestran un banner informativo de **Protección de Integridad Histórica**.

---

## 12. Arquitectura Centralizada de Fechas Caracas, Consistencia de Contadores y Estilos de Taller (Fase 32)

### 12.1 Módulo Centralizado de Fechas (`lib/fechas.ts`) — Single Source of Truth

Para eliminar inconsistencias causadas por la diferencia horaria entre los servidores en la nube (que operan en UTC +0) y el huso oficial de Venezuela (UTC-4, `America/Caracas`), se estableció `lib/fechas.ts` como la única fuente de verdad temporal para todo el sistema:

1. **Inmunidad a Desfase de Servidores Cloud:**
   - En servidores Vercel o AWS Lambda en UTC, a partir de las 8:00 p. m. en Caracas ya es el día siguiente en UTC.
   - Las funciones de `lib/fechas.ts` (`obtenerFechaYmdCaracas`, `formatearFechaLargaCaracas`, `formatearFechaHoraCaracas`) utilizan explícitamente `{ timeZone: "America/Caracas", locale: "es-VE" }`, garantizando que la fecha mostrada corresponda siempre al día calendario en curso en Venezuela sin importar dónde se ejecute el SSR.
2. **Límites de Jornada y Rangos de Reportes:**
   - `obtenerInicioFinDiaCaracas`: Devuelve las marcas de tiempo ISO (UTC) correspondientes exactamente a las `00:00:00.000` y `23:59:59.999` de la jornada en Caracas.
   - `obtenerRangoPresetCaracas`: Calcula los intervalos para los filtros del dashboard gerencial (`hoy`, `esta_semana`, `este_mes`, `todo`). `lib/dashboard/ingresos.ts` delega el cálculo de fechas en esta función, asegurando que el filtro "Hoy" no salte prematuramente a las 8:00 p. m.
3. **Badge Reactivo de Fecha en Vivo (`components/shell/fecha-en-vivo-badge.tsx`):**
   - Montado en el banner principal del Home (`app/page.tsx`).
   - Se actualiza automáticamente al cruzar la medianoche en Caracas sin necesidad de recargar la página web, programando un temporizador exacto (`obtenerTiempoHastaMedianocheCaracas`) y un intervalo de respaldo cada 60 segundos.

### 12.2 Consistencia de Contadores de Producción (Home vs. Taller)

1. **Estados Canónicos del Modelo Relacional (`lib/pedidos/estados.ts`):**
   - Se corrigieron los filtros en `app/page.tsx`, eliminando estados obsoletos de borradores iniciales (`registrado`, `imprimiendo`) que provocaban lecturas en cero.
   - La función `calcularContadoresProduccion` unifica los cálculos para toda la aplicación:
     - `porIniciar`: Pedidos con `estado === "recibido"` (no anulados).
     - `enProduccion`: Pedidos con `estado === "en_produccion"` (no anulados).
     - `listos`: Pedidos con `estado === "listo"` (no anulados).
     - `totalActivos`: `porIniciar + enProduccion + listos` (excluyendo estrictamente `entregado` y `cancelado`).
2. **Unificación de Nomenclatura:**
   - Las tarjetas KPI del panel de inicio se alinearon con las pestañas del tablero de taller:
     - _"Por Iniciar"_ (antes "Por Imprimir").
     - _"En Producción"_ (antes "En Impresión").
     - _"Listos para Retiro"_.

### 12.3 Sistema de Conmutación Visual de Estilos en Taller (`app/taller/taller-tablero.tsx`)

Para responder al requerimiento de eliminar colores saturados estridentes y permitir la evaluación comparativa en vivo por parte del usuario, se implementó un conmutador interactivo con persistencia local (`localStorage.getItem("apsys_taller_estilo")`):

| Propuesta                  | Estilo Visual                               | Botón Recibido                                           | Botón Producción                                        | Botón WhatsApp                                                          | Botón Cobro / Entrega                                             |
| :------------------------- | :------------------------------------------ | :------------------------------------------------------- | :------------------------------------------------------ | :---------------------------------------------------------------------- | :---------------------------------------------------------------- |
| **Estilo A (Recomendado)** | Minimalista Monocromático (Linear / Vercel) | `bg-zinc-900 text-white` con icono `Sparkles` azul sutil | `bg-zinc-900 text-white` con icono `CheckCircle2` ámbar | Outline refinado `border-emerald-300 bg-emerald-50/70 text-emerald-950` | `bg-zinc-900 text-white` con badge interior ámbar para saldos     |
| **Estilo B**               | Tonales Pastel Suaves (Apple HIG)           | `border-sky-200 bg-sky-50 text-sky-900`                  | `border-amber-300 bg-amber-50 text-amber-950`           | `border-emerald-200 bg-emerald-50 text-emerald-900`                     | `border-amber-300 bg-amber-100/70 text-amber-950`                 |
| **Estilo C**               | Jerarquía Progresiva (Stripe)               | Botón neutro `border-zinc-200 bg-white text-zinc-700`    | Borde ámbar suave `border-amber-300/80 bg-amber-50/50`  | Outline gris neutro                                                     | Botón sólido de certeza con peso visual en la fase final de cobro |

---

## 13. Sistema de Tema Claro/Oscuro Tokyo Night, Armonización de Home y Tarjetas de Taller por Estado (Fase 33)

### 13.1 Paleta Tokyo Night y Configuración Tailwind CSS v4

Para ofrecer una experiencia nocturna profesional con tonos azulados profundos y confort visual de estándar internacional, se adoptó la paleta **Tokyo Night**:

- **Canvas / Fondo Global (`--background`):** `#16161e` (canvas base de la aplicación).
- **Superficie de Tarjetas, Sidebar y Modales (`--surface`):** `#1a1b26` (elevación primaria para contenedores).
- **Superficies Interactivas y Botones Neutrales (`--surface-elevated`):** `#1f202c` (botones neutros, inputs, estados hover y badges).
- **Líneas y Micro-Bordes (`--border`):** `#24283b` y `#2f3654` (delimitadores sutiles de alto contraste).

En `app/globals.css`, se configuró la directiva oficial de Tailwind CSS v4 para soporte de modo oscuro por clase DOM:

```css
@custom-variant dark (&:where(.dark, .dark *));
```

### 13.2 Arquitectura de Tema (`ThemeProvider`) y Conmutador 0ms FOUC

1. **Contexto Unificado (`components/providers/theme-provider.tsx`):**
   - Hook `useTheme()` con funciones `theme`, `toggleTheme` y `setTheme`.
   - Persistencia automática en el navegador bajo la clave `apsys-theme` en `localStorage`.
   - Resiliencia arquitectónica: incluye fallback seguro `DEFAULT_THEME_CONTEXT` si un componente o test unitario se evalúa de manera aislada sin el proveedor.
2. **Eliminación Total de Parpadeo (0ms FOUC):**
   - En `app/layout.tsx`, se inyecta un script síncrono previo a la hidratación que inspecciona `localStorage.getItem("apsys-theme")` o `prefers-color-scheme: dark` y aplica la clase `.dark` a `document.documentElement` antes de que el navegador pinte el primer fotograma.
3. **Conmutador Ergonómico (`components/shell/theme-toggle-button.tsx`):**
   - Reemplaza la posición que ocupaba la etiqueta `v1.0.0` en la cabecera del Sidebar de escritorio.
   - Disponible en el header móvil junto al menú hamburguesa.
   - La versión `v1.0.0` fue reubicada discretamente al pie del Sidebar junto al perfil de usuario.

### 13.3 Tarjetas de Taller por Estado (`lib/taller/estilos-tarjeta.ts`) con Franja Lateral (Status Stripe)

Siguiendo las directrices de Taste Skill y cromo neutro (Fase 43), las tarjetas de taller comparten una superficie neutra uniforme (`bg-white` en modo claro y `#1a1b26` en modo oscuro), concentrando la semántica operativa exclusivamente en una franja lateral izquierda de 4px (`border-l-4`) y el badge tipográfico:

- **Por Iniciar (`recibido`):** Superficie neutra con franja izquierda azul zafiro (`border-l-4 border-l-blue-500 dark:border-l-[#7aa2f7]`). Botón neutral con icono `Play`.
- **En Producción (`en_produccion`):** Superficie neutra con franja izquierda ámbar (`border-l-4 border-l-amber-500 dark:border-l-[#e0af68]`). Botón neutral con icono `Printer`.
- **Listo para Retiro (`listo`):** Superficie neutra con franja izquierda esmeralda (`border-l-4 border-l-emerald-500 dark:border-l-[#9ece6a]`).
  - Si tiene saldo pendiente: botón de cobro prioritario con icono `HandCoins`.
  - Si saldo es $0: botón de entrega final con icono `PackageCheck`.
- **Aviso WhatsApp (`app/pedidos/boton-aviso-whatsapp.tsx`):** Integrado sobre superficie `#1f202c` con acento esmeralda discreto para avisar al cliente cuando su pedido esté listo.

### 13.4 Armonización de Contraste y Navegación en el Home (`app/page.tsx`)

1. **Navegación Directa de KPIs al Taller:** Las 4 tarjetas de resumen de taller ahora son enlaces interactivos (`<Link href="/taller?tab=...">`), permitiendo acceder directamente a la vista filtrada con 1 toque.
2. **Corrección de Hover Fantasma:** Eliminado el efecto de hover beige/grisáceo lavado en modo oscuro mediante `dark:hover:bg-amber-950/40` y `dark:hover:bg-emerald-950/40`.
3. **Polaridad Normalizada en Accesos Rápidos:** Tarjetas con dos botones ("Gestión de Pedidos", "Clientes") estandarizadas con botón principal neutral a la izquierda y botón de creación rápida outline a la derecha. El acceso al taller adoptó un botón neutral con micro-icono de acento, eliminando el color naranja saturado anterior.---

## 14. Sistema de Diseño Integral APSys Tokyo Night

### 14.1 Diagnóstico de Inconsistencias Heredadas (Fase 34)

Previo a la Fase 34, el sistema presentaba inconsistencias visuales en el tema oscuro derivadas de la migración progresiva de pantallas:

1. **Componentes Aislados en el Sidebar:** El widget de tasas BCV y el pie del operador conservaban clases `zinc-900`/`zinc-800` heredadas, contrastando con la superficie de la barra lateral.
2. **Hover Grisáceo Antiguo en Navegación:** Los enlaces del sidebar usaban `hover:bg-zinc-800`, produciendo un tono gris cenizo desentonado con el matiz azul medianoche de Tokyo Night.
3. **Disparidad de Azules:** La tarjeta "Por Iniciar" utilizaba una variante de `sky-400`, mientras que el módulo de tasas utilizaba `blue-400` y otras secciones recurrían a `indigo`, rompiendo la coherencia visual.
4. **CustomSelect Desalineado:** El menú selector universal conservaba anillos de foco verdes (`focus-visible:ring-emerald-500`) en formularios generales y fondos grises lavados en el desplegable.
5. **Divergencia entre Páginas:** Las pantallas de `/pedidos`, `/tasas`, `/cuentas-por-cobrar`, `/clientes` y `/servicios` tenían combinaciones dispares de clases `dark:bg-zinc-950` y `dark:border-zinc-800`.

### 14.2 Arquitectura de Tokens Globales y Remapping en Tailwind CSS v4

Para erradicar de raíz la inconsistencia, se implementó una estrategia en dos capas:

1. **Tokens Semánticos Oficiales (`app/globals.css` y `lib/design-system.ts`):**
   ```css
   @theme inline {
     --color-tokyo-canvas: #16161e;
     --color-tokyo-surface: #1a1b26;
     --color-tokyo-elevated: #1f202c;
     --color-tokyo-hover: #252b42;
     --color-tokyo-border: #24283b;
     --color-tokyo-border-active: #2f3654;
     --color-tokyo-blue: #7aa2f7;
     --color-tokyo-amber: #e0af68;
     --color-tokyo-emerald: #9ece6a;
     --color-tokyo-purple: #bb9af7;
     --color-tokyo-red: #f7768e;
   }
   ```
2. **Blindaje de Raíz vía CSS Remapping en `.dark`:**
   En `app/globals.css`, las utilidades nativas de Tailwind se remapearon dentro del selector `.dark`:
   ```css
   .dark {
     --color-zinc-950: #16161e;
     --color-zinc-900: #1a1b26;
     --color-zinc-800: #1f202c;
     --color-zinc-700: #24283b;
     --color-zinc-600: #565f89;
   }
   ```
   Esto garantiza que cualquier componente de terceros, biblioteca o utilería heredada resuelva automáticamente en el color Tokyo Night correspondiente, evitando pantallas o modales con grises incompatibles.

### 14.3 Mapeo Semántico Universal de Estados y Colores

| Concepto Visual           | Hex / Token           | Aplicación en APSys                                                                                                                                                              |
| :------------------------ | :-------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Canvas**                | `#16161e`             | Fondo raíz de aplicación, página de login y contenedor general.                                                                                                                  |
| **Superficie**            | `#1a1b26`             | Tarjetas KPI, sidebar, paneles de formulario, modales y tablas.                                                                                                                  |
| **Superficie Elevada**    | `#1f202c`             | Inputs, header thead, botones secundarios, badges neutrales y pie de usuario.                                                                                                    |
| **Hover Activo**          | `#252b42`             | Estado hover de botones de navegación, botones secundarios y dropdowns.                                                                                                          |
| **Borde Estándar**        | `#24283b`             | Divisores de fila, bordes de tarjeta e inputs en reposo.                                                                                                                         |
| **Borde Activo / Ring**   | `#2f3654` / `#7aa2f7` | Foco de inputs, selector abierto y bordes seleccionados.                                                                                                                         |
| **Azul Zafiro Semántico** | `#7aa2f7`             | **Color Azul Unificado de APSys:** Estado "Recibido / Por Iniciar", Gestión de Pedidos, Tasa Euro BCV informativa, botones de acción secundaria y rings de foco en CustomSelect. |
| **Ámbar Noche**           | `#e0af68`             | Estado "En Producción", avisos de tasas para mañana y recordatorios 48h.                                                                                                         |
| **Esmeralda Bosque**      | `#9ece6a`             | Estado "Listo para Retiro", totales pagados y tasa USD oficial vigente.                                                                                                          |
| **Rojo Coral**            | `#f7768e`             | Estado "Cancelado", pedidos anulados, saldos retenidos y alertas urgentes 72h.                                                                                                   |

### 14.4 Rediseño Integral de Componentes Clave

1. **Cascarón y Sidebar (`components/shell/`):**
   - **Widget Tasas BCV:** Contenedor `#1a1b26`, borde `#24283b`, acordeones `#1f202c` y hover `#252b42`.
   - **Pie de Operador:** Superficie `#1f202c` con borde `#24283b`, botón logout con hover `#252b42`.
   - **Navegación:** Enlaces con hover `#1f202c` y texto `#f8fafc`.
2. **Selector Universal (`components/ui/custom-select.tsx`):**
   - Variante `form`: Botón disparador con fondo `#16161e`, borde `#24283b`, hover `#2f3654` y anillo de foco azul `#7aa2f7` (reemplazando el anillo verde desentonado).
   - Menú listbox desplegable: Fondo `#1a1b26`, borde `#2f3654`, buscador `#16161e`, ítems con hover `#1f202c` y activo con check `#7aa2f7`.
3. **Módulos Operativos y Comerciales:**
   - **Pedidos y Nuevo Pedido:** Secciones a `#1a1b26`, renglones dinámicos a `#1f202c`, inputs a `#16161e` con foco `#7aa2f7`.
   - **Taller Kanban:** Tarjetas unificadas con bordes tonales de estado y botones táctiles de avance.
   - **Tasas y Finanzas:** Tarjeta hero en gradiente `#1a1b26`, panel BCV y tabla histórica inmutable sincronizados.
   - **Clientes y Servicios:** Directorio, formularios de alta/edición y fichas de historial consolidados en Tokyo Night.

---

## 15. Integración Metodológica de Diseño Impeccable, Taste Skill y Emil Kowalski (Fase 37)

Para elevar la experiencia de usuario a estándares profesionales de clase mundial y erradicar cualquier artefacto de diseño genérico o "AI slop", el sistema integra cuatro marcos metodológicos de referencia:

### 15.1 Semántica Determinista de Estados Operativos (TB-UI-01)

- **Alineación con GLOSSARY.md:** El estado inicial de una orden es canónicamente **`Recibido`** (no "Por Iniciar"), unificado en `lib/pedidos/estados.ts`, `app/page.tsx` y `app/taller/taller-tablero.tsx`.
- **Contrato Cromático Inmutable:**
  - `recibido`: Azul Zafiro Tokyo Night (`#7aa2f7`).
  - `en_produccion`: Ámbar Noche (`#e0af68`).
  - `listo`: Esmeralda Bosque (`#73daca` / `#9ece6a`).
  - `entregado`: Neutro / Púrpura suave.
  - `cancelado`: Rojo Coral (`#f7768e`).
- **Verificación TDD:** Test automatizado en `test/estados-badges.test.ts` que previene regresiones en la asignación cromática de badges y controles de estado.

### 15.2 Erradicación de Rainbow Slop & Cromo Neutro Estricto (TB-UI-02)

Siguiendo las reglas de **Taste Skill** para _App Screens_ (pantallas de trabajo continuo vs. marketing):

1. **Regla del 3–5% de Color:** El color está estrictamente reservado para datos cuantitativos, métricas clave (KPIs) y badges de estado semántico.
2. **Cromo Neutro en Tarjetas de Métricas:**
   - En `app/page.tsx`, `app/dashboard/dashboard-view.tsx`, `app/cuentas-por-cobrar/cuentas-view.tsx` y `app/recordatorios/recordatorios-panel.tsx`, los contenedores de tarjetas eliminan fondos tintados (pasteles deslavados) y bordes de colores artificiales.
   - Las tarjetas utilizan superficie neutra estándar (`bg-white dark:bg-[#1a1b26]`) con bordes homogéneos (`border-zinc-200 dark:border-[#24283b]`), destacando exclusivamente las cifras y los iconos de acento.

### 15.3 Desanidado de Cajas y Densidad Visual (TB-UI-03)

- **Eliminación de _Card-in-a-card_:** En el formulario de registro de órdenes (`app/pedidos/pedido-form.tsx`), los renglones de trabajo anteriormente encapsulados en cajas con bordes internos fueron transformados en una lista desanidada con divisores horizontales limpios (`divide-y divide-zinc-200 dark:divide-[#24283b]`).
- Esto elimina el "efecto Bento saturado", incrementando la densidad de datos y mejorando la jerarquía tipográfica sin cajas redundantes.

### 15.4 Micro-interacciones Físicas y Sensación Táctil (TB-UI-04)

Siguiendo los principios de **Emil Kowalski**:

1. **Feedback Inmediato en `:active`:** Estandarización de `active:scale-[0.97]` en todos los botones operativos, enlaces interactivos y disparadores de avance (reemplazando saltos inconsistentes de escala o ausencia de compresión).
2. **Supresión del Tap-Delay Móvil:** Incorporación sistemática de `touch-action: manipulation` en botones de taller y formularios para anular el retardo de 300ms en navegadores táctiles de tablets Android/iPad.

### 15.5 Sistema de Diseño Atómico y Manifiesto Replicable (DESIGN.md & @/components/ui/)

Para garantizar que cualquier elemento visual sea idéntico entre pantallas y configurable desde una sola fuente de verdad:

1. **Tokens Centralizados en CSS (`app/globals.css`):**
   - Definición de variables semánticas en `:root` y `.dark`: `--color-info`, `--color-warning`, `--color-orange`, `--color-danger`, `--color-success`, `--surface`, `--surface-elevated`, `--border`, `--border-strong`.
   - Modificar una variable en el CSS propaga instantáneamente el cambio en toda la aplicación.
2. **Componentes Canónicos (`@/components/ui/`):**
   - `<Card />`: Contenedor universal con superficie neutra, borde sutil y soporte para click (`onClick`) o navegación accesible (`href`) con micro-interacción física `:active:scale-[0.97]`.
   - `<KpiCard />`: Tarjeta de métrica cuantitativa estandarizada con jerarquía tipográfica audaz (`text-3xl font-extrabold tracking-tight`), cromo 100% neutro y color restringido exclusivamente al dato numérico y al icono semántico.
   - `<Badge />`: Píldora de estado con variantes (`info`, `warning`, `orange`, `danger`, `success`, `neutral`) enlazadas a los tokens Tokyo Night.
   - `<Button />`: Botón interactivo con supresión de retardo táctil (`touch-manipulation`) y variantes (`primary`, `secondary`, `outline`, `danger`).
   - `<ProgressBar />` y `<SegmentedProgressBar />`: Barras de progreso porcentual y distribución de cartera acumulada (_Aging_) basadas en tokens semánticos desaturados.
3. **Manifiesto Replicable (`DESIGN.md`):** Documento maestro exportable a otros proyectos que compila la filosofía, tokens, contraste WCAG y catálogo de componentes.

### 15.6 Catálogo de Componentes Canónicos Atómicos Expandido (Fase 39)

Se agregaron al catálogo oficial en `@/components/ui/` cuatro nuevos componentes de alta frecuencia:

1. **`<Input />` (`@/components/ui/input.tsx`):**
   - Entrada de datos estandarizada con superficie neutra (`dark:bg-[#16161e]`), micro-borde (`dark:border-[#24283b]`) y anillo de foco Tokyo Night (`#7aa2f7`).
   - Soporte para icono contextual integrado (`icon={Search}`), tres tamaños ergonómicos (`sm`, `md`, `lg`) y variantes de error accesibles con tipografía de alerta.
2. **`<Alert />` (`@/components/ui/alert.tsx`):**
   - Notificación o advertencia contextual (`info`, `warning`, `danger`, `success`) con fondos desaturados y alto contraste tipográfico WCAG AAA.
3. **`<Tabs />` (`@/components/ui/tabs.tsx`):**
   - Selector horizontal de pestañas y filtros Kanban.
   - Cuenta con scroll táctil sin barras invasivas (`scrollbar-none`), micro-compresión `:active:scale-[0.97]` y `touch-action: manipulation` para eliminar retardos en tablets.
4. **`<Modal />` (`@/components/ui/modal.tsx`):**
   - Diálogo modal accesible con backdrop desenfocado (`backdrop-blur-xs`) y supresión estricta de `scale(0)` (reemplazado por animación física de entrada `zoom-in-[0.98]` con opacidad).
   - Manejo integrado de escape en teclado, bloqueo del scroll de fondo y botón de cierre ergonómico.

### 15.7 Blindaje Contra Desbordamientos y Pruebas de Estrés Break-UI (Fase 41)

Para proteger la interfaz contra fallas por datos extremos o impredecibles (nombres corporativos gigantes, cifras monetarias masivas, cadenas irrompibles o pantallas ultra-estrechas):

1. **Regla `min-w-0` en Contenedores Flex:**
   - La especificación CSS Flexbox define `min-width: auto` por defecto en hijos flexibles, impidiendo el truncado con `truncate`. Se incorporó `min-w-0` en `KpiCard`, `Modal` y `Alert` para garantizar que el texto se trunque o ajuste sin expandir artificialmente el contenedor.
2. **Ajuste de Cadenas Irrompibles (`break-words`):**
   - Incorporación de `break-words` en mensajes de error de `Input`, títulos/subtítulos de `Modal` y descripciones de `Alert`, evitando que URLs o tokens largos desborden la tarjeta.
3. **Scroll Vertical Aislado en Modales (`max-h-[75vh] overflow-y-auto`):**
   - Los diálogos modales garantizan que listas largas de ítems o comprobantes extensos permanezcan dentro del viewport sin cortar los botones de acción del pie ni empujar la cabecera fuera de la pantalla.
4. **Protección de Iconos con `shrink-0`:**
   - Todos los iconos Lucide en botones, tabs, badges y modales cuentan con `shrink-0` explícito, previniendo su deformación en óvalos cuando el texto circundante crece.
5. **Auditoría Mecánica Impeccable:**
   - Verificación continua con los 61 detectores deterministas de Impeccable asegurando 0 violaciones sintácticas o visuales en todos los componentes canónicos.

### 15.8 Refactorización Integral de Pantallas Periféricas a Componentes Canónicos (Fase 42)

En cumplimiento de la auditoría Impeccable & Taste Skill, las pantallas periféricas del sistema fueron normalizadas para utilizar exclusivamente la librería canónica `@/components/ui/`:

1. **Panel de Recordatorios (`app/recordatorios/recordatorios-panel.tsx`):**
   - Sustitución de bloques ad-hoc por 4 `<KpiCard>` canónicos con variantes semánticas (`default`, `info`, `warning`, `danger`).
   - Conmutador de filtros temporales migrado a `<Tabs>` con soporte táctil, `active:scale-[0.97]` y `<Badge>` numéricos.
   - Búsqueda en vivo estandarizada con `<Input icon={Search} />` y botones de acción rápida con `<Button variant="secondary" size="sm" />`.
2. **Editor de Plantillas de Mensajería (`app/plantillas/plantilla-editor.tsx`):**
   - Contenedores de edición y simulador WhatsApp migrados a `<Card>`.
   - Notificaciones de guardado y error convertidas a `<Alert variant="success|danger">`.
   - Conmutación entre plantillas unificada bajo `<Tabs>`.
   - Acciones operativas refactorizadas a `<Button variant="primary|ghost">` con estados de carga (`isLoading`).
3. **Formulario de Inicio de Sesión (`app/login/login-form.tsx`):**
   - Erradicación de cadenas de estilo sueltas (`CLASES_INPUT`, `CLASES_BOTON`).
   - Implementación de `<Input icon={Mail}>` e `<Input icon={Lock}>` con foco Tokyo Night (`#7aa2f7`).
   - Manejo de excepciones y errores visuales a través de `<Alert variant="danger">`.
   - Botón de acceso estandarizado con `<Button variant="primary" size="lg" icon={LogIn}>`.
4. **Guía Rápida y Manual Operativo (`app/ayuda/page.tsx`):**
   - Eliminación definitiva de tonalidades índigo fuera de norma (`indigo-700`, `indigo-200`, `indigo-600`), consolidando el azul institucional Tokyo Night (`#7aa2f7` / `--color-info`).
   - Secciones y tarjeta de rol activo migradas a `<Card>` y `<Button>`.
5. **Normalización de Tasa Referencial (`app/tasas/page.tsx`):**
   - Eliminación del gradiente ornamental del encabezado, unificando la tarjeta de tasa vigente bajo el contenedor neutro `<Card>` y preservando el acento cromático al 3–5% con `<Badge variant="success">`.

### 15.9 Paleta de Comandos Global Accesible (Fase 43)

En cumplimiento del Horizonte 1 de ergonomía operativa, se implementó el componente canónico `CommandPalette` (`components/shell/command-palette.tsx`):

1. **Atajo Global:** Escucha `keydown` para `(e.metaKey || e.ctrlKey) && e.key === "k"`, interceptando el evento del navegador con `e.preventDefault()`.
2. **Activación Declarativa:** Disparado de forma nativa por teclado o mediante el evento global `window.dispatchEvent(new CustomEvent("open-command-palette"))` desde el botón del Sidebar o la cabecera móvil.
3. **Búsqueda Predictiva en Memoria:** Filtra en tiempo real sobre títulos, descripciones y palabras clave (`keywords`) sin llamadas remotas a Supabase, logrando latencia < 1ms.
4. **Navegación WAI-ARIA:** Soporta ciclo completo con `ArrowDown`, `ArrowUp`, ejecución con `Enter` y descarte con `Escape`.
5. **Aislamiento por Rol:** Si el usuario no tiene rol `gerencial`, las opciones de configuración y catálogo restringido se omiten del índice.

### 15.10 Estandarización Universal de Píldoras Segmentadas (`<Tabs />`)

Para garantizar consistencia visual absoluta en todos los conmutadores de período, filtros de cobranza y pestañas del sistema:

1. **Geometría Matemática Estricta:** La variante `variant="segmented"` y tamaño `size="md"` fija una altura de botón interior de exactamente 32px (`h-8 px-3.5 text-xs`), que combinada con el padding perimetral de 4px (`p-1`) y el borde de 1px genera una pista exterior idéntica de 42px en todas las pantallas (`/dashboard`, `/dashboard/rotacion`, `/cuentas-por-cobrar`, `/recordatorios`, `/plantillas`).
2. **Superficie Semántica Tokyo Night:** Pista neutra (`border-zinc-200/80 bg-zinc-100/90 dark:border-[#24283b] dark:bg-[#16161e]`), botón inactivo con texto atenuado (`text-zinc-600 dark:text-zinc-400`) y botón activo con elevación nítida (`bg-zinc-900 text-white dark:border-[#2f3654] dark:bg-[#1f202c] dark:text-[#f8fafc]`).

### 15.11 Bloqueo de Desplazamiento de Fondo en Diálogos y Modales (*Scroll Bleed Prevention*)

Para erradicar la fuga de desplazamiento donde la rueda del ratón desplazaba la página web subyacente mientras un diálogo modal o paleta de comandos estaba abierta:

1. **Bloqueo a Nivel de `document.body`:** Al abrir `CommandPalette`, se almacena el overflow previo y se aplica `document.body.style.overflow = "hidden"` junto a `document.body.style.overscrollBehavior = "contain"`, restaurándose limpiamente al cerrar o desmontar el componente.
2. **Contención de Overscroll en Contenedor:** La lista de resultados incorpora `overscroll-contain`, aislando cualquier gesto de desplazamiento a la lista interna.

### 15.12 Micro-Interacción Selectiva en Tarjetas (`disableScale` en `<Card />`)

Para balancear la sensación táctil de Emil Kowalski (`active:scale-[0.97]`) frente a la ergonomía de lectura en listas anchas:

1. **Tarjetas Compactas e Interactivas:** Mantienen `:active:scale-[0.97]` para proveer feedback físico instantáneo (ej. botones de taller, accesos directos, tarjetas KPI).
2. **Filas de Listas y Directorios:** Aceptan `disableScale={true}` (como en `app/clientes/page.tsx`), reemplazando el hundimiento elástico por una transición suave de borde y superficie neutra (`hover:bg-zinc-50/50 dark:hover:bg-[#1f202c]/30 active:opacity-95`), evitando la sensación de "botón gigante" al hacer clic en un cliente.

### 15.13 Cockpit Operativo en Tiempo Real (`app/page.tsx`)

Sustituyendo el antiguo menú estático de 6 tarjetas redundantes del Home (que duplicaban la navegación persistente del Sidebar):

1. **Despachos Prioritarios y Órdenes Listas:** Consulta órdenes activas (`listo`, `en_produccion`) con resolución de saldos mediante `mapearPedidosTaller`. Ofrece acciones directas a 1 clic: disparo de plantilla WhatsApp con mensaje dinámico personalizado, visualización de comanda técnica e ingreso directo al taller.
2. **Feed de Cobranza en Vivo:** Consulta los últimos 5 abonos y cancelaciones en la tabla `pagos`, exhibiendo divisa (USD verde / Bs azul), cliente, orden vinculada y marca de tiempo formateada con `lib/fechas.ts` (`formatearFechaHoraCaracas`).
3. **Botonera de Navegación Compacta:** Grid sobrio de 4 accesos de perfil operativo (Pedidos, Clientes, Servicios, Recordatorios) sin descripciones infladas ni sobrecarga vertical.

### 15.14 Arquitectura Multi-Vista en Directorio de Clientes (`ClientesDirectorioView`)

En [app/clientes/clientes-directorio-view.tsx](file:///c:/Users/medin/Documents/Proyectos/APSys-Gemini/app/clientes/clientes-directorio-view.tsx), se implementó un conmutador de 3 alternativas en vivo mediante `<Tabs variant="segmented" size="md">` con persistencia en `localStorage`:

1. **Alternativa 1 (Tabla Maestro de Alta Densidad):** Estilo Linear/Stripe con columnas tabulares alineadas (Avatar con iniciales calculadas, Nombre, Teléfono con acceso directo a WhatsApp, Badge de órdenes, Gasto total en monoespaciado y botón `Ver Ficha`).
2. **Alternativa 2 (Cuadrícula de Fichas de Contacto):** Grid responsive (`sm:grid-cols-2 lg:grid-cols-3`) con tarjetas compactas enriquecidas con badges de perfil (*Recurrente* para ≥3 órdenes, *Activo* o *Nuevo*), notas operativas y botones directos.
3. **Alternativa 3 (Vista Dividida Master-Detail CRM):** Disposición de 2 columnas (`lg:grid-cols-12`). La columna izquierda permite selección rápida de contactos; la columna derecha mantiene un panel fijo reactivo con KPIs del cliente (Facturado, Órdenes, Ticket Promedio), notas e historial de sus últimas 5 órdenes de trabajo con badges de estado, permitiendo la exploración ágil sin recargar la página.

### 15.15 Estandarización de Escala Tipográfica Universal de KPIs (`KpiCard`)

Para erradicar la disparidad de tamaños tipográficos entre vistas compactas y páginas completas:

1. **Prop de Tamaño Tipográfico Estricto (`size`):** En `components/ui/card.tsx`, se integró la propiedad `size?: "sm" | "md"` en `KpiCard`:
   - `size="md"` (predeterminado): Fija el valor cuantitativo en `text-2xl sm:text-3xl font-extrabold tracking-tight`, utilizado en el Cockpit de Inicio (`app/page.tsx`), Dashboard Financiero (`app/dashboard/dashboard-view.tsx`) y Cuentas por Cobrar (`app/cuentas-por-cobrar/cuentas-view.tsx`).
   - `size="sm"`: Fija el valor cuantitativo en `text-xl font-bold font-mono tracking-tight`, utilizado en paneles de inspección lateral, vistas divididas CRM y widgets de barra lateral.
2. **Erradicación de Microfuentes:** Se normalizaron todas las tipografías arbitrarias `< 10px` (`text-[9px]`) elevándolas a `text-[10px]` o `text-xs` con contraste WCAG AAA para garantizar legibilidad en pantallas de alta densidad de píxeles (HiDPI / Retina).

### 15.16 Vista Dividida Definitiva de Clientes, Server Action `actualizarClienteRapido` y Ergonomía Móvil

1. **Consolidación de Vista Predeterminada:** La Vista Dividida (`vista = "dividida"`) se fijó como la experiencia primaria en `app/clientes/clientes-directorio-view.tsx`, permitiendo inspección continua sin transiciones destructivas de página.
2. **Server Action `actualizarClienteRapido`:** En `app/clientes/actions.ts`, se implementó una acción optimizada para edición en caliente:
   - Valida la entrada mediante `validarCliente(formData)`.
   - Aplica la mutación en Supabase sobre `clientes` y registra la traza en `auditoria`.
   - Ejecuta `revalidatePath("/clientes")` y retorna un payload `{ ok: true, mensaje: "..." }` sin disparar redirecciones de servidor (`redirect()`), permitiendo la actualización reactiva sin pérdida del foco ni del scroll.
3. **Sincronización React 19 sin Advertencias de Hook:** La sincronización de campos de edición al cambiar de cliente seleccionado en la lista se implementó durante el ciclo de renderizado (`if (cliente.id !== prevClienteId) { setPrevClienteId(cliente.id); ... }`), erradicando dependencias cíclicas de `useEffect` y advertencias de linter (`react-hooks/set-state-in-effect`).
4. **Ergonomía Táctil y Móvil Touch-Native (< 1024px):**
   - **Navegación Maestro-Detalle Adaptativa:** En resoluciones `< lg`, la lista de contactos ocupa la totalidad del viewport; al pulsar un contacto, se activa el modo detalle (`detalleMovilAbierto = true`).
   - **Botón de Retorno Táctil:** Barra superior fija con botón `← Volver a lista de contactos` dotado de `min-h-[44px]`, `touch-action: manipulation`, micro-escalado `:active:scale-[0.98]` y alto contraste.
   - **Prevención de Zoom Safari:** Todos los campos de texto (`input`, `textarea`) utilizan `text-base sm:text-xs` (16px base en pantallas táctiles) para prevenir el zoom automático indeseado en dispositivos iOS.
5. **Depuración de Residuos Técnicos (RF-XX):**
   - Se sanearon todas las cadenas técnicas procedentes del PRD funcional original `(RF-03, RF-09, RF-10, RF-11, RF-12, RF-13, RF-14, RF-15, RF-16, RF-18, RF-19)` en títulos, subtítulos y modales de todo el sistema.

### 15.17 Retorno Contextual Inteligente en Comanda Técnica (`/comanda/[id]?volver=...`)

Para garantizar que el operador nunca sea desorientado al visualizar la comanda técnica desde diferentes puntos de trabajo del sistema:

1. **Parámetro Semántico de Origen (`?volver=...`):**
   - Al pulsar el botón de Comanda desde `/clientes` (vista dividida o historial), se genera el enlace `/comanda/[id]?volver=/clientes`.
   - Al pulsar desde `/taller` (tablero Kanban), se genera `/comanda/[id]?volver=/taller`.
   - Al pulsar desde el Cockpit de Inicio (`/`), se genera `/comanda/[id]?volver=/`.
   - Al pulsar desde `/dashboard` o `/recordatorios`, se propaga su ruta respectiva.
   - En accesos directos o sin parámetro, aplica el destino estándar `/pedidos`.
2. **Lista Blanca y Blindaje SSR contra Redirecciones Abiertas:** En `app/comanda/[id]/comanda-vista.tsx`, el parámetro `volver` se evalúa contra un diccionario estricto (`RUTAS_RETORNO`), garantizando que destinos no autorizados o externos sean descartados automáticamente hacia `/pedidos`.
3. **Etiquetado Dinámico de Navegación:** El botón superior izquierdo adapta su texto y destino de forma reactiva (`← Volver a Clientes`, `← Volver al Taller`, `← Volver a Inicio`, `← Volver a Pedidos`), manteniendo prefetching nativo de Next.js (`<Link />`) y compatibilidad total con impresión (`no-print`).

### 15.18 Arquitectura de Comanda Técnica Dual (A4 vs Ticket 80mm) y Calibración `@media print` Dinámica

Para optimizar tanto la inspección visual en pantalla como la fidelidad de transferencia a impresoras láser y térmicas:

1. **Unificación de Barra de Herramientas Canónica (`aside.no-print`):**
   - Retorno contextual implementado con `<Button variant="outline" size="sm" icon={ArrowLeft}>`.
   - Selector de formato oficial mediante `<Tabs variant="segmented" size="md">` con geometría exacta de 42px y persistencia reactiva en cliente (`"a4"` | `"ticket"`).
   - Botón primario canónico `<Button variant="primary" size="md" icon={Printer}>` para disparo directo del diálogo de impresión del sistema operativo.
   - Indicador informativo de la tasa BCV oficial registrada en la orden (`tasa_bs`).
2. **Elevación de Mesa de Trabajo Digital:**
   - La previsualización de pantalla utiliza un plano oscuro neutro Tokyo Night (`#16161e`) sobre el que se proyecta la hoja o el ticket con sombra profunda de papel (`shadow-2xl shadow-black/50`).
   - El cambio entre Hoja A4 y Ticket 80mm se ejecuta con transición CSS fluida (`transition-all duration-300 ease-in-out`).
3. **Bloque de Trazabilidad Dual y Matriz Técnica:**
   - **Trazabilidad Doble y Blindaje de Contención Vectorial:** Generación SVG vectorial sin pérdidas de Código de Barras (Code 39) para pistolas láser en mostrador/corte y Código QR para escaneo móvil con smartphone en máquinas de impresión. Ambos generadores vectoriales operan con contención elástica (`width="100%" height="100%"` y `viewBox` normalizado), eliminando desbordamientos de caja y garantizando separación nítida respecto a las leyendas y textos adyacentes en pantalla y en papel.
   - **Matriz de Producción:** Tabla de alto contraste que desglosa servicio, cantidad, dimensiones (ancho x alto en badge monoespaciado), acabados técnicos y notas particulares.
   - **Caja de Certeza de Cobranza:** Cálculo atómico del saldo al retiro en USD y bolívares según la tasa fijada, mostrando un sello prominente de **"TOTALMENTE CANCELADO"** si el saldo es $0.00.
4. **Calibración CSS Dinámica de `@media print`:**
   - Inyección dinámica en tiempo de renderizado de la directiva `@page`:
     - Modo A4: `@page { size: A4 portrait; margin: 8mm; }`
     - Modo Ticket: `@page { size: 80mm auto; margin: 2mm; }`
   - Ocultamiento estricto de elementos interactivos (`.no-print { display: none !important; }`), fondo blanco puro forzado y preservación de nitidez vectorial en los códigos SVG mediante `-webkit-print-color-adjust: exact`.

### 15.19 Transaccionalidad Atómica ACID y Concurrencia con Bloqueo de Fila (Migración 0007 / Hallazgos H-1 y H-2)

Para garantizar la integridad estricta del modelo relacional y la seguridad del dinero en mostrador y taller:

1. **Creación Atómica de Pedidos (`crear_pedido_transaccional` — H-1):**
   - **Diagnóstico:** Anteriormente, `crearPedido` en `app/pedidos/actions.ts` ejecutaba 3 inserciones secuenciales desde JavaScript (`pedidos` -> `pedido_items` -> `pagos`). Si la inserción de renglones o del abono fallaba, el código intentaba un rollback manual con `.delete()`. Dado que la tabla `pedidos` carece intencionalmente de política RLS `DELETE` (`0002_rls.sql`), el borrado fallaba silenciosamente, dejando pedidos huérfanos sin renglones ni cobranza.
   - **Solución Transaccional:** Se implementó la función RPC `public.crear_pedido_transaccional(...)` (`0007_funciones_transaccionales.sql`) ejecutada con `SECURITY DEFINER`. En una sola transacción nativa en PostgreSQL:
     - Valida la existencia del cliente, la tasa y la presencia de ítems.
     - Asigna el correlativo atómico `siguiente_numero_orden()`.
     - Inserta la cabecera, itera e inserta cada ítem validando el catálogo de servicios, y persiste el abono inicial si aplica.
     - Si ocurre cualquier excepción en cualquier renglón o pago, PostgreSQL ejecuta un **rollback atómico nativo**, impidiendo la creación de pedidos corruptos o desprovistos de ítems.

2. **Cobro y Entrega Concurrente con Bloqueo Pesimista (`cobrar_y_entregar_transaccional` — H-2):**
   - **Diagnóstico:** En `cobrarYEntregarPedido`, la lectura de saldo, la inserción del pago y el cambio de estado a `entregado` ocurrían en pasos separados en memoria de JavaScript sin bloqueo de base de datos. Un doble clic rápido en conexiones con lag o dos accesos simultáneos podían leer el mismo saldo y registrar cobros duplicados en caja.
   - **Solución con Bloqueo de Fila:** Se implementó la función RPC `public.cobrar_y_entregar_transaccional(...)` (`0007_funciones_transaccionales.sql`):
     - Bloquea exclusivamente la fila del pedido con `SELECT ... FOR UPDATE` durante los 10ms de la transacción.
     - **Idempotencia:** Si la orden ya se encuentra en estado `entregado` (por una llamada simultánea concurrente), la función retorna de forma exitosa e idempotente (`ya_entregado: true`) sin registrar pagos redundantes.
     - Calcula el saldo en PostgreSQL, valida que el abono en USD o Bs (según tasa congelada) cubra el monto exacto, inserta el pago en `pagos` y actualiza el pedido a `entregado` con `entregado_en = now()` en un único commit atómico.







### 15.20 Arquitectura de Tipos Supabase, Deep Modules y Erradicación de Casteos Dobles (Plan 2 / Fase 49)

Para garantizar la máxima solidez en tiempo de compilación y eliminar la fragilidad de tipos en consultas relacionales:

1. **Esquema Canónico de Base de Datos (`types/database.ts`):**
   - Centraliza la definición de tipos de todas las entidades de PostgreSQL (`ClienteRow`, `ServicioRow`, `PedidoRow`, `PedidoItemRow`, `PagoRow`, `AuditoriaRow`, `PerfilRow`, `TasaCambioRow`).
   - Define el contrato estructural `Database` compatible con `@supabase/ssr` y `@supabase/postgrest-js` (incluyendo `Tables`, `Views`, `Functions`, `Enums` y `CompositeTypes`), inyectado en `createClient()` de cliente y servidor.
   - Proporciona interfaces tipadas para consultas compuestas con joins anidados de PostgREST (`PedidoConRelaciones`, `PedidoTallerQuery`, `PedidoRotacionQuery`, `EventoAuditoriaCompleto`).

2. **Erradicación Total de Dobles Casteos (`as unknown as`):**
   - **Diagnóstico:** Existían 15 ocurrencias de dobles casteos (`as unknown as`) en 8 vistas de producción debido a que las consultas relacionales con `.select('*, clientes(...), pagos(...)')` no inferían automáticamente la forma del join.
   - **Solución con PostgREST Nativo:** Se sustituyeron todos los dobles casteos por `.returns<T[]>()` directamente en los builders de Supabase en todas las páginas productivas (`/cuentas-por-cobrar`, `/tasas`, `/pedidos/actions`, `/recordatorios`, `/dashboard`, `/clientes`, `/clientes/[id]`, etc.).
   - **Ampliación Tipada del DOM:** Para el control de antorcha en `app/taller/camara-escaner-modal.tsx`, se realizó una declaración de ampliación (`declare global { interface MediaTrackConstraintSet { torch?: boolean; } }`), permitiendo acceder nativamente a `track.applyConstraints` sin necesidad de forzar el sistema de tipos.
   - **Invariante:** Cero `as any` y cero `as unknown as` en el código productivo del sistema.

3. **Módulo Profundo de Cálculo Matemático (`lib/pedidos/calculos-renglones.ts`):**
   - **Filosofía de Deep Modules (Matt Pocock):** Se desacopló por completo la matemática financiera y de taller de la interfaz gráfica de `pedido-form.tsx`.
   - **Capacidades Puras Aisladas:**
     - `parsearMedida`: Normaliza números con coma o punto decimal (`"1,50"` -> `1.5`), rechazando valores no numéricos o negativos.
     - `extraerDimensionesMetros`: Parsea expresiones de texto libre típicas de imprentas/talleres (`"1.20 x 0.80"`, `"1,50 x 2,00 m"`, `"120 x 80 cm"`) convirtiendo automáticamente a metros y calculando el área en m².
     - `calcularAreaM2`: Cálculo de área con 4 decimales de precisión para gran formato.
     - `calcularSubtotalItem` y `calcularTotalRenglones`: Multiplicación y agregación con redondeo estricto a 2 decimales para evitar artefactos de punto flotante binario IEEE 754.
   - **Cobertura TDD:** Suite dedicada `test/pedidos-calculos-renglones.test.ts` con 19 pruebas unitarias independientes del DOM.

4. **Suscripción Tipada a Realtime en Taller:**
   - La escucha de WebSocket en `app/taller/taller-tablero.tsx` tipa formalmente su carga útil con `RealtimePostgresChangesPayload<PedidoRow>`, garantizando consistencia en eventos de inserción y actualización en segundo plano.

### 15.21 Arquitectura de Vista Dividida Master-Detail en Gestión de Pedidos (Propuesta 1 — Fase 48A)

Para resolver la sobrecarga visual de listas monolíticas y unificar el patrón de diseño ya validado en el Directorio de Clientes:

1. **Topología de Doble Panel Asimétrico (Grid 5:7):**
   - **Columna Izquierda (5 columnas — Master):** Aloja el buscador rápido con captura USB (`PedidosBuscador`), selector de estados por pestañas segmentadas (`<Tabs variant="segmented">`), listado scrolleable de órdenes de trabajo (`max-h-[640px]`) y paginación por cursor (`<CursorPagination />`). Cada tarjeta de orden ofrece respuesta táctil instantánea (`active:scale-[0.98] transition-all touch-manipulation`) y resalta la selección activa con borde azul e iluminación Tokyo Night (`border-blue-500 bg-blue-50/50 dark:border-[#7aa2f7] dark:bg-[#1f202c]`).
   - **Columna Derecha (7 columnas — Detail / Ficha Viva):** Renderiza en tiempo real `PedidoDetalleVivo` sin requerir transiciones de página ni recargas de red. Desglosa la cabecera de la orden con identificador `#ORD-XXXX`, estado operativo (`EstadoControl` en modo badge), fecha Caracas, tarjeta de cliente con acceso directo a WhatsApp, mini-KPIs financieros en tres cuadrantes (Total Orden, Abonado y Saldo Pendiente en USD y Bs a tasa congelada), matriz de renglones técnicos con medidas calculadas y acabados, y botonera operativa unificada (`Avanzar Estado`, `Comanda Técnica`, `Avisar WhatsApp` y `Auditoría/Anulación`).

2. **Cero Latencia en Memoria (In-Memory Reactivity):**
   - El Server Component en `app/pedidos/page.tsx` pre-carga en una sola consulta relacional optimizada los datos de la orden junto a sus `pedido_items` (con sus `servicios`), `pagos` y `tasas_cambio`. Al seleccionar cualquier orden de la columna izquierda o alternar entre pestañas segmentadas (`Todos`, `Recibidos`, `En Producción`, `Listos`, `Entregados`), el renderizado es inmediato (0ms de latencia de red).

3. **Adaptabilidad Móvil Pura (< 1024px):**
   - En viewports reducidos (móviles y tabletas compactas), la vista colapsa inteligentemente: muestra la lista de órdenes por defecto; al presionar una orden, se eleva la Ficha Viva a pantalla completa presentando el botón táctil `← Volver a lista de órdenes` (área táctil >= 44px), permitiendo un flujo de navegación sin desbordes ni parpadeos.

### 15.22 Unificación Visual Base, Contraste de Botones y Responsividad Móvil (Bloque 1 — Fase 48.1)

Para consolidar la coherencia de diseño en toda la aplicación tras la auditoría conjunta de `Impeccable`, `/taste-design` y `/browser`:

1. **Estabilidad Geométrica en Cabeceras y Scroll (`PageHeader`, `globals.css`, `AppShell`):**
   - `PageHeader` (`components/shell/page-header.tsx`) unifica su radio a `rounded-2xl` (16px) coincidiendo exactamente con la tarjeta de bienvenida en `/` (`<Card>`), y se elimina el estrechamiento de cabecera en `/servicios/nuevo`, `/servicios/[id]` y `/ayuda`.
   - `html` aplica `scrollbar-gutter: stable;` evitando desplazamientos horizontales de `~10.4px` entre páginas largas y cortas.
   - `body` hereda `var(--font-geist-sans)` en `app/globals.css`, garantizando tipografía consistente incluso en rutas standalone (`/comanda/[id]`, `/reportes/imprimir`).
2. **Contraste de Acciones Primarias en Modo Oscuro (`Button`):**
   - `Button variant="primary"` (`components/ui/button.tsx`) adopta contraste invertido en oscuro (`dark:bg-[#f8fafc] dark:text-[#16161e]`), distinguiendo claramente las acciones principales sobre superficies `#1a1b26`.
3. **Responsividad Móvil sin Desbordamientos (`390px`):**
   - El header móvil de `AppShell` (`min-h-[100dvh]`) oculta la píldora secundaria EUR debajo de `sm:` manteniendo el botón hamburguesa siempre visible; el `<nav>` lateral usa `scrollbar-none`.
   - `<Tabs variant="segmented">` utiliza `flex-wrap sm:inline-flex sm:flex-nowrap`, impidiendo recortes horizontales de filtros en pantallas estrechas.
   - `/cuentas-por-cobrar` y `/dashboard/rotacion` incorporan listados en tarjetas (`md:hidden`) junto a las tablas de escritorio (`hidden md:block`) y aplican `font-mono tabular-nums` en montos.
   - `KpiCard` incorpora `tabular-nums` y escala móvil ajustada (`text-[10px] sm:text-xs`, `text-xl sm:text-2xl`) preservando `truncate` anti-estrés.
   10. Reparados los enlaces rotos `/pedidos/[id]` en historial de clientes y cuentas por cobrar apuntando a `/pedidos?q=${numero_orden}`.

### 15.23 Rediseño y Nivelación Visual de Pantallas Desconectadas (Bloque 2 — Fase 48.1)

Para cerrar la brecha estética y estructural entre módulos legados y el sistema canónico (`DESIGN.md` — Tokyo Night & Editorial Light):

1. **Módulo Puro de Moneda Contable (`lib/moneda.ts`):**
   - Introduce `redondearMonedaHalfUp(valor)`, `formatearMonedaBs(valor)` (`"Bs. 35.071,90"`) y `formatearMonedaUSD(valor)` (`"$1,250.50"`) con precisión estricta de 2 decimales (*half-up*).
   - `lib/cobranzas/cuentas-por-cobrar.ts` re-exporta estas funciones evitando implementaciones duplicadas; aplicado uniformemente en `/pedidos`, `/dashboard`, `/recordatorios`, `/reportes/imprimir`, `/clientes/[id]`, `/clientes` y `/`.
2. **Primitivas Compartidas (`EmptyState` y `AccesoGerencialCard`):**
   - `components/ui/empty-state.tsx`: reemplaza bloques artesanales *card-in-a-card* vacíos en `/taller`, `/pedidos`, `/clientes`, `/servicios`, `/dashboard` y `/recordatorios`.
   - `components/shell/acceso-gerencial-card.tsx`: centraliza el aviso de acceso reservado para rol gerencial consumido en `/dashboard`, `/dashboard/rotacion` y `/cuentas-por-cobrar`.
3. **Tablero de Taller y Unificación Total de Modales (`<Modal />`):**
   - `app/taller/taller-tablero.tsx` abandona clases `zinc` de bajo contraste, limpia el texto de desarrollo en cabecera (`En vivo`), alinea la franja de filtros segmentados y estructura los ítems con divisores horizontales (`divide-y`) y `<EmptyState />`.
   - `AuditoriaModal`, `AnularPedidoModal`, `EstadoControl` (`app/pedidos/`) y `CamaraEscanerModal` (`app/taller/`) migran a `<Modal />` accesible con foco, cierre por `Escape` y botones `<Button />`.
4. **Nivelación de Catálogo, Historial, Login y Pantallas Auxiliares:**
   - `/servicios` (`app/servicios/page.tsx`) y `/servicios/nuevo` (`app/servicios/servicio-form.tsx`): tabla estructurada en `<Card>` en escritorio + lista apilada en móvil (`md:hidden`), título `"Nuevo Servicio"` y botón `"Registrar servicio"`.
   - `/clientes`, `/clientes/[id]` y `/pedidos`: erradica `bg-blue-600` y tonos violeta fuera de `DESIGN.md`, sustituye mini-KPIs manuales por `<KpiCard size="sm">`, usa `<Input>` / `<Alert>` y mapea estados técnicos (`en_produccion` → `En Producción`).
   - `/ayuda`, `/plantillas`, `/tasas`, `/dashboard`, `/reportes/imprimir` y `/login`: limpia copy a `v1.0.0`, remueve `(T-015)`/`(T-016)` y asteriscos literales en vista previa WhatsApp (`<strong>`), unifica toolbar de período + exportación en `/dashboard`, añade `md:hidden` en detalle de pagos, habilita soporte Dark Mode `#16161e` en `/reportes/imprimir` y dota a `/login` de `<Card>`, isotipo `AP`, `ThemeToggleButton` y `min-h-[100dvh]`.
5. **Homologación de Hover Oscuro y Alturas de Selectores (`CustomSelect`, `PedidoForm`, `TallerTablero`):**
   - `TallerTablero` (`Revertir a recibido` y `Reabrir a taller`), `CuentasView` (botones móviles `Cobrar WA` / `Abonar`), `AppShell` (navegación inferior móvil) y `DESIGN_SYSTEM.buttonSecondary` explicitan `dark:hover:text-[#f8fafc]` / `dark:hover:bg-[#252b42]` evitando pérdida de contraste al pasar el cursor en modo oscuro.
   - `PedidoForm` unifica `CustomSelect` de Cliente y Servicio a `size="lg"` (`h-11` / `44px`), igualando la altura de los campos `Dimensiones`, `Cantidad`, `Acabados`, `Precio unit.` y el selector `Moneda`, mientras `CustomSelect variant="header"` estandariza `h-9` (`36px`) y `w-full` en móvil sin truncamiento de `160px`.
6. **Verificación Integral:**
   - Pruebas unitarias en `test/bloque-2-fundacion-y-taller.test.tsx` y `test/bloque-2-polish.test.tsx` (`71` suites / `407` tests aprobados), `tsc` (0 errores), ESLint limpio, `impeccable detect --json` (`[]`) e inspección en vivo Desktop (`1440×900`) y Móvil (`390×844`).

### 15.24 Expansión Master-Detail 5:7, Primitivas de UX Nativa y Flujos P0 (Bloque 3 — Fase 48.2)

Consolidación arquitectónica tras la auditoría multi-experto (`Impeccable`, `design-taste-frontend`, `emil-design-eng`, `mobile-native`, `frontend-ui-engineering` y `/browser`):

1. **Nuevas Primitivas Canónicas y Fundaciones Móvil / A11y:**
   - `components/ui/kpi-strip.tsx` (`<KpiStrip />`): franja métrica plana con divisores de `1px` (`divide-x`) para paneles inspectores 7/12, erradicando el antipatrón *card-in-a-card* dentro de `<Card>`.
   - `components/ui/toast.tsx` (`<ToastProvider />`, `useToast`): sistema liviano de notificaciones sin dependencias externas integrado en `AppProviders`, con soporte para botones de reversión inmediata (`action: { label: "Deshacer", onClick }`).
   - `app/globals.css` y `app/layout.tsx`: supresión de FOUC oscuro mediante clase `dark` en SSR + script `beforeInteractive` determinista, `viewportFit: "cover"`, `interactiveWidget: "resizes-content"`, `themeColor` sincronizado en `ThemeProvider`, enlace accesible *Saltar al contenido principal* (`#main-content`), `touch-action: manipulation`, anti-zoom iOS `16px` bajo `@media (pointer: coarse)`, animaciones CSS reales en GPU (`.apsys-modal-in`, `.apsys-popover-in`, `.apsys-toast-in`) y soporte para `prefers-reduced-motion` y `prefers-reduced-transparency`.
   - Endurecimiento A11y de `<Modal>` (focus-trap con `Tab`, retorno de foco, `max-h-[75dvh]`, `overscroll-contain`), `<Tabs>` (flechas `ArrowLeft`/`ArrowRight`/`Home`/`End`), `<Button>` (`isLoading` + `aria-busy` + detección automática de enlaces externos `https://` con `target="_blank" rel="noopener noreferrer"`), `<Input>` (`useId`, `aria-invalid`, `aria-describedby`, `role="alert"`), `<Alert>` (sin salto de encabezados `h4` y contraste WCAG AA en modo claro/oscuro) y `CommandPalette` (filtrado por `rolRequerido: "gerencial"`).
2. **Cierre de Flujos P0 en Pedidos y Clientes:**
   - `app/pedidos/actions.ts` (`registrarAbonoPedido`) + `app/pedidos/registrar-abono-modal.tsx`: permite abonar en USD o Bs. directamente desde la Ficha Viva de `/pedidos` y desde el inspector de `/cuentas-por-cobrar` sin salir de la pantalla.
   - `app/clientes/actions.ts` (`crearClienteRapido` + detección de teléfono duplicado `avisoDuplicado`) integrado en el `<Modal>` inline de `/pedidos/nuevo` (`PedidoForm`) con soporte para preselección vía `?cliente_id=`.
   - `app/pedidos/page.tsx`: soporte server-side para `?estado=` y `?id=` con conteos globales (`conteosServidor`).
   - `app/clientes/clientes-directorio-view.tsx` + `app/clientes/[id]/page.tsx`: absorbe badge de recurrencia (`VIP`, `Recurrente`, `Nuevo`, `Inactivo`), `Saldo por Cobrar` real en `<KpiStrip columns={4}>` y expansión del historial completo (`> 8` órdenes); `/clientes/[id]` redirige limpiamente a `/clientes?id=[id]`.
3. **Migración Master-Detail 5:7 en Servicios, Recordatorios y Cuentas por Cobrar:**
   - `/servicios` (`app/servicios/servicios-directorio-view.tsx`, `app/servicios/actions.ts` `actualizarServicioRapido`, `app/servicios/servicio-form.tsx`): grilla 5:7 con búsqueda, pestañas `Todos / Activos / Inactivos`, edición inline para gerencia, reemplazo de `window.confirm()` por `<Modal>` de borrado definitivo y redirección `/servicios/[id]` → `/servicios?id=[id]`.
   - `/recordatorios` (`app/recordatorios/page.tsx`, `app/recordatorios/recordatorios-panel.tsx`): grilla 5:7 con consulta enriquecida de `pedido_items` (piezas almacenadas) y vista previa formateada del mensaje de WhatsApp en tiempo real.
   - `/cuentas-por-cobrar` (`app/cuentas-por-cobrar/cuentas-view.tsx`): elimina la barra duplicada de `<Tabs>` conservando un único selector interactivo Aging, e incorpora inspector 7/12 con `<KpiStrip>`, vista previa formal de cobranza WhatsApp y `<RegistrarAbonoModal />` inline.
4. **Pulido Transversal de Pantallas Complementarias:**
   - `/taller`: Toast con acción `Deshacer` (5.5s) en avances y retrocesos de estado + `space-y-6` + `<Button>` canónico para cámara.
   - `/`, `/dashboard`, `/dashboard/rotacion`: título operativo `Centro Operativo`, jerarquía clara de CTA único (`Filtrar` en `variant="secondary"`), eliminación de `mb-8` redundante y sustitución de puntos solo-color por `<Badge>` explícito en rotación.
   - `/tasas`: `app/tasas/tasas-historial-card.tsx` colapsa el histórico a 10 filas iniciales con botón expandible; mejora de contraste en banners y encabezados `h2`.
   - `/clientes/nuevo`, `/plantillas`, `/ayuda`, `/login`: alineación horizontal de botones en formularios, `<Button variant="outline">` para restablecer plantilla y unificación de español neutro (`"Ingresa tu correo y tu contraseña."`).
5. **Verificación y Pruebas:**
   - Nueva suite `test/bloque-3-master-detail-y-ux.test.tsx` (`72` suites / `417` tests en Vitest), `tsc --noEmit` (0 errores), ESLint limpio, `impeccable detect --json` (`[]`), `next build` exitoso e inspección visual en vivo Desktop (`1440×900`) y Móvil (`390×844`).




