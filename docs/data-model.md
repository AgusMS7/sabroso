# Modelo de datos

El esquema relacional tiene 25 tablas. El modelo separa identidad, estructura de la empresa, catálogo, pedidos, facturación y promociones. Cada sucursal conserva su propio catálogo, stock y reglas.

## Vista general

```mermaid
erDiagram
  users ||--o| cliente : "tiene"
  cliente ||--o{ pedido : "realiza"
  empresa ||--o{ sucursal : "agrupa"
  sucursal ||--o{ pedido : "opera"
  sucursal ||--o{ articulo_manufacturado : "catálogo"
  sucursal ||--o{ articulo_insumo : "stock"
  pedido ||--o{ detalle_pedido : "contiene"
  pedido ||--o| factura : "factura"
  factura ||--o{ detalle_factura : "detalla"
  pedido ||--o| delivery : "asigna"
  categoria ||--o{ articulo_manufacturado : "clasifica"
  rubro_articulo ||--o{ articulo_insumo : "agrupa"
  promocion ||--o{ promocion_detalle : "incluye"
  cliente ||--o{ cliente_favoritos : "guarda"
```

## Identidad y clientes

| Tabla | Rol |
|---|---|
| `users` | Usuario del sistema: `auth0Id`, `username`, `role` y borrado lógico. |
| `cliente` | Datos personales del cliente y vínculo con `users`. |
| `delivery` | Datos del repartidor y vínculo con `users`. |
| `domicilio` | Direcciones de clientes y entregas. |

`cliente` se vincula con `users` mediante `id_usuario`. `domicilio` puede pertenecer a un cliente o a un pedido. `pedido.id_domicilio_entrega` identifica la dirección de entrega.

## Empresa y sucursales

| Tabla | Rol |
|---|---|
| `empresa` | Datos de la empresa: razón social, CUIL, contacto y logo. |
| `sucursal` | Sucursales de la empresa, con horarios y estado. |
| `domicilio_sucursal` | Dirección de cada sucursal. |

La relación es `empresa` 1—N `sucursal` 1—1 `domicilio_sucursal`. La sucursal es la unidad operativa: catálogo, stock, promociones y pedidos se separan por `id_sucursal`.

## Catálogo

| Tabla | Rol |
|---|---|
| `articulo` | Entidad base del catálogo. |
| `articulo_manufacturado` | Producto elaborado: precio, costo, tiempo de cocina, categoría y sucursal. |
| `articulo_insumo` | Insumo: stock actual, mínimo, máximo, precio de compra y unidad. |
| `detalle_articulo_manufacturado` | Composición de un producto elaborado. |
| `rubro_articulo` | Rubros de insumos, con jerarquía padre-hijo. |
| `categoria` | Categorías de productos elaborados. |
| `unidad_medida` | Unidades de medida de los insumos. |

`articulo_manufacturado` se relaciona con `categoria` y `sucursal`. `articulo_insumo` se relaciona con `rubro_articulo`, `unidad_medida` y `sucursal`. La composición de un producto se guarda en `detalle_articulo_manufacturado`.

## Pedidos y facturación

| Tabla | Rol |
|---|---|
| `pedido` | Cabecera: cliente, sucursal, estado, tipo de envío, forma de pago, totales y entrega. |
| `detalle_pedido` | Ítems del pedido: producto, insumo o promoción, cantidad y subtotal. |
| `factura` | Factura del pedido, forma de pago y datos de MercadoPago. |
| `detalle_factura` | Detalle de los ítems facturados. |

Un pedido puede incluir productos elaborados, insumos o promociones. La factura conserva `mp_payment_id`, `mp_merchant_order_id`, `mp_preference_id` y `mp_payment_type` cuando el pago es virtual. El comprobante PDF se genera a partir de la factura.

## Promociones y menús

| Tabla | Rol |
|---|---|
| `promocion` | Promoción con vigencia, tipo, precio promocional, estado y sucursal. |
| `promocion_detalle` | Productos o insumos incluidos en la promoción. |
| `menus` | Menús de una sucursal. |
| `menu_items` | Productos elaborados que componen un menú. |

Las promociones se aplican a productos elaborados e insumos mediante `promocion_detalle`. La vigencia se define con fecha y hora de inicio y fin.

## Stock y notificaciones

| Tabla | Rol |
|---|---|
| `carga_stock_insumo` | Cargas de stock de un insumo en una sucursal. |
| `notificaciones_stock` | Registro de notificaciones asociadas al stock de insumos. |
| `cliente_favoritos` | Productos favoritos de un cliente. |

El stock se calcula sobre `articulo_insumo` y se actualiza con `carga_stock_insumo`. Los favoritos relacionan clientes con productos elaborados.

## Borrado lógico

Las entidades principales incluyen `deleted_at`. El sistema conserva el registro, lo excluye de las consultas habituales y permite restaurarlo desde las vistas de eliminados. Esto aplica al catálogo y a otras entidades de gestión.

## Reglas del modelo

- `id_sucursal` separa catálogo, stock, promociones y pedidos.
- Las entidades de catálogo y pedido conservan trazabilidad con `created_at`, `updated_at` y `deleted_at`.
- La factura concentra los datos de pago; no existe una tabla de pagos separada.
- Los productos elaborados se componen de insumos mediante `detalle_articulo_manufacturado`.
- Las promociones pueden incluir productos elaborados e insumos.

## Documentación relacionada

- [Arquitectura](architecture.md)
- [Flujos de negocio](domain-flows.md)
- [API](api.md)
