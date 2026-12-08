"use client";
import { etb } from "@/lib/format";

export function BarChart({
  data,
  height = 180,
  money = true,
}: {
  data: { label: string; value: number }[];
  height?: number;
  money?: boolean;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div>
      <div className="flex items-end gap-1.5" style={{ height }}>
        {data.map((d, i) => (
          <div key={`${d.label}-${i}`} className="group relative flex h-full flex-1 flex-col justify-end">
            <div className="pointer-events-none absolute -top-1 left-1/2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-[var(--espresso)] px-2 py-1 text-[10px] font-bold text-[var(--bg)] opacity-0 shadow-lg transition-opacity group-hover:opacity-100 dark:bg-[var(--gold)] dark:text-[#241a0e]">
              {money ? etb(d.value) : d.value}
            </div>
            <div
              className="w-full rounded-t-md bg-gradient-to-t from-[var(--coffee)] to-[var(--gold)] transition-all group-hover:opacity-80"
              style={{ height: `${Math.max(d.value > 0 ? 4 : 1, (d.value / max) * 100)}%` }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-1.5">
        {data.map((d, i) => (
          <p key={`${d.label}-l-${i}`} className="flex-1 truncate text-center text-[9.5px] font-semibold text-[var(--muted)]">
            {d.label}
          </p>
        ))}
      </div>
    </div>
  );
}

export function ProgressRow({
  label,
  value,
  max,
  suffix,
}: {
  label: string;
  value: number;
  max: number;
  suffix: string;
}) {
  return (
    <div>
      <div className="flex items-center justify-between gap-3 text-[13px]">
        <p className="truncate font-semibold">{label}</p>
        <p className="shrink-0 font-bold text-[var(--gold)]">{suffix}</p>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[var(--bg2)]">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[var(--coffee)] to-[var(--gold)]"
          style={{ width: `${Math.max(3, (value / Math.max(1, max)) * 100)}%` }}
        />
      </div>
    </div>
  );
}