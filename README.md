# HUMORA HRMS Frontend

Standalone Next.js App Router application. The prototype provides email OTP
sign-in, cookie-protected tenant routes, and tenant-scoped member, branch, and
role administration. System connectivity remains at `/status`.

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

The application is available at <http://localhost:3000>. Sign in at
<http://localhost:3000/login> using the tenant slug and work email. Invitation
links prefill the tenant and carry the one-time token in the URL fragment.
Configure `NEXT_PUBLIC_API_URL` in `.env.local` (see `.env.example`).
The backend must allow this frontend origin and be available at that API URL.
Tenant provisioning is an operator task performed from `backend/`; no
platform-level administration is included.

After sign-in, `/app` is protected by the backend session cookie. `/admin`
provides tenant member invitations, branch assignment, role configuration, and
membership activation/suspension. The backend remains authoritative for
permissions and branch scope; the UI never treats client state as authorization.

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
