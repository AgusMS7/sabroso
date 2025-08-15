# 🔐 Sistema de Roles y Permisos - Sabroso

## 📋 Resumen del Sistema

Este documento describe la implementación completa del sistema de roles y permisos para la aplicación Sabroso, que permite diferentes niveles de acceso según el tipo de usuario.

## 🎭 Roles Implementados

### 👨‍💼 ADMINISTRADOR
- **Usuario de prueba:** Juan Administrador (rojo)
- **Email:** admin@sabroso.com
- **Permisos:** Acceso completo a todas las funcionalidades

**✅ Tiene acceso a:**
- Dashboard completo con todas las estadísticas y KPIs
- Gestión de Empresas (crear, editar, eliminar)
- Gestión de Usuarios (crear, editar, eliminar)
- Gestión de Sucursales (crear, editar, eliminar)
- Gestión de Categorías y Rubros
- Gestión de Ingredientes y Productos
- Gestión de Promociones
- Planillas de Pedidos y Facturas
- Ranking de productos
- Todas las herramientas de producción
- Calculadora de producción
- Vista cajero, cocinero, delivery
- Cajero extendido

### 👨‍🔧 EMPLEADO
- **Usuario de prueba:** María Empleada (azul)
- **Email:** empleado@sabroso.com
- **Permisos:** Gestión operativa sin administración crítica

**✅ Tiene acceso a:**
- Dashboard con estadísticas operativas
- Información de empresa (solo lectura)
- Gestión de Ingredientes y Productos
- Gestión de Promociones
- Planillas de Pedidos y Facturas
- Ranking de productos
- Calculadora de producción
- Vista cajero, cocinero
- Cajero extendido

**❌ NO tiene acceso a:**
- Gestión de Empresas, Usuarios, Sucursales
- Panel delivery

### 🚛 DELIVERY
- **Usuario de prueba:** Ana Delivery (naranja)
- **Email:** delivery@sabroso.com
- **Permisos:** Funciones híbridas (cliente + delivery)

**✅ Tiene acceso a:**
- Dashboard simplificado (sin estadísticas/KPIs)
- Información de empresa y sucursal (solo lectura)
- Planillas de Pedidos (solo sus asignados)
- Planillas de Facturas (para verificar pagos)
- Panel Delivery (su herramienta principal)
- Funciones de cliente (productos, carrito, perfil)

**❌ NO ve:**
- Estadísticas y KPIs del dashboard
- Gestión administrativa (empresas, usuarios, etc.)
- Herramientas de cocina/producción
- Secciones vacías (se ocultan automáticamente)

### 👥 CLIENTE
- **Usuario de prueba:** Carlos Cliente (verde)
- **Email:** cliente@sabroso.com
- **Permisos:** Solo funciones de cliente final

**✅ Tiene acceso a:**
- Navegación de cliente (Inicio, Productos, Tu pedido)
- Ver productos y promociones
- Carrito de compras
- Gestión de pedidos propios
- Perfil y domicilios

**❌ NO tiene acceso a:**
- Dashboard de empleados (redirige automáticamente)
- Ninguna función administrativa

## 🏗️ Arquitectura Técnica

### 🔧 Sistema de Autenticación Mock

**Archivo:** `Auth0ProviderWithNavigate.tsx`
- Implementa sistema mock para desarrollo
- Usuario por defecto: **Juan Administrador**
- Tokens JWT simulados con roles incluidos
- Cambio de usuario en tiempo real

### 🎯 Filtrado de Permisos

**Archivo:** `Routes.ts`
```javascript
// Ejemplo de configuración de permisos
{
  name: 'Gestión de Empresas',
  allowedRoles: ['administrador'], // Solo admin
},
{
  name: 'Pedidos',
  allowedRoles: ['administrador', 'cajero', 'cocinero', 'delivery'], // Múltiples roles
}
```

### 🧭 Navegación Inteligente

**Header.tsx:**
- Muestra navegación diferente según rol
- Botón Dashboard solo para empleados
- Cliente no ve opciones administrativas

**DashboardABMSection.tsx:**
- Secciones se ocultan si no hay elementos
- Herramientas filtradas por rol
- UI limpia y enfocada

### 🛡️ Protección de Rutas

**EmployeeMain.tsx:**
- Redirige clientes al inicio automáticamente
- Valida permisos antes de renderizar
- Protección a nivel de componente

