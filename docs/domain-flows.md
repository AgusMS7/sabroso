# Flujos de negocio

Sabroso organiza la operación de un restaurante con varias sucursales. Esta página describe las reglas que unen catálogo, pedidos, cocina, caja, delivery y facturación. La arquitectura técnica está en `docs/architecture.md` y el esquema en `docs/data-model.md`.

## Roles y alcance

| Rol | Trabajo principal |
|---|---|
| `administrador` | Configuración, ABM, reportes y supervisión de la operación. |
| `cajero` | Confirma pedidos, cobra, factura y entrega en local. |
| `cocinero` | Prepara pedidos y consulta capacidad de cocina. |
| `delivery` | Recibe pedidos asignados y completa entregas. |
| `cliente` | Explora el catálogo, arma el carrito y sigue sus pedidos. |

La jerarquía permite que un rol superior acceda a las funciones de los roles inferiores. El frontend construye la navegación según el rol y el backend valida el token y los permisos de cada operación.

## Contexto de sucursal

La sucursal es una dimensión del dominio:

- El catálogo, el stock y las promociones pertenecen a una sucursal.
- Los pedidos se registran con `id_sucursal`.
- El frontend envía `X-Sucursal-Id` en las peticiones que lo requieren.
- El usuario elige una sucursal activa al iniciar la sesión y puede cambiarla desde el header.

Esto permite que dos sucursales tengan precios, stock, promociones y pedidos distintos sin duplicar la aplicación.

## Ciclo de un pedido

```mermaid
stateDiagram-v2
  [*] --> PENDIENTE_PAGO
  PENDIENTE_PAGO --> PREPARACION: efectivo
  PENDIENTE_PAGO --> PAGADO: MercadoPago
  PENDIENTE_PAGO --> CANCELADO
  PAGADO --> PREPARACION: MercadoPago
  PAGADO --> COMPLETADO: efectivo
  PREPARACION --> PENDIENTE_ENTREGA
  PREPARACION --> CANCELADO
  PENDIENTE_ENTREGA --> EN_CAMINO: delivery
  PENDIENTE_ENTREGA --> COMPLETADO: retiro
  EN_CAMINO --> COMPLETADO
  COMPLETADO --> NOTA_CREDITO
  PAGADO --> NOTA_CREDITO: MercadoPago
```

Los estados reales son `PENDIENTE_PAGO`, `PAGADO`, `PREPARACION`, `PENDIENTE_ENTREGA`, `EN_CAMINO`, `COMPLETADO`, `CANCELADO` y `NOTA_CREDITO`. La forma de pago condiciona las transiciones: un pedido en efectivo puede pasar de pendiente a preparación; uno de MercadoPago pasa primero por pagado. La validación vive en el backend y evita saltos de estado inválidos.

## Caja y facturación

El cajero trabaja sobre los pedidos pendientes:

1. Confirma el pedido y descuenta el stock de los insumos.
2. Cobra en efectivo o confirma el pago virtual.
3. Genera la factura y el comprobante PDF.
4. Si corresponde, emite una nota de crédito.

La factura conserva la forma de pago y los identificadores de MercadoPago cuando el pago es virtual. El comprobante se genera con PDFKit y Puppeteer.

## Cocina

La cocina recibe los pedidos en preparación y los organiza por cola. El sistema expone:

- Pedidos en preparación y pedidos listos.
- Capacidad de cocina y tiempos estimados.
- Cambio de estado a pendiente de entrega o completado según el tipo de envío.

El objetivo es que el cocinero vea qué preparar y que caja sepa cuándo retirar o despachar.

## Delivery

El reparto se integra con el pedido:

- El repartidor se registra con sus datos y su disponibilidad.
- El pedido se asigna a un repartidor disponible.
- El estado pasa a en camino y luego a completado.
- La entrega conserva la dirección y el contacto del cliente.

El panel de delivery muestra los pedidos asignados, el estado del repartidor y el total a entregar.

## Stock y producción

El stock se calcula sobre insumos:

- Cada insumo tiene stock actual, mínimo y máximo.
- Las cargas de stock registran entradas y quedan asociadas a la sucursal.
- Un producto elaborado se compone de insumos mediante `detalle_articulo_manufacturado`.
- La calculadora de producción estima capacidad a partir del stock disponible.
- El ranking de productos y las ganancias se calculan por sucursal.

La disponibilidad de un producto depende de que sus insumos alcancen el mínimo necesario.

## Promociones

Una promoción tiene:

- Tipo `DESCUENTO` o `PRECIO_FIJO`.
- Fecha y hora de inicio y fin.
- Uno o más productos, insumos o menús asociados.
- Estado activo o inactivo.

El sistema valida vigencia y disponibilidad antes de aplicar una promoción. La promoción puede activarse, desactivarse, editarse o eliminarse con borrado lógico.

## Borrado lógico

Las entidades principales conservan `deleted_at`. El registro deja de aparecer en las consultas habituales, pero permanece en la base y puede restaurarse desde las vistas de eliminados. Esto aplica al catálogo y a otras entidades de gestión, y permite mantener trazabilidad sin perder datos.

## Reglas transversales

- Toda operación de catálogo, stock, promoción o pedido respeta la sucursal activa.
- El pedido solo avanza por transiciones válidas para su forma de pago.
- El stock se descuenta al confirmar el pedido, no al crear el carrito.
- La factura se emite después del cobro o de la confirmación del pago.
- El borrado lógico no elimina el historial de pedidos ni de facturas.

## Documentación relacionada

- [Arquitectura](architecture.md)
- [Modelo de datos](data-model.md)
- [API](api.md)
- [Caso de estudio](case-study.md)
