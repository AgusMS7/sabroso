¡Por supuesto! Aquí tienes el contexto del backend de "El Buen Sabroso" redactado en un formato limpio y estructurado en Markdown, listo para usar en tu archivo `context.md`:

---

# 📚 Contexto Backend — El Buen Sabroso

## Resumen General

"El Buen Sabroso" es una plataforma web para la gestión integral de un restaurante, permitiendo pedidos online (delivery y en local), reservas, pagos, administración de menús/productos, promociones, combos y reportes. El sistema contempla roles diferenciados: cliente, administrador y cocinero.

---

## Entidades Principales y Relaciones

### Usuario
- **Atributos:**  
  - authId  
  - username  
  - email  
  - password (hash)  
  - rol (`admin`, `empleado`, `cliente`)  
  - estado (activo/inactivo)  
  - fechaRegistro  
- **Relaciones:**  
  - Un usuario puede ser cliente o empleado (admin/cocinero).
  - Un cliente puede tener muchos pedidos y reservas.
  - Un usuario puede tener historial de pedidos y reservas.

### Cliente
- **Atributos:**  
  - nombre  
  - apellido  
  - teléfono  
  - email  
  - fechaNacimiento  
- **Relaciones:**  
  - Un cliente está vinculado a un usuario.
  - Un cliente puede tener muchos pedidos y reservas.

### Producto (Artículo)
- **Atributos:**  
  - denominación  
  - descripción  
  - precioVenta  
  - imagen  
  - stockActual  
  - stockMaximo  
  - esParaElaborar (bool)  
  - unidadMedida  
- **Relaciones:**  
  - Un producto puede pertenecer a una o varias categorías.
  - Un producto puede estar en uno o varios menús y combos.
  - Un producto puede tener muchas imágenes.
  - Un producto puede estar asociado a promociones.

### Categoría
- **Atributos:**  
  - denominación  
- **Relaciones:**  
  - Una categoría tiene muchos productos.

### Menú
- **Atributos:**  
  - nombre  
  - fecha  
  - horarioDisponible  
  - estado (activo/inactivo)  
- **Relaciones:**  
  - Un menú tiene muchos productos.
  - Un menú puede estar asociado a promociones.

### Combo
- **Atributos:**  
  - nombre  
  - descripción  
  - precioCombo  
  - descuento (fijo/porcentaje)  
  - condicionesDisponibilidad  
- **Relaciones:**  
  - Un combo tiene muchos productos.
  - Un combo puede estar asociado a promociones.

### Promoción
- **Atributos:**  
  - denominación  
  - fechaDesde  
  - fechaHasta  
  - horaDesde  
  - horaHasta  
  - descripcionDescuento  
  - precioPromocional  
  - tipoPromocion (`happyHour`, `promocion1`)  
- **Relaciones:**  
  - Una promoción puede estar asociada a productos, menús o combos.

### Pedido
- **Atributos:**  
  - horaEstimadaFinalizacion  
  - total  
  - totalCosto  
  - estado (`pendiente`, `preparando`, `cancelado`, `rechazado`, `entregado`)  
  - tipoEnvio (`delivery`, `TakeAway`)  
  - formaPago (`efectivo`, `MercadoPago`)  
  - fechaPedido  
- **Relaciones:**  
  - Un pedido pertenece a un cliente.
  - Un pedido tiene muchos detalles de pedido (productos/combo/cantidad).
  - Un pedido puede estar asociado a una factura y a un pago.

### DetallePedido
- **Atributos:**  
  - cantidad  
  - subTotal  
- **Relaciones:**  
  - Un detallePedido pertenece a un pedido y a un producto/combo.

### Reserva
- **Atributos:**  
  - fecha  
  - hora  
  - cantidadPersonas  
  - estado (`pendiente`, `confirmada`, `cancelada`)  
  - mesaAsignada  
- **Relaciones:**  
  - Una reserva pertenece a un cliente.
  - Una reserva puede estar asociada a una mesa.

### Pago
- **Atributos:**  
  - fechaPago  
  - monto  
  - tipoPago (virtual/físico)  
  - comprobante  
  - estado  
