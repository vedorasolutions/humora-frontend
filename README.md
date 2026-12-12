# HUMORA HRMS Frontend

Standalone Next.js App Router application. The temporary home page shows live
API, PostgreSQL, and Redis status from the backend readiness endpoints.

## Requirements

- Node.js 20.9 or newer
- pnpm 10
- Backend services running at the URL in `.env.local`

## PowerShell commands

Run all commands from this directory:

```powershell
Set-Location 'D:\Shreya\FreeLance\Humora\frontend'
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
pnpm install
pnpm dev
```

The application is available at <http://localhost:3000>. Configure
`NEXT_PUBLIC_API_URL` in `.env.local` (see `.env.example`).

```powershell
pnpm format
pnpm lint
pnpm typecheck
pnpm build
pnpm format:check
pnpm storybook
pnpm storybook:build
```

Storybook runs at <http://localhost:6006>.
