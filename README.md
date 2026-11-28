# El Buen Sabroso

Sistema full-stack de gestion para un restaurante: catalogo, pedidos online y en local, delivery, stock, promociones, roles, facturacion y reportes.

> Trabajo practico final de la facultad (2025). Monorepo consolidado a partir de los repositorios `sabroso-back` y `sabroso-front` mediante `git subtree`, preservando el historial y la autoria.

## Funcionalidades principales

- Catalogo de productos, categorias, rubros, unidades de medida, insumos y articulos manufacturados.
- Carrito y pedidos para cliente, con checkout en efectivo y MercadoPago.
- Gestion de pedidos por rol: cajero, cocinero, delivery y administrador.
- Delivery y retiro en local, con estados y asignacion de repartidor.
- Stock de insumos, cargas de stock y calculo de produccion.
- Promociones y validacion de vigencia.
- Facturacion y generacion de comprobantes en PDF.
- Reportes, ranking de productos y dashboard.
- ABM con soft delete para varias entidades.
- Autenticacion con Auth0 y jerarquia de roles.

## Stack

| Capa | Tecnologia |
|---|---|
| Backend | NestJS 11, TypeORM 0.3, PostgreSQL |
| Autenticacion | Auth0 (JWT), Passport |
| Documentacion API | Swagger |
| Archivos e imagenes | Cloudinary, Multer |
| Pagos | MercadoPago |
| PDF | PDFKit, Puppeteer |
| Frontend | React 18, Vite 4, TypeScript 5 |
| Estilos | Tailwind CSS 3 |
| Ruteo | React Router 6 |
| Estado y datos | Context API, Axios |
| Graficos | Chart.js, react-chartjs-2 |

## Estructura del monorepo

```text
sabroso/
  backend/    API NestJS, entidades TypeORM, scripts de seed
  frontend/   SPA React + Vite
  docs/       Arquitectura, modelo de datos, roles, estado y API
  seed/       Instrucciones de datos de prueba
```

## Puesta en marcha

### Requisitos

- Node.js 20 o superior
- PostgreSQL 15 o superior
- npm

### Backend

```bash
cd backend
npm ci
cp .env.example .env
# completar .env con la base, Auth0, Cloudinary y MercadoPago
npm run start:dev
```

La API queda en `http://localhost:3000/api` y Swagger en `http://localhost:3000/api/docs` (configurable con `SWAGGER_PATH`).

### Frontend

```bash
cd frontend
npm ci
cp .env.example .env
# completar las variables VITE_*
npm run dev
```

La SPA queda en `http://localhost:5173`.

### Datos de prueba

El backend crea la empresa y la sucursal por defecto al iniciar. Para crear usuarios ficticios:

```bash
cd backend
npm run setup:test-users
```

El catalogo de ejemplo se carga desde el ABM o con un dump propio. El repositorio no incluye datos reales ni credenciales.

Ver `seed/README.md` para el detalle.

## Variables de entorno

Los nombres de las variables estan en `backend/.env.example` y `frontend/.env.example`. No se incluyen valores reales.

- Backend: `PORT`, `DB_*`, `CLOUDINARY_*`, `AUTH0_ISSUER_URI`, `AUTH0_AUDIENCE`, `MERCADOPAGO_ACCESS_TOKEN`, `SWAGGER_*`.
- Frontend: `VITE_AUTH0_*`, `VITE_API_SERVER_URL`, `VITE_MERCADOPAGO_PUBLIC_KEY`, `VITE_FRONTEND_URL`.

## Estado del proyecto

| Area | Estado |
|---|---|
| Autenticacion y roles | Implementado, con rutas sin guards (deuda de seguridad) |
| Catalogo y ABM | Implementado |
| Carrito y pedidos | Implementado, con algunos flujos de prueba |
| Delivery | Implementado |
| Stock e insumos | Parcial |
| Promociones | Parcial |
| Facturacion y PDF | Parcial |
| Reportes, ranking y produccion | Parcial |
| Reservas | No implementado (servicio vacio, sin tabla) |
| Tests automatizados | No incluidos |
| Deploy | No incluido; se presenta con video y capturas |
| Build | Backend y frontend compilan (`npm run build`) |
| TypeScript estricto | Deuda: 483 errores en `tsc --noEmit`; `vite build` pasa |

El detalle de cada modulo y las limitaciones estan en `docs/estado.md`.

## Capturas y video

Las capturas se agregan en `docs/capturas/`. El video de demostracion se enlaza desde este README cuando este disponible.

## Autores

- Leandro Gimenez ([@LeannGimenezz](https://github.com/LeannGimenezz))
- Agustin Sandoval ([@AgusMS7](https://github.com/AgusMS7))
- Juliano

Proyecto academico desarrollado en equipo. La autoria de cada commit se conserva en el historial.

## Historial

El monorepo se consolido desde:

- [LeannGimenezz/sabroso-back](https://github.com/LeannGimenezz/sabroso-back)
- [LeannGimenezz/sabroso-front](https://github.com/LeannGimenezz/sabroso-front)

Se integraron las ramas `presentacion` y `new/demo/lean` en `main`. El detalle del proceso, la limpieza de credenciales y las decisiones de consolidacion estan en `docs/historial.md`.

## Seguridad

Las credenciales de desarrollo fueron removidas del historial de este monorepo y rotadas. El repositorio no incluye `.env`, tokens ni claves. Para ejecutar el proyecto hay que crear los archivos `.env` locales a partir de los `.env.example`.

## Licencia

Proyecto academico. No se incluye una licencia de uso; los derechos pertenecen a los autores.
