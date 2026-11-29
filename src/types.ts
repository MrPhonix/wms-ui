export type Role = "admin" | "auditor" | "technician";

export interface User {
  id: number;
  username: string;
  role: Role;
  is_active: boolean;
  date_joined?: string;
  last_login?: string | null;
}

export interface Pallet {
  id: number;
  pallet_number: string;
  barcode: string;
  item_name: string;
  quantity: number;
  location: string | null;
  status: "stored" | "unloaded";
  loaded_at: string;
  unloaded_at: string | null;
  loaded_by: string | null;
  unloaded_by: string | null;
}

export interface Location {
  code: string;
  row: number;
  column: string;
  is_transfer_point: boolean;
  state: "transfer" | "free" | "occupied";
  pallet: Pallet | null;
}

export interface Shuttle {
  identifier: string;
  status: "idle" | "busy" | "charging" | "error";
  battery_percent: number;
  updated_at: string;
}

export interface Movement {
  id: number;
  action: "load" | "unload";
  pallet_number: string;
  location: string;
  performed_by: string | null;
  timestamp: string;
}

export interface DashboardStats {
  capacity: number;
  occupied: number;
  free: number;
  occupancy_percent: number;
  total_quantity: number;
  recent_movements: Movement[];
}

export interface HistoryDay {
  date: string;
  occupied: number | null;
  free: number | null;
  source: "snapshot" | "live" | "missing";
}