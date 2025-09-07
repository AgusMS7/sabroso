# Rubros (Categorías de artículos) – Guía de diseño y uso

Este documento detalla el diseño unificado y la implementación de las vistas de Rubros (rubro de artículos/categorías) en el front-end.

## Índice
- Rutas y navegación
- Encabezados unificados
  - Listado (ABM) – ABMPageHeader
  - Crear/Editar – ABMFormHeader
  - Detalle – ABMFormHeader (solo volver)
- Listado (ABMRubros): filtros, tabla, ordenamiento, paginación
- Detalle de rubro
- Crear/Editar rubro
- Eliminación con confirmación (popup)
- Servicios y contratos usados
- Estilos y convenciones

---

## Rutas y navegación
Archivo: `sabroso-front/src/routes/ABMRoutes/RubroArticuloRoutes.tsx`

Rutas relevantes:
- Listado: `/employee/ABM/RubroArticulos`
- Detalle: `/employee/ABM/RubroArticulos/:id`
- Crear: `/employee/ABM/RubroArticulos/newRegister`
- Editar: `/employee/ABM/RubroArticulos/edit/:id`

Navegación de retorno:
- En el listado, el botón Volver redirige al dashboard de empleados: `/employee`
- En Detalle, Crear y Editar, el botón Volver redirige al listado de rubros

---

## Encabezados unificados
Se usan componentes reutilizables para mantener consistencia visual.

### Listado (ABM) – ABMPageHeader
Archivo: `sabroso-front/src/components/ABM/Common/ABMPageHeader.tsx`

- Botón Volver a la izquierda (en listado se configuró con `backPath="/employee"`)
- Título, subtítulo, icono
- Indicador de sucursal activa y total de elementos mostrados
- Campo de búsqueda y toggle de filtros
- Botón de “Nuevo” a la derecha (cuando corresponde)

Uso en listado: `ABMRubros.tsx`

### Crear/Editar – ABMFormHeader
Archivo: `sabroso-front/src/components/ABM/Common/ABMFormHeader.tsx`

- Botón Volver a la izquierda
- Título + icono
- Botón Guardar a la derecha

Parámetros clave: `title`, `backPath`, `onSave`, `icon`, `saving`.

### Detalle – ABMFormHeader (solo volver)
Archivo: `sabroso-front/src/components/ABM/Details/RubroArticuloDetail.tsx`

- Se usa `ABMFormHeader` con `hideRight` para no mostrar el botón derecho
- Solo muestra botón Volver y el título
- No muestra información de sucursal ni línea divisoria adicional

---

## Listado (ABMRubros): filtros, tabla, ordenamiento, paginación
Archivo: `sabroso-front/src/components/ABM/Tables/ABMRubros.tsx`

Carga de datos:
- Servicio: `RubroArticuloService.getRubrosArticulosPaginated(page, limit, search, token)`
- Debounce de búsqueda: 300ms
- Manejo de loading general y loading al cambiar de página

Encabezado en listado:
- `title="Gestión de Rubros"`, `subtitle="Categorías de artículos"`, `icon=faTags`
- `backPath="/employee"`
- `addLink` hacia crear rubro
- `totalLabel` dinámico con conteos
- Búsqueda por texto (`onSearchChange`)
- Filtros: selector "Tipo" con opciones: Todos | Solo raíz | Con padre

Tabla:
- Columnas: ID | Denominación | Padre | Artículos | Acciones
- Ordenamiento por columnas (botones en el head):
  - `id` (alfanumérico), `denominacion` (localeCompare es), `padre` (denominación del padre), `articulos` (número)
  - Alterna `asc`/`desc` al clicar la misma columna
  - Iconografía: faSort (inactivo, gris), faSortUp/faSortDown (activo, cian). El icono inactivo siempre se muestra en gris, no desaparece
  - Indicación visual: el texto de la columna activa se pinta en cian
- Filas resaltadas en hover y estilos para registros eliminados (opacidad/fondo)

Acciones por fila:
- Ver (navega a Detalle)
- Editar (navega a Editar)
- Eliminar (abre popup de confirmación, ver sección “Eliminación”)

Paginación:
- Componente: `PaginationControls`
- Props: `currentPage`, `totalPages`, `onPageChange`, `totalItems`, `itemsPerPage`

Tabla Categorías:
- Columnas: ID | Imagen | Denominación | Categoría Padre | Fecha Alta | Estado | Acciones
- Ordenamiento por columnas (clic en encabezados): ID, Denominación, Padre, Fecha, Estado
- Iconos: faSort (gris, inactivo), faSortUp/faSortDown (cian, activo). Nunca se oculta el icono
- El texto de la columna activa se pinta en cian

---

## Detalle de rubro
Archivo: `sabroso-front/src/components/ABM/Details/RubroArticuloDetail.tsx`

Encabezado:
- `ABMFormHeader` con `hideRight` (solo botón Volver)
- `backPath` al listado de rubros

Contenido:
- Tarjetas informativas en grid (sin líneas divisorias): ID, Denominación, Rubro Padre
- Sección de subrubros (si existen): lista simple con icono y nombre

Datos:
- `getOne` al endpoint `rubros-articulos/:id`

---

## Crear/Editar rubro
Archivo: `sabroso-front/src/components/ABM/AddOrUpdate/RubroArticuloAddOrUpdate.tsx`

Encabezado:
- `ABMFormHeader` con botón Guardar y Volver
- `title` dinámico: "Nuevo Rubro" | "Editar Rubro"

