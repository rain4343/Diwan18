# E-Diwan Staff Portal

A full-stack staff management portal for the Sharbazher Education Directorate.

## Stack

- **Frontend**: React 19 + Vite + Tailwind CSS v4 + Radix UI (`artifacts/staff-portal`, port 5000)
- **Backend**: Express 5 + Socket.IO (`artifacts/api-server`, port 8080)
- **Database**: PostgreSQL via Drizzle ORM (`lib/db`)
- **Monorepo**: pnpm workspaces

## Running on Replit

Two workflows run the project:

| Workflow | Command | Port |
|---|---|---|
| `artifacts/staff-portal: web` | `pnpm --filter @workspace/staff-portal run dev` | 5000 |
| `artifacts/api-server: API Server` | `PORT=8080 pnpm --filter @workspace/api-server run dev` | 8080 |

The frontend (port 5000) proxies all `/api` requests to the backend (port 8080), so the preview pane only needs port 5000.

**Important:** Do not set a shared `PORT` environment variable — the API server defaults to 8080 and the Vite dev server defaults to 5000. A shared `PORT` causes a port conflict.

## Environment

- `DATABASE_URL` — auto-provided by Replit (PostgreSQL, runtime-managed)
- `SESSION_SECRET` — stored as a Replit Secret (required by Express session)

## Database

Schema lives in `lib/db/src/schema/`. To push schema changes to the development database:

```bash
pnpm --filter @workspace/db run push
# or equivalently:
pnpm drizzle-kit push --config artifacts/api-server/drizzle.config.ts
```

## First-time setup

Run once to install dependencies, apply the schema, and seed the database. The command works from PowerShell on Windows and from Linux/macOS:

```bash
pnpm setup:local
```

This script runs `pnpm install`, `drizzle-kit push`, and the seed script in order. It is also run automatically after task-agent merges.

### Default login credentials

After seeding, an admin account is created:

| Field | Value |
|---|---|
| Username | `Ahmad` |
| Password | `Plan123` |

All seeded employee accounts also use `Plan123` as their default password. **Change these in production.**

### Localhost login error: "Failed query: select ... from users"

If the login page shows the full SQL query instead of signing you in, your local PostgreSQL database is using an older schema than the application code. From the project root, run:

```bash
pnpm setup:local
```

This installs dependencies, synchronizes the current schema (including `is_leave_approver`), and seeds the default users. Then restart both the API server and the staff portal and sign in with the credentials above. Make sure the `DATABASE_URL` used by the API points to the same local database that you updated.

For a Windows/macOS/Linux checkout, create the local environment file before running setup:

```powershell
Copy-Item .env.example .env
notepad .env
```

In `.env`, replace the placeholder database values with the PostgreSQL database running on that computer:

```env
DATABASE_URL=postgresql://postgres:YOUR_POSTGRES_PASSWORD@localhost:5432/ediwan
SESSION_SECRET=use-a-long-random-string-for-local-development
```

The database `ediwan` must already exist in PostgreSQL. The app does not invent a database password or create a local PostgreSQL server automatically.

### Windows: port 5000 is already in use

If `pnpm dev` reports that port `5000` is already in use, stop the old frontend process in PowerShell and start the app again:

```powershell
Get-NetTCPConnection -LocalPort 5000 -ErrorAction SilentlyContinue |
  Select-Object -ExpandProperty OwningProcess -Unique |
  ForEach-Object { Stop-Process -Id $_ -Force }

pnpm dev
```

For the easiest Windows setup, run this single command from the project root:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\start-local.ps1
```

It synchronizes the database, stops the old process using port `5000`, and starts the API and frontend together.

To create additional users interactively:

```bash
pnpm --filter @workspace/scripts run create-user
```

## User preferences

- Keep the project's existing monorepo structure (pnpm workspaces under `artifacts/` and `lib/`).
