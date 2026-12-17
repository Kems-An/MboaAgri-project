import React, { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, Loader2, X, XCircle } from "lucide-react";
import { useI18n } from "../../i18n";
import { ApiError } from "../../api";

/* ------------------------------------------------------------------ Button */
type Variant = "primary" | "secondary" | "danger" | "ghost" | "outline";
const VARIANTS: Record<Variant, string> = {
  primary: "bg-brand-600 text-white hover:bg-brand-700 border-brand-700 shadow-sm",
  secondary: "bg-brand-50 text-brand-700 hover:bg-brand-100 border-brand-200",
  outline: "bg-white text-ink-950 hover:bg-surface-100 border-surface-200",
  danger: "bg-red-600 text-white hover:bg-red-700 border-red-700",
  ghost: "bg-transparent text-ink-700 hover:bg-surface-100 border-transparent",
};

export const Button: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "md" | "lg"; loading?: boolean }> = ({
  variant = "primary", size = "md", loading, disabled, className = "", children, type = "button", ...rest
}) => {
  const sizes = { sm: "px-3 py-1.5 text-xs", md: "px-4 py-2.5 text-sm", lg: "px-6 py-3.5 text-base" };
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-xl border font-semibold transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${VARIANTS[variant]} ${sizes[size]} ${className}`}
      {...rest}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
};

/* -------------------------------------------------------------------- Card */
export const Card: React.FC<{ children: React.ReactNode; className?: string; padded?: boolean }> = ({ children, className = "", padded = true }) => (
  <div className={`bg-white rounded-2xl border border-surface-200 shadow-xs ${padded ? "p-5" : ""} ${className}`}>{children}</div>
);

/* ------------------------------------------------------------------- Badge */
const TONES: Record<string, string> = {
  green: "bg-brand-100 text-brand-700 border-brand-200",
  amber: "bg-amber-50 text-amber-800 border-amber-200",
  red: "bg-red-50 text-red-700 border-red-200",
  blue: "bg-sky-50 text-sky-700 border-sky-200",
  gray: "bg-surface-100 text-ink-700 border-surface-200",
};
export const Badge: React.FC<{ tone?: keyof typeof TONES; children: React.ReactNode }> = ({ tone = "gray", children }) => (
  <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${TONES[tone]}`}>{children}</span>
);

export const statusTone = (s: string): keyof typeof TONES =>
  ({ ACTIVE: "green", GROWING: "green", DONE: "green", RESPONDED: "green", SAVED: "green", HARVESTED: "blue", PLANNED: "amber", NEW: "amber", DRAFT: "gray", CLOSED: "gray", SUSPENDED: "red" } as Record<string, keyof typeof TONES>)[s] || "gray";

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const { label } = useI18n();
  return <Badge tone={statusTone(status)}>{label("status", status)}</Badge>;
};

/* ------------------------------------------------------------------ Alerts */
export const Alert: React.FC<{ tone?: "info" | "success" | "warning" | "error"; children: React.ReactNode; className?: string }> = ({ tone = "info", children, className = "" }) => {
  const map = {
    info: ["bg-sky-50 border-sky-200 text-sky-900", Info],
    success: ["bg-brand-50 border-brand-200 text-brand-700", CheckCircle2],
    warning: ["bg-amber-50 border-amber-200 text-amber-900", AlertTriangle],
    error: ["bg-red-50 border-red-200 text-red-800", XCircle],
  } as const;
  const [cls, Icon] = map[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`flex gap-2.5 rounded-xl border px-4 py-3 text-sm ${cls} ${className}`}>
      <Icon className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
      <div className="min-w-0">{children}</div>
    </div>
  );
};

/* ---------------------------------------------------------- Form controls */
const controlCls = "w-full rounded-xl border border-surface-200 bg-white px-3.5 py-2.5 text-sm text-ink-950 placeholder:text-ink-500/70 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 disabled:bg-surface-100";

