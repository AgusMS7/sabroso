# Vista del Cocinero - Sabroso

## Descripción
La vista del cocinero está diseñada para facilitar la gestión de pedidos en la cocina de manera práctica y visual. Permite a los cocineros ver qué pedidos deben preparar y gestionar el estado de los mismos.

## Características

### 🎯 **Diseño Práctico y Visual**
- **Separación por Estados**: Los pedidos se organizan en tres categorías claras:
  - 🟢 **Listos para Cocinar**: Pedidos pagados que esperan preparación
  - 🟠 **En Preparación**: Pedidos que se están cocinando actualmente  
  - 🔵 **Listos para Entrega**: Pedidos completados esperando entrega

### 📊 **Dashboard con Estadísticas**
- Contadores en tiempo real de pedidos por estado
- Información visual con iconos claros
- Actualización automática de datos

### 🔄 **Gestión de Estados**
- **Iniciar Preparación**: Cambia pedidos de "PAGADO" a "EN_PREPARACION"
- **Marcar como Listo**: Cambia pedidos de "EN_PREPARACION" a "LISTO"
- Confirmaciones modales para evitar errores

### 📝 **Información Detallada de Pedidos**
- Número de pedido (últimos 8 caracteres)
- Información del cliente
- Lista de productos con cantidades
- Tipo de entrega (Retiro/Delivery)
- Forma de pago
- Hora del pedido

## Rutas Disponibles

- `/cocinero` - Vista principal del cocinero
- `/cocinero/pedidos` - Gestión de pedidos (alias)
- `/cocina` - Vista de cocina (alias)

## Estados de Pedido

### Flujo de Estados en Cocina:
1. **PAGADO** → Listo para cocinar
2. **EN_PREPARACION** → Cocinando actualmente
3. **LISTO** → Completado, esperando entrega

## Componentes

### `CocineroView`
Componente principal que maneja:
- Carga de pedidos desde la API
- Gestión de estados de preparación
- Actualización en tiempo real

### `PedidoCard`
Componente individual para cada pedido que incluye:
- Información del pedido
- Lista de productos
- Botones de acción según el estado
- Confirmaciones modales

## Servicios

### `CocineroService`
Maneja las peticiones a la API:
- `getPedidosCocina()`: Obtiene pedidos para cocina
- `iniciarPreparacion(id)`: Inicia la preparación de un pedido
- `completarPedido(id)`: Marca un pedido como completado

## Uso

1. **Ver Pedidos Pendientes**: Los pedidos aparecen automáticamente organizados por estado
2. **Iniciar Preparación**: Click en "Iniciar Preparación" para comenzar a cocinar
3. **Completar Pedido**: Click en "Marcar como Listo" cuando el pedido esté terminado
4. **Actualizar Lista**: Click en "Actualizar Lista" para refrescar los datos

## Características Técnicas

- **Responsive**: Adaptado para tablets y dispositivos de cocina
- **Confirmaciones**: Modales de confirmación para evitar errores
- **Estados Visuales**: Colores y iconos para identificar rápidamente el estado
- **Actualización Automática**: Recarga la lista después de cada acción
- **Manejo de Errores**: Notificaciones claras de éxito y error

## Beneficios para la Cocina

- **Claridad Visual**: Fácil identificación de qué cocinar
- **Flujo Simplificado**: Solo dos acciones principales (iniciar/completar)
- **Información Concentrada**: Todo lo necesario en cada tarjeta de pedido
- **Prevención de Errores**: Confirmaciones antes de cambiar estados
- **Eficiencia**: Menos clicks, más productividad 