- **Relaciones:**  
  - Un pago está asociado a un pedido.

### Factura
- **Atributos:**  
  - fechaFacturacion  
  - totalVenta  
  - datosMercadoPago (si aplica)  
- **Relaciones:**  
  - Una factura está asociada a un pedido y a un pago.

### Imagen
- **Atributos:**  
  - denominación  
  - url  
- **Relaciones:**  
  - Una imagen puede estar asociada a productos, menús, combos, empresa.

### Empresa/Sucursal
- **Atributos:**  
  - nombre  
  - razonSocial  
  - cuil  
  - horarios  
  - domicilio  
- **Relaciones:**  
  - Una empresa tiene muchas sucursales.
  - Una sucursal tiene un domicilio.

### Domicilio/Localidad/Provincia/País
- **Atributos:**  
  - calle  
  - número  
  - cp  
  - localidad  
  - provincia  
  - país  
- **Relaciones:**  
  - Un domicilio pertenece a una sucursal o cliente.

---

## Relaciones Clave (Resumen)

- **Usuario** 1—1 **Cliente** (si es cliente)
- **Cliente** 1—N **Pedido**
- **Cliente** 1—N **Reserva**
- **Pedido** 1—N **DetallePedido** N—1 **Producto/Combo**
- **Pedido** 1—1 **Pago**
- **Pedido** 1—1 **Factura**
- **Producto** N—N **Menú**
- **Producto** N—N **Combo**
- **Producto** N—N **Promoción**
- **Combo** N—N **Promoción**
- **Menú** N—N **Promoción**
- **Producto** N—N **Imagen**
- **Empresa** 1—N **Sucursal** 1—1 **Domicilio** 1—1 **Localidad** 1—1 **Provincia** 1—1 **País**

---

## Consideraciones Técnicas

- **Backend:** Node.js + Express o NestJS (recomendado).
- **ORM:** Sequelize o TypeORM.
- **Base de Datos:** MySQL o PostgreSQL.
- **Autenticación:** JWT + middleware de roles.
- **Integraciones:** MercadoPago/Stripe, Email/SMS, QR.
- **Infraestructura:** Docker, NGINX, CI/CD.

---

## Notas para el Desarrollo

- Mantener la lógica de roles y permisos clara en los endpoints.
- Modularizar controladores y servicios por entidad.
- Usar DTOs y validaciones para cada endpoint.
- Documentar las relaciones en el ORM para facilitar los joins y queries.
- Considerar la escalabilidad y la posibilidad de agregar nuevas funcionalidades (ej. control de stock, reportes avanzados).

---

¡Por supuesto! A continuación te detallo las funcionalidades principales que deberías implementar para cada entidad o módulo del sistema, siguiendo el contexto y las necesidades del proyecto.

---

# 🧩 Funcionalidades por Entidad

## 1. Usuario
- **Registro de usuario:** Permitir a nuevos usuarios crear una cuenta.
- **Login / Logout:** Autenticación con JWT y cierre de sesión.
- **Recuperación de contraseña:** Envío de email para restablecer contraseña.
- **Gestión de perfil:** Ver y editar datos personales.
- **Asignación de roles:** Permitir a un admin asignar o cambiar roles (cliente, empleado, admin).
- **Visualización de historial:** Listar pedidos y reservas del usuario.

## 2. Cliente
- **Gestión de datos personales:** Ver y editar información personal.
- **Visualización de pedidos y reservas:** Acceso al historial propio.

## 3. Producto (Artículo)
- **Alta de producto:** Crear nuevos productos/artículos.
- **Baja de producto:** Eliminar productos existentes.
- **Modificación de producto:** Editar información de productos.
- **Categorización:** Asignar productos a categorías.
- **Gestión de stock:** Actualizar stock actual y máximo.
- **Gestión de imágenes:** Subir, asociar y eliminar imágenes de productos.
- **Asociación a combos y promociones:** Relacionar productos con combos y promociones.