export const Field: React.FC<{ label: string; error?: string; hint?: string; required?: boolean; children: (id: string) => React.ReactNode; className?: string }> = ({
  label, error, hint, required, children, className = "",
}) => {
  const id = useId();
  return (
    <div className={`space-y-1.5 ${className}`}>
      <label htmlFor={id} className="block text-xs font-bold text-ink-950 uppercase tracking-wide">
        {label}{required && <span className="text-red-600" aria-hidden="true"> *</span>}
      </label>
      {children(id)}
      {hint && !error && <p className="text-xs text-ink-500">{hint}</p>}
      {error && <p className="text-xs text-red-600 font-medium" role="alert">{error}</p>}
    </div>
  );
};

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(({ className = "", ...p }, ref) => (
  <input ref={ref} className={`${controlCls} ${className}`} {...p} />
));
Input.displayName = "Input";
export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(({ className = "", children, ...p }, ref) => (
  <select ref={ref} className={`${controlCls} ${className}`} {...p}>{children}</select>
));
Select.displayName = "Select";
export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className = "", ...p }, ref) => (
  <textarea ref={ref} rows={3} className={`${controlCls} ${className}`} {...p} />
));
Textarea.displayName = "Textarea";

/* ------------------------------------------------------------------- Modal */
export const Modal: React.FC<{ open: boolean; title: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode; wide?: boolean }> = ({
  open, title, onClose, children, footer, wide,
}) => {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    ref.current?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-ink-950/50" onClick={onClose} aria-hidden="true" />
      <div ref={ref} tabIndex={-1} className={`relative w-full ${wide ? "sm:max-w-3xl" : "sm:max-w-xl"} max-h-[92vh] flex flex-col bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-surface-200 outline-none`}>
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-surface-200">
          <h2 className="font-display text-lg font-bold text-ink-950">{title}</h2>
          <button type="button" onClick={onClose} aria-label={t("common.close")} className="p-1.5 rounded-lg hover:bg-surface-100 text-ink-700 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="px-5 py-4 overflow-y-auto">{children}</div>
        {footer && <div className="px-5 py-4 border-t border-surface-200 flex flex-wrap justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
};

export const ConfirmDialog: React.FC<{ open: boolean; title: string; message: string; onConfirm: () => void; onCancel: () => void; loading?: boolean }> = ({
  open, title, message, onConfirm, onCancel, loading,
}) => {
  const { t } = useI18n();
  return (
    <Modal open={open} title={title} onClose={onCancel}
      footer={<>
        <Button variant="outline" onClick={onCancel}>{t("common.cancel")}</Button>
        <Button variant="danger" onClick={onConfirm} loading={loading}>{t("common.confirm")}</Button>
      </>}>
      <p className="text-sm text-ink-700">{message}</p>
    </Modal>
  );
};

/* ------------------------------------------------------------ small pieces */
export const Spinner: React.FC<{ label?: string }> = ({ label }) => (
  <div className="flex items-center justify-center gap-2 py-12 text-ink-500 text-sm" role="status">
    <Loader2 className="w-5 h-5 animate-spin text-brand-600" aria-hidden="true" />
    {label && <span>{label}</span>}
  </div>
);

export const EmptyState: React.FC<{ icon?: React.ReactNode; title: string; text?: string; action?: React.ReactNode }> = ({ icon, title, text, action }) => (
  <div className="flex flex-col items-center text-center py-12 px-4">
    {icon && <div className="w-14 h-14 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center mb-3">{icon}</div>}
    <p className="font-bold text-ink-950">{title}</p>
    {text && <p className="text-sm text-ink-500 mt-1 max-w-sm">{text}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const PageHeader: React.FC<{ title: string; subtitle?: string; actions?: React.ReactNode }> = ({ title, subtitle, actions }) => (
  <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
    <div className="min-w-0">
      <h1 className="font-display text-2xl font-extrabold text-ink-950">{title}</h1>
      {subtitle && <p className="text-sm text-ink-500 mt-1 max-w-2xl">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </div>
);

export const StatCard: React.FC<{ icon: React.ReactNode; label: string; value: React.ReactNode; tone?: "green" | "amber" | "blue" | "red"; onClick?: () => void }> = ({ icon, label, value, tone = "green", onClick }) => {
  const toneCls = { green: "bg-brand-50 text-brand-600", amber: "bg-amber-50 text-amber-700", blue: "bg-sky-50 text-sky-700", red: "bg-red-50 text-red-700" }[tone];
  const Comp: any = onClick ? "button" : "div";
  return (
    <Comp onClick={onClick} className={`text-left bg-white rounded-2xl border border-surface-200 shadow-xs p-4 flex items-center gap-3 ${onClick ? "hover:border-brand-500 cursor-pointer transition-colors" : ""}`}>
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${toneCls}`}>{icon}</div>
      <div className="min-w-0">
        <div className="text-2xl font-extrabold text-ink-950 leading-tight">{value}</div>
        <div className="text-xs font-semibold text-ink-500 uppercase tracking-wide">{label}</div>
      </div>
    </Comp>
  );
};

/** Responsive table: real table on >= md, stacked cards on mobile. */
export interface Column<T> { header: string; cell: (row: T) => React.ReactNode; className?: string; mobileHidden?: boolean }
export function DataTable<T>({ rows, columns, rowKey, actions }: { rows: T[]; columns: Column<T>[]; rowKey: (r: T) => string | number; actions?: (r: T) => React.ReactNode }) {
  const { t } = useI18n();
  return (
    <>
      <div className="hidden md:block overflow-x-auto rounded-2xl border border-surface-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-surface-50 text-xs uppercase tracking-wide text-ink-500">
            <tr>
              {columns.map((c, i) => <th key={i} scope="col" className={`text-left font-bold px-4 py-3 ${c.className || ""}`}>{c.header}</th>)}
              {actions && <th scope="col" className="px-4 py-3 text-right"><span className="sr-only">{t("common.actions")}</span></th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-200">
            {rows.map((r) => (
              <tr key={rowKey(r)} className="hover:bg-surface-50/70">
                {columns.map((c, i) => <td key={i} className={`px-4 py-3 align-top text-ink-950 ${c.className || ""}`}>{c.cell(r)}</td>)}
                {actions && <td className="px-4 py-3 text-right whitespace-nowrap">{actions(r)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="md:hidden space-y-3">
        {rows.map((r) => (
          <div key={rowKey(r)} className="bg-white rounded-2xl border border-surface-200 p-4 space-y-2">
            {columns.filter((c) => !c.mobileHidden).map((c, i) => (
              <div key={i} className="flex justify-between gap-3 text-sm">
                <span className="text-ink-500 font-semibold shrink-0">{c.header}</span>
                <span className="text-right text-ink-950 min-w-0 break-words">{c.cell(r)}</span>
              </div>
            ))}
            {actions && <div className="pt-2 border-t border-surface-200 flex justify-end gap-2">{actions(r)}</div>}
          </div>
        ))}
      </div>
    </>
  );
}

/* ------------------------------------------------------------------- Toast */
interface Toast { id: number; tone: "success" | "error" | "info"; message: string }
const ToastCtx = createContext<{ push: (tone: Toast["tone"], message: string) => void }>({ push: () => {} });
export const useToast = () => useContext(ToastCtx);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((tone: Toast["tone"], message: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, tone, message }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);
  return (
    <ToastCtx.Provider value={{ push }}>
      {children}
      <div className="fixed z-[60] bottom-20 lg:bottom-6 right-4 left-4 sm:left-auto sm:w-96 space-y-2 pointer-events-none" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`pointer-events-auto rounded-xl border px-4 py-3 text-sm font-medium shadow-lg bg-white ${t.tone === "success" ? "border-brand-500 text-brand-700" : t.tone === "error" ? "border-red-300 text-red-700" : "border-sky-300 text-sky-800"}`}>
            {t.message}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
};

/* ---------------------------------------------------------- error helpers */
/** Translate an ApiError into a user-facing message in the active language. */
export function useErrorText() {
  const { t, lang } = useI18n();
  return useCallback((e: unknown): string => {
    if (e instanceof ApiError) {
      const key = `err.${e.code}`;
      const msg = t(key);
      if (msg !== key) return msg;
      if (e.code === "validation_error" && e.errors.length) return `${t("err.validation_error")} (${e.errors.map((x) => x.field).join(", ")})`;
      return t("err.generic");
    }
    return t("err.generic");
  }, [t, lang]);
}

/** Field-level errors from a 422 response, keyed by field name. */
export function fieldErrors(e: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (e instanceof ApiError) e.errors.forEach((x) => { if (x.field) out[x.field] = x.message; });
  return out;
}
