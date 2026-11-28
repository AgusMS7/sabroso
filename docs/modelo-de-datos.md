# Modelo de datos

El esquema real tiene 25 tablas. El documento `backend/docs/context.md` es el diseno original y menciona entidades que no llegaron a implementarse (por ejemplo, reservas, pagos e imagenes). Esta pagina describe el esquema que existe en el codigo.

## Usuarios y clientes

- `users`: usuario del sistema (`auth0Id`, `username`, `role`, estado, fechas).
- `cliente`: datos personales del cliente; se vincula con `users`.
- `domicilio`: direcciones de clientes y sucursales.
- `cliente_favoritos`: relacion cliente-producto.

## Empresa y sucursales

- `empresa`: datos de la empresa.
- `sucursal`: sucursales de la empresa.
- `domicilio_sucursal`: direccion de cada sucursal.

## Catalogo

- `articulo`: entidad base de articulos.
- `articulo_manufacturado`: productos elaborados.
- `articulo_insumo`: insumos.
- `rubro_articulo`: rubros.
- `categoria`: categorias.
- `unidad_medida`: unidades de medida.
- `detalle_articulo_manufacturado`: composicion de un producto elaborado.

## Pedidos y facturacion

- `pedido`: cabecera del pedido (cliente, estado, tipo de envio, total, fechas).
- `detalle_pedido`: items del pedido.
- `factura`: factura asociada al pedido.
- `detalle_factura`: detalle de la factura.
- `delivery`: repartidor y datos de entrega.

## Promociones y menus

- `promocion`: promociones con vigencia y precio promocional.
- `promocion_detalle`: productos/combos/menus asociados a una promocion.
- `menus`: menus.
- `menu_items`: items de un menu.

## Stock

- `carga_stock_insumo`: cargas de stock de insumos.
- `notificaciones_stock`: entidad de notificaciones de stock; su uso es limitado.

## Relaciones principales

- `users` 1-1 `cliente` (cuando el usuario es cliente).
- `cliente` 1-N `pedido`.
- `pedido` 1-N `detalle_pedido`.
- `pedido` 1-1 `factura`.
- `factura` 1-N `detalle_factura`.
- `pedido` 1-1 `delivery` (segun el tipo de envio).
- `empresa` 1-N `sucursal` 1-1 `domicilio_sucursal`.
- `articulo` N-N `categoria` / `rubro_articulo` / `unidad_medida` (segun el modelo).
- `articulo_manufacturado` 1-N `detalle_articulo_manufacturado`.
- `promocion` N-N `articulo` / `articulo_manufacturado` / `menus` mediante `promocion_detalle`.

## Observaciones

- No existe tabla `reserva`; `backend/src/modules/reserva/reserva.service.ts` esta vacio y no esta cableado.
- No existe tabla `pago` separada; los datos de pago se guardan en la factura/pedido.
- No existe tabla `imagen`; las imagenes se referencian por URL.
- El esquema se crea con `synchronize: true`; no hay migraciones.
