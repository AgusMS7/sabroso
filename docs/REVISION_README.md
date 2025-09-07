# Revisión: CRUD de Sucursales (Branches) y Problemas de Promociones

Autor: Agustín Sandoval (admin)
Fecha: ${new Date().toISOString()}

## Contexto
- **Alcance Inicial**: Revisar y corregir fallos en los métodos CRUD de Sucursales en el front. Backend se mantiene sin cambios salvo ser necesario.
- **Alcance Expandido**: Investigar y documentar problema con carga de promociones en pestaña "Productos".
- Base de datos de referencia: `sabroso-back/sabroso-db.sql` (backup provisto por el autor).

## Problema 1: CRUD de Sucursales ✅ RESUELTO

### Síntomas reportados:
- "Ver sucursal" (detalle) no funciona.
- "Editar sucursal" no funciona.
- "Eliminar sucursal" no probado; regla de negocio indica que no debe poder eliminarse si quedara solo una sucursal.

### Análisis de causa raíz:
1) **Desfase entre ApiService y SucursalService** - `ApiService` retorna `data` directamente, pero `SucursalService` accedía a `.data`.
2) **Llamado hardcodeado** - Uso de `fetch('http://localhost:3000/api/empresa/info')` en lugar del servicio.
3) **Falta validación de borrado** - No había restricción para evitar eliminar la última sucursal.

### Cambios realizados (front):
1) **SucursalService**: Corregido manejo de respuestas para retornar directamente el resultado de `ApiService`.
2) **SucursalAddOrUpdate**: Reemplazado fetch hardcodeado por `EmpresaService.getEmpresaInfo()`.
3) **ABMSucursales**: Agregado bloqueo de borrado si `totalItems <= 1`.

## Problema 2: Promociones no cargan en pestaña "Productos" 🔍 EN INVESTIGACIÓN

### Síntomas observados:
- Logs muestran que se cargan promociones inicialmente: `"Lomo + bebida"`
- Pero las "promociones adaptadas finales" quedan vacías: `[]`
- Primera promoción detallada es `undefined`

### Datos en base de datos:
```sql
-- Promoción existente en sabroso-db.sql
Promoción ID: 643d070d-29e0-42ed-bd97-bda5fd15df8f
Denominación: "Lomo + bebida"
Precio promocional: 350
Tipo: PRECIO_FIJO
Activa: true
Sucursal: c3f07879-1813-43ce-bfe4-51463fe1d167
Fechas: 2025-09-02 a 2025-09-25 (00:00:00 a 23:59:00)
Detalles:
- 1x Lomo completo (ID: 1c221c4d-3782-4fe6-8f5d-1d5de73ec1b5)
- 1x Coca Cola (ID: a5183b30-698e-44a0-b083-24ea64a1ed05)
```

### Análisis de causa raíz:
1) **Problema de fechas**: La promoción tiene fechas del año **2025** (2025-09-02 a 2025-09-25).
2) **Validación de vigencia**: La función `esPromocionVigente` en `PromocionUtils.ts` compara con la fecha actual.
3) **Filtro activo**: En `SeccionPromociones.tsx` línea 191: `.filter((promo: any) => promo.activa)` elimina promociones no vigentes.

### Logs de flujo:
```javascript
// SeccionPromociones.tsx
SeccionPromociones.tsx:55 📦 Promociones como productos cargadas: [{…}]
SeccionPromociones.tsx:78 📦 Promoción ya en formato correcto: Lomo + bebida
// Aquí se ejecuta esPromocionVigente() y la promoción se marca como no vigente
SeccionPromociones.tsx:193 🎯 Promociones adaptadas finales: []  // ← PROBLEMA
SeccionPromociones.tsx:194 🔍 Primera promoción detallada: undefined
```

### Código relevante:
```typescript
// src/Utils/PromocionUtils.ts línea 127
export const esPromocionVigente = (fechaDesde, fechaHasta, horaDesde?, horaHasta?) => {
  const ahora = new Date(); // ← Fecha actual (probablemente 2024)
  // Compara con fechaDesde: 2025-09-02 → false porque 2024 < 2025
}

// src/components/Promociones/SeccionPromociones.tsx línea 191
.filter((promo: any) => promo.activa); // ← Filtra promociones no vigentes
```

### Soluciones posibles:
1. **Ajustar fechas en BD**: Cambiar 2025-09-02 por fechas actuales (ej: 2024-09-02).
2. **Modo desarrollo**: Agregar flag para mostrar promociones independientemente de fechas.
3. **Validación más permisiva**: Modificar lógica para aceptar promociones con fechas futuras cercanas.

