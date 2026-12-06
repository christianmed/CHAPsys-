# Guía Rápida de Uso de APSys por Perfil

**Sistema:** APSys — Taller de Gráfica & Impresión  
**Versión:** 1.0.0  
**Audiencia:** Personal de Mostrador, Operarios de Taller y Gerencia

---

## 1. Pantalla Principal y Perfil Mostrador (Recepción y Cobranza)

### Banner de Bienvenida y Fecha en Vivo (Caracas)

- En la parte superior de la página principal (`/`), el sistema muestra la **fecha de hoy en vivo** en español venezolano (`es-VE`) vinculada estrictamente al huso horario de Venezuela (`America/Caracas`, UTC-4).
- **Reactiva a Medianoche:** El reloj de fecha cambia automáticamente a las 12:00 a. m. sin necesidad de recargar la página. Es totalmente independiente de la ubicación del servidor en la nube y de la tasa BCV que se encuentre activa o programada.

### Paleta de Comandos Global (Atajo `Ctrl + K` / `Cmd + K`)

- En cualquier vista del sistema, presionar **`Ctrl + K`** (o **`Cmd + K`** en Mac) abre la **Paleta de Comandos Global**.
- También es accesible mediante el botón de búsqueda integrado en el Sidebar de escritorio y en la barra superior móvil.
- Permite saltar a cualquier pantalla (Nueva Orden, Tablero de Taller, Cobranzas, Tasas, Clientes, Reportes) en 0.2 segundos mediante búsqueda predictiva y flechas del teclado (`↑` `↓` `↵`).

### Estado de Producción en Vivo (Sincronización 1:1 con Taller)

- Las tarjetas de métricas en la pantalla principal reflejan en tiempo real el estado exacto del taller bajo cromo neutro estricto y acento al 3-5%:
  - **Recibido (Azul Zafiro `#7aa2f7`):** Órdenes recibidas en mostrador que esperan inicio de trabajo (`recibido`). Coincide con la primera columna de taller.
  - **En Producción (Ámbar `#e0af68`):** Órdenes en máquinas de impresión, ploteo o mesa de corte (`en_produccion`). Coincide con la segunda columna de taller.
  - **Listos para Retiro (Esmeralda `#73daca`):** Órdenes terminadas y empaquetadas que esperan ser retiradas por el cliente (`listo`).
  - **Total de Trabajos Activos:** Suma exacta de los tres estados en proceso.
- **Sensación Táctil Nativa (Micro-interacciones Emil Kowalski):** Todas las tarjetas y botones del sistema cuentan con compresión táctil física instantánea (`scale(0.97)` en `:active`) y optimización `touch-action: manipulation`, eliminando el retardo de 300ms en tablets operativas.

---

## 2. Perfil Mostrador / Recepción (Registro y Cobranza)

### Registrar una Nueva Orden de Trabajo (< 2 minutos)

1. Presiona el botón **"Nuevo pedido"** (o navega a `/pedidos/nuevo`).
2. **Selecciona o crea el cliente (Selector Inteligente):**
   - Escribe en el buscador predictivo para filtrar al instante por nombre o número de teléfono.
   - Si es nuevo, pulsa el botón integrado "Registrar Nuevo Cliente", ingresa sus datos y queda seleccionado automáticamente.
3. **Agrega los trabajos a realizar (Desanidado Limpio con Divisores Horizontales):**
   - El desglose de renglones prescinde de recuadros o tarjetas anidadas (_no card-in-a-card_), presentando los ítems delimitados por separadores sutiles de alta legibilidad.
   - Selecciona el servicio desde el selector interactivo (ej. Vinil Adhesivo, Pendón, Talonarios).
   - Ingresa dimensiones (ancho × alto en metros o cm) y acabados (ojetes, laminado, corte).
   - Coloca la cantidad y el precio unitario pactado en USD.
   - Presiona `+ Agregar otro ítem` para incorporar trabajos adicionales con feedback táctil inmediato.
