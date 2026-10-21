# Informe Ejecutivo: Auditoría e Inspección Visual del Sistema APSys

## Evaluación Integral de Dirección de Arte, Ergonomía de Pantallas Operativas y Erradicación de Slop Visual

> **Marcos Metodológicos de Referencia:**
>
> - **[Taste Skill v2](https://github.com/leonxlnx/taste-skill)** (Leonxlnx): Erradicación de _tells_ de IA, regla del 3–5% de color en datos, cromo neutro y tipografía editorial.
> - **[Impeccable Design](https://github.com/pbakaus/impeccable)** (Paul Bakaus): Cero detectores de IA, contraste riguroso en temas claros/oscuros y solidez de componentes atómicos.
> - **[Física de Micro-Interacción](https://github.com/emilkowalski/skills)** (Emil Kowalski): Sensación nativa a 120fps en GPU, retorno háptico en `:active:scale-[0.97]` y navegación táctil sin tap-delay.
>
> **Fecha de Inspección:** 20 de Octubre de 2026  
> **Ámbito Auditado:** 100% de las rutas operativas (`/`, `/dashboard`, `/pedidos`, `/taller`, `/cuentas-por-cobrar`, `/tasas`, `/servicios`, `/clientes`, `/comanda/[id]`, `/login`).  
> **Entorno de Verificación en Vivo:** Navegador real en sesión activa autenticada con credenciales de gerencia (`gerencial@apsys.test`) sobre resolución 1536×826 (viewport de laptop de mostrador/producción) y pruebas de contraste en Modo Claro (**Editorial Light**) y Modo Oscuro (**Tokyo Night**).  
> **Grabación de Sesión de Auditoría:** `inspeccion_sesion_usuario_1792549483763.webp`

---

## 1. Resumen Ejecutivo y Matriz de Madurez Visual

El sistema **APSys** cuenta con una base arquitectónica visual de alto calibre. A diferencia de las aplicaciones de gestión convencionales (repletas de bordes duros, celdas de Excel crudo y colores neón desarticulados), APSys implementa una paleta de bajo cansancio visual (**Tokyo Night** `#16161e` / `#1a1b26` y **Editorial Light** `#fbfbfc` / `#ffffff`) basada en tokens de diseño bien definidos en [`DESIGN.md`](file:///c:/Users/medin/Documents/Proyectos/APSys-Gemini/DESIGN.md).

No obstante, al someter el sistema al estándar de **Taste Skill v2** (desarrollado tras auditar empíricamente las 23 herramientas SaaS y de punto de venta más premiadas de la industria), se identifican **patrones residuales de IA** (_AI-tells_) y decisiones de maquetación de "primera ola" que le restan refinamiento y ergonomía de trabajo intensivo.

### Matriz de Madurez Visual (Scorecard de Evaluación)

| Dimensión de Diseño                       | Calificación | Estado Actual y Diagnóstico Técnico                                                                                                                                        |
| :---------------------------------------- | :----------: | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Cromo Neutro (Regla del 3–5%)**         | **8.5 / 10** | Contención general notable. Superficies y barras neutras. Aún persisten bordes de colores completos en el widget de tasas del sidebar que distraen al operador.            |
| **Jerarquía Tipográfica en KPIs**         | **7.5 / 10** | Cifras contundentes y tabulares (`tabular-nums`), pero persiste el cliché del _azulejo_ (icono decorativo encerrado en caja cuadrada coloreada).                           |
| **Ergonomía de Pantallas Operativas**     | **8.0 / 10** | Excepcional velocidad de lectura en taller y cobranzas. La pantalla de inicio (`/`) aún desperdicia espacio en 6 tarjetas estáticas que duplican el menú lateral.          |
| **Modo Oscuro (Tokyo Night)**             | **9.2 / 10** | Acabado sobrio, sin fondos negros puros deslumbrantes (`#000000`). Excelente contraste de textos y bordes tenues (`#24283b`).                                              |
| **Micro-Interacciones & Táctil (120fps)** | **8.2 / 10** | Buena respuesta general. Botones principales con escala háptica, pero con micro-variaciones huérfanas (`scale-98`) y falta de protección contra _sticky hover_ en tablets. |
| **Puntaje Global Consolidado**            | **8.3 / 10** | **Nivel Profesional / Alto Impacto.** Con la aplicación de las fases de pulido, alcanzará nivel de clase mundial (referencia Stripe / Linear).                             |

---

## 2. Catálogo de "Tells" de IA y Slop Visual Detectados

Los siguientes hallazgos corresponden a patrones identificados por el catálogo oficial de **Taste Skill** como síntomas de maquetación por IA sin curaduría de diseño editorial humano:

### 1. El Cliché del "Azulejo de Icono" en las KPI Cards

- **Ubicación:** [`components/ui/card.tsx:87-100`](file:///c:/Users/medin/Documents/Proyectos/APSys-Gemini/components/ui/card.tsx) (utilizado en `/dashboard`, `/cuentas-por-cobrar`, `/` y `/rotacion`).
- **El Problema:** Cada tarjeta de indicador financiero encierra un icono dentro de un cuadrado redondeado coloreado (`bg-emerald-50 text-emerald-600`, `bg-blue-50 text-blue-600`, `bg-amber-50 text-amber-600`).
- **Veredicto Taste Skill (Regla de Oro #2 para App Screens):**
  > _"Los KPIs son tipografía, NO azulejos con íconos. Ninguna herramienta de élite (Linear, Stripe, Vercel) mete un icono decorativo dentro de una cajita coloreada en una tarjeta de números. La cifra imponente con su rótulo en mayúsculas y su contexto porcentual habla sola. El icono en cajita es el tell #1 de plantillas prediseñadas."_
- **Corrección:** Retirar la caja de fondo del icono o suprimir el icono decorativo. Dejar que la cifra masiva (`$229.97`, `Bs. 35.071,90`) con tipografía `font-extrabold tracking-tight tabular-nums` lidere la jerarquía visual con un badge contextual sobrio.

---

### 2. La Cuadrícula de Accesos Redundantes en la Pantalla de Inicio

- **Ubicación:** [`app/page.tsx:153-220`](file:///c:/Users/medin/Documents/Proyectos/APSys-Gemini/app/page.tsx) (Home).
- **El Problema:** Tras los contadores superiores de taller, se despliegan 6 tarjetas idénticas (_Gestión de Pedidos_, _Tablero de Taller_, _Cuentas por Cobrar_, _Despacho_, _Clientes_, _Tasas_), repitiendo las opciones ya presentes en la barra lateral fija.
- **Veredicto Taste Skill (Tell #46):**
  > _"Repetir una cuadrícula de tarjetas con iconos para opciones que ya existen en el sidebar es redundante y estático. En una aplicación de trabajo real, la pantalla principal debe mostrar el latido operativo en vivo, no un directorio pasivo."_
- **Corrección:** Transformar la Home en un **Cockpit Operativo de Producción**:
  1. Bandeja de órdenes con entrega comprometida para el día en curso.
  2. Feed de últimos cobros registrados y pedidos ingresados a taller.
  3. Panel de alertas operativas (trabajos con más de 4 horas sin avance).

---

### 3. Cromo Coloreado y Gradientes en el Widget Lateral de Tasas

- **Ubicación:** [`components/shell/sidebar-tasas-card.tsx:120-144`](file:///c:/Users/medin/Documents/Proyectos/APSys-Gemini/components/shell/sidebar-tasas-card.tsx).
- **El Problema:**
  - Uso de gradientes verticales en el marco: `bg-gradient-to-b from-white to-zinc-50/80`.
  - Bordes verdes completos en el acordeón de "Hoy" (`border-emerald-500/40`) y bordes ámbar completos en el de "Mañana" (`border-amber-500/50`).
- **Veredicto Taste Skill (Regla de Oro #1: "El color vive en los datos, NO en el cromo"):**
  > _"Los marcos, bordes y fondos de la interfaz deben permanecer neutros. Si coloreas el borde de toda la tarjeta, estás gastando el presupuesto visual del operador en el contenedor. Solo el punto indicador luminoso (`bg-emerald-500` / `bg-amber-500`) debe tener color."_
- **Corrección:** Fondo de superficie plano y neutro (`bg-white` en modo claro, `bg-[#1a1b26]` en modo oscuro), con borde sutil de 1px (`border-zinc-200 dark:border-[#24283b]`). El color queda reservado exclusivamente al punto de estado pulsante.

---

### 4. Emoji Decorativo en el Badge de Fecha en Vivo

- **Ubicación:** [`components/shell/fecha-en-vivo-badge.tsx:28`](file:///c:/Users/medin/Documents/Proyectos/APSys-Gemini/components/shell/fecha-en-vivo-badge.tsx) y [`app/page.tsx:60`](file:///c:/Users/medin/Documents/Proyectos/APSys-Gemini/app/page.tsx).
- **El Problema:** Uso del emoji de destellos `✨` en el banner de la cabecera junto a la fecha activa.
- **Veredicto Taste Skill (Tell #47: "Emojis como iconografía en software profesional"):**
  > _"Los emojis en badges o cabeceras restan sobriedad y denotan prototipado informal. En software de grado industrial se utilizan puntos de estado vectoriales SVG de 6px o micro-iconos limpios de Lucide."_
- **Corrección:** Reemplazar el emoji por un punto de pulso sutil o un micro-icono vectorial neutro (`Calendar` o `Clock` a 14px).

---

### 5. Sombra Desmedida en la Pantalla de Login

- **Ubicación:** [`app/login/page.tsx:46`](file:///c:/Users/medin/Documents/Proyectos/APSys-Gemini/app/login/page.tsx).
- **El Problema:** El contenedor de autenticación utiliza `shadow-xl` con un radio de difusión amplio.
- **Veredicto Taste Skill (Regla de Oro #3: "Superficies planas de alta precisión"):**
  > _"El 74% de las aplicaciones modernas líderes han eliminado las sombras pesadas (`shadow-lg`, `shadow-xl`). Un borde nítido de 1px (`border-zinc-200 dark:border-[#24283b]`) con `shadow-xs` transmite rigor técnico superior."_
- **Corrección:** Sustituir `shadow-xl` por borde neutro de 1px con elevación sutil `shadow-xs`.

---

### 6. Tinte de Color en Superficie Completa en Tarjetas de Taller (Modo Oscuro)

- **Ubicación:** [`components/taller/pedido-kanban-card.tsx:75-90`](file:///c:/Users/medin/Documents/Proyectos/APSys-Gemini/components/taller/pedido-kanban-card.tsx).
- **El Problema:** Las tarjetas de órdenes aplican tintes de fondo completos (`bg-blue-50/50`, `bg-amber-50/50`, `bg-emerald-50/50` / equivalentes oscuros). En modo oscuro genera un mosaico de color que satura la vista del operario.
- **Veredicto Taste Skill & Impeccable:**
  > _"En tableros kanban oscuros, las tarjetas deben compartir una superficie neutra idéntica (`#1a1b26`). El estado de avance debe ser indicado mediante una franja vertical izquierda de 3px (*status stripe*) y un badge tipográfico sobrio."_
- **Corrección:** Fondo uniforme neutro con franja de acento de 3px en el margen izquierdo (`border-l-4 border-l-blue-500`, `border-l-emerald-500`, etc.).

---

### 7. Selectores de Período Mediante Botones Aislados en Lugar de Sliding Tabs

- **Ubicación:** [`app/dashboard/page.tsx:112-135`](file:///c:/Users/medin/Documents/Proyectos/APSys-Gemini/app/dashboard/page.tsx).
- **El Problema:** Los filtros de tiempo ("Hoy", "Esta semana", "Este mes", "Todo") se representan como botones individuales contiguos sin transición continua.
- **Veredicto Emil Kowalski (Física de Micro-Interacción):**
  > _"Los selectores de rango temporal mutuamente excluyentes deben comportarse como un switch de píldora deslizante (*sliding pill tab*), donde el fondo activo se desplaza físicamente con resorte entre las opciones."_
- **Corrección:** Reemplazar el grupo de botones por el componente canónico [`Tabs`](file:///c:/Users/medin/Documents/Proyectos/APSys-Gemini/components/ui/tabs.tsx) de píldora continua con animación suave.

---

### 8. Micro-Variaciones en Clases de Resorte y Tap Háptico

- **Ubicación:** [`app/page.tsx:73-81`](file:///c:/Users/medin/Documents/Proyectos/APSys-Gemini/app/page.tsx).
- **El Problema:** Presencia de clases manuales como `active:scale-98` (que Tailwind no reconoce por defecto) en lugar del estándar físico estricto: `:active:scale-[0.97]`.
- **Corrección:** Normalizar todas las acciones para que utilicen el componente [`Button`](file:///c:/Users/medin/Documents/Proyectos/APSys-Gemini/components/ui/button.tsx) canónico con retorno físico en 120fps.

---

## 3. Inspección Quirúrgica Pantalla por Pantalla (Sesión en Vivo)

### 3.1. Inicio (`/`) — Centro Operativo

- **Observación en Vivo:**
  - Viewport 1536×826 muestra una cabecera amplia con la fecha activa y botón de cambio de tema.
  - Los contadores superiores de taller (_Activas_, _Recibido_, _En Producción_, _Listos_) ofrecen una lectura inmediata excelente en fuentes tabulares (`tabular-nums`).
  - La mitad inferior se encuentra desaprovechada por la cuadrícula de 6 tarjetas estáticas.
- **Recomendación:** Convertir la sección inferior en la lista de despachos programados para el día y alertas de trabajos detenidos.

---

### 3.2. Dashboard Gerencial (`/dashboard`) — Análisis Financiero

- **Observación en Vivo:**
  - 4 KPIs imponentes: Total Cobrado USD (`$229.97`), Abonos Directos USD (`$189.97`), Total Cobrado Bs (`Bs. 35.071,90`) y Volumen de Cobros (`12`).
  - Los iconos encerrados en cajitas de colores restan presencia a las cifras monetarias.
  - La tabla de cobros es de lectura limpia, con badges sobrios por método de pago (_Efectivo_, _Pago Móvil_, _Zelle_) y alineación numérica perfecta a la derecha.
- **Recomendación:** Des-azulejar los 4 KPIs (hacer las cifras gigantes y dejar los iconos libres o eliminarlos) y unificar los botones de período en una píldora deslizante.

---

### 3.3. Gestión de Pedidos (`/pedidos`) — Lista Maestra

- **Observación en Vivo:**
  - Filtros de estado por pestañas superiores (_Todos_, _Pendiente_, _En Taller_, _Listo_, _Entregado_).
  - La columna de cobro muestra barras de progreso visual de pago (_100% Pagado_ en verde, _Abonado_ en azul con porcentaje).
  - Botones de acción directa para ver detalle e imprimir comanda.
- **Recomendación:** Reducir la separación horizontal entre los filtros para ganar espacio vertical en pantallas de 768px de alto.

---

### 3.4. Tablero de Taller Táctil (`/taller`) — Kanban de Producción

- **Observación en Vivo:**
  - Diseñado con botones táctiles de 56px de alto (`h-14`) ideales para operarios con dedos gruesos o guantes en el área de impresión y corte.
  - Botón de WhatsApp integrado en cada orden para avisar al cliente cuando el trabajo pasa a _Listo_.
  - Botón directo para disparar el lector de código de barras.
- **Recomendación:** En Modo Oscuro, cambiar los fondos coloreados de las tarjetas por una superficie `#1a1b26` con franja lateral (_status stripe_) de 3px a la izquierda.

---

### 3.5. Cuentas por Cobrar & Envejecimiento (`/cuentas-por-cobrar`) — Cobranzas

- **Observación en Vivo:**
  - **La pantalla con mayor madurez informativa del sistema.**
  - Resumen global: Total Deuda (`$60.03` / `Bs. 52.750,40`), 5 clientes en mora y tasa de cobro.
  - La barra segmentada de antigüedad de deuda (0-7 días azul, 8-15 ámbar, 16-30 naranja, >30 rojo) es un ejemplo perfecto de cómo aplicar color exclusivamente a datos críticos.
- **Recomendación:** Reducir ligeramente el relleno superior del gráfico de antigüedad para que la tabla de clientes con saldo pendiente quede visible en el primer golpe de vista en monitores de caja.

---

### 3.6. Control de Tasa de Cambio BCV (`/tasas`) — Módulo Cambiario

- **Observación en Vivo:**
  - Visualización clara de la Tasa Vigente (`Bs. 881,8769`) y Tasa Programada del día siguiente (`Bs. 883,3963`).
  - Historial cronológico inmutable con registro de usuario responsable y fecha/hora.
  - Gran solidez visual en ambos temas; fondo de inputs de formulario bien integrado.
- **Recomendación:** Mantener la sobriedad actual; el módulo ya opera al 100% bajo estándares editoriales.

---

### 3.7. Comanda de Producción y Ticket Térmico (`/comanda/[id]`) — Impresión Técnica

- **Observación en Vivo:**
  - Alternancia en vivo entre formato Hoja A4 y Ticket de 80mm con renderizado idéntico al resultado físico de impresión.
  - Códigos de barra Code128 y códigos QR vectoriales nítidos.
  - Directivas `@media print` depuradas que ocultan cabeceras web, márgenes y botones en el papel.
- **Recomendación:** Mantener intacto; el comportamiento técnico es impecable.

---

## 4. Plan de Acción Integral en 4 Fases

Para llevar el diseño visual y la ergonomía de APSys al estándar de clase mundial sin alterar ninguna regla de negocio, consultas de base de datos ni validaciones operativas:

```
[Fase 1: Quick Wins Anti-Slop] ──► [Fase 2: Ergonomía de Mostrador] ──► [Fase 3: Cockpit Home] ──► [Fase 4: Micro-Física 120fps]
  • Des-azulejar KPIs                • Status stripe en Taller             • Órdenes del día en Home    • Paleta Ctrl + K
  • Cromo neutro en tasas            • Compactar aging cobranzas           • Feed de cobros en vivo     • Resorte en sliding tabs
  • Quitar sombra en login           • Badge "0 órdenes" neutro            • Cuellos de botella         • Anti sticky-hover
  • Quitar emoji ✨ de fecha
```

### Fase 1: Quick Wins Anti-Slop (Bajo riesgo, aplicación inmediata)

1. **Des-azulejar [`KpiCard`](file:///c:/Users/medin/Documents/Proyectos/APSys-Gemini/components/ui/card.tsx):** Eliminar el contenedor cuadrado redondeado de fondo detrás de los iconos; posicionar el icono de forma sutil o maximizar el protagonismo de la cifra tipográfica.
2. **Neutralizar el Cromo de Tasas en Sidebar:** En [`SidebarTasasCard`](file:///c:/Users/medin/Documents/Proyectos/APSys-Gemini/components/shell/sidebar-tasas-card.tsx), retirar el gradiente vertical `bg-gradient-to-b` y cambiar los bordes coloreados por bordes neutros de 1px (`border-zinc-200 dark:border-[#24283b]`), concentrando el color únicamente en el punto indicador luminoso.
3. **Plano y Quirúrgico en Login:** En [`app/login/page.tsx`](file:///c:/Users/medin/Documents/Proyectos/APSys-Gemini/app/login/page.tsx), reemplazar `shadow-xl` por `shadow-xs border border-zinc-200 dark:border-[#24283b]`.
4. **Erradicar Emoji en Badge:** En [`fecha-en-vivo-badge.tsx`](file:///c:/Users/medin/Documents/Proyectos/APSys-Gemini/components/shell/fecha-en-vivo-badge.tsx), sustituir el destello `✨` por un punto de pulso vectorial sobrio o micro-icono.
5. **Normalizar Micro-Escala:** Sustituir clases manuales como `active:scale-98` en [`app/page.tsx`](file:///c:/Users/medin/Documents/Proyectos/APSys-Gemini/app/page.tsx) por `:active:scale-[0.97]`.

### Fase 2: Ergonomía de Pantallas Operativas y Mostrador

1. **Franja de Estado (_Status Stripe_) en Taller:** Modificar [`pedido-kanban-card.tsx`](file:///c:/Users/medin/Documents/Proyectos/APSys-Gemini/components/taller/pedido-kanban-card.tsx) para usar fondo neutro sólido `#1a1b26` con franja vertical izquierda de acento de 3px según el estado.
2. **Compactación en Cuentas por Cobrar:** Ajustar el espaciado superior de la barra de envejecimiento para que la lista de deudores sea visible sin scroll en pantallas 1080p.
3. **Badges Homogéneos en Clientes:** Unificar el indicador de clientes sin historial con un badge neutro sobrio (`0 órdenes`) que preserve la alineación vertical de las columnas de la tabla.

### Fase 3: Rediseño Editorial de la Pantalla de Inicio (Cockpit Operativo)

1. Desmontar la cuadrícula de 6 accesos estáticos en [`app/page.tsx`](file:///c:/Users/medin/Documents/Proyectos/APSys-Gemini/app/page.tsx).
2. Integrar un panel activo de **Despachos Comprometidos para Hoy** (trabajos que deben entregarse en la jornada con acceso a comanda en 1 toque).
3. Añadir el feed en vivo de los últimos 5 cobros y pedidos ingresados para dar visibilidad inmediata del ritmo de trabajo del negocio.

### Fase 4: Micro-Física 120fps y Experiencia de Teclado (Emil Kowalski)

1. **Sliding Tabs en Dashboard:** Implementar la píldora deslizante con transición de resorte para el selector de rangos temporales ("Hoy", "Semana", "Mes", "Todo").
2. **Protección contra Sticky-Hover:** Añadir directiva `@media (hover: hover)` en las tablas para que los toques en tablets táctiles no dejen filas sombreadas de forma permanente.
3. **Paleta de Comandos Rápida (`Ctrl + K` / `Cmd + K`):** Habilitar un modal de búsqueda global accesible por teclado para saltar entre órdenes, clientes y comandas en 0.2 segundos.

---

## 5. Conclusión

El sistema APSys se encuentra en un estado operativo maduro y robusto. La ejecución ordenada de este plan de transformación visual erradicará cualquier vestigio de plantilla de IA genérica, elevando el producto a un estándar de diseño editorial suizo, de alta contención cromática y de altísima ergonomía operativa.
