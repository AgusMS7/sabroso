# Estado del proyecto

Estado verificado sobre el codigo del monorepo. No reemplaza la ficha del portfolio; es la referencia tecnica del repositorio.

| Area | Estado | Notas |
|---|---|---|
| Login con Auth0 | Implementado | Requiere tenant y variables `AUTH0_*` / `VITE_AUTH0_*`. |
| Roles y jerarquia | Parcial | Frontend completo; varios controllers del backend sin guards. |
| Catalogo y ABM | Implementado | Incluye soft delete y tablas de eliminados. |
| Carrito y pedidos | Implementado | Checkout con efectivo y MercadoPago; algunos flujos de prueba. |
| Delivery | Implementado | Integrado desde `new/demo/lean`. |
| Stock e insumos | Parcial | Cargas y calculos; notificaciones de stock sin uso real. |
| Promociones | Parcial | Validacion de vigencia y descuentos; falta pulir casos borde. |
| Facturacion y PDF | Parcial | PDFKit/Puppeteer; rutas de caja/admin con guards. |
| Reportes, ranking y produccion | Parcial | Dashboard y calculadora; datos dependen de la carga. |
| Reservas | No implementado | `reserva.service.ts` vacio; no hay tabla. |
| Tests automatizados | No incluido | Solo el e2e por defecto de Nest. |
| Deploy | No incluido | Se presenta con video y capturas. |
| Build backend | OK | `npm run build` (Nest) verificado 2026-11-28. |
| Build frontend | OK | `npm run build` (Vite) verificado 2026-11-28; bundle principal ~2.47 MB. |
| TypeScript estricto | Deuda | 483 errores en `tsc --noEmit`; `vite build` pasa. |

## Limitaciones conocidas

- `synchronize: true` y ausencia de migraciones.
- CORS abierto, Swagger publico y `POST /seed-data` publico.
- Controllers de ABM/catalogos sin `@UseGuards`.
- Sin tests, CI ni Docker.
- Sin seed completo de catalogo; se carga desde el ABM o con un dump propio.

## Lo que si esta

- Monorepo con historial completo de back y front.
- Roles, guards de frontend, jerarquia y usuarios de prueba.
- Flujo de pedidos con cocina, caja y delivery.
- ABM de catalogo con soft delete.
- Integraciones de Auth0, Cloudinary y MercadoPago.
- Documentacion de arquitectura, modelo y API.
