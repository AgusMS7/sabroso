# Datos de prueba

El repositorio no incluye datos reales ni credenciales.

## Empresa y sucursal

`SeedingService` crea al iniciar:

- Empresa `Sabroso UTN`.
- Sucursal `Sucursal Principal`.
- Domicilio de sucursal ficticio.

Tambien se puede disparar con:

```http
POST /api/seed-data
```

Ese endpoint es publico; en un entorno real deberia estar protegido.

## Usuarios ficticios

```bash
cd backend
npm run setup:test-users
```

El script crea:

| Usuario | Rol |
|---|---|
| `admin` | administrador |
| `cajero1` | cajero |
| `cocinero1` | cocinero |
| `cliente1` | cliente |
| `delivery1` | delivery |

Los datos estan en `backend/scripts/create-test-users.sql` y son ficticios.

## Catalogo

El catalogo de ejemplo se carga desde el ABM o con un dump propio. El repositorio no incluye el dump original porque contenia PII. Para una demo, cargar categorias, rubros, unidades, insumos y productos desde las pantallas de administracion.

## MercadoPago y Auth0

Usar credenciales de prueba. Nunca commitear `.env` ni tokens. El frontend solo lleva la public key de MercadoPago; el access token va en el backend.
