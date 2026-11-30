import { useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, ApiError } from "../api";
import { LOCATIONS_KEY } from "../hooks/useLocations";
import type { Location } from "../types";
import { Modal } from "./Modal";

type FieldName = "pallet_number" | "barcode" | "item_name" | "quantity" | "location";
type Fields = Record<FieldName, string>;
type Errors = Partial<Record<FieldName | "form", string>>;

const FIELD_NAMES: FieldName[] = ["pallet_number", "barcode", "item_name", "quantity", "location"];
const PALLET_RE = /^[A-Za-z0-9-]{1,50}$/;
const BARCODE_RE = /^[A-Za-z0-9]{4,64}$/;
const MAX_QTY = 10000;

// Mirrors the backend rules for fast feedback; the backend still re-validates everything
function validate(f: Fields): Errors {
  const e: Errors = {};
  if (!PALLET_RE.test(f.pallet_number.trim())) e.pallet_number = "Use 1-50 letters, digits or hyphens.";
  if (!BARCODE_RE.test(f.barcode.trim())) e.barcode = "Barcode must be 4-64 letters or digits.";
  if (!f.item_name.trim()) e.item_name = "Item name is required.";
  const q = Number(f.quantity);
  if (!Number.isInteger(q) || q < 1 || q > MAX_QTY) e.quantity = `Enter a whole number from 1 to ${MAX_QTY}.`;
  if (!f.location) e.location = "Choose a free destination.";
  return e;
}

interface Props {
  freeLocations: Location[];
  defaultLocation: string;
  onClose: () => void;
  onLoaded: (code: string) => void;
}

export function LoadDialog({ freeLocations, defaultLocation, onClose, onLoaded }: Props) {
  const queryClient = useQueryClient();
  const [fields, setFields] = useState<Fields>({
    pallet_number: "", barcode: "", item_name: "", quantity: "", location: defaultLocation,
  });
  const [errors, setErrors] = useState<Errors>({});

  const mutation = useMutation({
    mutationFn: (body: object) =>
      api<{ detail: string; location: Location }>("/api/pallets/load/", { method: "POST", body }),
    onSuccess: (res) => {
      toast.success(res.detail);
      queryClient.invalidateQueries({ queryKey: LOCATIONS_KEY });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      onLoaded(res.location.code);
    },
    onError: (err) => {
      const next: Errors = {};
      if (err instanceof ApiError && err.data && typeof err.data === "object") {
        const data = err.data as Record<string, unknown>;
        for (const name of FIELD_NAMES) {
          const v = data[name];
          if (Array.isArray(v) && typeof v[0] === "string") next[name] = v[0];
        }
      }
      if (Object.keys(next).length === 0) next.form = err.message;
      setErrors(next);
      // 409 = warehouse changed under us (e.g. someone filled the cell): refresh the map
      if (err instanceof ApiError && err.status === 409) {
        queryClient.invalidateQueries({ queryKey: LOCATIONS_KEY });
      }
    },
  });

  const set = (name: FieldName) => (value: string) => setFields((f) => ({ ...f, [name]: value }));

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const clientErrors = validate(fields);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length) return;
    mutation.mutate({
      pallet_number: fields.pallet_number.trim(),
      barcode: fields.barcode.trim(),
      item_name: fields.item_name.trim(),
      quantity: Number(fields.quantity),
      location: fields.location,
    });
  }

  const close = () => !mutation.isPending && onClose();

  return (
    <Modal title="Load pallet" onClose={close}>
      <form onSubmit={handleSubmit} noValidate className="space-y-3">
        <p className="text-sm text-slate-600">
          The pallet is palletized at A1, then the shuttle moves it to the chosen location.
        </p>

        <Field id="pallet_number" label="Pallet number" error={errors.pallet_number}>
          <input id="pallet_number" autoFocus value={fields.pallet_number}
            onChange={(e) => set("pallet_number")(e.target.value)} className={inputClass(errors.pallet_number)}
            aria-invalid={!!errors.pallet_number} aria-describedby="pallet_number-error" />
        </Field>

        <Field id="barcode" label="Barcode" error={errors.barcode}>
          <input id="barcode" value={fields.barcode} onChange={(e) => set("barcode")(e.target.value)}
            className={inputClass(errors.barcode)} aria-invalid={!!errors.barcode} aria-describedby="barcode-error" />
        </Field>

        <Field id="item_name" label="Item / product name" error={errors.item_name}>
          <input id="item_name" value={fields.item_name} onChange={(e) => set("item_name")(e.target.value)}
            className={inputClass(errors.item_name)} aria-invalid={!!errors.item_name} aria-describedby="item_name-error" />
        </Field>

        <Field id="quantity" label="Quantity" error={errors.quantity}>
          <input id="quantity" type="number" inputMode="numeric" min={1} max={MAX_QTY} value={fields.quantity}
            onChange={(e) => set("quantity")(e.target.value)} className={inputClass(errors.quantity)}
            aria-invalid={!!errors.quantity} aria-describedby="quantity-error" />
        </Field>

        <Field id="location" label="Destination location" error={errors.location}>
          <select id="location" value={fields.location} onChange={(e) => set("location")(e.target.value)}
            className={inputClass(errors.location)} aria-invalid={!!errors.location} aria-describedby="location-error">
            <option value="">Select a free location</option>
            {freeLocations.map((l) => (
              <option key={l.code} value={l.code}>{l.code}</option>
            ))}
          </select>
        </Field>

        {errors.form && (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{errors.form}</p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={close} className="rounded-md px-4 py-2 text-sm text-slate-700 hover:bg-slate-100">
            Cancel
          </button>
          <button type="submit" disabled={mutation.isPending}
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-60">
            {mutation.isPending ? "Loading…" : "Load pallet"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function inputClass(error?: string) {
  return `mt-1 w-full rounded-md border px-3 py-2 text-sm focus:outline-none ${
    error ? "border-red-500 focus:border-red-600" : "border-slate-300 focus:border-slate-900"
  }`;
}

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-slate-700">{label}</label>
      {children}
      {error && <p id={`${id}-error`} className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}