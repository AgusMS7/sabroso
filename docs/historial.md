# Historial y consolidacion

## Origen

El proyecto nacio como trabajo practico final y se desarrollo en dos repositorios:

- `sabroso-back`: API NestJS.
- `sabroso-front`: SPA React.

Repositorios originales:

- https://github.com/LeannGimenezz/sabroso-back
- https://github.com/LeannGimenezz/sabroso-front

## Ramas integradas

| Rama | Aporte principal | Autoria |
|---|---|---|
| `presentacion` | Rol cajero, guards de factura/pedido, rutas de cajero | AgusMS7 / merge de Juliano |
| `new/demo/lean` | Soft delete, delivery, validacion de promociones | LeannGimenezz |

Las dos ramas se integraron en `main` con `git subtree`, sin `--squash`, para conservar commits, autores y fechas. El merge se hizo en el monorepo:

- `backend/` desde `sabroso-back`.
- `frontend/` desde `sabroso-front`.
- `main` es la unica rama de trabajo.

Se conservan tags de referencia para las ramas originales.

## Limpieza de credenciales y PII

Antes de publicar el monorepo se limpiaron las copias locales con `git filter-branch`:

- Backend: `.env.new`, `sabroso-db.sql`, carpeta anidada `Sabroso/`, `temp_debug.txt`.
- Frontend: `docs/API_CONNECTION_FIXES.md`, `temp_debug.txt`, `sabroso.sql`.

Tambien se corrigio `backend/src/config/database.providers.ts` para usar `envConfig.DB_PASSWORD` en lugar de una password hardcodeada.

La limpieza reescribe los hashes, pero conserva autores, fechas y mensajes. Las credenciales expuestas fueron rotadas/revocadas antes de publicar. Los repositorios originales quedan como archivo publico; no se reescribieron.

## Fecha

Consolidacion: 2026-11-28.

## Licencia

No se agrego una licencia. El proyecto es academico y los derechos pertenecen a los autores.