4. **Registra el abono inicial y selecciona la tasa adecuada:**
   - Puedes cobrar en **USD efectivo** o **Bolívares (Pago Móvil / Transferencia)**.
   - Si el cobro es en Bs, el sistema aplica la tasa oficial del día automáticamente.
   - **Ciclo Diario de Tasas y Corte a las 12:00 a. m.:**
     - **Tarde (4:00 PM - 11:59 PM):** El BCV publica la tasa de mañana y se resalta en ámbar en el Sidebar. El operador tiene la opción de revisarla y aplicarla voluntariamente en `/tasas`.
     - **Post-Medianoche (12:00 a. m. en adelante):** Si el operador no la aplicó manualmente antes de las 11:59 PM, el sistema la auto-adopta y guarda en la base de datos de forma obligatoria e inmediata al primer acceso, protegiendo el margen del taller sin depender de la memoria del personal.
5. Haz clic en **"Crear Pedido"** e imprime la **Comanda Técnica**.

### Buscadores Unificados y Gestión de Pedidos con Vista Dividida (`/pedidos` y `/clientes`)

- **Buscador Moderno Unificado con Atajo `/`:** En las pantallas de Pedidos y Directorio de Clientes se cuenta con una barra de búsqueda integrada tipo píldora. Al presionar `/` en el teclado se enfoca instantáneamente el campo, con botón de limpieza inmediata `X`.
- **Filtros Segmentados por Estado Operativo:** Encima del listado se integran pestañas segmentadas (`Todos`, `Recibidos`, `En Producción`, `Listos`, `Entregados`) con contadores numéricos en vivo, permitiendo filtrar pedidos en memoria al instante sin recargas de página.
- **Topología de Vista Dividida Asimétrica (Master-Detail 5:7):**
  - **Panel Izquierdo (5 columnas):** Lista interactiva de órdenes con tarjetas compactas táctiles (`active:scale-[0.98]`). Muestra el número correlativo `#ORD-XXXX`, estado actual, cliente, resumen financiero (`100% Pagado`, `Abonado`, `Resta $X`), fecha de ingreso y cantidad de ítems.
  - **Panel Derecho (7 columnas — Ficha Viva):** Al seleccionar cualquier orden de la izquierda, la derecha despliega al instante su ficha técnica completa:
    - **Cabecera e Identidad:** Número de orden en grande, estado, fecha exacta Caracas, acceso directo a Comanda Técnica y enlace a WhatsApp del cliente.
    - **Mini-KPIs Financieros:** 3 cuadrantes limpios con Total Orden (USD y Bs a tasa fijada), Total Abonado y Saldo Pendiente con badge de certeza de cobro.
    - **Especificaciones Técnicas y Renglones:** Desglose pormenorizado de servicios, dimensiones calculadas en m², acabados y notas de producción.
    - **Botonera Operativa Integrada:** Botón para avanzar estado de producción a un toque, notificación directa por WhatsApp para avisar retiro y controles gerenciales de auditoría y anulación.
- **Experiencia Móvil y Tabletas (< 1024px):** En pantallas táctiles compactas, el sistema muestra la lista por defecto. Al tocar una orden, se abre la Ficha Viva a pantalla completa con el botón táctil superior `← Volver a lista de órdenes` (área táctil >= 44px).
- **Paginación Inteligente:** Las listas muestran **25 registros por página** con navegación por cursor (`[ Siguiente → ]` y `[ ← Inicio ]`).

---

## 3. Perfil Taller / Producción (Impresión y Acabados)

### Operar el Tablero Kanban (`/taller`)

El tablero de taller está diseñado para pantallas táctiles y uso con una sola mano:

1. **Columna "Por Iniciar":**
   - Muestra las órdenes entrantes ordenadas por urgencia.
   - Escanea el código de barras o pulsa **"Iniciar Producción"** cuando cargues el rollo/material.
2. **Columna "En Producción":**
   - Indica trabajos que están en máquina o en mesa de acabado.
   - Al finalizar corte, laminado y empaque, pulsa **"Marcar Listo"**.
3. **Notificación al Cliente (WhatsApp Refinado):**
   - Al pasar a "Listo", aparece el botón sobrio en tono esmeralda **"WhatsApp"**. Pulsa para abrir el chat con el mensaje preformateado de retiro y saldo pendiente, sin colores saturados que distraigan.
