// Shared building blocks for the teacher and admin dashboards.
// Colours come from the CSS tokens in index.css, so every dashboard (and dark
// mode) stays consistent. Data never lives here: components only render what
// the pages pass in from the API.
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, CheckCircle2, Info, Loader2, LogOut, Menu, Search, X, Inbox, KeyRound, Moon, Sun } from "lucide-react";

export const cx = (...a) => a.filter(Boolean).join(" ");

/* ------------------------------- formatters ------------------------------- */
export const fmt = {
  date: (d) => (d ? new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "–"),
  dateTime: (d) =>
    d ? new Date(d).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "–",
  number: (n) => Number(n || 0).toLocaleString(),
  money: (n, currency = import.meta.env.VITE_CURRENCY || "₦") =>
    `${currency}${Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`,
  initials: (name = "") =>
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join("") || "?",
  ago: (d) => {
    if (!d) return "–";
    const s = Math.round((Date.now() - new Date(d).getTime()) / 1000);
    if (s < 60) return "just now";
    if (s < 3600) return `${Math.floor(s / 60)} min ago`;
    if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
    if (s < 86400 * 7) return `${Math.floor(s / 86400)} d ago`;
    return fmt.date(d);
  },
};

/* --------------------------------- toasts --------------------------------- */
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((message, tone = "success") => {
    const id = Math.random().toString(36).slice(2);
    setItems((l) => [...l.slice(-3), { id, message, tone }]);
    setTimeout(() => setItems((l) => l.filter((x) => x.id !== id)), tone === "error" ? 6000 : 3500);
  }, []);
  const Icon = { success: CheckCircle2, error: AlertCircle, info: Info };
  return (
    <ToastCtx.Provider value={push}>
      {children}
      {createPortal(
        <div className="portal fixed bottom-4 right-4 z-[100] flex w-[min(92vw,380px)] flex-col gap-2" aria-live="polite">
          {items.map((t) => {
            const I = Icon[t.tone] || Info;
            return (
              <div
                key={t.id}
                role="status"
                className={cx(
                  "ui-pop flex items-start gap-3 rounded-lg border bg-surface p-3 text-sm text-ink shadow-pop",
                  t.tone === "error" ? "border-bad/40" : t.tone === "success" ? "border-ok/40" : "border-line",
                )}
              >
                <I size={18} className={cx("mt-0.5 shrink-0", t.tone === "error" ? "text-bad" : t.tone === "success" ? "text-ok" : "text-info")} />
                <span className="flex-1">{t.message}</span>
                <button onClick={() => setItems((l) => l.filter((x) => x.id !== t.id))} className="text-muted hover:text-ink" aria-label="Dismiss">
                  <X size={16} />
                </button>
              </div>
            );
          })}
        </div>,
        document.body,
      )}
    </ToastCtx.Provider>
  );
}

/* --------------------------------- buttons -------------------------------- */
const BTN = {
  primary: "bg-brand text-white hover:bg-brand-strong border-transparent",
  secondary: "bg-surface text-ink border-line hover:bg-sunken",
  danger: "bg-bad text-white hover:opacity-90 border-transparent",
  ghost: "bg-transparent text-muted hover:bg-sunken hover:text-ink border-transparent",
  success: "bg-ok text-white hover:opacity-90 border-transparent",
};
export function Button({ variant = "secondary", size = "md", loading, icon: Icon, children, className, disabled, ...rest }) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-lg border font-medium transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-canvas",
        "disabled:cursor-not-allowed disabled:opacity-50",
        size === "sm" ? "h-8 px-3 text-xs" : "h-10 px-4 text-sm",
        BTN[variant],
        className,
      )}
    >
      {loading ? <Loader2 size={16} className="animate-spin" /> : Icon ? <Icon size={16} /> : null}
      {children}
    </button>
  );
}

/* ---------------------------------- chips --------------------------------- */
const TONES = {
  neutral: "bg-sunken text-muted",
  info: "bg-info-soft text-info",
  success: "bg-ok-soft text-ok",
  warning: "bg-warn-soft text-warn",
  danger: "bg-bad-soft text-bad",
  brand: "bg-brand-soft text-brand-strong",
};
export const Chip = ({ tone = "neutral", children, className }) => (
  <span className={cx("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium", TONES[tone], className)}>
    {children}
  </span>
);