## 4. Categoría
- **Alta, baja y modificación:** CRUD de categorías.
- **Asociación de productos:** Relacionar productos a categorías.

## 5. Menú
- **Crear menú del día:** Definir menús disponibles por fecha y horario.
- **Asociar productos al menú:** Relacionar productos con menús.
- **Gestión de disponibilidad:** Activar/desactivar menús según horario o stock.
- **Asociar promociones:** Relacionar menús con promociones.

## 6. Combo
- **Crear combo:** Definir combos con productos específicos.
- **Modificar/eliminar combo:** Editar o eliminar combos existentes.
- **Aplicar descuento:** Definir descuentos fijos o porcentuales.
- **Definir condiciones de disponibilidad:** Horarios, fechas, etc.
- **Asociar promociones:** Relacionar combos con promociones.

## 7. Promoción
- **Crear promoción:** Definir nuevas promociones.
- **Modificar/eliminar promoción:** Editar o eliminar promociones.
- **Asociar a productos, menús o combos:** Relacionar promociones con otras entidades.
- **Definir vigencia:** Fechas y horarios de validez.

## 8. Pedido
- **Crear pedido:** Permitir a clientes realizar pedidos.
- **Confirmar/Rechazar pedido:** Permitir a admin/cocinero aceptar o rechazar pedidos.
- **Cambiar estado:** Actualizar el estado del pedido (pendiente, preparando, en camino, entregado, cancelado, rechazado).
- **Visualizar detalle:** Mostrar información detallada del pedido.
- **Pago del pedido:** Procesar pagos (virtuales o físicos).
- **Notificaciones:** Enviar notificaciones en tiempo real (opcional).
- **Pedidos por QR:** Permitir pedidos escaneando un código QR en el local.

## 9. DetallePedido
- **Gestión de ítems:** Añadir, modificar o eliminar productos/combo en un pedido.
- **Cálculo de subtotal:** Calcular el subtotal por ítem.

## 10. Reserva
- **Crear reserva:** Permitir a clientes reservar mesa.
- **Modificar/cancelar reserva:** Editar o cancelar reservas existentes.
- **Asignar mesa:** Asignar una mesa a la reserva.
- **Control de capacidad:** Validar disponibilidad de mesas.
- **Confirmación:** Enviar confirmación por email o SMS.

## 11. Pago
- **Procesar pago virtual:** Integrar con MercadoPago o Stripe.
- **Registrar pago físico:** Registrar pagos en efectivo.
- **Asociar pago a pedido:** Relacionar el pago con el pedido correspondiente.
- **Generar comprobante:** Emitir comprobante de pago.

## 12. Factura
- **Generar factura:** Crear factura al completar el pago.
- **Asociar a pedido y pago:** Relacionar factura con pedido y pago.
- **Gestión de datos de facturación:** Incluir datos de MercadoPago si aplica.

## 13. Imagen
- **Subir imagen:** Permitir la carga de imágenes.
- **Asociar imagen:** Relacionar imágenes con productos, menús, combos o empresa.
- **Eliminar imagen:** Borrar imágenes no deseadas.

## 14. Empresa/Sucursal
- **Gestión de datos generales:** Editar información de la empresa y sucursales.
- **Definir horarios de atención:** Configurar horarios de apertura y cierre.
- **Gestión de domicilios:** Editar domicilios de sucursales.

## 15. Domicilio/Localidad/Provincia/País
- **Gestión de direcciones:** CRUD de domicilios y sus relaciones jerárquicas.

## 16. Reportes
- **Ventas:** Reportes diarios, semanales y mensuales.
- **Productos más vendidos:** Ranking de productos.
- **Reservas:** Reportes de reservas realizadas.
- **Exportación:** Exportar reportes a PDF o Excel.

## 17. Configuración General
- **Control de roles y permisos:** Definir y modificar permisos de cada rol.
- **Personalización:** Cambiar nombre del local, logo, etc.
- **Panel administrativo:** Acceso a todas las configuraciones generales.

---

¿Te gustaría que te ayude a priorizar estas funcionalidades, o necesitas ejemplos de endpoints para alguna de ellas?