4. **Columna "Listo para Retiro" y Regla Estricta de Entrega con Saldo Cero:**
   - **Regla Estricta del Sistema:** Un pedido NO puede entregarse si tiene saldo pendiente (`saldo > 0`). El sistema bloquea de raíz cualquier intento de entrega con deuda para evitar fugas de caja.
   - **Pedidos con Saldo Pendiente:** El botón de acción se muestra como `[ 💵 Cobrar Saldo y Entregar ]`. Al presionarlo, se abre un modal rápido (≤ 3 segundos) prellenado con el saldo exacto en USD y su equivalente en Bs a la tasa del pedido. Permite elegir la moneda, registrar el comprobante/referencia (Efectivo, Pago Móvil, etc.) y liquidar la deuda registrando la entrega de inmediato.
   - **Pedidos 100% Saldados:** Muestra el botón directo `[ 📦 Entregar al Cliente ]`.
5. **Diseño de Tarjetas con Franja de Estado (_Status Stripe_):**
   - Las tarjetas de taller en ambos temas (claro y oscuro) comparten una superficie neutra limpia (`#ffffff` / `#1a1b26`), delimitadas por una franja lateral izquierda de 4px que identifica el estado operativo de un vistazo (azul para _Por Iniciar_, ámbar para _En Producción_, esmeralda para _Listo para Retiro_), eliminando el cansancio visual y garantizando lectura periférica instantánea en pantalla táctil.
6. **Historial de Pedidos en Ficha de Cliente (`/clientes/[id]`):**
   - En pedidos ya entregados, el sistema **nunca muestra el botón de cobro por WhatsApp**, dado que la orden se encuentra completamente saldada al momento del despacho físico.

---

## 4. Gestión del Catálogo de Servicios (`/servicios`) — Perfil Gerencial

### Prioridad en Catálogo y Disponibilidad

- **Prioridad en Catálogo (Posición):** Define el orden numérico en el cual se lista cada servicio en los selectores al crear pedidos (`/pedidos/nuevo`). Los números más bajos (1, 2, 3...) aparecen primero, permitiendo priorizar los productos más vendidos.
- **Servicio Activo en Catálogo (Baja Lógica):** Al desmarcar esta casilla, el servicio se oculta del selector de nuevas órdenes sin eliminar ni afectar las órdenes históricas que lo hayan utilizado.
- **Eliminación Segura vs. Protección de Integridad:**
  - **Servicios sin órdenes vinculadas (0 pedidos):** Muestra el botón `[ Eliminar servicio definitivamente ]`, permitiendo su borrado físico permanente de la base de datos (ideal para servicios de prueba o creados por error).
  - **Servicios con pedidos asociados:** El botón de eliminación se oculta y el sistema muestra un recuadro informativo de **Protección de Integridad Histórica**, indicando el número exacto de pedidos asociados y recordando que para retirarlo del menú basta con desmarcar la casilla de "Servicio Activo".

---

## 5. Gestión y Dinámica de Tasas de Cambio (`/tasas`) — Operador & Gerencia

### Ciclo Diario y Doble Vigencia del BCV

En Venezuela, el Banco Central publica la tasa oficial bajo el siguiente ciclo operativo:

1. **Jornada Regular (Lunes a Jueves):**
   - **En la mañana:** Rige la tasa fijada para el día hábil en curso (vigencia legal desde las 12:00 a. m. de hoy).
   - **En la tarde (3:30 p. m. a 5:30 p. m.):** El BCV publica la tasa oficial del día siguiente.
2. **Fin de Semana y Días Feriados (Viernes a Domingo):**
   - El viernes por la tarde, el BCV emite la tasa que entrará en vigencia legal el **lunes de la semana siguiente**.
   - Durante el sábado y domingo, **la tasa de viernes permanece plenamente vigente y activa** para facturar y cotizar.
   - El sistema reconoce inteligentemente el fin de semana y no muestra textos equívocos como "Hoy" en sábado, sino **`Vigente (Fin de semana)`** o **`Vigente • DD/MM/AAAA`**.
   - La tasa futura del lunes se muestra como **`Programada (Lunes)`** o **`Lunes, DD/MM/AAAA (Próx. Día Hábil)`**.

### Estados en el Histórico de Tasas

Al consultar `/tasas`, la tabla del histórico clasifica cada registro con un estado visual explícito y consciente del calendario:

