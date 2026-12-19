'use client';

import { FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ApiError, apiRequest } from '@/lib/api-client';
import { getSession } from '@/lib/auth-api';
import { StatusBadge, useList, ConfirmButton } from '@/components/ui/workspace';
import { PageHeader } from '@/components/ui/workspace';
import { useAccess } from '@/features/workspace/navigation';
import { Button } from '@/components/ui/button';

interface Branch {
  id: string;
  code: string;
  name: string;
}

interface Role {
  id: string;
  code: string;
  name: string;
  isSystem: boolean;
  permissions: Array<{ permissionCode: string }>;
}

interface Permission {
  code: string;
  module: string;
  description: string;
  sensitive: boolean;
}

interface Member {
  id: string;
  status: 'INVITED' | 'ACTIVE' | 'SUSPENDED' | 'REVOKED';
  user: { id: string; name: string; email: string };
  roleAssignments: Array<{ role: Pick<Role, 'id' | 'code' | 'name'> }>;
  branches: Array<{ branch: Branch }>;
}

interface Invitation {
  id: string;
  email: string;
  expiresAt: string;
  membershipId: string;
}

const queryKeys = {
  session: ['auth', 'session'] as const,
  members: ['tenant-admin', 'members'] as const,
  invitations: ['tenant-admin', 'invitations'] as const,
  branches: ['tenant-admin', 'branches'] as const,
  roles: ['tenant-admin', 'roles'] as const,
  permissions: ['tenant-admin', 'permissions'] as const,
};

function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403) {
      return 'Your account does not have permission to perform this action.';
    }
    return error.message;
  }
  return 'The request could not be completed. Try again.';
}

function showMutationError(error: unknown): void {
  toast.error(getErrorMessage(error));
}

export function TenantAdminPage() {
  const queryClient = useQueryClient();
  const session = useQuery({
    queryKey: queryKeys.session,
    queryFn: getSession,
    retry: false,
  });
  const can = useAccess();
  const members = useQuery({
    queryKey: [...queryKeys.members, session.data?.session.id],
    enabled: can('members.read'),
    queryFn: () => apiRequest<Member[]>('/tenant-admin/members'),
  });
  const invitations = useQuery({
    queryKey: [...queryKeys.invitations, session.data?.session.id],
    enabled: can('members.read'),
    queryFn: () => apiRequest<Invitation[]>('/tenant-admin/invitations'),
  });
  const branches = useQuery({
    queryKey: [...queryKeys.branches, session.data?.session.id],
    enabled: can('branches.read'),
    queryFn: () => apiRequest<Branch[]>('/tenant-admin/branches'),
  });
  const roles = useQuery({
    queryKey: [...queryKeys.roles, session.data?.session.id],
    enabled: can('roles.read'),
    queryFn: () => apiRequest<Role[]>('/tenant-admin/roles'),
  });
  const permissions = useQuery({
    queryKey: [...queryKeys.permissions, session.data?.session.id],
    enabled: can('roles.read'),
    queryFn: () => apiRequest<Permission[]>('/tenant-admin/permissions'),
  });

  const invalidateAdminData = async () => {
    await Promise.all(
      [
        ['workspace'],
        queryKeys.members,
        queryKeys.invitations,
        queryKeys.branches,
        queryKeys.roles,
      ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
    );
  };

  const invite = useMutation({
    mutationFn: (input: { name: string; email: string; branchIds: string[] }) =>
      apiRequest('/tenant-admin/invitations', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: async () => {
      toast.success('Invitation sent.');
      await invalidateAdminData();
    },
    onError: showMutationError,
  });
  const changeStatus = useMutation({
    mutationFn: (input: { membershipId: string; status: string }) =>
      apiRequest(`/tenant-admin/members/${input.membershipId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: input.status }),
      }),
    onSuccess: invalidateAdminData,
    onError: showMutationError,
  });
  const resend = useMutation({
    mutationFn: (invitationId: string) =>
      apiRequest(`/tenant-admin/invitations/${invitationId}/resend`, {
        method: 'POST',
      }),
    onSuccess: () => toast.success('Replacement invitation link sent.'),
    onError: showMutationError,
  });
  const revoke = useMutation({
    mutationFn: (invitationId: string) =>
      apiRequest(`/tenant-admin/invitations/${invitationId}`, {
        method: 'DELETE',
      }),
    onSuccess: invalidateAdminData,
    onError: showMutationError,
  });
  const createBranch = useMutation({
    mutationFn: (input: { code: string; name: string }) =>
      apiRequest('/tenant-admin/branches', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: async () => {
      toast.success('Branch created.');
      await invalidateAdminData();
    },
    onError: showMutationError,
  });
  const createRole = useMutation({
    mutationFn: (input: {
      code: string;
      name: string;
      permissionCodes: string[];
    }) =>
      apiRequest('/tenant-admin/roles', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: async () => {
      toast.success('Role created.');
      await invalidateAdminData();
    },
    onError: showMutationError,
  });
  const updateRolePermissions = useMutation({
    mutationFn: (input: { roleId: string; permissionCodes: string[] }) =>
      apiRequest(`/tenant-admin/roles/${input.roleId}/permissions`, {
        method: 'PATCH',
        body: JSON.stringify({ permissionCodes: input.permissionCodes }),
      }),
    onSuccess: async () => {
      toast.success('Role permissions updated.');
      await invalidateAdminData();
    },
    onError: showMutationError,
  });
  const assignRoles = useMutation({
    mutationFn: (input: { membershipId: string; roleIds: string[] }) =>
      apiRequest(`/tenant-admin/members/${input.membershipId}/roles`, {
        method: 'PUT',
        body: JSON.stringify({ roleIds: input.roleIds }),
      }),
    onSuccess: invalidateAdminData,
    onError: showMutationError,
  });
  const assignBranches = useMutation({
    mutationFn: (input: { membershipId: string; branchIds: string[] }) =>
      apiRequest(`/tenant-admin/members/${input.membershipId}/branches`, {
        method: 'PUT',
        body: JSON.stringify({ branchIds: input.branchIds }),
      }),
    onSuccess: invalidateAdminData,
    onError: showMutationError,
  });

  const dataError = [members, invitations, branches, roles, permissions].find(
    (query) => query.isError,
  )?.error;

  return (
    <main>
      <PageHeader
        title="Administration"
        subtitle="Members, invitations and access"
      >
        <Button
          onClick={() => void queryClient.invalidateQueries()}
          variant="outline"
        >
          Refresh
        </Button>
      </PageHeader>
      <div className="space-y-6">
        {dataError && (
          <p className="text-sm text-rose-700 dark:text-rose-300" role="alert">
            {getErrorMessage(dataError)}
          </p>
        )}
        {(members.isLoading ||
          invitations.isLoading ||
          branches.isLoading ||
          roles.isLoading ||
          permissions.isLoading) && (
          <p className="text-sm text-muted" role="status">
            Loading tenant administration…
          </p>
        )}

        <section className="grid gap-6 empty:hidden lg:grid-cols-2">
          {can('members.invite') && (
            <InviteMemberForm
              branches={branches.data ?? []}
              isPending={invite.isPending}
              onSubmit={(input) => invite.mutate(input)}
            />
          )}
          {can('branches.manage') && (
            <CreateBranchForm
              isPending={createBranch.isPending}
              onSubmit={(input) => createBranch.mutate(input)}
            />
          )}
        </section>

        {can('members.read') && (
          <section className="rounded-xl border border-border bg-surface p-6">
            <h2 className="text-lg font-semibold text-foreground">
              Pending invitations
            </h2>
            <div className="mt-4 divide-y divide-border">
              {(invitations.data ?? []).map((invitation) => (
                <div
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                  key={invitation.id}
                >
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {invitation.email}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      Expires {new Date(invitation.expiresAt).toLocaleString()}
                    </p>
                  </div>
                  {can('members.invite') && (
                    <div className="flex gap-2">
                      <Button
                        disabled={resend.isPending}
                        onClick={() => resend.mutate(invitation.id)}
                        variant="outline"
                      >
                        Resend
                      </Button>
                      <ConfirmButton
                        label="Revoke"
                        message={
                          'Revoke the invitation for ' + invitation.email + '?'
                        }
                        disabled={revoke.isPending}
                        onConfirm={() => revoke.mutate(invitation.id)}
                      />
                    </div>
                  )}
                </div>
              ))}
              {invitations.data?.length === 0 && (
                <p className="py-3 text-sm text-muted">
                  No pending invitations.
                </p>
              )}
            </div>
          </section>
        )}

        {can('members.read') && (
          <MembersSection
            branches={branches.data ?? []}
            currentMembershipId={session.data?.session.membershipId ?? ''}
            isAssigningBranches={assignBranches.isPending}
            isAssigningRoles={assignRoles.isPending}
            isChangingStatus={changeStatus.isPending}
            members={members.data ?? []}
            onAssignBranches={(membershipId, branchIds) =>
              assignBranches.mutate({ membershipId, branchIds })
            }
            onAssignRoles={(membershipId, roleIds) =>
              assignRoles.mutate({ membershipId, roleIds })
            }
            onChangeStatus={(membershipId, status) =>
              changeStatus.mutate({ membershipId, status })
            }
            roles={roles.data ?? []}
          />
        )}

        {can('roles.read') && (
          <RolesSection
            isCreating={createRole.isPending}
            isUpdating={updateRolePermissions.isPending}
            onCreate={(input) => createRole.mutate(input)}
            onUpdate={(roleId, permissionCodes) =>
              updateRolePermissions.mutate({ roleId, permissionCodes })
            }
            permissions={permissions.data ?? []}
            roles={roles.data ?? []}
          />
        )}
      </div>
    </main>
  );
}

function Panel({
  title,
  children,
}: Readonly<{ title: string; children: React.ReactNode }>) {
  return (
    <section className="rounded-xl border border-border bg-surface p-6">
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function InviteMemberForm({
  branches,
  isPending,
  onSubmit,
}: Readonly<{
  branches: Branch[];
  isPending: boolean;
  onSubmit: (input: {
    name: string;
    email: string;
    branchIds: string[];
  }) => void;
}>) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [branchIds, setBranchIds] = useState<string[]>([]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit({ name, email, branchIds });
  }

  return (
    <Panel title="Invite a member">
      <form className="space-y-3" onSubmit={submit}>
        <input
          aria-label="Member name"
          className="w-full field"
          maxLength={120}
          onChange={(event) => setName(event.target.value)}
          placeholder="Full name"
          required
          value={name}
        />
        <input
          aria-label="Member email"
          className="w-full field"
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Work email"
          required
          type="email"
          value={email}
        />
        <fieldset className="space-y-2">
          <legend className="text-xs font-medium text-muted">
            Accessible branches
          </legend>
          {branches.map((branch) => (
            <label
              className="flex items-center gap-2 text-sm text-foreground"
              key={branch.id}
            >
              <input
                checked={branchIds.includes(branch.id)}
                onChange={(event) =>
                  setBranchIds((current) =>
                    event.target.checked
                      ? [...current, branch.id]
                      : current.filter((id) => id !== branch.id),
                  )
                }
                type="checkbox"
              />
              {branch.name}
            </label>
          ))}
        </fieldset>
        <Button
          className="w-full justify-center"
          disabled={isPending || branchIds.length === 0}
        >
          {isPending ? 'Sending…' : 'Send invitation'}
        </Button>
      </form>
    </Panel>
  );
}

function CreateBranchForm({
  isPending,
  onSubmit,
}: Readonly<{
  isPending: boolean;
  onSubmit: (input: { code: string; name: string }) => void;
}>) {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit({ code, name });
  }

  return (
    <Panel title="Branches">
      <form className="flex flex-col gap-3 sm:flex-row" onSubmit={submit}>
        <input
          aria-label="Branch code"
          className="min-w-0 flex-1 field"
          maxLength={64}
          onChange={(event) =>
            setCode(
              event.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''),
            )
          }
          placeholder="Branch code"
          required
          value={code}
        />
        <input
          aria-label="Branch name"
          className="min-w-0 flex-1 field"
          maxLength={160}
          onChange={(event) => setName(event.target.value)}
          placeholder="Branch name"
          required
          value={name}
        />
        <Button disabled={isPending}>
          {isPending ? 'Creating…' : 'Add branch'}
        </Button>
      </form>
    </Panel>
  );
}

function MembersSection({
  members,
  branches,
  roles,
  currentMembershipId,
  isChangingStatus,
  isAssigningRoles,
  isAssigningBranches,
  onChangeStatus,
  onAssignRoles,
  onAssignBranches,
}: Readonly<{
  members: Member[];
  branches: Branch[];
  roles: Role[];
  currentMembershipId: string;
  isChangingStatus: boolean;
  isAssigningRoles: boolean;
  isAssigningBranches: boolean;
  onChangeStatus: (membershipId: string, status: string) => void;
  onAssignRoles: (membershipId: string, roleIds: string[]) => void;
  onAssignBranches: (membershipId: string, branchIds: string[]) => void;
}>) {
  const list = useList(members, (m) =>
    [m.user.name, m.user.email, m.status].join(' '),
  );
  return (
    <Panel title="Members">
      {list.controls}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="py-2 pr-4">Member</th>
              <th className="py-2 pr-4">Status</th>
              <th className="py-2 pr-4">Roles</th>
              <th className="py-2 pr-4">Branches</th>
              <th className="py-2">Access</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {list.rows.map((member) => (
              <MemberRow
                branches={branches}
                currentMembershipId={currentMembershipId}
                isAssigningBranches={isAssigningBranches}
                isAssigningRoles={isAssigningRoles}
                isChangingStatus={isChangingStatus}
                key={`${member.id}:${member.roleAssignments
                  .map((assignment) => assignment.role.id)
                  .sort()
                  .join(',')}:${member.branches
                  .map((assignment) => assignment.branch.id)
                  .sort()
                  .join(',')}`}
                member={member}
                onAssignBranches={onAssignBranches}
                onAssignRoles={onAssignRoles}
                onChangeStatus={onChangeStatus}
                roles={roles}
              />
            ))}
            {members.length === 0 && (
              <tr>
                <td className="py-4 text-muted" colSpan={5}>
                  No members found in your accessible branches.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function MemberRow({
  member,
  branches,
  roles,
  currentMembershipId,
  isChangingStatus,
  isAssigningRoles,
  isAssigningBranches,
  onChangeStatus,
  onAssignRoles,
  onAssignBranches,
}: Readonly<{
  member: Member;
  branches: Branch[];
  roles: Role[];
  currentMembershipId: string;
  isChangingStatus: boolean;
  isAssigningRoles: boolean;
  isAssigningBranches: boolean;
  onChangeStatus: (membershipId: string, status: string) => void;
  onAssignRoles: (membershipId: string, roleIds: string[]) => void;
  onAssignBranches: (membershipId: string, branchIds: string[]) => void;
}>) {
  const [roleIds, setRoleIds] = useState(
    member.roleAssignments.map((assignment) => assignment.role.id),
  );
  const [branchIds, setBranchIds] = useState(
    member.branches.map((assignment) => assignment.branch.id),
  );
  const can = useAccess();
  const editRoles = can('roles.read') && can('roles.manage');
  const editBranches = can('members.update') && can('branches.read');
  const active = member.status === 'ACTIVE';

  return (
    <tr>
      <td className="py-3 pr-4">
        <p className="font-medium text-foreground">{member.user.name}</p>
        <p className="mt-1 text-xs text-muted">{member.user.email}</p>
      </td>
      <td className="py-3 pr-4 text-foreground">
        <StatusBadge status={member.status} />
      </td>
      <td className="py-3 pr-4 text-foreground">
        {member.roleAssignments
          .map((assignment) => assignment.role.name)
          .join(', ') || 'None'}
      </td>
      <td className="py-3 pr-4 text-foreground">
        {member.branches
          .map((assignment) => assignment.branch.name)
          .join(', ') || 'None'}
      </td>
      <td className="py-3">
        {can('members.update') && (active || member.status === 'SUSPENDED') && (
          <ConfirmButton
            label={active ? 'Suspend' : 'Reactivate'}
            message={
              (active ? 'Suspend ' : 'Reactivate ') + member.user.name + '?'
            }
            disabled={isChangingStatus || member.id === currentMembershipId}
            onConfirm={() =>
              onChangeStatus(member.id, active ? 'SUSPENDED' : 'ACTIVE')
            }
          />
        )}
        {(editRoles || editBranches) && (
          <details className="mt-2">
            <summary className="cursor-pointer text-xs text-accent">
              Edit access
            </summary>
            <div className="mt-2 space-y-3 rounded-lg border border-border bg-surface-raised p-3">
              {editRoles && (
                <>
                  <label className="block space-y-1 text-xs text-foreground">
                    Roles
                    <select
                      className="min-h-20 w-full rounded border border-border bg-surface px-2 py-1"
                      aria-label={`Roles for ${member.user.name}`}
                      multiple
                      onChange={(event) =>
                        setRoleIds(
                          Array.from(
                            event.currentTarget.selectedOptions,
                            (option) => option.value,
                          ),
                        )
                      }
                      value={roleIds}
                    >
                      {roles.map((role) => (
                        <option key={role.id} value={role.id}>
                          {role.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <Button
                    disabled={isAssigningRoles || roleIds.length === 0}
                    onClick={() => onAssignRoles(member.id, roleIds)}
                    variant="outline"
                  >
                    Save roles
                  </Button>
                </>
              )}
              {editBranches && (
                <>
                  <label className="block space-y-1 text-xs text-foreground">
                    Branch access
                    <select
                      className="min-h-20 w-full rounded border border-border bg-surface px-2 py-1"
                      aria-label={`Branches for ${member.user.name}`}
                      multiple
                      onChange={(event) =>
                        setBranchIds(
                          Array.from(
                            event.currentTarget.selectedOptions,
                            (option) => option.value,
                          ),
                        )
                      }
                      value={branchIds}
                    >
                      {branches.map((branch) => (
                        <option key={branch.id} value={branch.id}>
                          {branch.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <Button
                    disabled={isAssigningBranches || branchIds.length === 0}
                    onClick={() => onAssignBranches(member.id, branchIds)}
                    variant="outline"
                  >
                    Save branches
                  </Button>
                </>
              )}
            </div>
          </details>
        )}
      </td>
    </tr>
  );
}

function RolesSection({
  roles,
  permissions,
  isCreating,
  isUpdating,
  onCreate,
  onUpdate,
}: Readonly<{
  roles: Role[];
  permissions: Permission[];
  isCreating: boolean;
  isUpdating: boolean;
  onCreate: (input: {
    code: string;
    name: string;
    permissionCodes: string[];
  }) => void;
  onUpdate: (roleId: string, permissionCodes: string[]) => void;
}>) {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const can = useAccess();
  const [permissionCodes, setPermissionCodes] = useState<string[]>([]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onCreate({ code, name, permissionCodes });
  }

  return (
    <Panel title="Roles and permissions">
      <div className="space-y-3">
        {roles.map((role) => (
          <RolePermissionsEditor
            isUpdating={isUpdating}
            key={`${role.id}:${role.permissions
              .map((permission) => permission.permissionCode)
              .sort()
              .join(',')}`}
            onUpdate={(codes) => onUpdate(role.id, codes)}
            permissions={permissions}
            role={role}
          />
        ))}
      </div>
      {can('roles.manage') && (
        <form
          className="mt-6 space-y-3 border-t border-border pt-5"
          onSubmit={submit}
        >
          <h3 className="font-medium text-foreground">Create a custom role</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              aria-label="Role code"
              className="field"
              maxLength={64}
              onChange={(event) =>
                setCode(
                  event.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, ''),
                )
              }
              placeholder="ROLE_CODE"
              required
              value={code}
            />
            <input
              aria-label="Role name"
              className="field"
              maxLength={128}
              onChange={(event) => setName(event.target.value)}
              placeholder="Role name"
              required
              value={name}
            />
          </div>
          <PermissionChoices
            permissions={permissions}
            selected={permissionCodes}
            onChange={setPermissionCodes}
          />
          <Button disabled={isCreating || !code || !name}>
            {isCreating ? 'Creating…' : 'Create role'}
          </Button>
        </form>
      )}
    </Panel>
  );
}

function RolePermissionsEditor({
  role,
  permissions,
  isUpdating,
  onUpdate,
}: Readonly<{
  role: Role;
  permissions: Permission[];
  isUpdating: boolean;
  onUpdate: (permissionCodes: string[]) => void;
}>) {
  const can = useAccess();
  const [isEditing, setIsEditing] = useState(false);
  const [selected, setSelected] = useState(
    role.permissions.map((permission) => permission.permissionCode),
  );

  return (
    <details className="rounded-lg border border-border bg-surface-raised p-3">
      <summary className="cursor-pointer text-sm font-medium text-foreground">
        {role.name} {role.isSystem ? '(built-in)' : ''}
      </summary>
      <p className="mt-2 break-words text-xs leading-5 text-muted">
        {role.permissions.map((item) => item.permissionCode).join(', ') ||
          'No permissions'}
      </p>
      {can('roles.manage') && !role.isSystem && (
        <div className="mt-3">
          <Button
            onClick={() => setIsEditing((current) => !current)}
            variant="outline"
          >
            {isEditing ? 'Cancel' : 'Edit permissions'}
          </Button>
          {isEditing && (
            <div className="mt-3 space-y-3">
              <PermissionChoices
                permissions={permissions}
                selected={selected}
                onChange={setSelected}
              />
              <Button
                disabled={isUpdating}
                onClick={() => onUpdate(selected)}
                variant="outline"
              >
                Save permissions
              </Button>
            </div>
          )}
        </div>
      )}
    </details>
  );
}

function PermissionChoices({
  permissions,
  selected,
  onChange,
}: Readonly<{
  permissions: Permission[];
  selected: string[];
  onChange: (permissionCodes: string[]) => void;
}>) {
  return (
    <fieldset className="max-h-56 space-y-2 overflow-y-auto rounded-lg border border-border p-3">
      <legend className="px-1 text-xs font-medium text-muted">
        Permissions
      </legend>
      {permissions.map((permission) => (
        <label
          className="flex items-start gap-2 text-xs text-foreground"
          key={permission.code}
        >
          <input
            checked={selected.includes(permission.code)}
            onChange={(event) =>
              onChange(
                event.target.checked
                  ? [...selected, permission.code]
                  : selected.filter((code) => code !== permission.code),
              )
            }
            type="checkbox"
          />
          <span>
            <span className="font-medium">{permission.code}</span>
            <span className="ml-1 text-muted">{permission.description}</span>
            {permission.sensitive && (
              <span className="ml-1 text-amber-700 dark:text-amber-300">Sensitive</span>
            )}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
