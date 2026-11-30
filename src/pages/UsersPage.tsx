import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, ApiError } from "../api";
import { useAuth } from "../auth/AuthContext";
import { Modal } from "../components/Modal";
import type { Role, User } from "../types";

const USERS_KEY = ["users"];

function fieldErrors(err: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (err instanceof ApiError && err.data && typeof err.data === "object") {
    for (const [k, v] of Object.entries(err.data as Record<string, unknown>)) {
      if (Array.isArray(v) && typeof v[0] === "string") out[k] = v[0];
      else if (typeof v === "string") out[k] = v;
    }
  }
  if (!Object.keys(out).length && err instanceof Error) out.detail = err.message;
  return out;
}

export function UsersPage() {
  const { user: me } = useAuth();
  const queryClient = useQueryClient();
  const [resetTarget, setResetTarget] = useState<User | null>(null);
  const users = useQuery({ queryKey: USERS_KEY, queryFn: () => api<User[]>("/api/users/") });
  const refresh = () => queryClient.invalidateQueries({ queryKey: USERS_KEY });

  const update = useMutation({
    mutationFn: ({ id, body }: { id: number; body: Partial<User> }) =>
      api(`/api/users/${id}/`, { method: "PATCH", body }),
    onSuccess: () => { toast.success("User updated."); refresh(); },
    onError: (e) => toast.error(e.message),
  });
  const removeAccess = useMutation({
    mutationFn: (id: number) => api(`/api/users/${id}/`, { method: "DELETE" }),
    onSuccess: () => { toast.success("Access removed. The user is logged out."); refresh(); },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-slate-900">User administration</h1>
      <CreateUserForm onCreated={refresh} />

      <section className="rounded-xl bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-semibold text-slate-900">Users</h2>
        {users.error && <p role="alert" className="text-red-700">{users.error.message}</p>}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase text-slate-500">
              <tr><th className="py-2 pr-3">Username</th><th className="pr-3">Role</th><th className="pr-3">Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {users.data?.map((u) => {
                const isProtected = u.role === "admin";
                return (
                  <tr key={u.id} className="border-t border-slate-100" data-testid={`user-row-${u.username}`}>
                    <td className="py-2 pr-3 font-medium">
                      {u.username}{u.id === me?.id && <span className="text-slate-500"> (you)</span>}
                    </td>
                    <td className="pr-3">
                      {isProtected ? "admin" : (
                        <select
                          aria-label={`Role for ${u.username}`} value={u.role} disabled={update.isPending}
                          onChange={(e) => update.mutate({ id: u.id, body: { role: e.target.value as Role } })}
                          className="rounded border border-slate-300 px-2 py-1"
                        >
                          <option value="auditor">auditor</option>
                          <option value="technician">technician</option>
                        </select>
                      )}
                    </td>
                    <td className="pr-3">
                      <span className={`rounded px-2 py-0.5 text-xs ${u.is_active ? "bg-green-100 text-green-800" : "bg-slate-200 text-slate-600"}`}>
                        {u.is_active ? "Active" : "No access"}
                      </span>
                    </td>
                    <td>
                      {isProtected ? (
                        <span className="text-xs text-slate-500">Protected</span>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          <button onClick={() => setResetTarget(u)} className="rounded border border-slate-300 px-2 py-1 text-xs hover:bg-slate-100">
                            Reset password
                          </button>
                          {u.is_active ? (
                            <button onClick={() => removeAccess.mutate(u.id)} disabled={removeAccess.isPending}
                              className="rounded border border-red-300 px-2 py-1 text-xs text-red-700 hover:bg-red-50">
                              Remove access
                            </button>
                          ) : (
                            <button onClick={() => update.mutate({ id: u.id, body: { is_active: true } })}
                              className="rounded border border-green-300 px-2 py-1 text-xs text-green-700 hover:bg-green-50">
                              Restore access
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {resetTarget && <ResetPasswordDialog user={resetTarget} onClose={() => setResetTarget(null)} />}
    </div>
  );
}

function CreateUserForm({ onCreated }: { onCreated: () => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("technician");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const create = useMutation({
    mutationFn: () => api<User>("/api/users/", { method: "POST", body: { username: username.trim(), password, role } }),
    onSuccess: (u) => {
      toast.success(`User ${u.username} created.`);
      setUsername(""); setPassword(""); setErrors({});
      onCreated();
    },
    onError: (e) => setErrors(fieldErrors(e)),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!username.trim() || !password) {
      setErrors({ detail: "Username and password are required." });
      return;
    }
    create.mutate();
  }

  return (
    <form onSubmit={submit} className="rounded-xl bg-white p-4 shadow-sm" aria-label="Create user">
      <h2 className="mb-3 font-semibold text-slate-900">Create user</h2>
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end">
        <div>
          <label htmlFor="new-username" className="block text-sm text-slate-700">Username</label>
          <input id="new-username" value={username} onChange={(e) => setUsername(e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
          {errors.username && <p className="mt-1 text-xs text-red-600">{errors.username}</p>}
        </div>
        <div>
          <label htmlFor="new-password" className="block text-sm text-slate-700">Password</label>
          <input id="new-password" type="password" autoComplete="new-password" value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
          {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password}</p>}
        </div>
        <div>
          <label htmlFor="new-role" className="block text-sm text-slate-700">Role</label>
          <select id="new-role" value={role} onChange={(e) => setRole(e.target.value as Role)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm">
            <option value="technician">technician</option>
            <option value="auditor">auditor</option>
          </select>
        </div>
        <button type="submit" disabled={create.isPending}
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-60">
          {create.isPending ? "Creating…" : "Create"}
        </button>
      </div>
      <p className="mt-2 text-xs text-slate-500">Min 8 characters, not too common, not only numbers, no spaces.</p>
      {errors.detail && <p role="alert" className="mt-2 text-sm text-red-700">{errors.detail}</p>}
    </form>
  );
}

function ResetPasswordDialog({ user, onClose }: { user: User; onClose: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const reset = useMutation({
    mutationFn: () => api<{ detail: string }>(`/api/users/${user.id}/reset-password/`, { method: "POST", body: { password } }),
    onSuccess: (res) => { toast.success(res.detail); onClose(); },
    onError: (e) => { const f = fieldErrors(e); setError(f.password ?? f.detail ?? e.message); },
  });

  return (
    <Modal title={`Reset password: ${user.username}`} onClose={() => !reset.isPending && onClose()}>
      <form onSubmit={(e) => { e.preventDefault(); reset.mutate(); }} className="space-y-3">
        <div>
          <label htmlFor="reset-password" className="block text-sm text-slate-700">New password</label>
          <input id="reset-password" type="password" autoFocus autoComplete="new-password" value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <p className="text-xs text-slate-500">The user's existing sessions will be logged out.</p>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-md px-4 py-2 text-sm hover:bg-slate-100">Cancel</button>
          <button type="submit" disabled={reset.isPending || !password}
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60">
            {reset.isPending ? "Saving…" : "Reset password"}
          </button>
        </div>
      </form>
    </Modal>
  );
}