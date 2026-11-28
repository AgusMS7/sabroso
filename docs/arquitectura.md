# Arquitectura

## Vista general

El proyecto es un monorepo con dos aplicaciones:

```text
backend/    API REST NestJS
frontend/   SPA React + Vite
```

El navegador consume la API en `http://localhost:3000/api`. La API persiste en PostgreSQL y se integra con Auth0, Cloudinary y MercadoPago.

## Backend

- **Framework:** NestJS 11.
- **Organizacion:** modulos por dominio (`auth`, `usuario`, `cliente`, `articulo`, `pedido`, `factura`, `delivery`, `promocion`, `sucursal`, `empresa`, `dashboard`, `mercadopago`, entre otros).
- **Capas:** controller -> service -> repository/TypeORM -> PostgreSQL.
- **Entidades:** 25 tablas TypeORM; ver `docs/modelo-de-datos.md`.
- **Autenticacion:** JWT de Auth0 con `JwtAuthGuard`; autorizacion por roles con `RolesGuard`. En desarrollo existe `FlexibleAuthGuard` con una estrategia `jwt-dev`.
- **Documentacion:** Swagger en `/api/docs` (configurable con `SWAGGER_PATH`).
- **Integraciones:** Cloudinary para imagenes, MercadoPago para pagos, PDFKit/Puppeteer para comprobantes.
- **Prefijo global:** `/api`.
- **Puerto:** `3000` por defecto (`PORT`).

## Frontend

- **Framework:** React 18 + Vite 4 + TypeScript 5.
- **Ruteo:** React Router 6, con rutas de cliente y rutas de empleado segun rol.
- **Estilos:** Tailwind CSS 3.
- **Estado:** Context API (`UserProvider`, `SucursalProvider`, `CartProvider`, `ThemeProvider`).
- **HTTP:** `ApiService` centraliza Axios y toma la base de `VITE_API_SERVER_URL`; agrega `/api` si la URL no lo incluye.
- **Autenticacion:** Auth0 React; `useAuth0Enhanced` envuelve el hook y permite usuarios mock en desarrollo.
- **Graficos:** Chart.js / react-chartjs-2.
- **Puerto:** `5173` por defecto (`npm run dev`).

## Flujo de una peticion

1. El usuario interactua con la SPA.
2. El componente llama a un servicio de `src/API/Services`.
3. `ApiService` agrega el token de Auth0 y el header `X-Sucursal-Id` si hay sucursal activa.
4. NestJS valida el JWT y los roles, ejecuta el servicio y consulta PostgreSQL con TypeORM.
5. La respuesta vuelve a la SPA.

## Persistencia

- PostgreSQL con TypeORM.
- `synchronize: true` en `app.module.ts` y en `database.providers.ts`: las tablas se crean/actualizan automaticamente.
- No hay migraciones versionadas en `src/migrations`.
- Esto es comodo para desarrollo, pero no es apto para produccion.

## Deuda estructural

- `synchronize: true` y ausencia de migraciones.
- CORS con origen abierto y credenciales.
- Swagger publico.
- `POST /seed-data` publico.
- Varios controllers de ABM/catalogos sin `@UseGuards` (usuario, cliente, sucursal, articulo, mercadopago, production, carga-stock-insumo, detalle-*, domicilio, empresa).
- Sin tests automatizados.
- Sin pipeline de CI ni Docker.

El detalle funcional y de seguridad esta en `docs/estado.md`.
