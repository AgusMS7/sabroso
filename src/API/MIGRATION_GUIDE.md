# Guía de Migración: De Requests a Servicios

Esta guía explica cómo migrar de los requests actuales (que usan axios directamente) a los nuevos servicios centralizados.

## Estructura Actual vs Nueva

### ANTES (Requests antiguos)
```typescript
// ClienteRequests.tsx
import axios from 'axios';
import { backend_url } from '../../../Utils/ConstUtils';

export const getCliente = async (clienteId: string, token?: string) => {
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const response = await axios.get(`${backend_url}/clientes/${clienteId}`, { headers });
  return response.data;
};

export const updateCliente = async ({ clienteId, clienteData, token }) => {
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const response = await axios.put(`${backend_url}/clientes/${clienteId}`, clienteData, { headers });
  return response.data;
};
```

### DESPUÉS (Nuevos servicios)
```typescript
// Usando el servicio
import { ClienteService } from '../API/Services';

// En lugar de getCliente
const cliente = await ClienteService.getById(clienteId, token);

// En lugar de updateCliente
const clienteActualizado = await ClienteService.update(clienteId, clienteData, token);
```

## Migración por Módulos

### 1. ClienteRequests → ClienteService

**Archivo actual:** `src/API/Requests/ClienteRequests/ClienteRequests.tsx`
**Reemplazar con:** `ClienteService` de `src/API/Services`

| Función Antigua | Nuevo Método del Servicio | Notas |
|-----------------|---------------------------|-------|
| `getCliente(id, token)` | `ClienteService.getById(id, token)` | Mismo comportamiento |
| `updateCliente({clienteId, clienteData, token})` | `ClienteService.update(clienteId, clienteData, token)` | Parámetros simplificados |
| `getAllClientes(token)` | `ClienteService.getAll(token)` | Nuevo método disponible |
| `createCliente(data, token)` | `ClienteService.create(data, token)` | Nuevo método disponible |

### 2. PedidoRequests → PedidoService

**Archivo actual:** `src/API/Requests/PedidoRequests/PedidoRequests.tsx`

| Función Antigua | Nuevo Método del Servicio |
|-----------------|---------------------------|
| `postPedido(pedidoData, token)` | `PedidoService.create(pedidoData, token)` |
| `getPedidos(userId)` | `PedidoService.getByUserId(userId)` o `PedidoService.getByClienteId(clienteId)` |
| `getPedido(id)` | `PedidoService.getById(id)` |
| `updatePedido(id, pedido)` | `PedidoService.update(id, pedido)` |
| `deletePedido(id)` | `PedidoService.softDelete(id)` |

### 3. IngredienteRequests → IngredienteService

**Archivo actual:** `src/API/Requests/IngredienteRequests/IngredienteRequests.tsx`

| Función Antigua | Nuevo Método del Servicio |
|-----------------|---------------------------|
| `createIngrediente({ingrediente, imagen})` | `IngredienteService.create(ingrediente)` + `IngredienteService.actualizarImagen(id, imagen)` |
| `updateIngrediente({id, ingrediente, imagen})` | `IngredienteService.update(id, ingrediente)` + `IngredienteService.actualizarImagen(id, imagen)` |
| `getIngredientes()` | `IngredienteService.getAll()` |
| `getIngrediente(id)` | `IngredienteService.getById(id)` |

### 4. BaseRequests → ApiService

**Archivo actual:** `src/API/Requests/BaseRequests.tsx`
**Reemplazar con:** Métodos de `ApiService`

| Función Antigua | Nuevo Método |
|-----------------|-------------|
| `getAll({endpoint, token})` | Los servicios específicos manejan esto |
| `getOne({id, endpoint, token})` | Los servicios específicos manejan esto |
| `save({endpoint, object, token})` | Los servicios específicos manejan esto |
| `update({endpoint, object, id, token})` | Los servicios específicos manejan esto |
| `softDelete({id, endpoint, token})` | Los servicios específicos manejan esto |

## Ejemplos de Migración Completa

### Ejemplo 1: Componente que usa ClienteRequests

**ANTES:**
```typescript
// En un componente React
import { getCliente, updateCliente } from '../API/Requests/ClienteRequests/ClienteRequests';

const PerfilComponent = () => {
  const [cliente, setCliente] = useState(null);
  
  useEffect(() => {
    const loadCliente = async () => {
      try {
        const data = await getCliente(clienteId, token);
        setCliente(data);
      } catch (error) {
        console.error('Error:', error);
      }
    };
    loadCliente();
  }, [clienteId]);

  const handleUpdate = async (clienteData) => {
    try {
      await updateCliente({ clienteId, clienteData, token });
      // Recargar datos
      const updated = await getCliente(clienteId, token);
      setCliente(updated);
    } catch (error) {
      console.error('Error:', error);
    }
  };
};
```

