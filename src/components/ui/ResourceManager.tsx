import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useI18n } from "../../i18n";
import {
  Alert, Button, ConfirmDialog, DataTable, EmptyState, Field, Input, Modal, PageHeader, Select, Spinner, Textarea,
  fieldErrors, useErrorText, useToast, type Column,
} from "./index";

export interface FieldDef {
  name: string;
  label: string;
  type: "text" | "number" | "date" | "select" | "textarea";
  options?: { value: string; label: string }[];
  required?: boolean;
  step?: string;
  min?: number;
  hint?: string;
  full?: boolean;
  placeholder?: string;
  /** hide the field depending on the current form values */
  visible?: (form: Record<string, string>) => boolean;
}

interface Props<T extends { id: number }> {
  title: string;
  subtitle?: string;
  addLabel: string;
  emptyTitle: string;
  emptyText?: string;
  load: () => Promise<T[]>;
  save: (id: number | null, body: any) => Promise<unknown>;
  remove?: (id: number) => Promise<unknown>;
  fields: FieldDef[];
  columns: Column<T>[];
  toForm: (row: T | null) => Record<string, string>;
  toBody: (form: Record<string, string>) => any;
  /** if set, the add button is disabled and this message is displayed instead of the table */
  blockedMessage?: string;
  extraRowActions?: (row: T, reload: () => void) => React.ReactNode;
  searchText?: (row: T) => string;
  headerExtra?: React.ReactNode;
  /** called after a successful create/update/delete (e.g. to refresh shared lists) */
  onChanged?: () => void;
  canEdit?: (row: T) => boolean;
  deleteMessage?: string;
  reloadKey?: number | string;
}

