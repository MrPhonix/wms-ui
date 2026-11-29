import type { Role } from "../types";

export const canOperateStock = (role?: Role) => role === "admin" || role === "technician";
export const canViewDashboard = (role?: Role) => role === "admin" || role === "auditor";
export const isAdmin = (role?: Role) => role === "admin";