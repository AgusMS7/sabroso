# Caso de estudio: Sabroso

## Contexto

Sabroso nació como trabajo final de la Tecnicatura Universitaria en Programación de la UTN Facultad Regional Mendoza, en 2025. La consigna partió de una idea tipo marketplace; el producto se definió como un sistema de gestión para un restaurante con múltiples sucursales, no como un marketplace multvendedor.

El equipo lo desarrolló en clase, de forma conjunta: Leandro Giménez, Agustín Sandoval y Juliano. Este caso describe el sistema y las decisiones del proyecto, no aportes individuales.

## El problema

Un restaurante con varias sucursales suele operar con piezas separadas: la caja, la cocina, el delivery, una planilla de stock y los canales de pedido. Esa separación produce información duplicada, promociones que no llegan a todas las sucursales y decisiones de producción sin contexto.

La operación necesita una sola fuente para el pedido, el stock, la promoción y la factura. También necesita que cada rol vea solo lo que le corresponde y que cada sucursal conserve sus propias reglas.

## La propuesta

**Sistema de gestión integral para restaurantes con múltiples sucursales: pedidos online y en local, cocina, caja, delivery, stock, promociones y facturación en un solo sistema, con roles operativos.**

Sabroso reúne el ciclo completo:

- El cliente explora el catálogo, arma el carrito y elige entrega o retiro.
- La caja confirma el pedido, cobra y factura.
- La cocina prepara y marca el avance.
- El delivery recibe, entrega y cierra el pedido.
- La administración gestiona catálogo, stock, promociones, usuarios y sucursales.

## Usuarios y roles

| Rol | Qué necesita |
|---|---|
| Cliente | Ver el catálogo, armar el pedido y seguirlo. |
| Cajero | Confirmar, cobrar y facturar. |
| Cocinero | Ver la cola de preparación y la capacidad. |
| Delivery | Ver sus pedidos y completar entregas. |
| Administrador | Configurar el sistema y supervisar la operación. |

La jerarquía de roles permite que un administrador acceda a las funciones de caja, cocina y delivery, mientras que cada rol operativo conserva su vista específica.

## Flujos principales

El pedido atraviesa una máquina de estados: pendiente de pago, pagado, en preparación, pendiente de entrega, en camino, completado, cancelado o nota de crédito. La forma de pago condiciona las transiciones; por ejemplo, un pedido en efectivo puede pasar de pendiente a preparación, mientras que uno de MercadoPago pasa primero por pagado.

La caja descuenta stock al confirmar, no al crear el carrito. La cocina trabaja con una cola y una capacidad estimada. El delivery recibe pedidos asignados y los cierra. La factura conserva la forma de pago y los identificadores de MercadoPago cuando el pago es virtual. El comprobante se genera en PDF.

## Modelo de dominio

El esquema tiene 25 tablas. Las principales separan:

- Identidad: `users`, `cliente`, `delivery`.
- Estructura: `empresa`, `sucursal`, `domicilio`, `domicilio_sucursal`.
- Catálogo: `articulo`, `articulo_manufacturado`, `articulo_insumo`, `categoria`, `rubro_articulo`, `unidad_medida`, `detalle_articulo_manufacturado`.
- Pedidos: `pedido`, `detalle_pedido`, `factura`, `detalle_factura`.
- Promociones y menús: `promocion`, `promocion_detalle`, `menus`, `menu_items`.
- Stock: `carga_stock_insumo`, `notificaciones_stock`.

La sucursal es una dimensión real: catálogo, stock y promociones se separan por `id_sucursal`. El borrado lógico conserva historial y permite restaurar registros del catálogo.

## Arquitectura

El proyecto es un monorepo:

- Backend NestJS 11 con módulos por dominio, TypeORM y PostgreSQL.
- Frontend React 18 con Vite, TypeScript y Tailwind.
- Auth0 para identidad y roles.
- MercadoPago para preferencias y checkout.
- Cloudinary para imágenes.
- PDFKit y Puppeteer para comprobantes.

La API expone `/api` y documenta sus endpoints con Swagger. El frontend centraliza las llamadas en `ApiService`, agrega el token y el contexto de sucursal. El detalle técnico está en `docs/architecture.md`, `docs/data-model.md` y `docs/domain-flows.md`.

## Decisiones de diseño

- **Monorepo:** backend, frontend y documentación comparten versión y rama.
- **Módulos por dominio:** cada área del restaurante tiene límites claros.
- **Multi-sucursal nativo:** la sucursal no es un filtro cosmético; es parte del modelo.
- **Máquina de estados:** el pedido no avanza por caminos inválidos.
- **Borrado lógico:** el catálogo conserva trazabilidad y permite restaurar.
- **Roles operativos:** la interfaz y los permisos acompañan el trabajo de cada rol.

## Evidencia

- [Video de la presentación](https://www.youtube.com/watch?v=dNgjCC4dHQc)
- [Galería de capturas](screenshots/README.md)
- [Repositorio](https://github.com/AgusMS7/sabroso)

Las capturas usan datos ficticios. El video muestra el recorrido completo del sistema.

## Alcance

Sabroso cubre el núcleo operativo de un restaurante con sucursales: pedidos, cocina, caja, delivery, stock, producción, promociones y facturación. Integra Auth0 para identidad y MercadoPago para checkout.

El foco es la operación del restaurante. Queda fuera del alcance una aplicación móvil, la logística de un marketplace multvendedor y las notificaciones en tiempo real. Esas decisiones mantienen el producto centrado en el flujo operativo que resuelve.

## Equipo

Leandro Giménez, Agustín Sandoval y Juliano. Trabajo final de la Tecnicatura Universitaria en Programación, UTN Facultad Regional Mendoza, 2025.