// Maps the status words used across the API to a tone
const STATUS_TONE = {
  pending: "warning", "under review": "info", accepted: "success", rejected: "danger",
  approved: "success", enrolled: "success", dropped: "neutral",
  active: "success", inactive: "neutral", "on-leave": "info", probation: "warning", terminated: "danger",
  high: "danger", medium: "warning", low: "neutral",
};
export const StatusChip = ({ status, label }) => (
  <Chip tone={STATUS_TONE[String(status || "").toLowerCase()] || "neutral"}>
    {label || String(status || "–").replace(/^./, (c) => c.toUpperCase())}
  </Chip>
);

/* ---------------------------------- forms --------------------------------- */
const control =
  "w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink placeholder:text-muted/70 " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-60";
export const Input = ({ className, ...p }) => <input {...p} className={cx(control, "h-10", className)} />;
export const Select = ({ className, children, ...p }) => (
  <select {...p} className={cx(control, "h-10", className)}>{children}</select>
);
export const Textarea = ({ className, ...p }) => <textarea {...p} className={cx(control, "min-h-[96px] py-2", className)} />;

export function Field({ label, hint, error, required, children, className }) {
  const id = useId();
  return (
    <div className={cx("space-y-1.5", className)}>
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-ink">
          {label} {required && <span className="text-bad">*</span>}
        </label>
      )}
      {typeof children === "function" ? children(id) : children}
      {error ? <p className="text-xs text-bad">{error}</p> : hint ? <p className="text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder = "Search", className }) {
  return (
    <div className={cx("relative", className)}>
      <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
      <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="pl-9" aria-label={placeholder} />
    </div>
  );
}

