import { useQuery } from "@tanstack/react-query";
import { BatteryMedium, Truck } from "lucide-react";
import { api } from "../api";
import type { Shuttle } from "../types";

const STATUS_STYLE: Record<Shuttle["status"], string> = {
  idle: "bg-slate-100 text-slate-800",
  busy: "bg-amber-100 text-amber-800",
  charging: "bg-blue-100 text-blue-800",
  error: "bg-red-100 text-red-800",
};

export function ShuttlePage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["shuttle"],
    queryFn: () => api<Shuttle>("/api/shuttle/"),
    refetchInterval: 5000,
  });

  if (isLoading) return <p className="text-slate-500">Loading shuttle…</p>;
  if (!data) return <p role="alert" className="rounded-md bg-red-50 p-4 text-red-700">{error?.message}</p>;

  const battery = data.battery_percent;
  const barColor = battery < 20 ? "bg-red-500" : battery < 50 ? "bg-amber-500" : "bg-green-500";

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold text-slate-900">Shuttle status</h1>
      <div className="max-w-md space-y-5 rounded-xl bg-white p-5 shadow-sm">
        <div className="flex items-center gap-3">
          <Truck className="h-8 w-8 text-slate-700" aria-hidden />
          <div>
            <p className="text-xs uppercase text-slate-500">Identifier</p>
            <p className="text-lg font-semibold" data-testid="shuttle-id">{data.identifier}</p>
          </div>
        </div>

        <div>
          <p className="text-xs uppercase text-slate-500">Status</p>
          <span className={`mt-1 inline-block rounded px-2 py-1 text-sm font-medium capitalize ${STATUS_STYLE[data.status]}`}
            data-testid="shuttle-status">
            {data.status}
          </span>
        </div>

        <div>
          <p className="flex items-center gap-1 text-xs uppercase text-slate-500">
            <BatteryMedium className="h-4 w-4" aria-hidden /> Battery
          </p>
          <div className="mt-1 flex items-center gap-3">
            <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-200" role="progressbar"
              aria-valuenow={battery} aria-valuemin={0} aria-valuemax={100} aria-label="Battery level">
              <div className={`h-full ${barColor}`} style={{ width: `${battery}%` }} />
            </div>
            <span className="w-12 text-right font-semibold" data-testid="shuttle-battery">{battery}%</span>
          </div>
        </div>

        <p className="text-xs text-slate-500">Last updated {new Date(data.updated_at).toLocaleString()}</p>
      </div>
    </div>
  );
}