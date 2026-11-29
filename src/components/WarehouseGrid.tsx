import { Fragment } from "react";
import { ArrowLeftRight, CheckCircle2, Package } from "lucide-react";
import type { Location } from "../types";

const COLUMNS = ["A", "B", "C", "D", "E"];
const ROWS = [1, 2, 3, 4, 5];

const STYLE: Record<Location["state"], string> = {
  free: "bg-green-600 hover:bg-green-700 text-white",
  occupied: "bg-red-600 hover:bg-red-700 text-white",
  transfer: "bg-sky-800 hover:bg-sky-900 text-white",
};
const LABEL: Record<Location["state"], string> = {
  free: "Free",
  occupied: "Occupied",
  transfer: "Transfer",
};
const ICON = { free: CheckCircle2, occupied: Package, transfer: ArrowLeftRight };

interface Props {
  locations: Location[];
  selected: string | null;
  onSelect: (code: string) => void;
}

export function WarehouseGrid({ locations, selected, onSelect }: Props) {
  const byCode = new Map(locations.map((l) => [l.code, l]));

  return (
    <div className="mx-auto w-full max-w-xl">
      <div className="grid grid-cols-[auto_repeat(5,minmax(0,1fr))] gap-1.5 sm:gap-2">
        <div />
        {COLUMNS.map((c) => (
          <div key={c} className="text-center text-xs font-semibold text-slate-500">{c}</div>
        ))}

        {ROWS.map((r) => (
          <Fragment key={r}>
            <div className="flex items-center pr-1 text-xs font-semibold text-slate-500">{r}</div>
            {COLUMNS.map((c) => {
              const code = `${c}${r}`;
              const loc = byCode.get(code);
              if (!loc) return <div key={code} />;
              const Icon = ICON[loc.state];
              const isSelected = selected === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => onSelect(code)}
                  data-testid={`cell-${code}`}
                  data-state={loc.state}
                  aria-pressed={isSelected}
                  aria-label={`${code}: ${LABEL[loc.state]}${loc.pallet ? `, pallet ${loc.pallet.pallet_number}` : ""}`}
                  className={`flex aspect-square flex-col items-center justify-center gap-0.5 rounded-lg p-1 transition ${
                    STYLE[loc.state]
                  } ${isSelected ? "ring-4 ring-amber-400 ring-offset-2" : ""}`}
                >
                  <span className="text-sm font-bold sm:text-base">{code}</span>
                  <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden />
                  <span className="text-[10px] font-medium uppercase leading-none sm:text-xs">{LABEL[loc.state]}</span>
                  {loc.pallet && (
                    <span className="hidden max-w-full truncate text-[10px] opacity-90 sm:block">
                      {loc.pallet.pallet_number}
                    </span>
                  )}
                </button>
              );
            })}
          </Fragment>
        ))}
      </div>
    </div>
  );
}

export function Legend() {
  const items: Location["state"][] = ["free", "occupied", "transfer"];
  const text = {
    free: "Free storage location",
    occupied: "Occupied (1 pallet)",
    transfer: "A1 transfer point (pallets enter/leave)",
  };
  return (
    <ul className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-2 text-sm text-slate-700" aria-label="Legend">
      {items.map((s) => {
        const Icon = ICON[s];
        return (
          <li key={s} className="flex items-center gap-1.5">
            <span className={`grid h-5 w-5 place-items-center rounded ${STYLE[s]}`}>
              <Icon className="h-3 w-3" aria-hidden />
            </span>
            {text[s]}
          </li>
        );
      })}
    </ul>
  );
}