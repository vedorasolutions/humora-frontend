# Phase 10 client rehearsal and acceptance checklist

## Local setup

From frontend use Node 24 and pnpm 10. If .env.local is absent, copy .env.example to .env.local. Keep NEXT_PUBLIC_API_URL set to http://localhost:4000/api/v1 for the local API. Run `pnpm install --frozen-lockfile` and `pnpm dev`. Open http://localhost:3000/login. For a production bundle run `pnpm lint`, `pnpm typecheck`, `pnpm build`, then `pnpm start`. The public API URL is compiled into the bundle. Keep credentials and storage configuration in the backend.

Start the backend as described in its PHASE10.md. Prepare the optional plus-address demo before rehearsal. Ensure SMTP works on a controlled mailbox. Use one browser profile per identity. The default fictional addresses are deliberately undeliverable. The instructions below describe manual checks still to run.

## Rehearse the prepared tenant

1. Sign in as the admin alias with the emailed OTP. Open Dashboard. On the original seed day expect five employee records, three in West Studio and two in East Studio. One employee is on approved leave. Check the upcoming Studio day holiday, leave use, activity and two dated training certificates. Pending approvals are personal to the reviewer.
2. Open Organization and inspect Branches, Departments and Designations. Open Employees and confirm Sam Quinn reports to Ellis Ray. Refresh after editing a permitted profile field. Confirm the change persists. Use synthetic data only.
3. In Reports select Employees and Employee register. Search for Sam, select West Studio, click Apply and sort by Employee. Export CSV and verify that only Sam is included. Check Reset, an empty search, reversed dates, and Next and Previous on a dataset with more than ten rows. Repeat on a narrow viewport and check table scrolling.
4. In Documents reports confirm one expiring and one expired certificate on the seed day, and three missing mandatory documents. Open Sam's document from Documents, verify the preview and download, then confirm an unrelated employee cannot open it.
5. Sign in as the employee alias. Check the dashboard, Self Service, My Profile, My Documents and My Leaves. Save a preferred name and refresh. Sam starts with 18 days allocated, two reserved and 16 available. Confirm the two pending applications are at different stages. Direct navigation to /app/reports should be denied.
6. As manager open My Team. Confirm two direct reports, one pending decision, the approved absence on the calendar and one person away on the seed day. Review Sam's later request and approve it. Refresh. It leaves the manager inbox. Sam still has two days reserved.
7. As HR open Approvals, Approval Monitoring, then My Approvals. Check both workflows await HR. Approve the later request once. Refresh and check Approval History. Sam now has one day used and one reserved. Reject the earlier request with a reason. The rejection should be visible to Sam, who now has 17 days available.
8. As Sam request cancellation of the approved upcoming day. Check it remains effective until HR approves cancellation. Refresh balances and utilization. Expect 18 days available. Apply for another working day, withdraw it and confirm the manager can no longer approve it.
9. As HR compare all four Reports tabs against Employees, Documents, Leave Management and Approval Monitoring. For an unassigned example use a separate synthetic company with no other eligible fallback, then reassign with a reason after an authorized reviewer becomes available. Inspect the timeline and confirm previous decisions remain intact.
10. Check sidebar, breadcrumbs, quick actions, focus, required fields, confirmation dialogs, success and error feedback on desktop and mobile. Disconnect the API briefly to check retry states. Sign out and verify browser back navigation does not reveal another user's data.

## Rehearse new company onboarding separately

Use a dedicated test mailbox and explicit permission to send invitations. Sign in as Platform Super Admin, create a fictional company, open its invitation as the initial admin, complete OTP and configure a branch, department and designation. Invite HR, assign the HR Admin role and verify scope. Have HR create a manager and employee with portal invitations. Link the employee to the manager. Verify employee document upload and review by a different authorized person. Set an annual policy with one active rule, select its cycle and default assignment, then configure a two-stage manager and HR workflow. Repeat the leave sequence above. Verify company suspension and session revocation in the test tenant. Confirm platform users cannot browse tenant HR records.

## Evidence and limits

| Module | Automated or code-level evidence | Remaining manual focus |
| --- | --- | --- |
| System Administration | OTP, tenant provisioning, invitations, role assignment, suspension and session isolation | Live mailbox, resend and company dashboard |
| Organization Management | Profile, branch, reference master and calendar API checks | Form errors, branch overrides and calendar layout |
| Employee Management | Creation, revision checks, hierarchy, masked identifiers, lifecycle and scope | Onboarding form and display of masked fields |
| Document Management | Upload, replacement, verification, rejection, archive, restore and private retrieval | Browser file preview and download |
| Employee Self-Service | Own profile reads and permitted edits, private files, leave and balances | Mobile forms, holiday and progress displays |
| Manager Self-Service | Direct reports, access changes and assigned decisions | Team counts, calendar and history navigation |
| Leave Management | Allocation, reservation, use, cancellation, rejection and withdrawal | Calendar selection and policy editor |
| Approval Management | Multi-stage approval, competing decisions, fallback, snapshots and reassignment | Configuration editor and review dialogs |
| Reports and Analytics | All 17 report endpoints, filtered CSV, scope, data minimization, summary and formula handling | Chart rendering, spreadsheet opening, sorting and pagination |

All rows require interactive acceptance. The builds and HTTP checks do not establish visual correctness. No live business widget requires mock values. The employee register includes all scoped statuses, utilization covers the current cycle, document summaries use latest versions and approval history counts individual decisions. Recent activity shows member creation events only. No custom report builder, subscriptions, scheduled exports, PDF or spreadsheet generator is included. Attendance, payroll, salary, business notifications and advanced workflow routing are outside the prototype.
