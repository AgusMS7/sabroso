# Configuración

## Requisitos

- Node.js 22
- PostgreSQL 15 o superior
- npm
- Un tenant de Auth0
- Credenciales de Cloudinary para imágenes
- Credenciales de MercadoPago para checkout

## Backend

```bash
cd backend
npm ci
cp .env.example .env
# completar las variables
npm run start:dev
```

- API: `http://localhost:3000/api`
- Swagger: `http://localhost:3000/api/docs`
- Puerto: `PORT` (por defecto `3000`)

## Frontend

```bash
cd frontend
npm ci
cp .env.example .env
# completar las variables
npm run dev
```

- Aplicación: `http://localhost:5173`
- El frontend consume `VITE_API_SERVER_URL` y agrega `/api` si la URL no lo incluye.

## Variables del backend

| Variable | Requerida | Propósito |
|---|---|---|
| `PORT` | Sí | Puerto de la API. |
| `NODE_ENV` | Sí | Entorno de ejecución. |
| `HOST` | Sí | Host de la API y de la base. |
| `DB_PORT` | Sí | Puerto de PostgreSQL. |
| `DB_USERNAME` | Sí | Usuario de la base. |
| `DB_PASSWORD` | Sí | Contraseña de la base. |
| `DB_NAME` | Sí | Nombre de la base. |
| `CLOUDINARY_CLOUD_NAME` | Sí | Cloudinary: nombre del cloud. |
| `CLOUDINARY_API_KEY` | Sí | Cloudinary: API key. |
| `CLOUDINARY_API_SECRET` | Sí | Cloudinary: API secret. |
| `AUTH0_ISSUER_URI` | Sí | Issuer del tenant de Auth0. |
| `AUTH0_AUDIENCE` | Sí | Audience de la API. |
| `SWAGGER_TITLE` | No | Título de Swagger. |
| `SWAGGER_DESCRIPTION` | No | Descripción de Swagger. |
| `SWAGGER_VERSION` | No | Versión de Swagger. |
| `SWAGGER_PATH` | No | Ruta de Swagger. |
| `MERCADOPAGO_ACCESS_TOKEN` | Sí | Token de MercadoPago para crear preferencias. |
| `FRONTEND_URL` | Sí | URL del frontend para retornos. |
| `BACKEND_URL` | Sí | URL pública del backend. |

## Variables del frontend

| Variable | Requerida | Propósito |
|---|---|---|
| `VITE_AUTH0_DOMAIN` | Sí | Dominio del tenant de Auth0. |
| `VITE_AUTH0_CLIENT_ID` | Sí | Client ID de la SPA. |
| `VITE_AUTH0_CALLBACK_URL` | Sí | URL de callback de Auth0. |
| `VITE_AUTH0_AUDIENCE` | Sí | Audience de la API. |
| `VITE_API_SERVER_URL` | Sí | URL base del backend. |
| `VITE_MERCADOPAGO_PUBLIC_KEY` | Sí | Public key de MercadoPago. |
| `VITE_FRONTEND_URL` | Sí | URL del frontend. |
| `VITE_USE_MOCK_USERS` | No | Flag de desarrollo. |
| `VITE_PUBLIC_BUILDER_KEY` | No | Flag de desarrollo. |

No se incluyen valores reales. Los ejemplos están en `backend/.env.example` y `frontend/.env.example`.

## Base de datos

1. Crear la base `sabroso_db` en PostgreSQL.
2. Completar `DB_*` en `backend/.env`.
3. Iniciar el backend. `SeedingService` crea la empresa y la sucursal inicial.
4. Crear los usuarios ficticios con:

```bash
cd backend
npm run setup:test-users
```

El catálogo de demo se carga desde el ABM. El repositorio no incluye un dump de datos; los datos de la demo son ficticios.

## Auth0

1. Crear una aplicación SPA con callback `http://localhost:5173/callback`.
2. Crear una API con audience `https://api-sabroso`.
3. Configurar el claim de roles `https://sabroso.com/roles`.
4. Completar `VITE_AUTH0_*` y `AUTH0_*`.

El frontend usa `VITE_AUTH0_AUDIENCE` y el backend valida el issuer y el audience.

## MercadoPago

1. Usar credenciales de prueba.
2. Completar `MERCADOPAGO_ACCESS_TOKEN` en el backend.
3. Completar `VITE_MERCADOPAGO_PUBLIC_KEY` en el frontend.

La integración cubre la creación de preferencias, el checkout y el retorno al sistema. No se versionan tokens.

## Cloudinary

Completar `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` y `CLOUDINARY_API_SECRET`. Se usa para las imágenes del catálogo.

## Build

```bash
cd backend && npm run build
cd frontend && npm run build
```

El build de producción se verificó el 2026-11-28 con Node.js 22.

## Seguridad

- Los archivos `.env` no se versionan.
- Solo se publican nombres de variables, nunca valores.
- Las credenciales de desarrollo se rotaron antes de publicar el repositorio.
