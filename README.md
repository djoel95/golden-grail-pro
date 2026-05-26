# Golden Grail PRO

Sistema web para gestión de miembros, actividades y pagos del gremio Golden Grail (Albion Online).

## Stack

- Next.js 16 (App Router)
- PostgreSQL (Neon)
- Prisma 7
- Tailwind CSS

## Desarrollo local

```bash
cd golden-grail-pro
cp .env.example .env
# Edita DATABASE_URL (Neon) y ADMIN_PIN
npm install
npx prisma migrate dev
npm run import:excel   # opcional: migrar Excel inicial
npm run dev
```

Abre `http://localhost:3001` y entra con tu PIN en `/login`.

## Despliegue (Vercel + Neon) — recomendado

1. Sube el repo a GitHub.
2. En [Neon](https://neon.tech): copia `DATABASE_URL`.
3. En [Vercel](https://vercel.com): Import Project → root `golden-grail-pro`.
4. Variables de entorno:
   - `DATABASE_URL` = connection string de Neon
   - `ADMIN_PIN` = tu PIN secreto
5. Deploy. En el primer deploy, ejecuta migraciones desde tu máquina:

```bash
DATABASE_URL="..." npx prisma migrate deploy
```

## Scripts útiles

| Comando | Descripción |
|---------|-------------|
| `npm run dev` | Servidor desarrollo |
| `npm run build` | Build producción |
| `npm run db:migrate` | Migraciones en dev |
| `npm run db:studio` | Prisma Studio |
| `npm run import:excel` | Importar Excel inicial |

## Rutas principales

- `/` — Dashboard
- `/members` — Miembros
- `/activities` — Histórico actividades
- `/activities/new` — Nueva actividad + looter random
- `/payments` — Panel de pagos
- `/settings` — Tasas admin