- 🟢 **Vigente (Hoy):** La tasa oficial activa para la jornada en curso entre semana.
- 🟢 **Vigente (Fin de semana):** La tasa activa fijada el viernes que rige durante sábado y domingo.
- 🟡 **Programada (Mañana):** La tasa oficial emitida entre semana para el siguiente día hábil.
- 🟡 **Programada (Lunes / Próx. Día Hábil):** La tasa oficial emitida el viernes para el inicio de la semana siguiente.
- ⚪ **Histórica:** Tasas de fechas pasadas conservadas inmutablemente para auditoría de pedidos y pagos previos.

### ¿Cómo aplicar o utilizar la tasa del día siguiente?

- **Paso 1:** Al final de la tarde, haz clic en **"Consultar Tasas BCV en Vivo"**.
- **Paso 2:** Si el BCV ya publicó para la siguiente jornada, el botón indicará dinámicamente el día exacto: ej. **"Programar Bs. XXX.XXXX para Lunes (Día Hábil)"** o **"para Mañana (Día Hábil)"**. Al pulsar el botón, la tasa queda registrada en la base de datos con inicio a las 12:00 a. m.
- **Paso 3 (Opcional):** Si necesitas cotizar un pedido usando esa tasa anticipada, ve a `/pedidos/nuevo` y activa la píldora en el selector interactivo de tasa.
- **Paso 4 (Automático):** Al llegar las 12:00 a. m. de la fecha programada, el sistema promueve automáticamente esa tasa como la nueva tasa **Vigente** para todo el sistema sin intervención humana.

> 💡 **Sincronización Automática en Segundo Plano (Cron Job):**  
> Aunque ningún operador o administrador esté conectado al sistema, una tarea automática se ejecuta a las 6:30 p. m. y a las 12:05 a. m. para registrar la tasa oficial directamente en la base de datos de Supabase. El botón en `/tasas` queda disponible como respaldo inmediato para forzar una sincronización manual al instante.

---

## 6. Perfil Gerencial / Administración (Finanzas y Control)

### Widget de Tasas Referenciales BCV (Barra Lateral)

- En la barra lateral se ubica el widget interactivo con dos acordeones independientes:
  - **Tasa Activa:** Muestra `Hoy, DD/MM/AAAA` entre semana, o `Vigente • DD/MM/AAAA` en fines de semana para USD y EUR con indicador verde esmeralda.
  - **Tasa Siguiente:** Muestra `Mañana, DD/MM/AAAA` o el día de la semana correspondiente (ej. `Lunes, DD/MM/AAAA`) con indicador ámbar.
- Los acordeones **memorizan su estado abierto o cerrado** en el navegador (`localStorage`) al navegar entre cualquier página del sistema.

### Cuentas por Cobrar (`/cuentas-por-cobrar`)

- Monitorea los saldos vencidos organizados en 4 tramos de antigüedad:
  - 0 a 7 días, 8 a 15 días, 16 a 30 días, más de 30 días.
- Haz clic en **"Recordatorio WhatsApp"** para enviar cobranza formal con un solo toque.

### Reportes y Exportación (`/dashboard`)

- Revisa ingresos consolidados en USD y Bs.
- Pulsa **"Descargar CSV"** para abrir en Excel o **"Imprimir / Guardar PDF"** para reportes ejecutivos.
- En caso de cancelaciones, usa **"Anular Pedido"** ingresando el motivo obligatorio para la auditoría inmutable.

---

## 7. Conmutador de Tema (Modo Claro / Modo Oscuro Tokyo Night)

- **Ubicación del Conmutador:**
  - **En Computadora / Tablet:** En la parte superior de la barra lateral (Sidebar), donde anteriormente figuraba la versión del sistema, ahora se encuentra el botón interactivo con icono de **Sol / Luna** (`Sun` / `Moon`).
  - **En Teléfono Móvil:** En la barra superior junto al botón del menú hamburguesa.
  - **Ubicación de la versión del sistema:** La versión `v1.0.0` se ubica discretamente al pie de la barra lateral junto al correo de sesión.
- **Paleta Tokyo Night:** Al activar el modo oscuro, la aplicación adopta tonos nocturnos azulados (`#16161e` de fondo, `#1a1b26` en superficies y `#1f202c` en botones interactivos) para un descanso visual prolongado y un contraste nítido de lectura.
- **Persistencia Inmediata:** La preferencia se almacena en tu navegador. Al recargar la página o volver al día siguiente, el sistema mantendrá tu tema sin parpadeos.

