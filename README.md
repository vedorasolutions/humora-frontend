# HUMORA HRMS Frontend

Standalone Next.js App Router application. The prototype provides email OTP
sign-in, tenant-scoped access administration, and a minimal Platform Super
Admin company provisioning screen. System connectivity remains at `/status`.

## Requirements

- Node.js 20.9 or newer
- pnpm 10
- Backend services running at the URL in `../backend/.env`

## PowerShell commands

Run all commands from this directory:

```powershell
Set-Location 'D:\Shreya\FreeLance\Humora\frontend'
pnpm install
pnpm dev
```

The application is available at <http://localhost:3000>. At
<http://localhost:3000/login>, enter a work email. The backend determines
whether the verified address belongs to a tenant member or the separately
seeded Platform Super Admin. If it belongs to multiple active companies, the
company member chooses one after verifying the email code. Invitation links
carry tenant context and a one-time token without asking the invited user for
a tenant slug.
Configure `NEXT_PUBLIC_API_URL` in `../backend/.env` before starting or building the frontend.
The backend must allow this frontend origin and be available at that API URL.

After sign-in, `/app` is protected by the backend session cookie. `/admin`
provides tenant member invitations, branch assignment, role configuration, and
membership activation/suspension. The backend remains authoritative for
permissions and branch scope; the UI never treats client state as authorization.
Platform administrators land on `/platform`, where they can create companies,
invite the initial Tenant Admin, resend pending invitations, and activate or
suspend companies. Platform sessions are separate from tenant sessions and do
not grant access to tenant business records.

```powershell
pnpm format
pnpm lint
pnpm typecheck
pnpm build
pnpm format:check
```
