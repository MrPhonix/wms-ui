import type { ReactNode } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import type { Role } from "../types";

export function ProtectedRoute({ roles, children }: { roles?: Role[]; children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <p className="p-8 text-center text-slate-500">Loading…</p>;
  }
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (roles && !roles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-md p-8 text-center" role="alert">
        <h1 className="text-xl font-semibold text-slate-800">Access denied</h1>
        <p className="mt-2 text-slate-600">Your role ({user.role}) cannot open this page.</p>
        <Link to="/" className="mt-4 inline-block text-blue-600 underline">Back to warehouse map</Link>
      </div>
    );
  }
  return <>{children}</>;
}