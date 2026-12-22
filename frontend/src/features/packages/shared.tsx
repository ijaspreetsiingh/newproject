/**
 * Packages & Inventory — shared UI helpers used across every tab.
 */
import { useState, type ReactNode } from "react";
import { Plus, Trash2, Pencil, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Card, Pill, StatusPill } from "@/components/crm/kit";

export const inputCls =
  "h-10 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";

export function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("space-y-1", className)}>
      <label className="text-xs font-medium text-muted-foreground">{label}</label>
      {children}
    </div>
  );
}

export function FieldRow({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-3">{children}</div>;
}

export function FieldRow3({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-3 gap-3">{children}</div>;
}

/** Compute margin % given selling price and cost. */
export function calcMargin(price: number, cost: number): number {
  if (price <= 0) return 0;
  return Math.round(((price - cost) / price) * 1000) / 10;
}

/** Compute markup % over cost. */
export function calcMarkup(price: number, cost: number): number {
  if (cost <= 0) return 0;
  return Math.round(((price - cost) / cost) * 1000) / 10;
}

/** Selling price from cost + markup. */
export function sellingFromMarkup(cost: number, markupPct: number): number {
  return Math.round(cost * (1 + markupPct / 100));
}

/** Next auto-increment id. */
export function nextId<T extends { id: number }>(rows: T[]): number {
  return rows.reduce((m, r) => Math.max(m, r.id), 0) + 1;
}

export type Col2 = { key: string; label: string; align?: "left" | "right" | "center" };

/**
 * Simple but complete CRUD table. Renders a plain table from row arrays and
 * wires Add / Edit / Delete to callbacks. Generic over the original item type
 * so onEdit receives the full object (looked up from `items` by id).
 */
export function SimpleCrudTable<T extends { id: number }>({
  title,
  description,
  columns,
  rows,
  items,
  onAdd,
  onEdit,
  onDelete,
  addLabel = "Add",
  empty = "No records found",
}: {
  title: string;
  description?: string;
  columns: Col2[];
  rows: { id: number; cells: (string | number | ReactNode)[] }[];
  items: T[];
  onAdd: () => void;
  onEdit?: (item: T) => void;
  onDelete?: (item: T) => void;
  addLabel?: string;
  empty?: string;
}) {
  const findItem = (id: number) => items.find((i) => i.id === id);
  return (
    <Card
      title={
        <div>
          <span>{title}</span>
          {description && <span className="ml-2 text-xs font-normal text-muted-foreground">{description}</span>}
        </div>
      }
      actions={<Button size="sm" onClick={onAdd}><Plus className="h-4 w-4" />{addLabel}</Button>}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              {columns.map((c) => (
                <th
                  key={c.key}
                  className={cn(
                    "whitespace-nowrap px-3 py-2.5 font-semibold",
                    c.align === "right" && "text-right",
                    c.align === "center" && "text-center",
                  )}
                >
                  {c.label}
                </th>
              ))}
              {(onEdit || onDelete) && <th className="w-16 px-3 py-2.5 text-right font-semibold">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={columns.length + 1} className="px-3 py-10 text-center text-muted-foreground">
                  {empty}
                </td>
              </tr>
            )}
            {rows.map((r) => (
              <tr key={r.id} className="border-t hover:bg-muted/40">
                {r.cells.map((cell, j) => (
                  <td
                    key={j}
                    className={cn(
                      "whitespace-nowrap px-3 py-2.5",
                      columns[j]?.align === "right" && "text-right",
                      columns[j]?.align === "center" && "text-center",
                    )}
                  >
                    {cell}
                  </td>
                ))}
                {(onEdit || onDelete) && (
                  <td className="px-3 py-2.5">
                    <div className="flex items-center justify-end gap-1">
                      {onEdit && (() => { const item = findItem(r.id); return item ? (
                        <Button size="sm" variant="ghost" onClick={() => onEdit(item)} title="Edit"><Pencil className="h-3.5 w-3.5" /></Button>
                      ) : null; })()}
                      {onDelete && (() => { const item = findItem(r.id); return item ? (
                        <Button size="sm" variant="ghost" onClick={() => onDelete(item)} title="Delete"><Trash2 className="h-3.5 w-3.5" /></Button>
                      ) : null; })()}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

/**
 * A Sheet-based create/edit drawer with a consistent header, scrollable body and
 * sticky footer. Saves boilerplate across every inventory form.
 */
export function FormSheet({
  open,
  onOpenChange,
  title,
  children,
  onSave,
  saveLabel = "Save",
  wide,
  panelClassName,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  children: ReactNode;
  onSave: () => void;
  saveLabel?: string;
  wide?: boolean;
  panelClassName?: string;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        className={cn(
          "w-full overflow-y-auto",
          panelClassName ?? (wide ? "sm:max-w-2xl" : "sm:max-w-[640px]"),
        )}
      >
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
        </SheetHeader>
        <div className="mt-4 space-y-4">{children}</div>
        <div className="sticky bottom-0 z-10 mt-5 flex justify-end gap-2 border-t border-border/70 bg-card pb-1 pt-3">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={onSave}>{saveLabel}</Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

/** Small confirm-delete helper that toasts. */
export function confirmDelete(name: string, onYes: () => void) {
  onYes();
  toast.success(`"${name}" deleted`);
}

/** Toggle chip used inside forms to pick meal plans, tags, inclusions. */
export function ChipPicker({
  options,
  selected,
  onToggle,
}: {
  options: string[];
  selected: string[];
  onToggle: (value: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const on = selected.includes(o);
        return (
          <button
            key={o}
            type="button"
            onClick={() => onToggle(o)}
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
              on ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:bg-accent",
            )}
          >
            {on && <X className="h-3 w-3" />}
            {o}
          </button>
        );
      })}
    </div>
  );
}

/** Number input bound to a number field of a draft object. */
export function NumInput({
  value,
  onChange,
  placeholder,
  className,
}: {
  value: number;
  onChange: (v: number) => void;
  placeholder?: string;
  className?: string;
}) {
  const [text, setText] = useState(String(value ?? ""));
  return (
    <input
      type="number"
      className={cn(inputCls, className)}
      value={text}
      placeholder={placeholder}
      onChange={(e) => {
        setText(e.target.value);
        onChange(e.target.value === "" ? 0 : Number(e.target.value));
      }}
    />
  );
}

export { Card, Pill, StatusPill };