---

## 8. Lectura Visual y Flujo Táctil en Taller de Producción (`/taller`)

En el tablero de producción, cada tarjeta comunica su estado actual mediante el **color de fondo de la tarjeta**, mientras que los botones de avance son sobrios y neutrales:

1. **🔵 Tarjeta con Tinte Azul Zafiro (Por Iniciar / Recibido):**
   - Indica que la orden está en espera de arrancar en máquinas.
   - Botón neutral: **`[ ▶ Iniciar Producción ]`** (1 solo toque para pasar a máquinas).
2. **🟡 Tarjeta con Tinte Ámbar (En Producción):**
   - Indica que el trabajo está actualmente imprimiéndose o ensamblándose.
   - Botón neutral: **`[ 🖨 Listo para Retiro ]`** (con icono de impresora).
   - Botón secundario discreto: _Revertir a recibido_ si hubo una detención justificada.
3. **🟢 Tarjeta con Tinte Esmeralda (Listos para Retiro):**
   - El trabajo está terminado y empacado en mostrador.
   - Botón directo de **`[ Avisar por WhatsApp ]`** para notificar al cliente.
   - **Si tiene saldo pendiente:** Botón prioritario neutral **`[ 🪙 Cobrar Saldo y Entregar ]`** (icono de monedas en mano), que abre la calculadora de cobro en Bs o USD antes de entregar.
   - **Si el saldo es $0.00:** Botón neutral **`[ 📦 Entregar al Cliente ]`** (icono de paquete verificado).
4. **Acceso Rápido desde la Pantalla de Inicio (Home):**
   - Las 4 tarjetas de resumen del taller en la página principal ahora son interactivas: al hacer clic en cualquiera de ellas ("Activas en Taller", "Por Iniciar", "En Producción", "Listos para Retiro"), viajarás directamente al taller con ese filtro preseleccionado.

---

## 9. Sistema de Diseño Integral Tokyo Night y Selectores Universales (Fase 34)

A partir de la versión v1.0.0, la experiencia visual de APSys fue unificada transversalmente bajo el estándar de diseño **Tokyo Night**:

1. **Unificación Estricta del Azul Zafiro (`#7aa2f7`):**
   - El color azul utilizado en la tarjeta "Por Iniciar" del Home es **exactamente el mismo** utilizado en los accesos de "Gestión de Pedidos", la tasa informativa del Euro BCV, los checks de selección y los anillos de foco de la interfaz. Esto elimina cualquier confusión visual o disparidad entre pantallas.
2. **Selector Universal Inteligente (`CustomSelect`):**
   - Al registrar pedidos o seleccionar clientes y servicios, el nuevo selector desplegable ofrece:
     - Búsqueda en tiempo real por nombre o teléfono sin perder el contexto.
     - Botón directo para registrar clientes nuevos sin abandonar el pedido en curso.
     - Enfoque visual nítido con el azul oficial Tokyo Night, sin bordes verdes desentonados.
     - Navegación táctil ágil adaptada para tablets de mostrador y teléfonos móviles.
3. **Consistencia en Todas las Pantallas:**
   - La barra lateral (Sidebar), el widget de tasas BCV, el pie de usuario, las listas de clientes, catálogo de servicios, comanda técnica, paneles de cobranza y reportes financieros comparten ahora la misma armonía cromática (`#16161e` en fondos, `#1a1b26` en tarjetas, `#1f202c` en controles interactivos y `#24283b` en divisiones), ofreciendo una apariencia profesional, moderna y libre de saturación visual.
4. **Barras de Progreso Canónicas:**
   - Tanto las barras de participación y demanda por servicio en _Rotación_ como la barra acumulativa de vencimiento de cartera (_Aging_) en _Cuentas por Cobrar_ comparten los mismos tokens cromáticos (Azul Zafiro `#7aa2f7`, Ámbar `#e0af68`, Naranja `#ff9e64` y Rojo `#f7768e` en modo oscuro, con contraste calibrado en modo claro).
5. **Navegación Fluida y Retención de Scroll en Menú Lateral:**
   - Al desplazarse por la barra lateral para acceder a módulos inferiores como _Rotación de Servicios_ o _Cuentas por Cobrar_, el menú retiene de forma continua su posición exacta de desplazamiento entre navegaciones, evitando molestos saltos a la parte superior.
