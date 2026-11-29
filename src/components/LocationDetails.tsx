import type { ReactNode } from "react";
import type { Location } from "../types";

const formatDate = (s: string | null) => (s ? new Date(s).toLocaleString() : "—");

export function LocationDetails({ location, children }: { location: Location | null; children?: ReactNode }) {
  if (!location) {
    return (
      <div className="rounded-xl bg-white p-4 text-sm text-slate-500 shadow-sm">
        Select a location on the map to see its details.
      </div>
    );
  }

  const { pallet } = location;

  return (
    <div className="space-y-3 rounded-xl bg-white p-4 shadow-sm" data-testid="location-details">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900">Location {location.code}</h2>
        <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium uppercase text-slate-700">
          {location.state}
        </span>
      </div>

      {location.is_transfer_point && (
        <p className="text-sm text-slate-600">
          Transfer point. Pallets are palletized here before loading and return here when unloaded. Nothing is stored at A1.
        </p>
      )}

      {location.state === "free" && <p className="text-sm text-slate-600">Free storage location.</p>}

      {pallet && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
          <dt className="text-slate-500">Pallet no.</dt>
          <dd className="font-medium" data-testid="detail-pallet-number">{pallet.pallet_number}</dd>
          <dt className="text-slate-500">Barcode</dt>
          <dd className="font-mono">{pallet.barcode}</dd>
          <dt className="text-slate-500">Item</dt>
          <dd>{pallet.item_name}</dd>
          <dt className="text-slate-500">Quantity</dt>
          <dd>{pallet.quantity}</dd>
          <dt className="text-slate-500">Loaded</dt>
          <dd>{formatDate(pallet.loaded_at)}</dd>
          <dt className="text-slate-500">Loaded by</dt>
          <dd>{pallet.loaded_by ?? "—"}</dd>
        </dl>
      )}

      {children}
    </div>
  );
}