**DESPUÉS (Opción 1 - Usando servicios directamente):**
```typescript
// En un componente React
import { ClienteService } from '../API/Services';

const PerfilComponent = () => {
  const [cliente, setCliente] = useState(null);
  
  useEffect(() => {
    const loadCliente = async () => {
      try {
        const data = await ClienteService.getById(clienteId, token);
        setCliente(data);
      } catch (error) {
        console.error('Error:', error);
      }
    };
    loadCliente();
  }, [clienteId]);

  const handleUpdate = async (clienteData) => {
    try {
      const updated = await ClienteService.update(clienteId, clienteData, token);
      setCliente(updated);
    } catch (error) {
      console.error('Error:', error);
    }
  };
};
```

**DESPUÉS (Opción 2 - Usando hooks personalizados):**
```typescript
// En un componente React
import { useCliente, useClienteOperations } from '../API/hooks/useServices';

const PerfilComponent = () => {
  const { data: cliente, loading, error, refetch } = useCliente(clienteId);
  const { update } = useClienteOperations();
  
  const handleUpdate = async (clienteData) => {
    try {
      await update.execute(clienteId, clienteData);
      refetch(); // Recargar datos
    } catch (error) {
      console.error('Error:', error);
    }
  };

  if (loading) return <div>Cargando...</div>;
  if (error) return <div>Error: {error}</div>;
  
  return (
    <div>
      {/* Renderizar cliente */}
    </div>
  );
};
```

## Beneficios de la Migración

### 1. Manejo de Errores Centralizado
- Los servicios incluyen manejo automático de errores con notificaciones
- Logging consistente en toda la aplicación
- Reintento automático en caso de errores de red

### 2. Interceptores HTTP
- Manejo automático de tokens JWT
- Transformación de requests y responses
- Logging automático de todas las llamadas HTTP

### 3. Tipos TypeScript
- Interfaces completas para todos los DTOs
- Validación en tiempo de compilación
- Mejor autocompletado en IDEs

### 4. Hooks Personalizados
- Estados de loading/error automáticos
- Refetch automático
- Optimistic updates

### 5. Consistencia
- Todos los servicios siguen el mismo patrón
- Métodos CRUD estandarizados
- Configuración centralizada

## Plan de Migración Gradual

### Fase 1: Migrar componentes críticos
1. Autenticación y registro de usuarios
2. Gestión de pedidos
3. Carrito de compras

### Fase 2: Migrar ABM (Altas, Bajas, Modificaciones)
1. Gestión de clientes
2. Gestión de productos
3. Gestión de categorías

### Fase 3: Migrar funcionalidades avanzadas
1. Reportes y ranking
2. Facturas
3. Domicilios

### Fase 4: Cleanup
1. Eliminar archivos de requests antiguos
2. Actualizar imports en toda la aplicación
3. Testing completo

## Comandos para la Migración

```bash
# 1. Buscar todos los archivos que importan requests antiguos
Get-ChildItem -Recurse -Include "*.tsx","*.ts" | Select-String -Pattern "from.*Requests"

# 2. Buscar usos específicos de funciones de requests
Get-ChildItem -Recurse -Include "*.tsx","*.ts" | Select-String -Pattern "getCliente|updateCliente|postPedido"

# 3. Buscar imports de BaseRequests
Get-ChildItem -Recurse -Include "*.tsx","*.ts" | Select-String -Pattern "BaseRequests"
```

## Validación Post-Migración

### 1. Verificar que no hay imports antiguos
```bash
# Buscar imports de requests antiguos
Get-ChildItem -Recurse -Include "*.tsx","*.ts" | Select-String -Pattern "/Requests/"
```

### 2. Verificar que todos los servicios funcionan
- Probar CRUD completo en cada módulo
- Verificar autenticación
- Probar manejo de errores

### 3. Testing
- Ejecutar tests unitarios
- Probar flujos críticos end-to-end
- Verificar performance

## Notas Importantes

1. **Backward Compatibility**: Los servicios mantienen compatibilidad con los endpoints existentes
2. **Error Handling**: Los servicios incluyen mejor manejo de errores que los requests actuales
3. **Performance**: Los servicios incluyen optimizaciones como debouncing y throttling
4. **Monitoring**: Todos los servicios incluyen logging detallado para debugging
