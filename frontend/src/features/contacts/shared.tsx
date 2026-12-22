/**
 * Contacts & Companies — shared UI helpers.
 */
import { useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Card, Pill } from "@/components/crm/kit";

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

export function nextId<T extends { id: number }>(rows: T[]): number {
  return rows.reduce((m, r) => Math.max(m, r.id), 0) + 1;
}

/** Number input bound to a number field. */
export function NumInput({
  value, onChange, placeholder, className,
}: { value: number; onChange: (v: number) => void; placeholder?: string; className?: string }) {
  const [text, setText] = useState(String(value ?? ""));
  return (
    <input
      type="number" className={cn(inputCls, className)} value={text} placeholder={placeholder}
      onChange={(e) => { setText(e.target.value); onChange(e.target.value === "" ? 0 : Number(e.target.value)); }}
    />
  );
}

/** Sheet-based create/edit drawer with sticky footer. */
export function FormSheet({
  open, onOpenChange, title, children, onSave, saveLabel = "Save", wide,
}: {
  open: boolean; onOpenChange: (o: boolean) => void; title: string;
  children: ReactNode; onSave: () => void; saveLabel?: string; wide?: boolean;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className={cn("w-full overflow-y-auto", wide ? "sm:max-w-2xl" : "sm:max-w-[640px]")}>
        <SheetHeader><SheetTitle>{title}</SheetTitle></SheetHeader>
        <div className="mt-4 space-y-4">{children}</div>
        <div className="sticky bottom-0 z-10 mt-5 flex justify-end gap-2 border-t border-border/70 bg-card pb-1 pt-3">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={onSave}>{saveLabel}</Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

/** Toggle chip picker for tags / multi-select strings. */
export function ChipPicker({
  options, selected, onToggle,
}: { options: string[]; selected: string[]; onToggle: (value: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const on = selected.includes(o);
        return (
          <button
            key={o} type="button" onClick={() => onToggle(o)}
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
              on ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:bg-accent",
            )}
          >
            {on && <X className="h-3 w-3" />}{o}
          </button>
        );
      })}
    </div>
  );
}

export { Card, Pill };

/* Shared field validators for Contacts and Companies. Every helper returns an
   error sentence, or null when the value is acceptable. */
const GSTIN_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const PAN_PATTERN = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validatePhone(value: string, required = false): string | null {
  const v = value.trim();
  if (!v) return required ? "Phone number is required" : null;
  const digits = v.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15) {
    return "Enter a valid phone number with 10 to 15 digits (with country code if outside India)";
  }
  return null;
}

export function validateEmail(value: string): string | null {
  const v = value.trim();
  if (!v) return null;
  return EMAIL_PATTERN.test(v) ? null : "Enter a valid email address, for example name@example.com";
}

export function validateGstin(value: string): string | null {
  const v = value.trim().toUpperCase();
  if (!v) return null;
  return GSTIN_PATTERN.test(v) ? null : "GSTIN must be 15 characters, for example 07AABCA1234A1Z5";
}

export function validatePan(value: string): string | null {
  const v = value.trim().toUpperCase();
  if (!v) return null;
  return PAN_PATTERN.test(v) ? null : "PAN must be 10 characters, for example AABCA1234A";
}
