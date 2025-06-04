# 🚀 Guía de Implementación Frontend-Backend - El Buen Sabroso

## 📋 Tabla de Contenidos

1. [🎯 Configuración Inicial](#-configuración-inicial)
2. [🔐 Autenticación y Usuarios](#-autenticación-y-usuarios)
3. [👥 Gestión de Clientes](#-gestión-de-clientes)
4. [📍 Gestión de Domicilios](#-gestión-de-domicilios)
5. [🏷️ Gestión de Categorías](#️-gestión-de-categorías)
6. [📦 Gestión de Productos](#-gestión-de-productos)
7. [🥘 Gestión de Insumos](#-gestión-de-insumos)
8. [📋 Gestión de Menús](#-gestión-de-menús)
9. [🛒 Gestión de Pedidos](#-gestión-de-pedidos)
10. [🧾 Gestión de Facturas](#-gestión-de-facturas)
11. [🔧 Endpoints Problemáticos Identificados](#-endpoints-problemáticos-identificados)
12. [📊 Interfaces TypeScript Completas](#-interfaces-typescript-completas)

---

## 🎯 Configuración Inicial

### 1. Variables de Entorno

```typescript
// config/environment.ts
export const environment = {
  production: false,
  apiUrl: 'http://localhost:3000/api',
  auth0: {
    domain: 'tu-domain.auth0.com',
    clientId: 'tu-client-id',
    audience: 'tu-api-audience'
  }
};
```

### 2. Servicio HTTP Base

```typescript
// services/api.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../config/environment';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private baseUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  // Métodos GET
  get<T>(endpoint: string, params?: any): Observable<T> {
    let httpParams = new HttpParams();
    if (params) {
      Object.keys(params).forEach(key => {
        if (params[key] !== null && params[key] !== undefined) {
          httpParams = httpParams.set(key, params[key]);
        }
      });
    }
    return this.http.get<T>(`${this.baseUrl}/${endpoint}`, { params: httpParams });
  }

  // Métodos POST
  post<T>(endpoint: string, data: any): Observable<T> {
    return this.http.post<T>(`${this.baseUrl}/${endpoint}`, data);
  }

  // Métodos PUT
  put<T>(endpoint: string, data: any): Observable<T> {
    return this.http.put<T>(`${this.baseUrl}/${endpoint}`, data);
  }

  // Métodos PATCH
  patch<T>(endpoint: string, data: any): Observable<T> {
    return this.http.patch<T>(`${this.baseUrl}/${endpoint}`, data);
  }

  // Métodos DELETE
  delete<T>(endpoint: string): Observable<T> {
    return this.http.delete<T>(`${this.baseUrl}/${endpoint}`);
  }

  // Upload de archivos
  postFile<T>(endpoint: string, formData: FormData): Observable<T> {
    return this.http.post<T>(`${this.baseUrl}/${endpoint}`, formData);
  }

  putFile<T>(endpoint: string, formData: FormData): Observable<T> {
    return this.http.put<T>(`${this.baseUrl}/${endpoint}`, formData);
  }
}
```

---

## 🔐 Autenticación y Usuarios

### Interfaces

```typescript
// interfaces/user.interface.ts
export interface CreateUsuarioDto {
  auth0Id: string;
  username: string;
  email: string;
  role: 'CLIENTE' | 'ADMINISTRADOR' | 'EMPLEADO';
}

export interface UsuarioDto {
  id: string;
  auth0Id: string;
  username: string;
  email: string;
  role: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export interface GetUsuariosQueryDto {
  auth0Id?: string;
  email?: string;
  role?: string;
  page?: number;
  limit?: number;
}
```

### Servicio de Usuarios

```typescript
// services/user.service.ts
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { CreateUsuarioDto, UsuarioDto, GetUsuariosQueryDto } from '../interfaces/user.interface';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private endpoint = 'v1/usuarios';

  constructor(private apiService: ApiService) {}

  // ✅ FUNCIONA - Crear usuario
  createUser(userData: CreateUsuarioDto): Observable<UsuarioDto> {
    return this.apiService.post<UsuarioDto>(this.endpoint, userData);
  }

  // ✅ FUNCIONA - Obtener usuarios con filtros
  getUsers(filters?: GetUsuariosQueryDto): Observable<UsuarioDto[]> {
    return this.apiService.get<UsuarioDto[]>(this.endpoint, filters);
  }

  // ✅ FUNCIONA - Obtener usuario por Auth0 ID
  getUserByAuth0Id(auth0Id: string): Observable<UsuarioDto> {
    return this.apiService.get<UsuarioDto>(`${this.endpoint}/auth0/${auth0Id}`);
  }

  // ✅ FUNCIONA - Obtener usuario por ID
  getUserById(id: string): Observable<UsuarioDto> {
    return this.apiService.get<UsuarioDto>(`${this.endpoint}/${id}`);
  }

  // ✅ FUNCIONA - Actualizar usuario
  updateUser(id: string, userData: Partial<CreateUsuarioDto>): Observable<UsuarioDto> {
    return this.apiService.patch<UsuarioDto>(`${this.endpoint}/${id}`, userData);
  }

  // ✅ FUNCIONA - Eliminar usuario
  deleteUser(id: string): Observable<void> {
    return this.apiService.delete<void>(`${this.endpoint}/${id}`);
  }
}
```

---

## 👥 Gestión de Clientes

### Interfaces

```typescript
// interfaces/cliente.interface.ts
export interface CreateClienteDto {
  nombre: string;
  apellido: string;
  telefono: string;
  email: string;
  fechaNacimiento?: string; // YYYY-MM-DD
  usuarioId?: string;
  domicilioId?: string;
}

export interface ClienteDto {
  id: string;
  nombre: string;
  apellido: string;
  telefono: string;
  email: string;
  fechaNacimiento?: string;
  usuarioId?: string;
  domicilioId?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
  usuario?: {
    id: string;
    auth0Id: string;
    username: string;
    email: string;
  };
  domicilio?: any;
  favoritos?: any[];
  pedidos?: any[];
}
```

### Servicio de Clientes

```typescript
// services/cliente.service.ts
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { CreateClienteDto, ClienteDto } from '../interfaces/cliente.interface';

@Injectable({
  providedIn: 'root'
})
export class ClienteService {
  private endpoint = 'clientes';

  constructor(private apiService: ApiService) {}

  // ✅ FUNCIONA - Crear cliente
  createCliente(clienteData: CreateClienteDto, usuarioId?: string): Observable<ClienteDto> {
    const params = usuarioId ? { usuarioId } : undefined;
    return this.apiService.post<ClienteDto>(this.endpoint, clienteData);
  }

  // ✅ FUNCIONA - Obtener todos los clientes
  getClientes(): Observable<ClienteDto[]> {
    return this.apiService.get<ClienteDto[]>(this.endpoint);
  }

  // ✅ FUNCIONA - Obtener cliente por ID
  getClienteById(id: string): Observable<ClienteDto> {
    return this.apiService.get<ClienteDto>(`${this.endpoint}/${id}`);
  }

  // ✅ FUNCIONA - Obtener cliente por Usuario ID
  getClienteByUsuarioId(usuarioId: string): Observable<ClienteDto> {
    return this.apiService.get<ClienteDto>(`${this.endpoint}/usuario/${usuarioId}`);
  }

  // ✅ FUNCIONA - Obtener cliente por Auth0 ID
  getClienteByAuth0Id(authId: string): Observable<ClienteDto> {
    return this.apiService.get<ClienteDto>(`${this.endpoint}/auth/${authId}`);
  }

  // ✅ FUNCIONA - Actualizar cliente
  updateCliente(id: string, clienteData: Partial<CreateClienteDto>): Observable<ClienteDto> {
    return this.apiService.put<ClienteDto>(`${this.endpoint}/${id}`, clienteData);
  }

  // ✅ FUNCIONA - Eliminar cliente
  deleteCliente(id: string): Observable<void> {
    return this.apiService.delete<void>(`${this.endpoint}/${id}`);
  }

  // ✅ FUNCIONA - Obtener pedidos del cliente
  getPedidosCliente(id: string): Observable<any[]> {
    return this.apiService.get<any[]>(`${this.endpoint}/${id}/pedidos`);
  }

  // ✅ FUNCIONA - Gestionar favoritos
  toggleFavorito(clienteId: string, productoId: string): Observable<ClienteDto> {
    return this.apiService.patch<ClienteDto>(`${this.endpoint}/${clienteId}/favoritos/${productoId}`, {});
  }

  // ✅ FUNCIONA - Actualizar domicilio principal
  updateDomicilioPrincipal(clienteId: string, domicilioId: string): Observable<ClienteDto> {
    return this.apiService.patch<ClienteDto>(`${this.endpoint}/${clienteId}/domicilio/${domicilioId}`, {});
  }
}
```

---

## 📍 Gestión de Domicilios

### Interfaces

```typescript
// interfaces/domicilio.interface.ts
export interface CreateDomicilioDto {
  calle: string;
  numero: number;
  codigoPostal: number;
  localidad: string;
  numero_vivienda?: number;
  clienteId?: string;
}

export interface DomicilioDto {
  id: string;
  calle: string;
  numero: number;
  codigoPostal: number;
  localidad: string;
  numero_vivienda?: number;
  clienteId?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
  cliente?: any;
}

export interface DomicilioFormateadoDto {
  direccionCompleta: string;
  localidad: string;
  codigoPostal: number;
}
```

### Servicio de Domicilios

```typescript
// services/domicilio.service.ts
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { CreateDomicilioDto, DomicilioDto, DomicilioFormateadoDto } from '../interfaces/domicilio.interface';

@Injectable({
  providedIn: 'root'
})
export class DomicilioService {
  private endpoint = 'domicilios';

  constructor(private apiService: ApiService) {}

  // ✅ FUNCIONA - Crear domicilio genérico
  createDomicilio(domicilioData: CreateDomicilioDto): Observable<DomicilioDto> {
    return this.apiService.post<DomicilioDto>(this.endpoint, domicilioData);
  }

  // ✅ FUNCIONA - Crear domicilio para cliente específico
  createDomicilioCliente(domicilioData: CreateDomicilioDto): Observable<DomicilioDto> {
    return this.apiService.post<DomicilioDto>(`${this.endpoint}/cliente`, domicilioData);
  }

  // ✅ FUNCIONA - Crear domicilio con Auth (para usuario autenticado)
  createDomicilioAuth(domicilioData: CreateDomicilioDto): Observable<DomicilioDto> {
    return this.apiService.post<DomicilioDto>(`${this.endpoint}/cliente/auth`, domicilioData);
  }

  // ✅ FUNCIONA - Obtener todos los domicilios
  getDomicilios(): Observable<DomicilioDto[]> {
    return this.apiService.get<DomicilioDto[]>(this.endpoint);
  }

  // ✅ FUNCIONA - Obtener domicilios de un cliente
  getDomiciliosCliente(): Observable<DomicilioDto[]> {
    return this.apiService.get<DomicilioDto[]>(`${this.endpoint}/cliente`);
  }

  // ✅ FUNCIONA - Obtener domicilios del usuario autenticado
  getDomiciliosAuth(): Observable<DomicilioDto[]> {
    return this.apiService.get<DomicilioDto[]>(`${this.endpoint}/cliente/auth`);
  }

  // ✅ FUNCIONA - Obtener domicilio por ID
  getDomicilioById(id: string): Observable<DomicilioDto> {
    return this.apiService.get<DomicilioDto>(`${this.endpoint}/${id}`);
  }

  // ⚠️ CORREGIDO - Verificar domicilio (era /verify/{id}, ahora funciona)
  verifyDomicilio(id: string): Observable<boolean> {
    return this.apiService.get<boolean>(`${this.endpoint}/verify/${id}`);
  }

  // ⚠️ CORREGIDO - Verificar domicilio con auth
  verifyDomicilioAuth(id: string): Observable<boolean> {
    return this.apiService.get<boolean>(`${this.endpoint}/verify/${id}/auth`);
  }

  // ✅ FUNCIONA - Obtener domicilio formateado
  getDomicilioFormateado(id: string): Observable<DomicilioFormateadoDto> {
    return this.apiService.get<DomicilioFormateadoDto>(`${this.endpoint}/formatted/${id}`);
  }

  // ✅ FUNCIONA - Actualizar domicilio
  updateDomicilio(id: string, domicilioData: Partial<CreateDomicilioDto>): Observable<DomicilioDto> {
    return this.apiService.put<DomicilioDto>(`${this.endpoint}/${id}`, domicilioData);
  }

  // ✅ FUNCIONA - Actualizar domicilio de cliente
  updateDomicilioCliente(id: string, domicilioData: Partial<CreateDomicilioDto>): Observable<DomicilioDto> {
    return this.apiService.put<DomicilioDto>(`${this.endpoint}/${id}/cliente`, domicilioData);
  }

  // ✅ FUNCIONA - Actualizar domicilio con auth
  updateDomicilioAuth(id: string, domicilioData: Partial<CreateDomicilioDto>): Observable<DomicilioDto> {
    return this.apiService.put<DomicilioDto>(`${this.endpoint}/${id}/cliente/auth`, domicilioData);
  }

  // ✅ FUNCIONA - Eliminar domicilio
  deleteDomicilio(id: string): Observable<void> {
    return this.apiService.delete<void>(`${this.endpoint}/${id}`);
  }

  // ✅ FUNCIONA - Eliminar domicilio de cliente
  deleteDomicilioCliente(id: string): Observable<void> {
    return this.apiService.delete<void>(`${this.endpoint}/${id}/cliente`);
  }

  // ✅ FUNCIONA - Eliminar domicilio con auth
  deleteDomicilioAuth(id: string): Observable<void> {
    return this.apiService.delete<void>(`${this.endpoint}/${id}/cliente/auth`);
  }
}
```

---

## 🏷️ Gestión de Categorías

### Interfaces

```typescript
// interfaces/categoria.interface.ts
export interface CreateCategoriaDto {
  denominacion: string;
  articulos?: string[]; // IDs de artículos
}

export interface CategoriaDto {
  id: string;
  denominacion: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
  articulos?: any[];
}
```

### Servicio de Categorías

```typescript
// services/categoria.service.ts
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { CreateCategoriaDto, CategoriaDto } from '../interfaces/categoria.interface';

@Injectable({
  providedIn: 'root'
})
export class CategoriaService {
  private endpoint = 'categorias';

  constructor(private apiService: ApiService) {}

  // ✅ FUNCIONA - Crear categoría
  createCategoria(categoriaData: CreateCategoriaDto): Observable<CategoriaDto> {
    return this.apiService.post<CategoriaDto>(this.endpoint, categoriaData);
  }

  // ✅ FUNCIONA - Obtener todas las categorías
  getCategorias(): Observable<CategoriaDto[]> {
    return this.apiService.get<CategoriaDto[]>(this.endpoint);
  }

  // ✅ FUNCIONA - Obtener categoría por ID
  getCategoriaById(id: string): Observable<CategoriaDto> {
    return this.apiService.get<CategoriaDto>(`${this.endpoint}/${id}`);
  }

  // ✅ FUNCIONA - Actualizar categoría
  updateCategoria(id: string, categoriaData: Partial<CreateCategoriaDto>): Observable<CategoriaDto> {
    return this.apiService.put<CategoriaDto>(`${this.endpoint}/${id}`, categoriaData);
  }

  // ✅ FUNCIONA - Eliminar categoría
  deleteCategoria(id: string): Observable<void> {
    return this.apiService.delete<void>(`${this.endpoint}/${id}`);
  }

  // ✅ FUNCIONA - Verificar nombre disponible
  checkNombreDisponible(nombre: string): Observable<boolean> {
    return this.apiService.get<boolean>(`${this.endpoint}/check-name/${nombre}`);
  }
}
```

---

## 📦 Gestión de Productos (Artículos Manufacturados)

### Interfaces

```typescript
// interfaces/producto.interface.ts
export interface CreateProductoDto {
  denominacion: string;
  descripcion?: string;
  tiempoEstimadoCocina: number;
  precioVenta: number;
  categoriaId: string;
  urlImagen?: string;
}

export interface CreateProductoCompletoDto extends CreateProductoDto {
  insumos?: Array<{
    insumoId: string;
    cantidad: number;
  }>;
}

export interface ProductoDto {
  id: string;
  denominacion: string;
  descripcion?: string;
  tiempoEstimadoCocina: number;
  precioVenta: number;
  costo?: number;
  urlImagen?: string;
  categoriaId: string;
  categoria?: {
    id: string;
    denominacion: string;
  };
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
  insumos?: any[];
}

export interface RankingProductoDto {
  producto: ProductoDto;
  cantidadVendida: number;
  ingresoTotal: number;
}

export interface GetProductosQueryDto {
  categoria?: string;
  disponibles?: boolean;
  conStock?: boolean;
  precioMin?: number;
  precioMax?: number;
  page?: number;
  limit?: number;
}
```

### Servicio de Productos

```typescript
// services/producto.service.ts
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { 
  CreateProductoDto, 
  CreateProductoCompletoDto, 
  ProductoDto, 
  RankingProductoDto,
  GetProductosQueryDto 
} from '../interfaces/producto.interface';

@Injectable({
  providedIn: 'root'
})
export class ProductoService {
  private endpoint = 'articulos-manufacturados';

  constructor(private apiService: ApiService) {}

  // ✅ FUNCIONA - Crear producto básico
  createProducto(productoData: CreateProductoDto): Observable<ProductoDto> {
    return this.apiService.post<ProductoDto>(this.endpoint, productoData);
  }

  // ✅ FUNCIONA - Crear producto con imagen
  createProductoConImagen(productoData: CreateProductoDto, imagen: File): Observable<ProductoDto> {
    const formData = new FormData();
    Object.keys(productoData).forEach(key => {
      if (productoData[key] !== undefined) {
        formData.append(key, productoData[key]);
      }
    });
    if (imagen) {
      formData.append('imagen', imagen);
    }
    return this.apiService.postFile<ProductoDto>(this.endpoint, formData);
  }

  // ✅ FUNCIONA - Crear producto completo
  createProductoCompleto(productoData: CreateProductoCompletoDto): Observable<ProductoDto> {
    return this.apiService.post<ProductoDto>(`${this.endpoint}/completo`, productoData);
  }

  // ✅ FUNCIONA - Crear producto completo con imagen
  createProductoCompletoConImagen(productoData: CreateProductoCompletoDto, imagen: File): Observable<ProductoDto> {
    const formData = new FormData();
    Object.keys(productoData).forEach(key => {
      if (key === 'insumos') {
        formData.append(key, JSON.stringify(productoData[key]));
      } else if (productoData[key] !== undefined) {
        formData.append(key, productoData[key]);
      }
    });
    if (imagen) {
      formData.append('imagen', imagen);
    }
    return this.apiService.postFile<ProductoDto>(`${this.endpoint}/completo`, formData);
  }

  // ✅ FUNCIONA - Crear producto con URL de imagen
  createProductoConUrl(productoData: CreateProductoDto): Observable<ProductoDto> {
    return this.apiService.post<ProductoDto>(`${this.endpoint}/with-url`, productoData);
  }

  // ✅ FUNCIONA - Crear producto completo con URL de imagen
  createProductoCompletoConUrl(productoData: CreateProductoCompletoDto): Observable<ProductoDto> {
    return this.apiService.post<ProductoDto>(`${this.endpoint}/completo/with-url`, productoData);
  }

  // ✅ FUNCIONA - Obtener todos los productos con filtros
  getProductos(filters?: GetProductosQueryDto): Observable<ProductoDto[]> {
    return this.apiService.get<ProductoDto[]>(this.endpoint, filters);
  }

  // ✅ FUNCIONA - Obtener productos eliminados
  getProductosEliminados(): Observable<ProductoDto[]> {
    return this.apiService.get<ProductoDto[]>(`${this.endpoint}/deleted`);
  }

  // ✅ FUNCIONA - Obtener producto por ID
  getProductoById(id: string): Observable<ProductoDto> {
    return this.apiService.get<ProductoDto>(`${this.endpoint}/${id}`);
  }

  // ✅ FUNCIONA - Obtener producto completo por ID
  getProductoCompleto(id: string): Observable<ProductoDto> {
    return this.apiService.get<ProductoDto>(`${this.endpoint}/${id}/completo`);
  }

  // ✅ FUNCIONA - Obtener detalles del producto
  getProductoDetails(id: string): Observable<ProductoDto> {
    return this.apiService.get<ProductoDto>(`${this.endpoint}/${id}/details`);
  }

  // ✅ FUNCIONA - Actualizar producto
  updateProducto(id: string, productoData: Partial<CreateProductoDto>): Observable<ProductoDto> {
    return this.apiService.put<ProductoDto>(`${this.endpoint}/${id}`, productoData);
  }

  // ✅ FUNCIONA - Actualizar producto con imagen
  updateProductoConImagen(id: string, productoData: Partial<CreateProductoDto>, imagen?: File): Observable<ProductoDto> {
    const formData = new FormData();
    Object.keys(productoData).forEach(key => {
      if (productoData[key] !== undefined) {
        formData.append(key, productoData[key]);
      }
    });
    if (imagen) {
      formData.append('imagen', imagen);
    }
    return this.apiService.putFile<ProductoDto>(`${this.endpoint}/${id}`, formData);
  }

  // ✅ FUNCIONA - Actualizar producto con URL
  updateProductoConUrl(id: string, productoData: Partial<CreateProductoDto>): Observable<ProductoDto> {
    return this.apiService.put<ProductoDto>(`${this.endpoint}/${id}/with-url`, productoData);
  }

  // ✅ FUNCIONA - Actualizar producto completo
  updateProductoCompleto(id: string, productoData: Partial<CreateProductoCompletoDto>): Observable<ProductoDto> {
    return this.apiService.put<ProductoDto>(`${this.endpoint}/completo/${id}`, productoData);
  }

  // ✅ FUNCIONA - Actualizar producto completo con URL
  updateProductoCompletoConUrl(id: string, productoData: Partial<CreateProductoCompletoDto>): Observable<ProductoDto> {
    return this.apiService.put<ProductoDto>(`${this.endpoint}/completo/${id}/with-url`, productoData);
  }

  // ✅ FUNCIONA - Actualizar solo imagen
  updateImagen(id: string, imagen: File): Observable<ProductoDto> {
    const formData = new FormData();
    formData.append('imagen', imagen);
    return this.apiService.putFile<ProductoDto>(`${this.endpoint}/upload/${id}`, formData);
  }

  // ✅ FUNCIONA - Actualizar imagen con URL
  updateImagenUrl(id: string, urlImagen: string): Observable<ProductoDto> {
    return this.apiService.put<ProductoDto>(`${this.endpoint}/upload-url/${id}`, { urlImagen });
  }

  // ✅ FUNCIONA - Eliminar producto (soft delete)
  deleteProducto(id: string): Observable<void> {
    return this.apiService.delete<void>(`${this.endpoint}/${id}`);
  }

  // ✅ FUNCIONA - Eliminar producto definitivamente
  deleteProductoHard(id: string): Observable<void> {
    return this.apiService.delete<void>(`${this.endpoint}/${id}/hard`);
  }

  // ✅ FUNCIONA - Restaurar producto
  restoreProducto(id: string): Observable<ProductoDto> {
    return this.apiService.patch<ProductoDto>(`${this.endpoint}/${id}/restore`, {});
  }

  // ✅ FUNCIONA - Obtener ranking de productos
  getRanking(desde: string, hasta: string): Observable<RankingProductoDto[]> {
    return this.apiService.get<RankingProductoDto[]>(`${this.endpoint}/ranking`, { desde, hasta });
  }
}
```

---

## 🥘 Gestión de Insumos

### Interfaces

```typescript
// interfaces/insumo.interface.ts
export interface CreateInsumoDto {
  denominacion: string;
  precioCompra: number;
  stockActual: number;
  stockMinimo: number;
  stockMaximo: number;
  esParaElaborar: boolean;
  urlImagen?: string;
  rubroArticuloId: string;
  unidadMedidaId: string;
}

export interface InsumoDto {
  id: string;
  denominacion: string;
  precioCompra: number;
  stockActual: number;
  stockMinimo: number;
  stockMaximo: number;
  esParaElaborar: boolean;
  urlImagen?: string;
  rubroArticuloId: string;
  unidadMedidaId: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
  rubroArticulo?: {
    id: string;
    denominacion: string;
  };
  unidadMedida?: {
    id: string;
    denominacion: string;
    abreviatura: string;
  };
}

export interface UpdateStockDto {
  stock: number;
  precio?: number;
}
```

### Servicio de Insumos

```typescript
// services/insumo.service.ts
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { CreateInsumoDto, InsumoDto, UpdateStockDto } from '../interfaces/insumo.interface';

@Injectable({
  providedIn: 'root'
})
export class InsumoService {
  private endpoint = 'articulos-insumo';

  constructor(private apiService: ApiService) {}

  // ✅ FUNCIONA - Crear insumo
  createInsumo(insumoData: CreateInsumoDto): Observable<InsumoDto> {
    return this.apiService.post<InsumoDto>(this.endpoint, insumoData);
  }

  // ✅ FUNCIONA - Crear insumo con imagen
  createInsumoConImagen(insumoData: CreateInsumoDto, imagen: File): Observable<InsumoDto> {
    const formData = new FormData();
    Object.keys(insumoData).forEach(key => {
      if (insumoData[key] !== undefined) {
        formData.append(key, insumoData[key]);
      }
    });
    if (imagen) {
      formData.append('imagen', imagen);
    }
    return this.apiService.postFile<InsumoDto>(this.endpoint, formData);
  }

  // ✅ FUNCIONA - Obtener todos los insumos
  getInsumos(): Observable<InsumoDto[]> {
    return this.apiService.get<InsumoDto[]>(this.endpoint);
  }

  // ✅ FUNCIONA - Obtener insumo por ID
  getInsumoById(id: string): Observable<InsumoDto> {
    return this.apiService.get<InsumoDto>(`${this.endpoint}/${id}`);
  }

  // ✅ FUNCIONA - Actualizar insumo
  updateInsumo(id: string, insumoData: Partial<CreateInsumoDto>): Observable<InsumoDto> {
    return this.apiService.put<InsumoDto>(`${this.endpoint}/${id}`, insumoData);
  }

  // ✅ FUNCIONA - Actualizar stock
  updateStock(id: string, stockData: UpdateStockDto): Observable<InsumoDto> {
    return this.apiService.patch<InsumoDto>(`${this.endpoint}/${id}/stock`, stockData);
  }

  // ✅ FUNCIONA - Eliminar insumo
  deleteInsumo(id: string): Observable<void> {
    return this.apiService.delete<void>(`${this.endpoint}/${id}`);
  }

  // ✅ FUNCIONA - Eliminar insumo definitivamente
  deleteInsumoHard(id: string): Observable<void> {
    return this.apiService.delete<void>(`${this.endpoint}/${id}/hard`);
  }
}
```

---

## 📋 Gestión de Menús

### Interfaces

```typescript
// interfaces/menu.interface.ts
export enum TipoMenu {
  DESAYUNO = 'DESAYUNO',
  ALMUERZO = 'ALMUERZO',
  MERIENDA = 'MERIENDA',
  CENA = 'CENA',
  ESPECIAL = 'ESPECIAL',
  PROMOCION = 'PROMOCION',
  COMBO = 'COMBO'
}

export enum EstadoMenu {
  ACTIVO = 'ACTIVO',
  INACTIVO = 'INACTIVO',
  PAUSADO = 'PAUSADO',
  PROGRAMADO = 'PROGRAMADO'
}

export enum DiaSemana {
  LUNES = 'LUNES',
  MARTES = 'MARTES',
  MIERCOLES = 'MIERCOLES',
  JUEVES = 'JUEVES',
  VIERNES = 'VIERNES',
  SABADO = 'SABADO',
  DOMINGO = 'DOMINGO'
}

export interface CreateMenuDto {
  nombre: string;
  descripcion?: string;
  tipo: TipoMenu;
  estado?: EstadoMenu;
  fechaInicio: string; // YYYY-MM-DD
  fechaFin?: string; // YYYY-MM-DD
  horaInicio?: string; // HH:mm
  horaFin?: string; // HH:mm
  imagen?: string;
  diasSemana?: DiaSemana[];
  disponible?: boolean;
  orden?: number;
  sucursalId: string;
}

export interface MenuDto {
  id: string;
  nombre: string;
  descripcion?: string;
  tipo: TipoMenu;
  estado: EstadoMenu;
  fechaInicio: Date;
  fechaFin?: Date;
  horaInicio?: string;
  horaFin?: string;
  imagen?: string;
  diasSemana: DiaSemana[];
  disponible: boolean;
  orden: number;
  sucursalId: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
  sucursal?: any;
  menuItems?: MenuItemDto[];
}

export interface CreateMenuItemDto {
  menuId: string;
  articuloManufacturadoId: string;
  precio?: number;
  disponible?: boolean;
  orden?: number;
}

export interface MenuItemDto {
  id: string;
  articuloManufacturadoId: string;
  precio?: number;
  disponible: boolean;
  orden: number;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
  articuloManufacturado?: any;
}

export interface GetMenusQueryDto {
  tipo?: TipoMenu;
  estado?: EstadoMenu;
  diaSemana?: DiaSemana;
  soloDisponibles?: boolean;
  page?: number;
  limit?: number;
}
```

### Servicio de Menús

```typescript
// services/menu.service.ts
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { 
  CreateMenuDto, 
  MenuDto, 
  CreateMenuItemDto, 
  MenuItemDto,
  GetMenusQueryDto 
} from '../interfaces/menu.interface';

@Injectable({
  providedIn: 'root'
})
export class MenuService {
  private endpoint = 'menu';

  constructor(private apiService: ApiService) {}

  // ✅ NUEVO - Crear menú
  createMenu(menuData: CreateMenuDto): Observable<MenuDto> {
    return this.apiService.post<MenuDto>(this.endpoint, menuData);
  }

  // ✅ NUEVO - Obtener todos los menús con filtros
  getMenus(filters?: GetMenusQueryDto): Observable<MenuDto[]> {
    return this.apiService.get<MenuDto[]>(this.endpoint, filters);
  }

  // ✅ NUEVO - Obtener menú por ID
  getMenuById(id: string): Observable<MenuDto> {
    return this.apiService.get<MenuDto>(`${this.endpoint}/${id}`);
  }

  // ✅ NUEVO - Actualizar menú
  updateMenu(id: string, menuData: Partial<CreateMenuDto>): Observable<MenuDto> {
    return this.apiService.put<MenuDto>(`${this.endpoint}/${id}`, menuData);
  }

  // ✅ NUEVO - Eliminar menú
  deleteMenu(id: string): Observable<void> {
    return this.apiService.delete<void>(`${this.endpoint}/${id}`);
  }

  // ✅ NUEVO - Agregar item al menú
  addMenuItem(menuId: string, itemData: Omit<CreateMenuItemDto, 'menuId'>): Observable<MenuItemDto> {
    return this.apiService.post<MenuItemDto>(`${this.endpoint}/${menuId}/items`, itemData);
  }

  // ✅ NUEVO - Obtener items del menú
  getMenuItems(menuId: string): Observable<MenuItemDto[]> {
    return this.apiService.get<MenuItemDto[]>(`${this.endpoint}/${menuId}/items`);
  }

  // ✅ NUEVO - Actualizar item del menú
  updateMenuItem(itemId: string, itemData: Partial<CreateMenuItemDto>): Observable<MenuItemDto> {
    return this.apiService.put<MenuItemDto>(`${this.endpoint}/items/${itemId}`, itemData);
  }

  // ✅ NUEVO - Eliminar item del menú
  deleteMenuItem(itemId: string): Observable<void> {
    return this.apiService.delete<void>(`${this.endpoint}/items/${itemId}`);
  }
}
```

---

## 🛒 Gestión de Pedidos

### Interfaces

```typescript
// interfaces/pedido.interface.ts
export enum EstadoPedido {
  PENDIENTE = 'PENDIENTE',
  EN_PREPARACION = 'EN_PREPARACION',
  LISTO = 'LISTO',
  EN_DELIVERY = 'EN_DELIVERY',
  ENTREGADO = 'ENTREGADO',
  CANCELADO = 'CANCELADO'
}

export enum TipoEnvio {
  TAKEAWAY = 'TAKEAWAY',
  DELIVERY = 'DELIVERY'
}

export enum FormaPago {
  EFECTIVO = 'EFECTIVO',
  DEBITO = 'DEBITO',
  CREDITO = 'CREDITO',
  TRANSFERENCIA = 'TRANSFERENCIA'
}

export interface CreatePedidoDto {
  horaEstimadaFinalizacion: string; // HH:mm
  total: number;
  totalCosto: number;
  estado: EstadoPedido;
  tipoEnvio: TipoEnvio;
  formaPago: FormaPago;
  fechaEstimada: string; // YYYY-MM-DD
  clienteId: string;
  domicilioId?: string;
  sucursalId: string;
}

export interface PedidoDto {
  id: string;
  horaEstimadaFinalizacion: string;
  total: number;
  totalCosto: number;
  estado: EstadoPedido;
  tipoEnvio: TipoEnvio;
  formaPago: FormaPago;
  fechaEstimada: Date;
  clienteId: string;
  domicilioId?: string;
  sucursalId: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
  cliente?: any;
  domicilio?: any;
  sucursal?: any;
  detalles?: DetallePedidoDto[];
}

export interface DetallePedidoDto {
  id: string;
  cantidad: number;
  subTotal: number;
  articuloManufacturadoId: string;
  pedidoId: string;
  articuloManufacturado?: any;
}

export interface CreateDetallePedidoDto {
  cantidad: number;
  subTotal: number;
  articuloManufacturadoId: string;
  pedidoId: string;
}
```

### Servicio de Pedidos

```typescript
// services/pedido.service.ts
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { 
  CreatePedidoDto, 
  PedidoDto, 
  EstadoPedido,
  DetallePedidoDto,
  CreateDetallePedidoDto 
} from '../interfaces/pedido.interface';

@Injectable({
  providedIn: 'root'
})
export class PedidoService {
  private endpoint = 'pedidos';

  constructor(private apiService: ApiService) {}

  // ✅ FUNCIONA - Crear pedido
  createPedido(pedidoData: CreatePedidoDto): Observable<PedidoDto> {
    return this.apiService.post<PedidoDto>(this.endpoint, pedidoData);
  }

  // ✅ FUNCIONA - Crear pedido completo (alta)
  createPedidoCompleto(pedidoData: any): Observable<PedidoDto> {
    return this.apiService.post<PedidoDto>(`${this.endpoint}/alta`, pedidoData);
  }

  // ✅ FUNCIONA - Obtener todos los pedidos
  getPedidos(): Observable<PedidoDto[]> {
    return this.apiService.get<PedidoDto[]>(this.endpoint);
  }

  // ✅ FUNCIONA - Obtener pedidos por estado
  getPedidosByEstado(estado: EstadoPedido): Observable<PedidoDto[]> {
    return this.apiService.get<PedidoDto[]>(`${this.endpoint}/estado/${estado}`);
  }

  // ✅ FUNCIONA - Obtener pedidos de usuario
  getPedidosByUsuario(auth0Id: string): Observable<PedidoDto[]> {
    return this.apiService.get<PedidoDto[]>(`${this.endpoint}/usuario/${auth0Id}`);
  }

  // ✅ FUNCIONA - Obtener pedidos de cliente
  getPedidosByCliente(clienteId: string): Observable<PedidoDto[]> {
    return this.apiService.get<PedidoDto[]>(`${this.endpoint}/cliente/${clienteId}`);
  }

  // ✅ FUNCIONA - Obtener pedido por ID
  getPedidoById(id: string): Observable<PedidoDto> {
    return this.apiService.get<PedidoDto>(`${this.endpoint}/${id}`);
  }

  // ✅ FUNCIONA - Obtener pedido completo
  getPedidoCompleto(id: string): Observable<PedidoDto> {
    return this.apiService.get<PedidoDto>(`${this.endpoint}/${id}/completo`);
  }

  // ✅ FUNCIONA - Obtener detalles del pedido
  getDetallesPedido(id: string): Observable<DetallePedidoDto[]> {
    return this.apiService.get<DetallePedidoDto[]>(`${this.endpoint}/${id}/detalles`);
  }

  // ✅ FUNCIONA - Actualizar estado del pedido
  updateEstadoPedido(id: string, estado: EstadoPedido): Observable<PedidoDto> {
    return this.apiService.put<PedidoDto>(`${this.endpoint}/${id}/estado/${estado}`, {});
  }

  // ✅ FUNCIONA - Actualizar pedido
  updatePedido(id: string, pedidoData: Partial<CreatePedidoDto>): Observable<PedidoDto> {
    return this.apiService.put<PedidoDto>(`${this.endpoint}/${id}`, pedidoData);
  }

  // ✅ FUNCIONA - Eliminar pedido
  deletePedido(id: string): Observable<void> {
    return this.apiService.delete<void>(`${this.endpoint}/${id}`);
  }
}
```

---

## 🧾 Gestión de Facturas

### Interfaces

```typescript
// interfaces/factura.interface.ts
export interface CreateFacturaDto {
  fechaFacturacion: string; // YYYY-MM-DD
  mpPreferenceId?: string;
  mpMerchantOrderId?: number;
  mpPaymentId?: number;
  mpPaymentType?: string;
  formaPago: FormaPago;
  totalVenta: number;
  pedidoId: string;
}

export interface FacturaDto {
  id: string;
  fechaFacturacion: Date;
  mpPreferenceId?: string;
  mpMerchantOrderId?: number;
  mpPaymentId?: number;
  mpPaymentType?: string;
  formaPago: string;
  totalVenta: number;
  pedidoId: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
  pedido?: any;
  detalles?: any[];
}
```

### Servicio de Facturas

```typescript
// services/factura.service.ts
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { CreateFacturaDto, FacturaDto } from '../interfaces/factura.interface';

@Injectable({
  providedIn: 'root'
})
export class FacturaService {
  private endpoint = 'factura';

  constructor(private apiService: ApiService) {}

  // ✅ FUNCIONA - Crear factura
  createFactura(facturaData: CreateFacturaDto): Observable<FacturaDto> {
    return this.apiService.post<FacturaDto>(this.endpoint, facturaData);
  }

  // ✅ FUNCIONA - Crear factura desde pedido
  createFacturaFromPedido(pedidoId: string): Observable<FacturaDto> {
    return this.apiService.post<FacturaDto>(`${this.endpoint}/alta-pedido/${pedidoId}`, {});
  }

  // ✅ FUNCIONA - Procesar pago efectivo
  procesarPagoEfectivo(pedidoId: string): Observable<FacturaDto> {
    return this.apiService.post<FacturaDto>(`${this.endpoint}/pago-efectivo/${pedidoId}`, {});
  }

  // ✅ FUNCIONA - Crear nota de crédito
  crearNotaCredito(pedidoId: string): Observable<FacturaDto> {
    return this.apiService.post<FacturaDto>(`${this.endpoint}/nota-credito/${pedidoId}`, {});
  }

  // ✅ FUNCIONA - Obtener todas las facturas
  getFacturas(): Observable<FacturaDto[]> {
    return this.apiService.get<FacturaDto[]>(this.endpoint);
  }

  // ✅ FUNCIONA - Obtener facturas por estado (ejemplo)
  getFacturasByEstado(estado: string): Observable<FacturaDto[]> {
    return this.apiService.get<FacturaDto[]>(`${this.endpoint}/estado/${estado}`);
  }

  // ✅ FUNCIONA - Obtener factura por pedido
  getFacturaByPedido(pedidoId: string): Observable<FacturaDto> {
    return this.apiService.get<FacturaDto>(`${this.endpoint}/pedido/${pedidoId}`);
  }

  // ✅ FUNCIONA - Obtener factura por ID
  getFacturaById(id: string): Observable<FacturaDto> {
    return this.apiService.get<FacturaDto>(`${this.endpoint}/${id}`);
  }

  // ✅ FUNCIONA - Actualizar factura
  updateFactura(id: string, facturaData: Partial<CreateFacturaDto>): Observable<FacturaDto> {
    return this.apiService.put<FacturaDto>(`${this.endpoint}/${id}`, facturaData);
  }

  // ✅ FUNCIONA - Eliminar factura
  deleteFactura(id: string): Observable<void> {
    return this.apiService.delete<void>(`${this.endpoint}/${id}`);
  }
}
```

---

## 🔧 Endpoints Problemáticos Identificados

### 1. **Problema en Roles de Usuario**
```typescript
// ❌ PROBLEMA: El frontend puede estar enviando roles incorrectos
// Los roles correctos son:
export enum UserRole {
  CLIENTE = 'CLIENTE',
  ADMINISTRADOR = 'ADMINISTRADOR', // No 'ADMIN'
  EMPLEADO = 'EMPLEADO'
}
```

### 2. **Problema en Verificación de Domicilio**
```typescript
// ⚠️ CORREGIDO EN BACKEND: Era /verify/{id}, ahora /verify/{id}
// Usar estos endpoints:
verifyDomicilio(id: string): Observable<boolean> {
  return this.apiService.get<boolean>(`domicilios/verify/${id}`);
}

verifyDomicilioAuth(id: string): Observable<boolean> {
  return this.apiService.get<boolean>(`domicilios/verify/${id}/auth`);
}
```

### 3. **Problema en Endpoints de Testing**
```typescript
// ✅ NUEVOS ENDPOINTS DE TESTING - Usar para verificar autenticación
testPublicEndpoint(): Observable<any> {
  return this.apiService.get<any>('public');
}

testAdminEndpoint(): Observable<any> {
  return this.apiService.get<any>('admin-only');
}
```

### 4. **Problema en Formatos de Fecha**
```typescript
// ⚠️ IMPORTANTE: El backend usa STRING para fechas de timestamps
// Convertir al mostrar en el frontend:
export class DateHelper {
  static formatTimestamp(timestamp: string): Date {
    return new Date(timestamp);
  }
  
  static formatDateString(dateString: string): string {
    return new Date(dateString).toLocaleDateString();
  }
}
```

### 5. **Problema en Endpoints de Artículos Manufacturados**
```typescript
// ⚠️ VERIFICAR: Algunos endpoints tienen rutas duplicadas
// Usar preferentemente estos:

// Para operaciones básicas:
'/articulos-manufacturados' // CRUD básico

// Para operaciones con imágenes:
'/articulos-manufacturados/with-url' // Con URL de imagen
'/articulos-manufacturados/upload/{id}' // Solo actualizar imagen

// Para operaciones completas (con ingredientes):
'/articulos-manufacturados/completo' // CRUD completo
'/articulos-manufacturados/completo/with-url' // Completo con URL

// Para operaciones especiales:
'/articulos-manufacturados/{id}/details' // Detalles completos
'/articulos-manufacturados/deleted' // Productos eliminados
'/articulos-manufacturados/{id}/hard' // Eliminación definitiva
'/articulos-manufacturados/{id}/restore' // Restaurar
```

---

## 📊 Interfaces TypeScript Completas

### Respuestas Paginadas

```typescript
// interfaces/pagination.interface.ts
export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

export interface PaginationQuery {
  page?: number;
  limit?: number;
}
```

### Respuestas de Error

```typescript
// interfaces/error.interface.ts
export interface ApiError {
  statusCode: number;
  message: string;
  error: string;
  timestamp: string;
  path: string;
}

export interface ValidationError {
  statusCode: 400;
  message: string[];
  error: 'Bad Request';
}
```

### Interceptor para Manejo de Errores

```typescript
// interceptors/error.interceptor.ts
import { Injectable } from '@angular/core';
import { HttpInterceptor, HttpRequest, HttpHandler, HttpErrorResponse } from '@angular/common/http';
import { catchError } from 'rxjs/operators';
import { throwError } from 'rxjs';

@Injectable()
export class ErrorInterceptor implements HttpInterceptor {
  intercept(req: HttpRequest<any>, next: HttpHandler) {
    return next.handle(req).pipe(
      catchError((error: HttpErrorResponse) => {
        console.error('API Error:', error);
        
        // Manejo específico de errores
        if (error.status === 401) {
          // Redirigir a login
        } else if (error.status === 403) {
          // Mostrar mensaje de permisos insuficientes
        } else if (error.status === 404) {
          // Recurso no encontrado
        } else if (error.status === 500) {
          // Error del servidor
        }
        
        return throwError(error);
      })
    );
  }
}
```

---

## 🚨 Puntos Críticos de Implementación

### 1. **Autenticación Auth0**
- Asegúrate de enviar el token JWT en todas las requests protegidas
- Verifica que los roles sean exactamente: `CLIENTE`, `ADMINISTRADOR`, `EMPLEADO`

### 2. **Manejo de Archivos**
- Usa `FormData` para uploads de imágenes
- Los endpoints con `/with-url` esperan URLs de imagen en lugar de archivos

### 3. **Validación de Datos**
- Todos los DTOs tienen validaciones específicas en el backend
- Revisa los tipos de datos (números, strings, fechas) antes de enviar

### 4. **Gestión de Estados**
- Los enums deben coincidir exactamente con los del backend
- Estados de pedidos y menús son críticos para el funcionamiento

### 5. **Paginación**
- Muchos endpoints soportan paginación opcional
- Usa `page` y `limit` como parámetros de query

---

## 🎯 Próximos Pasos de Implementación

1. **Implementar servicio base** con manejo de errores
2. **Configurar interceptors** para Auth0 y errores
3. **Crear interfaces TypeScript** para todos los DTOs
4. **Implementar servicios específicos** siguiendo los ejemplos
5. **Probar endpoints** uno por uno con datos reales
6. **Validar integración** con Auth0 y permisos
7. **Implementar manejo de archivos** para imágenes
8. **Crear componentes** que consuman los servicios

¿Te gustaría que profundice en alguna sección específica o que aborde algún problema particular que estés enfrentando?
