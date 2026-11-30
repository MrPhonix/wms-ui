import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "../api";
import { LOCATIONS_KEY } from "../hooks/useLocations";
import type { Location } from "../types";
import { Modal } from "./Modal";

export function UnloadDialog({ location, onClose }: { location: Location; onClose: () => void }) {
  const queryClient = useQueryClient();
  const pallet = location.pallet;

  const mutation = useMutation({
    mutationFn: () => api<{ detail: string }>(`/api/locations/${location.code}/unload/`, { method: "POST" }),
    onSuccess: (res) => toast.success(res.detail),
    onError: (err) => toast.error(err.message),
    onSettled: () => {
      // Success or failure (e.g. someone already unloaded it), refresh and close
      queryClient.invalidateQueries({ queryKey: LOCATIONS_KEY });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      onClose();
    },
  });

  const close = () => !mutation.isPending && onClose();

  return (
    <Modal title={`Unload ${location.code}?`} onClose={close}>
      <p className="text-sm text-slate-700">
        Pallet <b>{pallet?.pallet_number}</b> ({pallet?.item_name}, qty {pallet?.quantity}) will be returned to A1
        and removed from warehouse stock.
      </p>
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" onClick={close} className="rounded-md px-4 py-2 text-sm text-slate-700 hover:bg-slate-100">
          Cancel
        </button>
        <button type="button" onClick={() => mutation.mutate()} disabled={mutation.isPending}
          className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60">
          {mutation.isPending ? "Unloading…" : "Confirm unload"}
        </button>
      </div>
    </Modal>
  );
}