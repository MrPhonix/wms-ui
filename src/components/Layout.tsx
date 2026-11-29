import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { LogOut, Menu, Warehouse, X } from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import { canViewDashboard, isAdmin } from "../auth/roles";

export function Layout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);

  const links = [
    { to: "/", label: "Warehouse map", show: true },
    { to: "/shuttle", label: "Shuttle", show: true },
    { to: "/dashboard", label: "Dashboard", show: canViewDashboard(user?.role) },
    { to: "/admin/users", label: "Users", show: isAdmin(user?.role) },
  ].filter((l) => l.show);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `block rounded-md px-3 py-2 text-sm font-medium ${
      isActive ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-200"
    }`;

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <Warehouse className="h-5 w-5" aria-hidden /> WMS
          </div>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.to === "/"} className={linkClass}>{l.label}</NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <span className="text-sm text-slate-600" data-testid="current-user">
              {user?.username} <span className="rounded bg-slate-200 px-1.5 py-0.5 text-xs">{user?.role}</span>
            </span>
            <button onClick={logout} className="flex items-center gap-1 text-sm text-slate-700 hover:text-red-600">
              <LogOut className="h-4 w-4" aria-hidden /> Log out
            </button>
          </div>

          <button
            className="md:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {open && (
          <nav className="space-y-1 border-t border-slate-200 px-4 py-3 md:hidden" aria-label="Mobile">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.to === "/"} className={linkClass} onClick={() => setOpen(false)}>
                {l.label}
              </NavLink>
            ))}
            <div className="flex items-center justify-between pt-2 text-sm text-slate-600">
              <span>{user?.username} ({user?.role})</span>
              <button onClick={logout} className="text-red-600">Log out</button>
            </div>
          </nav>
        )}
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}