## 🗄️ Estructura de Base de Datos

### 👤 Usuarios
```sql
users (
  id,
  auth0Id,     -- Identificador de Auth0
  username,
  role,        -- administrador|empleado|cliente|delivery
  created_at,
  updated_at
)
```

### 🏢 Relaciones por Rol

**Cliente:**
```sql
cliente (
  id,
  nombre, apellido, telefono, email,
  id_usuario  -- FK a users
)

domicilio (
  id,
  calle, numero, codigo_postal, localidad,
  id_cliente  -- FK a cliente
)
```

**Delivery:**
```sql
delivery (
  id,
  nombre, apellido, telefono, dni, email,
  estado, vehiculo, patente,
  id_usuario  -- FK a users
)
```

**Empleados/Admin:**
- Solo registro en tabla `users`
- Acceso basado en rol

## 🎮 Modo Desarrollador

### 🔧 Usuarios de Prueba

El sistema incluye 4 usuarios predefinidos:

1. **Juan Administrador** (🔴 rojo) - Por defecto
2. **María Empleada** (🔵 azul)  
3. **Carlos Cliente** (🟢 verde)
4. **Ana Delivery** (🟠 naranja)

### 🔄 Cambio de Usuarios

**HeaderTestUserSelector.tsx:**
- Dropdown en el header para cambiar usuarios
- Solo visible en modo desarrollo
- Cambio instantáneo de permisos

## 📱 Experiencia de Usuario

### 🎨 Dashboard por Rol

**Administrador/Empleado:**
- Dashboard completo con estadísticas
- Todas las secciones visibles
- Herramientas según permisos

**Delivery:**
- Dashboard limpio sin estadísticas
- Solo información relevante
- Secciones vacías ocultas

**Cliente:**
- Sin acceso al dashboard
- Interfaz de cliente estándar

### 🔍 Secciones Dinámicas

- **ABM:** Se oculta si no hay elementos
- **Planillas:** Muestra solo permitidos
- **Herramientas:** Filtradas por rol

## 🚀 Implementaciones Futuras

### 🏢 Sucursales
- Asociar empleados a sucursales específicas
- Filtrar datos por sucursal asignada
- Dashboard multi-sucursal para admin

### 🎯 Permisos Granulares
- Permisos específicos por función
- Roles personalizables
- Herencia de permisos

### 📊 Auditoría
- Log de acciones por usuario
- Seguimiento de cambios
- Reportes de actividad

## 🛠️ Archivos Clave

```
📁 Autenticación
├── Auth0ProviderWithNavigate.tsx    # Sistema mock
├── TestUserSelector.tsx             # Usuarios prueba
└── HeaderTestUserSelector.tsx       # Selector header

📁 Navegación
├── Header.tsx                       # Header dinámico
├── EmployeeRoutesConfigs.tsx        # Rutas empleados
├── ClientRoutesConfigs.tsx          # Rutas clientes
└── Routes.ts                        # Configuración permisos

📁 Dashboard
├── Dashboard.tsx                    # Dashboard principal
├── DashboardABMSection.tsx          # Secciones filtradas
└── EmployeeMain.tsx                 # Protección rutas

📁 Constantes
├── UserRoles.ts                     # Definición roles
└── Routes.ts                        # Permisos por ruta

📁 Base de Datos
└── create-test-users.sql            # Script usuarios prueba
```

## 🧪 Testing

### ✅ Verificaciones Implementadas

1. **Cambio de Roles:** Funciona entre todos los usuarios
2. **Filtrado de Contenido:** Correcto por rol
3. **Protección de Rutas:** Cliente no accede a admin
4. **Secciones Dinámicas:** Se ocultan cuando vacías
5. **Navegación:** Diferente por rol

### 🔍 Para Probar

1. Iniciar aplicación (Juan Admin por defecto)
2. Cambiar entre usuarios en selector
3. Verificar dashboard diferente por rol
4. Intentar acceso directo a rutas protegidas
5. Comprobar secciones vacías se ocultan

---

## 📞 Soporte

Para dudas sobre implementación o extensión del sistema de roles, revisar este documento y los archivos mencionados.

**Estado:** ✅ Implementado y funcional
**Versión:** 1.0
**Última actualización:** Enero 2025
