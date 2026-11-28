# El Buen Sabroso

Sistema de gestión integral para restaurantes con múltiples sucursales: pedidos online y en local, cocina, caja, delivery, stock, promociones y facturación en un solo sistema, con roles operativos.

**[Ver la presentación en video](https://www.youtube.com/watch?v=dNgjCC4dHQc)** · **[Ver la galería de capturas](docs/screenshots/README.md)**

![Vista principal de El Buen Sabroso](docs/screenshots/home.png)

> Trabajo final de la Tecnicatura Universitaria en Programación (UTN Facultad Regional Mendoza, 2025). Equipo: Leandro Giménez, Agustín Sandoval y Juliano.

## Por qué existe

La operación de un restaurante con varias sucursales suele repartirse entre la caja, la cocina, el delivery, una planilla de stock y los canales de pedido. Esa separación genera información duplicada, promociones que no llegan a todas las sucursales y decisiones de producción sin contexto.

El Buen Sabroso reúne esos procesos en un solo sistema. El pedido, el stock, la promoción y la factura comparten el mismo modelo de datos, y cada sucursal opera con su propio catálogo, su stock y sus reglas.

## Para quién es

Para equipos de operación de restaurantes con más de una sucursal: dueños, administradores, cajeros, cocineros y repartidores. También sirve como base para un trabajo académico o una demostración técnica de un sistema de gestión con reglas de negocio.

## Qué resuelve

- **Pedidos online y en local** con estados, formas de pago y tipo de entrega.
- **Cocina** con cola de pedidos, capacidad y tiempos estimados.
- **Caja** con confirmación, cobro y facturación.
- **Delivery** con repartidores, asignación y cierre de entrega.
- **Stock de insumos** con stock actual, mínimo, máximo y cargas.
- **Producción** con composición de productos, capacidad y ranking.
- **Promociones** con vigencia, tipo de descuento y alcance por sucursal.
- **Facturación** con comprobante PDF, pago en efectivo o MercadoPago.
- **Roles operativos** con permisos por función.
- **Borrado lógico** con restauración en el catálogo.

## Recorrido

El video de la presentación muestra el flujo completo: cliente, caja, cocina, delivery y administración. La galería de capturas documenta cada pantalla principal con una explicación.

- [Video de la presentación](https://www.youtube.com/watch?v=dNgjCC4dHQc)
- [Galería de capturas](docs/screenshots/README.md)

## Cómo está construido

| Capa | Tecnología | Rol |
|---|---|---|
| Backend | NestJS 11 | API REST modular |
| Persistencia | PostgreSQL + TypeORM | Modelo relacional y repositorios |
| Autenticación | Auth0 | Identidad y roles |
| Frontend | React 18 + Vite 4 + TypeScript | SPA por rol |
| Estilos | Tailwind CSS 3 | Interfaz |
| Pagos | MercadoPago | Preferencias y retorno de checkout |
| Imágenes | Cloudinary | Almacenamiento de imágenes |
| PDF | PDFKit + Puppeteer | Comprobantes |

```mermaid
flowchart LR
  U[Usuario] --> F[React SPA]
  F -->|REST /api| B[NestJS]
  B -->|TypeORM| DB[(PostgreSQL)]
  B --> A[Auth0]
  B --> MP[MercadoPago]
  B --> CL[Cloudinary]
```

### Decisiones de diseño

- **Monorepo:** backend y frontend comparten versión, documentación y rama.
- **Backend modular:** cada dominio tiene controller, service y entidades propias.
- **Multi-sucursal:** el catálogo, el stock, las promociones y los pedidos se separan por sucursal.
- **Máquina de estados:** el pedido solo avanza por transiciones válidas según la forma de pago.
- **Borrado lógico:** el catálogo conserva historial y permite restaurar registros.
- **Roles operativos:** la interfaz y los permisos acompañan el trabajo de cada rol.

## Números y evidencia

| Dato | Valor | Verificación |
|---|---|---|
| Tablas del modelo | 25 | Esquema PostgreSQL |
| Roles operativos | 5 | `Role` del backend |
| Integraciones externas | 3 | Auth0, MercadoPago, Cloudinary |
| Build de producción | OK | `npm run build`, 2026-11-28 |

## Puesta en marcha

### Requisitos

- Node.js 22
- PostgreSQL 15 o superior
- npm
- Un tenant de Auth0
- Credenciales de Cloudinary y MercadoPago para las funciones que las usan

### Backend

```bash
cd backend
npm ci
cp .env.example .env
# completar DB_*, AUTH0_*, CLOUDINARY_* y MERCADOPAGO_ACCESS_TOKEN
npm run start:dev
```

- API: `http://localhost:3000/api`
- Swagger: `http://localhost:3000/api/docs`

### Frontend

```bash
cd frontend
npm ci
cp .env.example .env
# completar VITE_AUTH0_*, VITE_API_SERVER_URL y VITE_MERCADOPAGO_PUBLIC_KEY
npm run dev
```

- Aplicación: `http://localhost:5173`

### Datos de demo

El backend crea la empresa y la sucursal inicial al iniciar. Los usuarios ficticios se crean con:

```bash
cd backend
npm run setup:test-users
```

El catálogo se carga desde el ABM. La configuración completa está en `docs/configuration.md`.

## Configuración

| Variable | Propósito |
|---|---|
| `DB_*` | Conexión a PostgreSQL |
| `AUTH0_ISSUER_URI`, `AUTH0_AUDIENCE` | Validación de tokens en el backend |
| `VITE_AUTH0_*` | Login y sesión en el frontend |
| `MERCADOPAGO_ACCESS_TOKEN` | Creación de preferencias de pago |
| `VITE_MERCADOPAGO_PUBLIC_KEY` | Checkout en el frontend |
| `CLOUDINARY_*` | Imágenes del catálogo |

No se incluyen valores reales. Ver `backend/.env.example`, `frontend/.env.example` y `docs/configuration.md`.

## Documentación

- [Arquitectura](docs/architecture.md)
- [Modelo de datos](docs/data-model.md)
- [Flujos de negocio](docs/domain-flows.md)
- [Configuración](docs/configuration.md)
- [API](docs/api.md)
- [Caso de estudio](docs/case-study.md)
- [Galería de capturas](docs/screenshots/README.md)

## Equipo

Leandro Giménez, Agustín Sandoval y Juliano. Trabajo final de la Tecnicatura Universitaria en Programación, UTN Facultad Regional Mendoza, 2025. El proyecto se desarrolló en equipo y la documentación describe el sistema, no aportes individuales.

## Alcance

El sistema cubre el núcleo operativo de un restaurante con sucursales: pedidos, cocina, caja, delivery, stock, producción, promociones y facturación. Integra Auth0 para identidad y MercadoPago para checkout. El foco es la operación del restaurante; no incluye una aplicación móvil, logística de marketplace ni notificaciones en tiempo real.

## Verificación

```bash
cd backend && npm run build
cd frontend && npm run build
```

El build de producción se verificó el 2026-11-28. La aplicación se ejecuta con Node.js 22 y PostgreSQL 15 o superior.