6. **Tarjetas de Métricas e Indicadores Homogéneos:**
   - Todas las tarjetas de métricas cuantitativas (KPIs) en la página de Inicio, el Dashboard de Ingresos, Cuentas por Cobrar y Rotación comparten exactamente la misma anatomía visual, superficie neutra y jerarquía tipográfica audaz, asegurando que el color resalte exclusivamente la información operativa relevante.

---

## 10. Paleta de Comandos Global (`Ctrl + K`), Filtros de Píldoras y Directorio (Fase 43)

1. **Paleta de Comandos Instantánea (`Ctrl + K` / `Cmd + K`):**
   - Desde cualquier pantalla de la aplicación puedes presionar `Ctrl + K` (o pulsar el acceso en la barra lateral o cabecera móvil) para desplegar la paleta de comandos.
   - Permite saltar en milisegundos a _Nueva Orden_, _Tablero de Taller_, _Directorio de Clientes_, _Cuentas por Cobrar_, _Tasas BCV_ y _Dashboard Financiero_.
   - Cuenta con navegación completa por flechas (`↑` y `↓`), selección con `Enter` y cierre con `Escape`, con bloqueo de desplazamiento de fondo para una experiencia fluida.
2. **Conmutadores de Filtro en Píldoras Homogéneas:**
   - Los selectores de período ("Hoy", "Esta semana", "Este mes", "Todo") en el Dashboard y Rotación de Servicios, así como los filtros de antigüedad en Cuentas por Cobrar y las alertas de Recordatorios comparten idéntica altura, tamaño de tipografía, pista oscura unificada y micro-animación al tacto.
3. **Navegación Ágil en Directorio de Clientes:**
   - Al explorar clientes en `/clientes`, el clic sobre la tarjeta de un cliente abre su historial con una transición suave y elegante, eliminando el rebote excesivo en pantallas de escritorio.
4. **Conmutador de 3 Vistas en Directorio de Clientes:**
   - En la parte superior de `/clientes` puedes alternar en vivo entre:
     - **Tabla:** Ideal para gerencia y mostrador con alta densidad de información (avatar, teléfono, órdenes, gasto total y notas).
     - **Cuadrícula:** Fichas de contacto independientes con chips de cliente recurrente, muy cómoda para pantallas táctiles.
     - **Vista Dividida:** Panel estilo CRM que permite seleccionar un cliente a la izquierda e inspeccionar a la derecha sus KPIs y últimas 5 órdenes de trabajo sin recargar la página.
5. **Cockpit Operativo en Inicio:**
   - La página principal ahora funciona como un centro de mando en vivo:
     - Muestra las órdenes activas y listas para retiro con saldo restante, botón directo de WhatsApp y acceso a la comanda técnica.
     - Muestra el feed de cobranzas recientes en bolívares y dólares con fecha y hora oficial de Caracas.

---

## 11. Escala Tipográfica Universal de KPIs y Ficha Viva en Directorio de Clientes (Fase 45)

1. **Estandarización Tipográfica y Cero Microfuentes:**
   - Se unificó el tamaño tipográfico de todas las tarjetas de métricas cuantitativas (KPIs) en todo el sistema.
   - Las tarjetas en páginas completas (Inicio, Dashboard Financiero, Cuentas por Cobrar) utilizan una escala de impacto visual legible (`text-2xl sm:text-3xl font-extrabold`), mientras que los paneles de inspección lateral y vistas divididas utilizan una escala compacta de alta densidad (`text-xl font-bold font-mono`), eliminando variaciones arbitrarias de tamaño.
   - Se erradicaron las micro-fuentes menores a 10px (`text-[9px]`), garantizando legibilidad óptima en monitores de alta resolución y pantallas portátiles.