/* --------------------------------- surfaces -------------------------------- */
export function Card({ title, description, action, children, className, flush }) {
  return (
    <section className={cx("rounded-xl border border-line bg-surface", className)}>
      {(title || action) && (
        <header className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            {title && <h2 className="text-base font-semibold text-ink">{title}</h2>}
            {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={flush ? "" : "p-5"}>{children}</div>
    </section>
  );
}

// One ruled band of figures instead of a grid of identical coloured cards.
export function StatStrip({ items, loading }) {
  return (
    <dl className="grid grid-cols-2 divide-line overflow-hidden rounded-xl border border-line bg-surface md:grid-cols-4 md:divide-x [&>div]:border-line max-md:[&>div:nth-child(n+3)]:border-t max-md:[&>div:nth-child(even)]:border-l">
      {items.map((s) => (
        <div key={s.label} className="px-5 py-4">
          <dt className="text-sm text-muted">{s.label}</dt>
          <dd className="mt-1 flex items-baseline gap-2">
            {loading ? (
              <span className="ui-skeleton inline-block h-8 w-16 rounded" />
            ) : (
              <span className={cx("text-3xl font-semibold tracking-tight", s.tone === "warn" && s.value > 0 ? "text-warn" : "text-ink")}>
                {s.value ?? "–"}
              </span>
            )}
          </dd>
          {s.hint && !loading && <p className="mt-0.5 text-xs text-muted">{s.hint}</p>}
        </div>
      ))}
    </dl>
  );
}

export const Skeleton = ({ className }) => <div className={cx("ui-skeleton rounded", className)} />;

export function EmptyState({ title, body, action, icon: Icon = Inbox }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <div className="mb-3 rounded-full bg-sunken p-3 text-muted"><Icon size={22} /></div>
      <p className="font-medium text-ink">{title}</p>
      {body && <p className="mt-1 max-w-sm text-sm text-muted">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div role="alert" className="flex flex-col items-center px-6 py-10 text-center">
      <div className="mb-3 rounded-full bg-bad-soft p-3 text-bad"><AlertCircle size={22} /></div>
      <p className="font-medium text-ink">Could not load this</p>
      <p className="mt-1 max-w-sm text-sm text-muted">{message}</p>
      {onRetry && <Button className="mt-4" onClick={onRetry}>Try again</Button>}
    </div>
  );
}

// Renders loading / error / empty states around a useResource() result
export function Async({ res, empty, isEmpty, children, skeletonRows = 4 }) {
  if (res.loading && res.data === null)
    return <div className="space-y-3 p-5">{Array.from({ length: skeletonRows }, (_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>;
  if (res.error && res.data === null) return <ErrorState message={res.error} onRetry={res.reload} />;
  if (isEmpty && isEmpty(res.data)) return empty;
  return typeof children === "function" ? children(res.data) : children;
}

/* ---------------------------------- table ---------------------------------- */
export function DataTable({ columns, rows, rowKey = "_id", onRowClick, empty, loading, className }) {
  if (loading) return <div className="space-y-2 p-5">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-10 w-full" />)}</div>;
  if (!rows.length) return empty || <EmptyState title="Nothing here yet" />;
  return (
    <div className={cx("overflow-x-auto", className)}>
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-line text-xs font-medium text-muted">
            {columns.map((c) => (
              <th key={c.key} scope="col" className={cx("px-5 py-3 font-medium", c.align === "right" && "text-right")} style={{ width: c.width }}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((r, i) => (
            <tr
              key={r[rowKey] ?? i}
              onClick={onRowClick ? () => onRowClick(r) : undefined}
              onKeyDown={onRowClick ? (e) => (e.key === "Enter" ? onRowClick(r) : null) : undefined}
              tabIndex={onRowClick ? 0 : undefined}
              className={cx(onRowClick && "cursor-pointer hover:bg-sunken/60 focus-visible:bg-sunken/60 focus-visible:outline-none")}
            >
              {columns.map((c) => (
                <td key={c.key} className={cx("px-5 py-3 align-middle text-ink", c.align === "right" && "text-right")}>
                  {c.render ? c.render(r) : r[c.key] ?? "–"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Avatar({ name, size = 36, className }) {
  return (
    <span
      className={cx("inline-flex shrink-0 items-center justify-center rounded-full bg-brand-soft font-semibold text-brand-strong", className)}
      style={{ width: size, height: size, fontSize: size * 0.38 }}
      aria-hidden="true"
    >
      {fmt.initials(name)}
    </span>
  );
}

export function Tabs({ tabs, value, onChange, className }) {
  return (
    <div role="tablist" className={cx("flex gap-1 overflow-x-auto border-b border-line", className)}>
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={cx(
            "-mb-px flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
            value === t.id ? "border-brand text-brand-strong" : "border-transparent text-muted hover:text-ink",
          )}
        >
          {t.label}
          {t.count !== undefined && t.count !== null && (
            <span className={cx("rounded-full px-2 py-0.5 text-xs", value === t.id ? "bg-brand-soft text-brand-strong" : "bg-sunken text-muted")}>{t.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}

/* ----------------------------- modal and drawer ----------------------------- */
function useOverlay(open, onClose) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.activeElement;
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      prev && prev.focus && prev.focus();
    };
  }, [open, onClose]);
  return ref;
}

export function Modal({ open, onClose, title, description, children, footer, size = "md", dark }) {
  const ref = useOverlay(open, onClose);
  if (!open) return null;
  const width = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl" }[size];
  return createPortal(
    <div className="portal fixed inset-0 z-[90] flex items-end justify-center sm:items-center sm:p-4" data-theme={dark ? "dark" : undefined}>
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cx("ui-pop relative flex max-h-[92vh] w-full flex-col rounded-t-2xl bg-surface text-ink shadow-pop sm:rounded-2xl", width)}
      >
        <header className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
          </div>
          <button onClick={onClose} className="rounded-md p-1 text-muted hover:bg-sunken hover:text-ink" aria-label="Close"><X size={18} /></button>
        </header>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
        {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-line px-6 py-4">{footer}</footer>}
      </div>
    </div>,
    document.body,
  );
}

export function Drawer({ open, onClose, title, description, children, width = "max-w-xl", dark }) {
  const ref = useOverlay(open, onClose);
  if (!open) return null;
  return createPortal(
    <div className="portal fixed inset-0 z-[90]" data-theme={dark ? "dark" : undefined}>
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <aside
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cx("ui-slide absolute inset-y-0 right-0 flex w-full flex-col bg-surface text-ink shadow-pop", width)}
      >
        <header className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
          </div>
          <button onClick={onClose} className="rounded-md p-1 text-muted hover:bg-sunken hover:text-ink" aria-label="Close"><X size={18} /></button>
        </header>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </aside>
    </div>,
    document.body,
  );
}

// Asks before a destructive or irreversible action. `onConfirm` may be async.
export function ConfirmDialog({ open, title, body, confirmLabel = "Confirm", tone = "danger", onConfirm, onClose, children }) {
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      open={open}
      onClose={busy ? () => {} : onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button onClick={onClose} disabled={busy}>Cancel</Button>
          <Button variant={tone} onClick={run} loading={busy}>{confirmLabel}</Button>
        </>
      }
    >
      {body && <p className="text-sm text-muted">{body}</p>}
      {children}
    </Modal>
  );
}

/* ------------------------------- app shell -------------------------------- */
// Left rail + top bar used by every dashboard.
export function AppShell({ brand, nav, active, onNav, user, onLogout, onChangePassword, title, subtitle, actions, children, dark, onToggleTheme }) {
  const [open, setOpen] = useState(false);
  const go = (id) => {
    setOpen(false);
    onNav && onNav(id);
  };
  const rail = (
    <nav aria-label="Sections" className="flex h-full flex-col">
      <div className="px-5 pb-4 pt-5">
        <p className="text-sm font-semibold leading-tight text-ink">{brand.name}</p>
        <p className="mt-0.5 text-xs text-muted">{brand.sub}</p>
      </div>
      <ul className="flex-1 space-y-0.5 overflow-y-auto px-3">
        {nav.map((n) => {
          const on = active === n.id;
          return (
            <li key={n.id}>
              <button
                onClick={() => go(n.id)}
                aria-current={on ? "page" : undefined}
                className={cx(
                  "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
                  on ? "bg-brand-soft text-brand-strong" : "text-muted hover:bg-sunken hover:text-ink",
                )}
              >
                {n.icon && <n.icon size={18} className="shrink-0" />}
                <span className="flex-1">{n.label}</span>
                {n.badge ? (
                  <span className="rounded-full bg-warn-soft px-2 py-0.5 text-xs font-semibold text-warn">{n.badge}</span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="space-y-1 border-t border-line p-3">
        {onToggleTheme && (
          <button onClick={onToggleTheme} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted hover:bg-sunken hover:text-ink">
            {dark ? <Sun size={16} /> : <Moon size={16} />} {dark ? "Light theme" : "Dark theme"}
          </button>
        )}
        {onChangePassword && (
          <button onClick={onChangePassword} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted hover:bg-sunken hover:text-ink">
            <KeyRound size={16} /> Change password
          </button>
        )}
        <button onClick={onLogout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted hover:bg-bad-soft hover:text-bad">
          <LogOut size={16} /> Sign out
        </button>
        {user && (
          <div className="flex items-center gap-3 px-3 pt-2">
            <Avatar name={user.name} size={32} />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink">{user.name || "Signed in"}</p>
              {user.sub && <p className="truncate text-xs text-muted">{user.sub}</p>}
            </div>
          </div>
        )}
      </div>
    </nav>
  );

  return (
    <div className="portal min-h-screen bg-canvas text-ink" data-theme={dark ? "dark" : undefined}>
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-line bg-surface lg:block">{rail}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="ui-slide absolute inset-y-0 left-0 w-72 bg-surface shadow-pop">{rail}</aside>
        </div>
      )}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-canvas/90 px-4 py-3 backdrop-blur sm:px-8">
          <button onClick={() => setOpen(true)} className="rounded-lg p-2 text-muted hover:bg-sunken lg:hidden" aria-label="Open menu"><Menu size={20} /></button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-xl font-semibold tracking-tight">{title}</h1>
            {subtitle && <p className="truncate text-sm text-muted">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-2">{actions}</div>
        </header>
        <main className="mx-auto max-w-[1400px] space-y-6 px-4 py-6 sm:px-8">{children}</main>
      </div>
    </div>
  );
}

/* --------------------------------- helpers --------------------------------- */
// Debounces a value (used by search boxes)
export function useDebounced(value, ms = 250) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}
