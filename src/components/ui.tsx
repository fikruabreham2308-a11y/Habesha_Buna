"use client";
import {
  useEffect,
  useRef,
  useState,
  ReactNode,
  ComponentType,
} from "react";
import { X, Minus, Plus, Star, Loader2 } from "lucide-react";
import { cx } from "@/lib/format";

export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add("reveal-visible");
          obs.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return (
    <div ref={ref} className={cx("reveal", className)} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

export function SectionHead({
  tag,
  title,
  sub,
  center,
}: {
  tag: string;
  title: string;
  sub?: string;
  center?: boolean;
}) {
  return (
    <div className={cx("mb-10 max-w-2xl", center && "mx-auto text-center")}>
      <span className={cx("tag", center && "justify-center")}>{tag}</span>
      <h2 className="font-display mt-3 text-3xl font-bold leading-tight md:text-4xl">{title}</h2>
      {sub && <p className="mt-3 text-[15px] leading-relaxed text-[var(--muted)]">{sub}</p>}
    </div>
  );
}

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          style={{ width: size, height: size }}
          className={
            i <= Math.round(value)
              ? "fill-[var(--gold)] text-[var(--gold)]"
              : "text-[var(--line)]"
          }
        />
      ))}
    </span>
  );
}

export function QtyStepper({
  value,
  onChange,
  max = 99,
  small,
}: {
  value: number;
  onChange: (n: number) => void;
  max?: number;
  small?: boolean;
}) {
  const cls = small ? "h-7 w-7" : "h-9 w-9";
  return (
    <div className="inline-flex items-center rounded-full border border-[var(--line)] bg-[var(--card)]">
      <button
        type="button"
        aria-label="Decrease quantity"
        onClick={() => onChange(Math.max(1, value - 1))}
        className={cx(cls, "grid place-items-center rounded-full text-[var(--muted)] hover:text-[var(--ink)]")}
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span className={cx("text-center text-sm font-bold", small ? "w-7" : "w-9")}>{value}</span>
      <button
        type="button"
        aria-label="Increase quantity"
        onClick={() => onChange(Math.min(max, value + 1))}
        className={cx(cls, "grid place-items-center rounded-full text-[var(--muted)] hover:text-[var(--ink)]")}
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-black/55 backdrop-blur-sm" onClick={onClose} />
      <div
        className={cx(
          "relative m-0 max-h-[92vh] w-full overflow-y-auto rounded-t-2xl border border-[var(--line)] bg-[var(--card)] p-6 shadow-2xl sm:m-4 sm:rounded-2xl",
          wide ? "sm:max-w-3xl" : "sm:max-w-lg",
        )}
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          <h3 className="font-display text-xl font-bold">{title}</h3>
          <button
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-full border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function StatusBadge({
  status,
  map,
}: {
  status: string;
  map: Record<string, { label: string; cls: string }>;
}) {
  const s = map[status] ?? { label: status, cls: "bg-gray-100 text-gray-700" };
  return (
    <span className={cx("inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold", s.cls)}>
      {s.label}
    </span>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  sub,
  action,
}: {
  icon: ComponentType<{ className?: string }>;
  title: string;
  sub?: string;
  action?: ReactNode;
}) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-full bg-[var(--bg2)] text-[var(--coffee)]">
        <Icon className="h-6 w-6" />
      </div>
      <p className="font-display text-lg font-bold">{title}</p>
      {sub && <p className="max-w-sm text-sm text-[var(--muted)]">{sub}</p>}
      {action}
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <div className={cx("flex items-center justify-center py-16", className)}>
      <Loader2 className="h-7 w-7 animate-spin text-[var(--gold)]" />
    </div>
  );
}

export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <div>
      <span className="label">{label}</span>
      {children}
      {hint && <p className="mt-1 text-xs text-[var(--muted)]">{hint}</p>}
    </div>
  );
}

export function Img({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [err, setErr] = useState(false);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={err || !src ? "/images/beans.jpg" : src}
      alt={alt}
      loading="lazy"
      onError={() => setErr(true)}
      className={className}
    />
  );
}

export function PatternDivider() {
  return <div className="pattern-strip w-full" aria-hidden />;
}

export function JebenaIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M9.6 1.5h4.8l-.5 1.6h-1.1l-.6 3.6c2.1.6 3.9 2 4.8 4l3.6-2.1-2.5 3.9c.2.7.3 1.4.3 2.1 0 4.4-3.3 7.9-7.4 7.9s-7.4-3.5-7.4-7.9c0-3.6 2.4-6.7 5.6-7.7l-.7-3.8H9.9l-.3-1.6z" />
    </svg>
  );
}