2. **Vista Dividida Definitiva en Directorio de Clientes (`/clientes`):**
   - La **Vista Dividida** es ahora la experiencia de navegación predeterminada al ingresar a `/clientes`.
   - **Columna Izquierda (Lista de Contactos):** Permite explorar y buscar rápidamente a los clientes mostrando su nombre, teléfono con enlace directo a WhatsApp, contador de órdenes y gasto acumulado.
   - **Columna Derecha (Ficha Viva de Inspección):**
     - Muestra de inmediato los 3 indicadores clave del cliente: Facturado total, Órdenes registradas y Ticket Promedio.
     - **Pestaña "Órdenes de Trabajo":** Despliega el historial de trabajos recientes con número de orden, fecha oficial de Caracas, monto total y badge de estado.
     - **Pestaña "Editar Datos y Notas":** Permite modificar el nombre, teléfono y notas operativas del cliente en caliente, guardando los cambios al instante mediante Server Action sin recargar la página ni perder la selección actual.
     - **Acción Rápida Principal:** Botón directo **`+ Nueva Orden`** (que abre el formulario con el cliente ya asignado) junto con el acceso directo a WhatsApp.
     - **Comanda Técnica a 1 Clic:** En cada fila de órdenes de trabajo, el botón **`[ Comanda ]`** abre la comanda de producción de esa orden.

3. **Experiencia Móvil y Pantallas Táctiles (< 1024px):**
   - En teléfonos móviles y tablets verticales, la interfaz se adapta automáticamente a un flujo touch-native:
     - La lista de contactos ocupa el 100% del ancho para máxima facilidad de exploración táctil.
     - Al pulsar cualquier contacto, la vista conmuta suavemente al panel de detalle del cliente.
     - Incluye una barra superior con el botón prominente **`← Volver a lista de contactos`** con altura mínima de 44px (`min-h-[44px]`), manipulación táctil inmediata (`touch-action: manipulation`) y micro-escalado físico al tacto (`:active:scale-[0.98]`).
     - Todos los campos de entrada de texto tienen una fuente base de 16px en móvil, previniendo el comportamiento de zoom automático indeseado en dispositivos iOS (Safari).

4. **Depuración de Textos de Requisitos Técnicos (`RF-XX`):**
   - Se eliminaron todos los códigos de requerimientos funcionales técnicos `(RF-03, RF-09, RF-10, RF-11, RF-12, RF-13, RF-14, RF-15, RF-16, RF-18, RF-19)` visibles para el usuario en cabeceras, subtítulos y ventanas modales de todo el sistema, dejando descripciones funcionales limpias y directas orientadas al operador.

5. **Retorno Contextual Inteligente en la Comanda Técnica:**
   - Al abrir una comanda técnica desde cualquier punto de la aplicación, el botón superior de retorno sabe exactamente de dónde vienes y se adapta dinámicamente:
     - Si vienes de **Clientes**: muestra **`← Volver a Clientes`** y te regresa a la vista de clientes sin perder tu flujo.
     - Si vienes de **Taller**: muestra **`← Volver al Taller`**.
     - Si vienes de **Inicio**: muestra **`← Volver a Inicio`**.
     - Si vienes de **Pedidos** o entraste directamente por enlace: muestra **`← Volver a Pedidos`**.

---

## 12. Rediseño Integral de la Comanda Técnica e Impresión Dual (Fase 46)

1. **Barra de Herramientas Operativa y Control de Salida:**
   - En la parte superior de la comanda técnica (`/comanda/[id]`), los controles se unificaron bajo el estándar de diseño Tokyo Night:
     - **Botón Canónico de Retorno:** Botón con relieve y borde sutil (`variant="outline"`) que adapta su texto y destino contextualmente según la pantalla de origen (`← Volver a Clientes`, `← Volver al Taller`, etc.).
     - **Selector Segmentado de Formato:** Pestañas oficiales de 42px para alternar en tiempo real entre **`Hoja A4`** (recomendado para mesa de trabajo y producción) y **`Ticket 80mm`** (para ticketera térmica de mostrador o grapar al pedido terminado).
     - **Indicador de Tasa BCV:** Muestra la tasa oficial fijada al momento del pedido para cálculo transparente en bolívares.
     - **Botón Primario de Impresión:** Dispara el diálogo del sistema con configuración automática de márgenes y tamaño de papel.