export function ResourceManager<T extends { id: number }>(p: Props<T>) {
  const { t } = useI18n();
  const toast = useToast();
  const errText = useErrorText();

  const [rows, setRows] = useState<T[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<T | null | "new">(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState<T | null>(null);
  const [deleting, setDeleting] = useState(false);

  const reload = useCallback(async () => {
    try {
      setLoadError("");
      setRows(await p.load());
    } catch (e) {
      setLoadError(errText(e));
      setRows([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.load, p.reloadKey]);

  useEffect(() => { reload(); }, [reload]);

  const openForm = (row: T | null) => {
    setForm(p.toForm(row));
    setErrors({});
    setFormError("");
    setEditing(row ?? "new");
  };

  const visibleFields = useMemo(() => p.fields.filter((f) => !f.visible || f.visible(form)), [p.fields, form]);

  const submit = async () => {
    const errs: Record<string, string> = {};
    for (const f of visibleFields) {
      const v = (form[f.name] ?? "").trim();
      if (f.required && !v) errs[f.name] = t("err.required");
      else if (v && f.type === "number") {
        const n = Number(v);
        if (Number.isNaN(n)) errs[f.name] = t("err.invalid_number");
        else if (f.min !== undefined && n < f.min) errs[f.name] = t("err.min_value", { min: f.min });
      }
    }
    setErrors(errs);
    setFormError("");
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      await p.save(editing && editing !== "new" ? editing.id : null, p.toBody(form));
      toast.push("success", t("common.saved"));
      setEditing(null);
      await reload();
      p.onChanged?.();
    } catch (e) {
      const fe = fieldErrors(e);
      const mapped: Record<string, string> = {};
      Object.keys(fe).forEach((k) => (mapped[k] = t("err.invalid_field")));
      setErrors(mapped);
      setFormError(errText(e));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!toDelete || !p.remove) return;
    setDeleting(true);
    try {
      await p.remove(toDelete.id);
      toast.push("success", t("common.deleted"));
      setToDelete(null);
      await reload();
      p.onChanged?.();
    } catch (e) {
      toast.push("error", errText(e));
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const filtered = useMemo(() => {
    if (!rows) return [];
    const q = query.trim().toLowerCase();
    if (!q || !p.searchText) return rows;
    return rows.filter((r) => p.searchText!(r).toLowerCase().includes(q));
  }, [rows, query, p]);

  return (
    <div>
      <PageHeader
        title={p.title}
        subtitle={p.subtitle}
        actions={<Button onClick={() => openForm(null)} disabled={!!p.blockedMessage}><Plus className="w-4 h-4" />{p.addLabel}</Button>}
      />
      {p.headerExtra}
      {p.blockedMessage && <Alert tone="warning" className="mb-4">{p.blockedMessage}</Alert>}
      {loadError && <Alert tone="error" className="mb-4">{loadError}</Alert>}

      {p.searchText && rows && rows.length > 0 && (
        <div className="relative mb-4 max-w-sm">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-500" aria-hidden="true" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("common.search")} aria-label={t("common.search")} className="pl-9" />
        </div>
      )}

      {rows === null ? <Spinner label={t("common.loading")} /> : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-surface-200">
          <EmptyState title={rows.length ? t("common.no_results") : p.emptyTitle} text={rows.length ? undefined : p.emptyText} />
        </div>
      ) : (
        <DataTable
          rows={filtered}
          columns={p.columns}
          rowKey={(r) => r.id}
          actions={(r) => (
            <div className="inline-flex gap-1.5 items-center">
              {p.extraRowActions?.(r, reload)}
              {(!p.canEdit || p.canEdit(r)) && (
                <Button size="sm" variant="outline" onClick={() => openForm(r)} aria-label={t("common.edit")}><Pencil className="w-3.5 h-3.5" /><span className="hidden lg:inline">{t("common.edit")}</span></Button>
              )}
              {p.remove && (
                <Button size="sm" variant="ghost" onClick={() => setToDelete(r)} aria-label={t("common.delete")} className="text-red-600 hover:bg-red-50"><Trash2 className="w-3.5 h-3.5" /></Button>
              )}
            </div>
          )}
        />
      )}

      <Modal
        open={editing !== null}
        title={editing === "new" ? p.addLabel : t("common.edit")}
        onClose={() => setEditing(null)}
        wide
        footer={<>
          <Button variant="outline" onClick={() => setEditing(null)}>{t("common.cancel")}</Button>
          <Button onClick={submit} loading={saving}>{t("common.save")}</Button>
        </>}
      >
        {formError && <Alert tone="error" className="mb-4">{formError}</Alert>}
        <form onSubmit={(e) => { e.preventDefault(); submit(); }} noValidate className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {visibleFields.map((f) => (
            <Field key={f.name} label={f.label} required={f.required} error={errors[f.name]} hint={f.hint} className={f.full || f.type === "textarea" ? "sm:col-span-2" : ""}>
              {(id) => {
                const common = { id, name: f.name, value: form[f.name] ?? "", "aria-invalid": !!errors[f.name] } as const;
                const set = (v: string) => setForm((s) => ({ ...s, [f.name]: v }));
                if (f.type === "select") {
                  return (
                    <Select {...common} onChange={(e) => set(e.target.value)}>
                      {!f.required && <option value="">—</option>}
                      {f.required && !form[f.name] && <option value="">{t("common.select")}</option>}
                      {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </Select>
                  );
                }
                if (f.type === "textarea") return <Textarea {...common} onChange={(e) => set(e.target.value)} placeholder={f.placeholder} />;
                return <Input {...common} type={f.type} step={f.step} min={f.min} onChange={(e) => set(e.target.value)} placeholder={f.placeholder} inputMode={f.type === "number" ? "decimal" : undefined} />;
              }}
            </Field>
          ))}
          <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
        </form>
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        title={t("common.delete")}
        message={p.deleteMessage || t("common.delete_confirm")}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
        loading={deleting}
      />
    </div>
  );
}

/** helpers for toBody */
export const num = (v: string | undefined): number | null => (v === undefined || v.trim() === "" ? null : Number(v));
export const str = (v: string | undefined): string | null => (v === undefined || v.trim() === "" ? null : v.trim());