Formulario:
- Denominación (requerida)
- Rubro Padre (selector mediante `CategoryModal` y botón para quitar)
- Estilos de inputs unificados (tema oscuro)

Persistencia:
- Crear: `RubroArticuloService.createRubroArticulo`
- Actualizar: `RubroArticuloService.updateRubroArticulo`

---

## Eliminación con confirmación (popup)
Componente modal: `sabroso-front/src/components/ABM/Common/RubroDeleteConfirm.tsx`

Integración en listado: `ABMRubros.tsx`
- Reemplaza el botón Eliminar por `<RubroDeleteConfirm ... />`
- Siempre solicita confirmación
- Muestra resumen con chips: cantidad de rubros hijos y cantidad de insumos/artículos asociados (si se dispone de `cantidadArticulos` en fila)
- Si posee hijos y/o insumos:
  - Muestra advertencia: “Se eliminarán también los rubros hijos” y/o “Se eliminarán también los insumos/artículos asociados”
- Si solo hay hijos sin insumos, se muestra el resumen sin detalle adicional
- Al confirmar, llama a `onConfirm` que ejecuta `RubroArticuloService.deleteRubroArticulo` y recarga la página

Obtención de hijos:
- En apertura del modal, consulta `RubroArticuloService.getRubroArticuloById` y cuenta `subRubros.length`

---

## Servicios y contratos usados
Servicio: `sabroso-front/src/API/Services/RubroArticuloService.ts`
- `getRubrosArticulos(page?, token)` – listar
- `getRubrosArticulosPaginated(page, limit, search, token)` – listar paginado con búsqueda
- `getRubroArticuloById(id, token)` – detalle (incluye `subRubros` y `rubroPadre`)
- `createRubroArticulo(data, token)` – crear
- `updateRubroArticulo(id, data, token)` – actualizar
- `deleteRubroArticulo(id, token)` – eliminar (soft delete)

Tipos:
- `RubroArticuloDto`: `{ id, denominacion, rubroPadreId?, rubroPadre?, subRubros?, cantidadArticulos? }`

---

## Estilos y convenciones
- Tema oscuro, colores: `bg-dark-primary`, `bg-dark-surface`, textos `text-text-dark-*`, bordes `border-border-dark-subtle`, acentos `accent-cyan`/`accent-magenta`.
- Encabezados con esquinas redondeadas y borde; botones laterales ocupan toda la altura del contenedor.
- Input de búsqueda con focus-ring cian.
- Filtros embebidos en `ABMPageHeader` mediante `filtersContent`.
- Detalle usa tarjetas en grid para evitar líneas divisorias y mejorar legibilidad.
- Popups con overlay `backdrop-blur-md` y contenedor `shadow-card-dark`.

Diseño unificado (línea visual)
- Objetivo: Unificar todos los ABM (listado, crear/editar, detalle) en un lenguaje visual consistente: esquinas suaves, sombras contenidas y contraste alto en iconografía de acción.
- Triángulos de ordenamiento: ahora deben ser más grandes y visualmente compactos. Usamos iconos apilados (faSortUp/faSortDown) con tamaño aumentado y márgenes verticales negativos para que se vean pegados entre sí y formen un único control visual. Las clases de referencia están en `src/components/ABM/Tables/*` (p. ej. `ABMCategorias.tsx`, `ABMRubros.tsx`).
- Requisito: incluir los triángulos de orden en el encabezado de todas las tablas ABM siempre que tenga sentido (Usuarios, Sucursales, Productos, etc.). Ver ejemplos en `ABMUsuarios.tsx` y `UsuarioManagementTable.tsx` (columnas Usuario/Rol/Estado) y en `ABMSucursales.tsx` (columnas Nombre/Empresa/Estado).
- Indicadores activos: cuando una columna esté activa, el triángulo correspondiente se pinta en `text-accent-cyan` y el texto del encabezado también.
- Popups de bloqueo/advertencia: usar variante `warning` con borde lateral ámbar, icono de advertencia y botón de confirmación ámbar. Este patrón resalta errores de acción (ej. eliminar categoría con productos asociados) sin romper el tema oscuro.
- Fondo azul de las vistas: el `bg-dark-primary` se ajusta a cada contenedor (no full-screen) — mantenemos el fondo azul solo en el área de la vista (p.ej. contenedor `max-w-screen-xl mx-auto`) para evitar extensiones visuales que rompan el layout.
- Clases y nombres: mantener consistencia en nombres de clases y variables. Preferir clases descriptivas y evitar estilos inline.

Notas de implementación
- Buscar en `src/components/ABM/Tables/ABMCategorias.tsx` y `ABMRubros.tsx` para ajustar tamaños de iconos y separación si es necesario.
- El modal de confirmación ahora soporta `variant='warning'` en `src/components/Modal/ConfirmationModal.tsx`.

---

## Referencias rápidas a archivos
- Listado: `src/components/ABM/Tables/ABMRubros.tsx`
- Detalle: `src/components/ABM/Details/RubroArticuloDetail.tsx`
- Crear/Editar: `src/components/ABM/AddOrUpdate/RubroArticuloAddOrUpdate.tsx`
- Encabezado listado: `src/components/ABM/Common/ABMPageHeader.tsx`
- Encabezado formulario/detalle: `src/components/ABM/Common/ABMFormHeader.tsx`
- Popup eliminar: `src/components/ABM/Common/RubroDeleteConfirm.tsx`
- Rutas: `src/routes/ABMRoutes/RubroArticuloRoutes.tsx`
- Servicio: `src/API/Services/RubroArticuloService.ts`
