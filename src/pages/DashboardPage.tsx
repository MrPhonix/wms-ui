import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../api";
import type { DashboardStats, HistoryDay, Pallet } from "../types";

function dayLabel(d: HistoryDay) {
  const [, m, day] = d.date.split("-"); // avoid timezone shifts from new Date("YYYY-MM-DD")
  return d.source === "live" ? `${day}/${m} (today)` : `${day}/${m}`;
}

export function DashboardPage() {
  const [search, setSearch] = useState("");

  const stats = useQuery({
    queryKey: ["dashboard", "stats"],
    queryFn: () => api<DashboardStats>("/api/dashboard/stats/"),
    refetchInterval: 5000,
  });
  const history = useQuery({
    queryKey: ["dashboard", "history"],
    queryFn: () => api<{ definition: string; days: HistoryDay[] }>("/api/dashboard/history/"),
    refetchInterval: 30000,
  });
  const pallets = useQuery({
    queryKey: ["dashboard", "pallets", search],
    queryFn: () => api<Pallet[]>(`/api/pallets/?q=${encodeURIComponent(search.trim())}`),
    refetchInterval: 5000,
    placeholderData: keepPreviousData,
  });

  const s = stats.data;
  const chartData = history.data?.days.map((d) => ({ ...d, label: dayLabel(d) })) ?? [];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-slate-900">Auditor dashboard</h1>

      {stats.error && <p role="alert" className="rounded-md bg-red-50 p-3 text-red-700">{stats.error.message}</p>}

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5" aria-label="Current statistics">
        <StatCard label="Capacity" value={s?.capacity} />
        <StatCard label="Occupied" value={s?.occupied} testId="stat-occupied" tone="red" />
        <StatCard label="Free" value={s?.free} testId="stat-free" tone="green" />
        <StatCard label="Occupancy" value={s ? `${s.occupancy_percent}%` : undefined} />
        <StatCard label="Units in stock" value={s?.total_quantity} />
      </section>

      <section className="rounded-xl bg-white p-4 shadow-sm">
        <h2 className="font-semibold text-slate-900">Occupancy, last 7 days</h2>
        <p className="mb-3 text-xs text-slate-500">{history.data?.definition}</p>
        <div className="h-64" data-testid="history-chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 24]} allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="occupied" name="Occupied" stackId="a" fill="#dc2626" />
              <Bar dataKey="free" name="Free" stackId="a" fill="#16a34a" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_2fr]">
        <section className="rounded-xl bg-white p-4 shadow-sm">
          <h2 className="mb-3 font-semibold text-slate-900">Recent activity</h2>
          <ul className="space-y-2 text-sm" data-testid="recent-movements">
            {s?.recent_movements.length === 0 && <li className="text-slate-500">No movements yet.</li>}
            {s?.recent_movements.map((m) => (
              <li key={m.id} className="flex justify-between gap-2 border-b border-slate-100 pb-1">
                <span>
                  <b className={m.action === "load" ? "text-green-700" : "text-red-700"}>{m.action.toUpperCase()}</b>{" "}
                  {m.pallet_number} @ {m.location}
                </span>
                <span className="text-right text-xs text-slate-500">
                  {m.performed_by ?? "system"}<br />{new Date(m.timestamp).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl bg-white p-4 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold text-slate-900">Stored pallets</h2>
            <input
              type="search" value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Search pallet, barcode or item" aria-label="Search pallets"
              className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm sm:w-64"
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm" data-testid="pallet-table">
              <thead className="text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-3">Location</th><th className="pr-3">Pallet</th><th className="pr-3">Barcode</th>
                  <th className="pr-3">Item</th><th className="pr-3">Qty</th><th>Loaded</th>
                </tr>
              </thead>
              <tbody>
                {pallets.data?.length === 0 && (
                  <tr><td colSpan={6} className="py-3 text-slate-500">No pallets found.</td></tr>
                )}
                {pallets.data?.map((p) => (
                  <tr key={p.id} className="border-t border-slate-100">
                    <td className="py-2 pr-3 font-semibold">{p.location}</td>
                    <td className="pr-3">{p.pallet_number}</td>
                    <td className="pr-3 font-mono">{p.barcode}</td>
                    <td className="pr-3">{p.item_name}</td>
                    <td className="pr-3">{p.quantity}</td>
                    <td className="whitespace-nowrap text-xs text-slate-500">
                      {new Date(p.loaded_at).toLocaleDateString()} · {p.loaded_by ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}

function StatCard({ label, value, testId, tone }: {
  label: string; value?: number | string; testId?: string; tone?: "red" | "green";
}) {
  const color = tone === "red" ? "text-red-700" : tone === "green" ? "text-green-700" : "text-slate-900";
  return (
    <div className="rounded-xl bg-white p-4 shadow-sm">
      <p className="text-xs uppercase text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-semibold ${color}`} data-testid={testId}>{value ?? "—"}</p>
    </div>
  );
}