2. **Previsualización de Mesa de Trabajo (Digital Workspace):**
   - **Formato Hoja A4:** Simula un documento formal sobre un plano de trabajo con elevación de papel y sombra suave. Presenta:
     - Identificación formal de la empresa y número de orden con badge de estado.
     - Bloque dual de trazabilidad: código de barras Code 128 (para pistolas láser USB de recepción/corte) y código QR vectorial (para escaneo móvil de operarios en taller).
     - Ficha de cliente con teléfono y enlace directo a WhatsApp.
     - Matriz técnica de trabajos con badges de alta legibilidad para **Medidas (Ancho x Alto)** y **Acabados Técnicos**, previniendo errores de confección.
     - Resumen financiero con desglose de abonos y caja de certeza: sello de **"TOTALMENTE CANCELADO — MATERIAL AUTORIZADO PARA ENTREGA"** si el saldo es $0, o desglose en USD y Bs con tasa congelada si hay saldo pendiente al retiro.
   - **Formato Ticket 80mm:** Simula con precisión un recibo térmico de 80 mm de ancho (~320px) con tipografía monoespaciada auténtica, separadores de corte y códigos optimizados para impresión continua en impresoras POS-80.

3. **Impresión Física Automatizada (`@media print`):**
   - La página inyecta reglas dinámicas de impresión según el formato elegido: `@page { size: A4 portrait; margin: 8mm; }` para A4 y `@page { size: 80mm auto; margin: 2mm; }` para Ticket.
   - Todo elemento digital interactivo (barra de herramientas, botones, selectores) se oculta automáticamente (`no-print`), enviando a papel un documento 100% monocromático de máxima nitidez.

---

## 13. Unificación Master-Detail 5:7, Abonos Inline y Deshacer Instantáneo (Bloque 3)

Para ofrecer el mismo flujo ágil sin cambios bruscos de página en todos los módulos operativos y gerenciales:

1. **Vista Dividida 5:7 en Servicios, Recordatorios y Cuentas por Cobrar:**
   - **Catálogo de Servicios (`/servicios`):** Muestra a la izquierda el catálogo ordenado por prioridad (`#1`, `#2`…) con buscador y pestañas `Todos / Activos / Inactivos`. Al tocar un servicio, el panel derecho permite a gerencia editar nombre, prioridad o estado activo directamente sin recargar la página, y confirma cualquier eliminación definitiva mediante un cuadro modal seguro.
   - **Recordatorios 48–72 h (`/recordatorios`):** Lista a la izquierda las órdenes listas más antiguas y despliega a la derecha las piezas almacenadas en taller junto a la **vista previa exacta del mensaje de WhatsApp** antes de enviarlo en 1 toque.
   - **Cuentas por Cobrar (`/cuentas-por-cobrar`):** Unifica el filtro de antigüedad (_Aging_) en una sola tarjeta interactiva y abre a la derecha el inspector de cobranza con el saldo en USD/Bs, vista previa del mensaje formal de WhatsApp y el botón **`Registrar Abono`** inline.
2. **Abonos Directos y Creación Rápida de Clientes sin Perder Contexto:**
   - Desde la ficha viva de **`/pedidos`** o desde **`/cuentas-por-cobrar`**, pulsa **`Registrar Abono`** para abonar en USD o Bolívares al instante sin salir del listado.
   - Al registrar una **Nueva Orden (`/pedidos/nuevo`)**, el botón **`Nuevo Cliente`** abre un modal rápido en la misma pantalla: el nuevo contacto se guarda (con alerta si el teléfono ya existe) y queda seleccionado sin perder los ítems que ya habías cargado.
   - Si ingresas a Nueva Orden desde la ficha de un cliente en **`/clientes`**, ese cliente llega preseleccionado automáticamente.
3. **Notificaciones Toast con "Deshacer" en Taller y Pedidos:**
   - Al avanzar o retroceder el estado de una orden en **`/taller`** o **`/pedidos`**, aparece una notificación discreta en la esquina inferior con el botón **`Deshacer`** durante 5 segundos por si ocurrió un toque accidental en tablet o móvil.
4. **Ficha Completa en Clientes e Histórico Compacto de Tasas:**
   - **`/clientes`** integra directamente el badge de recurrencia (`VIP`, `Recurrente`, `Nuevo`, `Inactivo`), el **Saldo por Cobrar** real y el botón para desplegar el historial completo cuando un cliente supera 8 órdenes.
   - **`/tasas`** muestra por defecto las últimas 10 vigencias BCV con un botón para expandir el histórico completo cuando se requiera auditoría extendida.

