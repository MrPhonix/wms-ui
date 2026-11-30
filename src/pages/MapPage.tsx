import { useState } from "react";
import { AlertTriangle, PackageMinus, PackagePlus } from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import { canOperateStock } from "../auth/roles";
import { useLocations } from "../hooks/useLocations";
import { Legend, WarehouseGrid } from "../components/WarehouseGrid";
import { LocationDetails } from "../components/LocationDetails";
import { LoadDialog } from "../components/LoadDialog";
import { UnloadDialog } from "../components/UnloadDialog";
import type { Location } from "../types";

export function MapPage() {
  const { user } = useAuth();
  const canOperate = canOperateStock(user?.role);
  const { data, isLoading, isError, error, dataUpdatedAt } = useLocations();
  const [selected, setSelected] = useState<string | null>(null);
  const [loadOpen, setLoadOpen] = useState(false);
  const [unloadTarget, setUnloadTarget] = useState<Location | null>(null);

  if (isLoading) return <p className="text-slate-500">Loading warehouse…</p>;
  if (!data) {
    return (
      <p role="alert" className="rounded-md bg-red-50 p-4 text-red-700">
        Could not load the warehouse: {error?.message}
      </p>
    );
  }

  const selectedLocation = data.find((l) => l.code === selected) ?? null;
  const freeLocations = data.filter((l) => l.state === "free");
  const occupied = data.filter((l) => l.state === "occupied").length;
  const defaultDestination =
    selectedLocation?.state === "free" ? selectedLocation.code : freeLocations[0]?.code ?? "";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Warehouse map</h1>
          <p className="text-xs text-slate-500">
            Auto-refreshes every 3s · last updated {new Date(dataUpdatedAt).toLocaleTimeString()}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="rounded-md bg-red-100 px-3 py-1 text-red-800">
            Occupied: <b data-testid="count-occupied">{occupied}</b>
          </span>
          <span className="rounded-md bg-green-100 px-3 py-1 text-green-800">
            Free: <b data-testid="count-free">{freeLocations.length}</b>
          </span>
          {canOperate && (
            <button
              onClick={() => setLoadOpen(true)}
              disabled={freeLocations.length === 0}
              title={freeLocations.length === 0 ? "Warehouse is full" : undefined}
              className="flex items-center gap-1 rounded-md bg-slate-900 px-3 py-1.5 font-medium text-white hover:bg-slate-700 disabled:opacity-50"
            >
              <PackagePlus className="h-4 w-4" aria-hidden /> Load pallet
            </button>
          )}
        </div>
      </div>

      {isError && (
        <div role="alert" className="flex items-center gap-2 rounded-md bg-amber-50 p-3 text-sm text-amber-800">
          <AlertTriangle className="h-4 w-4" aria-hidden />
          Couldn't refresh ({error?.message}). Showing the last known state.
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="rounded-xl bg-white p-4 shadow-sm" aria-label="Warehouse floor">
          <WarehouseGrid locations={data} selected={selected} onSelect={setSelected} />
          <Legend />
        </section>
        <aside>
          <LocationDetails location={selectedLocation}>
            {canOperate && selectedLocation?.state === "occupied" && (
              <button
                onClick={() => setUnloadTarget(selectedLocation)}
                className="flex w-full items-center justify-center gap-1 rounded-md bg-red-600 py-2 text-sm font-medium text-white hover:bg-red-700"
              >
                <PackageMinus className="h-4 w-4" aria-hidden /> Unload to A1
              </button>
            )}
            {canOperate && selectedLocation?.state === "free" && (
              <button
                onClick={() => setLoadOpen(true)}
                className="flex w-full items-center justify-center gap-1 rounded-md bg-slate-900 py-2 text-sm font-medium text-white hover:bg-slate-700"
              >
                <PackagePlus className="h-4 w-4" aria-hidden /> Load into {selectedLocation.code}
              </button>
            )}
          </LocationDetails>
        </aside>
      </div>

      {loadOpen && (
        <LoadDialog
          freeLocations={freeLocations}
          defaultLocation={defaultDestination}
          onClose={() => setLoadOpen(false)}
          onLoaded={(code) => {
            setLoadOpen(false);
            setSelected(code);
          }}
        />
      )}
      {unloadTarget && <UnloadDialog location={unloadTarget} onClose={() => setUnloadTarget(null)} />}
    </div>
  );
}