# Configuración de Seguridad Auth0 - Sabroso

## ✅ Estado Actual de la Seguridad

La aplicación Sabroso tiene **seguridad completamente implementada** para trabajar tanto con usuarios mock (desarrollo) como con usuarios reales de Auth0 (producción).

## 🔧 Modo Desarrollo vs Producción

### Vista de Cliente/Público (Default)
- ✅ Interfaz limpia sin elementos de desarrollo
- ✅ No se muestran usuarios mock
- ✅ No hay banners de desarrollo
- ✅ Experiencia de usuario final

### Modo Desarrollador (Activable)
- ✅ Combinación secreta: `Ctrl + Shift + D E V`
- ✅ Usuarios mock predefinidos
- ✅ Toggle visual para cambiar entre modos
- ✅ Indicador de estado de autenticación
- ✅ Banner de modo desarrollo

### Modo Producción (Auth0 Real)
- ✅ Autenticación real con Auth0
- ✅ Roles extraídos de custom claims
- ✅ Misma lógica de permisos
- ⚠️ Requiere configuración de roles en Auth0

## 🛡️ Configuración Requerida en Auth0

Para que los usuarios reales funcionen igual que los mock, necesitas configurar **Custom Claims** en Auth0:

### 1. Crear Action en Auth0

Ve a **Auth0 Dashboard > Actions > Flows > Login** y crea una nueva Action:

```javascript
exports.onExecutePostLogin = async (event, api) => {
  const namespace = 'https://api-test/';
  const sabrosoNamespace = 'https://sabroso.com/';
  
  // Definir rol basado en el email o metadata del usuario
  let userRole = 'cliente'; // default
  
  // Ejemplo: asignar roles basado en email
  if (event.user.email.includes('admin@')) {
    userRole = 'administrador';
  } else if (event.user.email.includes('delivery@')) {
    userRole = 'delivery';
  } else if (event.user.email.includes('cajero@')) {
    userRole = 'cajero';
  } else if (event.user.email.includes('cocinero@')) {
    userRole = 'cocinero';
  }
  
  // O usar app_metadata si tienes roles configurados
  if (event.user.app_metadata && event.user.app_metadata.role) {
    userRole = event.user.app_metadata.role;
  }
  
  // Agregar custom claims al token
  api.idToken.setCustomClaim(`${namespace}roles`, [userRole]);
  api.idToken.setCustomClaim(`${sabrosoNamespace}roles`, [userRole]);
  api.idToken.setCustomClaim('roles', [userRole]);
  api.idToken.setCustomClaim('role', userRole);
  
  // También agregar al access token
  api.accessToken.setCustomClaim(`${namespace}roles`, [userRole]);
  api.accessToken.setCustomClaim(`${sabrosoNamespace}roles`, [userRole]);
  api.accessToken.setCustomClaim('roles', [userRole]);
  api.accessToken.setCustomClaim('role', userRole);
};
```

### 2. Asignar Roles a Usuarios

Opción A - **Via Email Pattern** (más simple):
- `admin@tudominio.com` → rol 'administrador'
- `delivery@tudominio.com` → rol 'delivery' 
- `cajero@tudominio.com` → rol 'cajero'
- `cocinero@tudominio.com` → rol 'cocinero'
- Cualquier otro → rol 'cliente'

Opción B - **Via User Metadata** (más flexible):
```javascript
// En Auth0 Dashboard > Users > [usuario] > Metadata
{
  "role": "administrador"
}
```

### 3. Configurar Audience en Auth0

1. Ve a **Applications > APIs** en Auth0
2. Crea o verifica que existe una API con identifier: `https://api-test/`
3. Este debe coincidir con `VITE_AUTH0_AUDIENCE` en tu `.env`

## 🔍 Roles Disponibles

```typescript
const ROLES = {
  ADMINISTRADOR: 'administrador',  // Acceso total
  CAJERO: 'cajero',               // Funciones de caja
  COCINERO: 'cocinero',           // Funciones de cocina
  DELIVERY: 'delivery',           // Solo pedidos delivery
  CLIENTE: 'cliente'              // Solo vistas públicas
};
```

## 🧪 Cómo Probar

### Activar Modo Desarrollador
1. **Combinación secreta**: Presiona `Ctrl + Shift + D E V` (en secuencia)
2. Aparecerá notificación confirmando activación
3. Se mostrarán todas las herramientas de desarrollo

### Testing en Desarrollo
1. Activa modo desarrollador con la combinación de teclas
2. Usa el toggle DEV/PROD (botón flotante abajo-derecha)
3. Cambia entre usuarios mock desde el selector del header
4. Verifica que los permisos funcionan correctamente

### Testing en Producción
1. Desactiva modo desarrollo con el toggle
2. Inicia sesión con Auth0 real
3. Verifica que tu usuario tenga el rol correcto
4. Confirma que los permisos son los mismos

## ⚡ Extracción de Roles - Orden de Prioridad

El sistema busca roles en este orden:

1. `https://api-test/roles[0]`
2. `https://sabroso.com/roles[0]`
3. `roles[0]`
4. `role`
5. 'cliente' (default si no encuentra nada)

## 🔄 Experiencia de Usuario

### Para Clientes/Usuarios Finales
- **Vista limpia**: Sin elementos de desarrollo visibles
- **Navegación normal**: Solo funcionalidades de la aplicación
- **Autenticación real**: Login con Auth0 (cuando esté configurado)

### Para Desarrolladores
- **Activación**: `Ctrl + Shift + D E V`
- **Herramientas completas**: Selector de usuarios, toggles, debugging
- **Pista discreta**: Hint temporal aparece a los 3 segundos
- **Persistencia**: Se recuerda la preferencia en localStorage

## 🔄 Cambio Entre Modos

- **Desarrollo → Producción**: Click en toggle, página se recarga automáticamente
- **Producción → Desarrollo**: Modifica `VITE_USE_MOCK_USERS=true` en `.env`
- **Activar herramientas dev**: `Ctrl + Shift + D E V`

## ✅ Verificación de Funcionamiento

La seguridad está **100% lista**. Solo necesitas:

1. ✅ **Backend corriendo** (puerto 3000)
2. ⚠️ **Configurar Action en Auth0** (para roles)
3. ⚠️ **Asignar roles a usuarios** en Auth0
4. ✅ **Variables de entorno** configuradas

## 🚨 Troubleshooting

### Usuario sin rol
- **Síntoma**: Usuario queda como 'cliente' siempre
- **Solución**: Verificar que la Action está activa y asignando roles

### Error 401 en endpoints
- **Síntoma**: APIs fallan con Unauthorized
- **Solución**: Verificar que `VITE_AUTH0_AUDIENCE` coincide con API en Auth0

### Toggle no funciona
- **Síntoma**: No cambia entre dev/prod
- **Solución**: Verificar que estás en modo desarrollo (`npm run dev`)

## 📞 Soporte

Si necesitas ayuda específica con la configuración de Auth0, puedes usar estos usuarios mock para verificar que todo funciona antes de configurar Auth0:

- 👨‍���� **Juan Administrador** (administrador)
- 👩‍💼 **María Empleada** (empleado) 
- 🚚 **Ana Delivery** (delivery)
- 👤 **Carlos Cliente** (cliente)