## Pendientes/Decisiones requeridas

### Sucursales:
- ✅ Confirmar regla exacta de borrado: ¿evitar borrar si queda 1 en total o 1 activa?
- ❓ Confirmar `VITE_API_SERVER_URL` real (puerto/host). Logs muestran 3000 pero `main.ts` usa 3001.

### Promociones:
- ❓ **Fechas en DB**: ¿Corregir año 2025 → 2024 en la promoción?
- ❓ **Lógica de validación**: ¿Agregar modo desarrollo para mostrar promociones independientemente de fechas?
- ❓ **Backend**: ¿El endpoint `/promocion/productos` existe y funciona correctamente?

## Configuración actual detectada:
```javascript
// ApiConfig.ts logs
baseUrl: 'http://localhost:3000/api'  // ← Frontend apunta a 3000
frontendUrl: 'http://localhost:5173'

// main.ts backend
const port = process.env.PORT || 3001;  // ← Backend posible en 3001
```

## Verificación requerida:
- [ ] Confirmar puerto real del backend
- [ ] Corregir fechas de promoción en BD 
- [ ] Verificar endpoint `/api/promocion/productos` 
- [ ] Decidir estrategia para validación de fechas en desarrollo

## Archivos modificados:
- `sabroso-front/src/API/Requests/SucursalRequests/SucursalService.ts`
- `sabroso-front/src/components/ABM/AddOrUpdate/SucursalAddOrUpdate.tsx`
- `sabroso-front/src/components/ABM/Tables/ABMSucursales.tsx`
- `sabroso-front/docs/REVISION_README.md` (este archivo)

---

## Proceso de actualización de diseño (Guía rápida)
Este documento registra los pasos seguidos y recomendaciones para replicar la nueva línea de diseño en otras vistas ABM.

1. Objetivo
- Unificar la experiencia de creación/edición (Add/Update) en todos los ABM: header con ABMFormHeader, formularios en 2 columnas responsive, confirmaciones en Volver/Guardar, selectores con modal y botones ícono, y manejo de imágenes con botones iconográficos.

2. Cambios implementados (resumen técnico)
- ABMFormHeader: ahora soporta confirmOnBack y confirmOnSave para mostrar ConfirmationModal cuando corresponda.
- Formularios: se migró el layout a grid 2 columnas (clase: md:grid-cols-2) y helper texts unificados como <p className="text-xs ..."> bajo cada campo.
- Selectores (Categoría / Unidad de Medida): los modales aceptan triggerContent/triggerClassName/iconOnly para mostrar un botón ícono al lado del campo.
- Imagenes: input file oculto + botón seleccionar (faImage) y botón eliminar (faTrash); preview fijo (w-36 h-36) para consistencia.
- Botones: Button.tsx centraliza la presentación; ahora detecta content icon-only y aplica tamaño por defecto más grande (p-3 w-12 h-12).
- ABMIngredientes: la columna "Tipo" tiene min-width para evitar wrap de "Para Elaborar".

3. Checklist para aplicar la línea de diseño a una nueva vista ABM
- Reemplazar header de la vista por <ABMFormHeader ... /> y pasar confirmOnBack/confirmOnSave si corresponde.
- Estructurar el formulario con <form className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">.
- Para campos largos (denominación, descripción) usar md:col-span-2 para ocupar las dos columnas.
- Usar modales CategoryModal / UnidadDeMedidaModal con props triggerContent/iconOnly para botones ícono.
- Reemplazar upload de imagen por el patrón: hidden file input + botón seleccionar (faImage) + botón eliminar (faTrash) + preview fijo.
- Usar ToastAlert para mostrar feedback y notify() para errores/confirmaciones.

4. Cómo propagar los confirm modals a otros ABM
- En cada AddOrUpdate, pasar confirmOnBack y confirmOnSave a ABMFormHeader. Para evitar mostrar confirm cuando no hay cambios, implementar el mismo snapshot/dirty-check que en IngredienteAddOrUpdate.

5. Notas y consideraciones
- Si una vista es sólo de detalle (read-only), no pasar confirmOnBack/confirmOnSave al header.
- Ajustar los tamaños (w-36 / p-3) según la densidad requerida; la configuración actual prioriza accesibilidad y facilidad de interacción en pantallas táctiles.

6. Próximos pasos recomendados
- Aplicar confirmOnBack/confirmOnSave en Rubro y Categoría (ya hecho) y luego propagar a Producto, Promoción, Empresa, Sucursal, etc.
- Añadir tests visuales o storybook para los componentes: ABMFormHeader, Button (icon-only), ImageUpload pattern.

---

Fecha actualización:
