import React, { useMemo, useState } from 'react';
import { Edit3, Plus, Power, Trash2, X } from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { useAuth } from '../../context/AuthContext';
import { ALL_PERMISSIONS, Employee, PermissionKey, Role } from '../../types/crm';
import { getCompanyPortalCode } from '../../utils/tenantCode';

export const TeamRolesPage: React.FC = () => {
  const {
    state,
    activeCompany,
    activeEmployee,
    saveRole,
    deleteRole,
    saveEmployee,
    toggleEmployeeActive,
  } = useCrm();
  const { registerStaffCredential } = useAuth();

  const [tab, setTab] = useState<'employees' | 'roles'>('employees');
  const [notice, setNotice] = useState<string | null>(null);

  const employees = useMemo(
    () => state.employees.filter((e) => e.companyId === activeCompany.id),
    [state.employees, activeCompany.id]
  );
  const activeEmployeeCount = useMemo(
    () => employees.filter((e) => e.isActive).length,
    [employees]
  );
  const maxUsers = activeCompany.maxUsers ?? 10;
  const userLimitReached = activeEmployeeCount >= maxUsers;
  const roles = useMemo(
    () => state.roles.filter((r) => r.companyId === activeCompany.id),
    [state.roles, activeCompany.id]
  );

  // Employee modal
  const [empModal, setEmpModal] = useState(false);
  const [editingEmp, setEditingEmp] = useState<Employee | null>(null);
  const [empForm, setEmpForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    roleId: roles[0]?.id ?? 1,
    isActive: true,
  });

  // Role modal
  const [roleModal, setRoleModal] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [roleName, setRoleName] = useState('');
  const [roleDesc, setRoleDesc] = useState('');
  const [rolePerms, setRolePerms] = useState<PermissionKey[]>([]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 5000);
  };

  const openAddEmp = () => {
    if (userLimitReached) {
      showNotice(
        `User limit reached (${activeEmployeeCount}/${maxUsers} active users). Deactivate an existing staff account or contact Super Admin to increase your limit.`
      );
      return;
    }
    setEditingEmp(null);
    setEmpForm({
      name: '',
      email: '',
      phone: '',
      password: '',
      roleId: roles[0]?.id ?? 1,
      isActive: true,
    });
    setEmpModal(true);
  };

  const openEditEmp = (emp: Employee) => {
    setEditingEmp(emp);
    setEmpForm({
      name: emp.name,
      email: emp.email,
      phone: emp.phone,
      password: '',
      roleId: emp.roleId,
      isActive: emp.isActive,
    });
    setEmpModal(true);
  };

  const handleSaveEmp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!empForm.name.trim() || !empForm.email.trim()) return;
    const assignedRole = roles.find((r) => r.id === empForm.roleId);
    const nextEmpId =
      editingEmp?.id ?? state.employees.reduce((m, item) => Math.max(m, item.id), 0) + 1;

    const reg = await registerStaffCredential({
      email: empForm.email.trim(),
      name: empForm.name.trim(),
      password: empForm.password.trim() || undefined,
      employeeId: nextEmpId,
      companyId: activeCompany.id,
      portalCode: getCompanyPortalCode(activeCompany),
      companyName: activeCompany.name,
      roleId: empForm.roleId,
      roleName: assignedRole?.name ?? 'Staff',
      isActive: empForm.isActive,
      portal: 'agency',
    });

    if (!reg.ok) {
      showNotice(reg.error || 'Could not save employee on server.');
      return;
    }

    const saved = saveEmployee({
      ...(editingEmp ? { id: editingEmp.id } : {}),
      name: empForm.name,
      email: empForm.email,
      phone: empForm.phone,
      roleId: empForm.roleId,
      isActive: empForm.isActive,
    });

    if (!saved.ok) {
      showNotice(saved.error || 'Could not save employee.');
      return;
    }

    showNotice(`${empForm.name.trim()} saved and synced for agency portal sign-in.`);
    setEmpModal(false);
  };

  const openAddRole = () => {
    setEditingRole(null);
    setRoleName('');
    setRoleDesc('');
    setRolePerms(['leads.view', 'leads.manage']);
    setRoleModal(true);
  };

  const openEditRole = (role: Role) => {
    setEditingRole(role);
    setRoleName(role.name);
    setRoleDesc(role.description);
    setRolePerms([...role.permissions]);
    setRoleModal(true);
  };

  const togglePerm = (perm: PermissionKey) => {
    setRolePerms((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  };

  const handleSaveRole = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleName.trim()) return;
    saveRole({
      ...(editingRole ? { id: editingRole.id, isSystem: editingRole.isSystem } : {}),
      name: roleName.trim(),
      description: roleDesc.trim(),
      permissions: rolePerms,
    });
    setRoleModal(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTab('employees')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold ${
              tab === 'employees'
                ? 'bg-ink text-white'
                : 'bg-white border border-ink/15 text-slate-ink hover:text-ink'
            }`}
          >
            Employees ({employees.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('roles')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold ${
              tab === 'roles'
                ? 'bg-ink text-white'
                : 'bg-white border border-ink/15 text-slate-ink hover:text-ink'
            }`}
          >
            Roles & Permissions ({roles.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {tab === 'employees' && (
            <span
              className={`font-mono text-xs tabular-nums ${
                userLimitReached ? 'text-red-700 font-semibold' : 'text-slate-ink'
              }`}
            >
              Active seats: {activeEmployeeCount} / {maxUsers}
            </span>
          )}
          <button
            type="button"
            onClick={tab === 'employees' ? openAddEmp : openAddRole}
            disabled={tab === 'employees' && userLimitReached}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-marigold hover:bg-marigold-deep disabled:opacity-50 text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" />
            {tab === 'employees'
              ? userLimitReached
                ? `User Limit Reached (${activeEmployeeCount}/${maxUsers})`
                : 'Add Employee'
              : 'Create Custom Role'}
          </button>
        </div>
      </div>

      {tab === 'employees' && userLimitReached && (
        <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
          Your agency has reached its Super Admin user seat limit ({activeEmployeeCount} / {maxUsers} active users). Deactivate an unused user or contact your Super Admin to increase your limit.
        </div>
      )}

      {notice && (
        <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
          {notice}
        </div>
      )}

      {tab === 'employees' ? (
        <div className="bg-white border border-ink/12 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[660px] text-xs">
            <thead>
              <tr className="border-b border-ink/10 bg-paper/60 text-[11px] uppercase tracking-wider text-slate-ink">
                <th className="py-3 px-4 font-semibold">Employee</th>
                <th className="py-3 px-4 font-semibold">Assigned Role</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/8">
              {employees.map((emp) => {
                const role = roles.find((r) => r.id === emp.roleId);
                const isSelf = emp.id === activeEmployee?.id;
                return (
                  <tr key={emp.id} className="hover:bg-paper/40">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-ink">
                        {emp.name}
                        {isSelf && <span className="text-[11px] font-normal text-marigold-deep"> · You</span>}
                      </div>
                      <div className="text-[11px] text-slate-ink font-mono">
                        {emp.email} · {emp.phone}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-ink">{role?.name ?? 'Unassigned'}</div>
                      <div className="text-[11px] text-slate-ink">
                        {role?.permissions.length ?? 0} of 13 permissions
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`font-semibold ${
                          emp.isActive ? 'text-pine' : 'text-red-700'
                        }`}
                      >
                        {emp.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditEmp(emp)}
                          className="p-1.5 rounded-lg border border-ink/15 text-ink hover:bg-paper"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const nextActive = !emp.isActive;
                            const reg = await registerStaffCredential({
                              email: emp.email,
                              name: emp.name,
                              employeeId: emp.id,
                              companyId: activeCompany.id,
                              portalCode: getCompanyPortalCode(activeCompany),
                              companyName: activeCompany.name,
                              roleId: emp.roleId,
                              roleName: role?.name ?? 'Staff',
                              isActive: nextActive,
                              portal: 'agency',
                            });
                            if (!reg.ok) {
                              showNotice(reg.error || 'Could not update employee status.');
                              return;
                            }
                            const res = toggleEmployeeActive(emp.id);
                            if (!res.ok && res.error) showNotice(res.error);
                          }}
                          className="p-1.5 rounded-lg border border-ink/15 text-slate-ink hover:text-ink hover:bg-paper"
                          title={emp.isActive ? 'Deactivate' : 'Activate'}
                        >
                          <Power className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {roles.map((role) => {
            const empCount = employees.filter((e) => e.roleId === role.id).length;
            return (
              <div
                key={role.id}
                className="bg-white border border-ink/12 rounded-xl p-5 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-semibold text-ink">
                        {role.name}
                      </h3>
                      <p className="text-xs text-slate-ink mt-0.5">{role.description}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditRole(role)}
                        className="p-1.5 rounded-lg border border-ink/15 text-ink hover:bg-paper"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      {!role.isSystem && (
                        <button
                          type="button"
                          onClick={() => {
                            const res = deleteRole(role.id);
                            if (!res.ok && res.error) showNotice(res.error);
                          }}
                          className="p-1.5 rounded-lg border border-ink/15 text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-ink pt-2 border-t border-ink/8">
                    {empCount} assigned employee{empCount === 1 ? '' : 's'} ·{' '}
                    <span className="font-mono font-semibold text-ink">
                      {role.permissions.length}/13
                    </span>{' '}
                    permissions
                  </div>
                  <div className="text-xs text-ink leading-relaxed">
                    {role.permissions
                      .map((k) => ALL_PERMISSIONS.find((p) => p.key === k)?.label ?? k)
                      .join(' · ')}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Employee Modal */}
      {empModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4">
          <div className="bg-white rounded-xl border border-ink/15 w-full max-w-md shadow-xl">
            <div className="px-5 py-4 border-b border-ink/10 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-ink">
                {editingEmp ? 'Edit Employee' : 'Add Employee'}
              </h3>
              <button
                type="button"
                onClick={() => setEmpModal(false)}
                className="p-1 rounded-lg text-slate-ink hover:bg-paper"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveEmp} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-medium text-ink mb-1">Full Name *</label>
                <input
                  required
                  type="text"
                  value={empForm.name}
                  onChange={(e) => setEmpForm({ ...empForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-ink mb-1">Work Email *</label>
                <input
                  required
                  type="email"
                  value={empForm.email}
                  onChange={(e) => setEmpForm({ ...empForm, email: e.target.value })}
                  className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-ink mb-1">Phone</label>
                <input
                  type="tel"
                  value={empForm.phone}
                  onChange={(e) => setEmpForm({ ...empForm, phone: e.target.value })}
                  className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-ink mb-1">Role</label>
                <select
                  value={empForm.roleId}
                  onChange={(e) => setEmpForm({ ...empForm, roleId: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-white border border-ink/20 rounded-lg"
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-ink mb-1">
                  {editingEmp ? 'Reset Portal Password (Optional)' : 'Initial Portal Password (Optional)'}
                </label>
                <input
                  type="password"
                  minLength={6}
                  value={empForm.password}
                  onChange={(e) => setEmpForm({ ...empForm, password: e.target.value })}
                  placeholder={
                    editingEmp
                      ? 'Leave blank to keep existing password'
                      : 'Min 6 chars (or leave blank for first-login setup)'
                  }
                  className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEmpModal(false)}
                  className="px-4 py-2 rounded-lg border border-ink/15 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-marigold hover:bg-marigold-deep text-white font-semibold"
                >
                  Save Employee
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Role Modal */}
      {roleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 overflow-y-auto">
          <div className="bg-white rounded-xl border border-ink/15 w-full max-w-xl my-8 shadow-xl">
            <div className="px-5 py-4 border-b border-ink/10 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-ink">
                {editingRole ? `Edit Role: ${editingRole.name}` : 'Create Custom Role'}
              </h3>
              <button
                type="button"
                onClick={() => setRoleModal(false)}
                className="p-1 rounded-lg text-slate-ink hover:bg-paper"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveRole} className="p-5 space-y-4 text-xs max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-ink mb-1">Role Name *</label>
                  <input
                    required
                    type="text"
                    value={roleName}
                    onChange={(e) => setRoleName(e.target.value)}
                    className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-ink mb-1">Description</label>
                  <input
                    type="text"
                    value={roleDesc}
                    onChange={(e) => setRoleDesc(e.target.value)}
                    className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-ink/10">
                <div className="font-semibold text-ink">Granular Permissions (13 Available)</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ALL_PERMISSIONS.map((perm) => (
                    <label
                      key={perm.key}
                      className="flex items-start gap-2 p-2 rounded-lg border border-ink/10 hover:bg-paper cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={rolePerms.includes(perm.key)}
                        onChange={() => togglePerm(perm.key)}
                        className="mt-0.5 rounded border-ink/30 text-marigold focus:ring-marigold"
                      />
                      <div>
                        <div className="font-medium text-ink">{perm.label}</div>
                        <div className="text-[10px] text-slate-ink uppercase">{perm.group}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRoleModal(false)}
                  className="px-4 py-2 rounded-lg border border-ink/15 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-marigold hover:bg-marigold-deep text-white font-semibold"
                >
                  Save Role
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
