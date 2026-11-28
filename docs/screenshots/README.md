# Galería de capturas

Capturas de Sabroso tomadas sobre una base de demostración con datos ficticios. No se incluyen nombres, correos, teléfonos ni direcciones reales. El recorrido de compra completo, incluido el detalle de producto, el carrito y el seguimiento, está en el [video de la presentación](https://www.youtube.com/watch?v=dNgjCC4dHQc).

## Cliente

### Inicio

![Página de inicio de Sabroso con la marca y la promoción principal](home.png)

La portada presenta la marca, las ofertas activas y el acceso al catálogo. Es la entrada pública al sistema y el punto desde el que comienza el recorrido del cliente.

### Catálogo

![Catálogo público con filtros por tipo, categoría y precio](catalog.png)

El catálogo reúne productos elaborados e insumos vendibles. Los filtros permiten acotar por tipo, categoría y precio. En la vista pública las acciones de compra piden iniciar sesión; al autenticarse se habilitan el carrito y el checkout.

## Operación

### Cocina

![Vista de cocina con pedidos en preparación y productos a preparar](kitchen.png)

La cocina ve la cola de pedidos en preparación, los productos que debe elaborar y el total de cada pedido. El objetivo es que el cocinero trabaje con una lista clara y que caja sepa cuándo retirar o despachar.

### Vista cajero

![Panel principal de caja con pedidos pendientes, tiempo promedio y total pendiente](cashier-dashboard.png)

El panel de caja resume los pedidos pendientes, el tiempo estimado de preparación y el total pendiente. Es la vista de control antes de confirmar y cobrar.

### Caja extendida

![Vista extendida de caja con pendientes de pago, pendientes de entrega y deliverys disponibles](cashier.png)

La vista extendida de caja separa los pedidos que esperan pago, los que esperan entrega y los repartidores disponibles. Desde aquí se confirman pedidos, se cobra y se asigna el delivery.

### Delivery

![Panel de delivery con pedidos asignados, estado y total a entregar](delivery.png)

El repartidor ve sus pedidos asignados, el estado de su disponibilidad y el total a entregar. Cada pedido conserva la dirección y el contacto ficticio del cliente.

## Administración

### Centro de control

![Panel de administración con información de la empresa y accesos rápidos](admin-dashboard.png)

El centro de control reúne la información de la empresa, la sucursal activa y los accesos a los ABM, planillas y herramientas de producción. Es la puerta de entrada del administrador.

### Pedidos

![Listado administrativo de pedidos con cliente, estado, pago y acciones](admin-orders.png)

La gestión de pedidos muestra el cliente, la fecha, el tipo de envío, la forma de pago, el total y el estado. Las acciones permiten abrir el detalle o cambiar el estado según las reglas del pedido.

### Detalle del pedido

![Detalle completo de un pedido con sucursal, cliente y productos](admin-order-detail.png)

El detalle reúne la información de la sucursal, el cliente, los productos, las cantidades y los importes. Es la vista que usa caja o administración para revisar un pedido antes de facturarlo.

### Facturas

![Listado de facturas con cliente, estado, forma de pago y acciones](admin-invoices.png)

La gestión de facturas muestra las facturas emitidas, su estado, la forma de pago y el acceso al comprobante. El comprobante PDF se genera desde la factura.

### Usuarios

![Listado de usuarios con rol, estado y acciones](admin-users.png)

La gestión de usuarios permite revisar las cuentas del sistema, su rol y su estado. Los usuarios de la demo son ficticios y se crean con el script de usuarios de prueba.

### Productos

![Listado de productos elaborados con precio, tiempo de cocina y categoría](admin-products.png)

El ABM de productos elaborados muestra denominación, imagen, descripción, precio, tiempo estimado y categoría. Desde la misma pantalla se accede al alta, edición, detalle y baja lógica.

### Alta de producto

![Formulario de alta de un producto elaborado](admin-product-form.png)

El formulario permite cargar un producto con su información general, categoría, precio, tiempo de cocina e imagen. Es la pantalla de alta del catálogo.

### Categorías

![Gestión de categorías de productos](admin-categories.png)

Las categorías organizan el catálogo de productos elaborados. El ABM permite crear, editar, consultar y eliminar categorías con borrado lógico.

### Insumos

![Gestión de insumos con stock, precio y unidad de medida](admin-ingredients.png)

El ABM de insumos muestra el stock actual, el stock mínimo, el precio y la unidad de medida. Los insumos son la base del stock y de la producción.

### Alta de rubro

![Formulario de alta de un rubro de artículos](admin-rubro-form.png)

El formulario de rubro permite crear una categoría de insumos y elegir un rubro padre. Los rubros organizan los insumos dentro de la sucursal.

### Alta de unidad de medida

![Formulario de alta de una unidad de medida](admin-unit-form.png)

El formulario de unidad de medida permite crear una unidad con su denominación y abreviatura. Las unidades se comparten entre las sucursales.

### Promociones

![Gestión de promociones con estado, vigencia y productos asociados](admin-promotions.png)

La gestión de promociones muestra las promociones activas, programadas e inactivas, su vigencia y los productos o insumos incluidos. Desde aquí se activan, desactivan o editan.

### Producción

![Calculadora de producción con manufacturados y promociones](admin-production.png)

La calculadora de producción estima la capacidad a partir del stock de insumos y de los productos elaborados. Es una herramienta de planificación para la cocina.

### Ranking

![Ranking de productos por rango de fechas](admin-ranking.png)

El ranking permite consultar los productos más vendidos en un rango de fechas. Es una lectura de la operación para administración y caja.

### Sucursales

![Gestión de sucursales de la empresa](admin-branches.png)

El ABM de sucursales muestra las sucursales de la empresa, sus horarios y su estado. La sucursal activa determina el contexto de la operación.

### Empresa

![Gestión de empresas con datos fiscales y de contacto](admin-company.png)

La gestión de empresas reúne la razón social, el CUIL, el contacto y el logo. Es la configuración de nivel superior del sistema.

### Menús

![Gestión de menús de la sucursal](admin-menus.png)

La gestión de menús permite organizar los productos elaborados en menús por fecha y horario. La demo no tiene menús cargados; la pantalla muestra el estado vacío.

### Productos eliminados

![Listado de productos eliminados con opción de restaurar](admin-deleted-products.png)

La vista de eliminados conserva los productos con borrado lógico y permite restaurarlos. Es la contracara del ABM: el registro no se pierde, solo se retira de la vista habitual.
