import { Children, useState, useEffect, useRef, useCallback, type ReactNode } from "react";
import {
  Search,
  PlayCircle,
  ArrowRight,
  ChevronLeft,
  Info,
  ChevronRight,
  X,
  Check,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  SlidersHorizontal,
  AlertTriangle,
  CheckCircle2,
  Keyboard,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { errorMessage } from "@/lib/api/auth";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function meta(title: string, description: string) {
  return {
    meta: [
      { title: `${title} | travl.js CRM` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} | travl.js CRM` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}
export type TutorialItem = { title: string; body: string; link?: string };

export function PageHeader({
  title,
  subtitle,
  actions,
  help,
  tutorials,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  /** One-line "what this page is for" hint shown under the subtitle. */
  help?: string;
  /** Page-specific help entries. When omitted, a generic shortcuts sheet is shown. */
  tutorials?: TutorialItem[];
}) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[30px] font-semibold leading-tight tracking-[-0.032em] text-foreground">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1.5 max-w-3xl text-[13.5px] leading-relaxed text-muted-foreground">
            {subtitle}
          </p>
        )}
        {help && (
          <p className="mt-1 max-w-3xl text-[12.5px] leading-relaxed text-muted-foreground/90">
            <span className="font-medium text-foreground/80">How to use: </span>
            {help}
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {actions}
        <Tutorials items={tutorials ?? []} />
      </div>
    </div>
  );
}

const DEFAULT_HELP: TutorialItem[] = [
  { title: "Search anything", body: "Press Ctrl/Cmd + K to jump to any page, lead, booking or invoice." },
  { title: "Filter & sort", body: "Use the filter bar and column headers to narrow large lists. Hidden columns come back from the columns menu." },
  { title: "Bulk actions", body: "Select rows with the checkboxes, then use the action bar that appears above the table." },
  { title: "Need a hand?", body: "Email support or open the chatbot (bottom-right) for quick answers." },
];

export function Tutorials({ items }: { items?: TutorialItem[] }) {
  const list = items && items.length ? items : DEFAULT_HELP;
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm">
          <PlayCircle className="h-4 w-4" />
          Help
        </Button>
      </SheetTrigger>
      <SheetContent className="w-[380px]">
        <SheetHeader>
          <SheetTitle>Help & shortcuts</SheetTitle>
        </SheetHeader>
        <div className="mt-4 space-y-3">
          {list.map((t, i) => (
            <div
              key={`${t.title}-${i}`}
              className="rounded-[14px] border border-border/80 p-3"
            >
              <p className="text-[13px] font-semibold text-foreground">{t.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{t.body}</p>
              {t.link && (
                <a
                  href={t.link}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  Open <ArrowRight className="h-3 w-3" />
                </a>
              )}
            </div>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function Card({
  title,
  actions,
  children,
  className,
}: {
  title?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "min-w-0 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
        className,
      )}
    >
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 px-5 py-3.5">
          <h3 className="text-[15px] font-semibold tracking-[-0.02em] text-foreground">{title}</h3>
          {actions}
        </div>
      )}
      <div className="p-5">{children}</div>
    </div>
  );
}

const tones = {
  blue: "bg-info-soft text-primary",
  green: "bg-success-soft text-success",
  red: "bg-danger-soft text-destructive",
  orange: "bg-warning-soft text-warning",
  violet: "bg-violet-soft text-violet",
  gray: "bg-muted text-muted-foreground",
};
export type Tone = keyof typeof tones;

export function Pill({ tone = "gray", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold",
        tones[tone],
      )}
    >
      {children}
    </span>
  );
}

export function toneFor(v: string): Tone {
  const s = v.toLowerCase();
  if (/(overdue|hot|lost|failed|rejected|declined|cancel|not interested|absent|inactive)/.test(s))
    return "red";
  if (/(warm|pending|paused|no answer|call back|busy|draft|scheduled|upcoming)/.test(s))
    return "orange";
  if (
    /(connected|completed|paid|converted|active|approved|accepted|confirmed|present|interested|live)/.test(
      s,
    )
  )
    return "green";
  if (/(assigned|on trip|follow)/.test(s)) return "violet";
  if (/(cold|new)/.test(s)) return "blue";
  return "gray";
}
export const StatusPill = ({ v }: { v: string }) => <Pill tone={toneFor(v)}>{v}</Pill>;

export function Stat({
  label,
  value,
  sub,
  icon,
  tone = "blue",
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  icon?: ReactNode;
  tone?: Tone;
}) {
  return (
    <div className="flex min-w-0 items-center gap-3.5 bg-card px-4 py-4 sm:px-5">
      {icon && (
        <div className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-[10px]", tones[tone])}>
          {icon}
        </div>
      )}
      <div className="min-w-0">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.07em] text-muted-foreground">
          {label}
        </p>
        <p
          className="mt-0.5 truncate text-[23px] font-semibold leading-tight tracking-[-0.035em] text-foreground"
          title={typeof value === "string" ? value : undefined}
        >
          {value}
        </p>
        {sub && <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground">{sub}</p>}
      </div>
    </div>
  );
}

const statsCols: Record<number, string> = {
  1: "lg:grid-cols-1",
  2: "lg:grid-cols-2",
  3: "lg:grid-cols-3",
  4: "lg:grid-cols-4",
};

export function Stats({ children, cols = 4 }: { children: ReactNode; cols?: number }) {
  const count = Children.count(children);
  const wide = Math.max(1, Math.min(cols, count));
  return (
    <div
      className={cn(
        "mb-6 grid grid-cols-1 gap-px overflow-hidden rounded-[20px] border border-border/70 bg-border/60 shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
        count > 1 && "sm:grid-cols-2",
        statsCols[wide],
      )}
    >
      {children}
    </div>
  );
}

export function SearchBox({
  placeholder,
  value,
  onChange,
}: {
  placeholder: string;
  value?: string;
  onChange?: (v: string) => void;
}) {
  return (
    <div className="relative min-w-[240px] flex-1">
      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <input
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder={placeholder}
        className="h-9 w-full rounded-full border border-border bg-card pl-9 pr-3 text-sm outline-none transition-shadow focus:ring-[3px] focus:ring-ring/15"
      />
    </div>
  );
}

export function Toolbar({ children, flush }: { children: ReactNode; flush?: boolean }) {
  return (
    <div
      className={
        flush
          ? "flex flex-wrap items-center gap-2 border-b border-border/60 p-2.5"
          : "mb-4 flex flex-wrap items-center gap-2 rounded-[16px] border border-border/70 bg-card p-2 shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
      }
    >
      {children}
    </div>
  );
}

export function TabBar({
  tabs,
  value,
  onChange,
  className,
}: {
  tabs: string[];
  value: string;
  onChange: (v: string) => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mb-5 inline-flex max-w-full flex-wrap gap-0.5 rounded-full bg-muted/70 p-1",
        className,
      )}
    >
      {tabs.map((t) => (
        <button
          key={t}
          onClick={() => onChange(t)}
          className={cn(
            "whitespace-nowrap rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-all",
            value === t
              ? "bg-card text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.10)]"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {t}
        </button>
      ))}
    </div>
  );
}

export type Col<T> = {
  key: string;
  label: string;
  render?: (r: T, i: number) => ReactNode;
  className?: string;
};

export function DataTable<T extends object>({
  cols,
  rows,
  checkbox,
  total,
  label = "records",
  perPage = 15,
}: {
  cols: Col<T>[];
  rows: T[];
  checkbox?: boolean;
  total?: number;
  label?: string;
  perPage?: number;
}) {
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(rows.length / perPage));
  const view = rows.slice(page * perPage, page * perPage + perPage);
  return (
    <div className="overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-border/70 text-left text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
            <tr>
              {checkbox && (
                <th className="w-12 px-4 py-3">
                  <input type="checkbox" className="accent-primary" />
                </th>
              )}
              {cols.map((c) => (
                <th key={c.key} className={cn("whitespace-nowrap px-4 py-3 font-semibold", c.className)}>
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {view.length === 0 && (
              <tr>
                <td
                  colSpan={cols.length + 1}
                  className="px-3 py-10 text-center text-muted-foreground"
                >
                  No data found
                </td>
              </tr>
            )}
            {view.map((r, i) => (
              <tr key={i} className="border-t border-border/70 transition-colors hover:bg-muted/40">
                {checkbox && (
                  <td className="px-4 py-3">
                    <input type="checkbox" className="accent-primary" />
                  </td>
                )}
                {cols.map((c) => (
                  <td key={c.key} className={cn("whitespace-nowrap px-4 py-3", c.className)}>
                    {c.render
                      ? c.render(r, page * perPage + i)
                      : String((r as Record<string, unknown>)[c.key] ?? "")}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 bg-muted/20 px-4 py-2.5 text-xs text-muted-foreground">
        <span>
          Total: {(total ?? rows.length).toLocaleString("en-IN")} {label}
        </span>
        <div className="flex items-center gap-3">
          <span>Rows per page: {perPage}</span>
          <span>
            Page {page + 1} of {total ? Math.ceil(total / perPage) : pages}
          </span>
          <button
            disabled={page === 0}
            onClick={() => setPage(page - 1)}
            className="rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-30 disabled:hover:bg-transparent"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            disabled={page >= pages - 1}
            onClick={() => setPage(page + 1)}
            className="rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-30 disabled:hover:bg-transparent"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

export const SrNo = (_: unknown, i: number) => (
  <span className="text-muted-foreground">{i + 1}</span>
);

/* ---------- Forms ---------- */
export type Field = {
  label: string;
  type?:
    | "text"
    | "number"
    | "date"
    | "datetime-local"
    | "email"
    | "password"
    | "select"
    | "textarea"
    | "checkbox"
    | "toggle"
    | "file";
  options?: string[];
  placeholder?: string;
  full?: boolean;
  required?: boolean;
  readOnly?: boolean;
  disabled?: boolean;
  value?: string;
  onChange?: (value: string) => void;
};
export type Section = { title: string; fields: Field[] };

const inputCls =
  "h-10 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";

export function FieldInput({ f }: { f: Field }) {
  if (f.type === "checkbox" || f.type === "toggle")
    return (
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={f.onChange ? f.value === "on" : undefined}
          defaultChecked={f.onChange ? undefined : f.value === "on"}
          onChange={(e) => f.onChange?.(e.target.checked ? "on" : "off")}
          className="h-4 w-4 accent-primary"
        />
        {f.label}
      </label>
    );
  return (
    <label className={cn("block", (f.full || f.type === "textarea") && "sm:col-span-2")}>
      <span className="mb-1 block text-xs font-medium text-muted-foreground">{f.label}{f.required && <span className="ml-0.5 text-destructive">*</span>}</span>
      {f.type === "select" ? (
        <select
          value={f.onChange ? f.value : undefined}
          defaultValue={f.onChange ? undefined : f.value}
          onChange={(e) => f.onChange?.(e.target.value)}
          disabled={f.disabled}
          className={cn(inputCls, f.disabled && "cursor-not-allowed opacity-60")}
        >
          {(f.options ?? ["Select"]).map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      ) : f.type === "textarea" ? (
        <textarea
          rows={3}
          value={f.onChange ? f.value : undefined}
          defaultValue={f.onChange ? undefined : f.value}
          onChange={(e) => f.onChange?.(e.target.value)}
          placeholder={f.placeholder}
          readOnly={f.readOnly}
          disabled={f.disabled}
          className={cn(
            "w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]",
            (f.readOnly || f.disabled) && "cursor-not-allowed bg-muted/50 opacity-70",
          )}
        />
      ) : (
        <input
          type={f.type ?? "text"}
          value={f.onChange ? f.value : undefined}
          defaultValue={f.onChange ? undefined : f.value}
          onChange={(e) => f.onChange?.(e.target.value)}
          placeholder={f.placeholder ?? f.label}
          readOnly={f.readOnly}
          disabled={f.disabled}
          className={cn(inputCls, (f.readOnly || f.disabled) && "cursor-not-allowed bg-muted/50 opacity-70")}
        />
      )}
    </label>
  );
}

export function FormBody({ sections }: { sections: Section[] }) {
  return (
    <div className="space-y-5">
      {sections.map((s, i) => (
        <div
          key={i}
          className="rounded-[16px] border border-border/70 bg-muted/25 p-4 dark:bg-white/[0.03]"
        >
          {s.title && (
            <h4 className="mb-3 text-[13px] font-semibold tracking-[-0.01em] text-foreground">
              {s.title}
            </h4>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            {s.fields.map((f) => (
              <FieldInput key={f.label} f={f} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function FormDrawer({
  trigger,
  title,
  sections,
  submit = "Save",
  onSubmit,
}: {
  trigger: ReactNode;
  title: string;
  sections: Section[];
  submit?: string;
  onSubmit?: (values: Record<string, string>) => void | Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const wiredSections = sections.map((section) => ({
    ...section,
    title: section.title === title ? "" : section.title,
    fields: section.fields.map((field) => ({
      ...field,
      value: values[field.label] ?? field.value ?? "",
      onChange: (value: string) => setValues((current) => ({ ...current, [field.label]: value })),
    })),
  }));
  const validate = (): string | null => {
    for (const section of sections) {
      for (const field of section.fields) {
        if (field.required) {
          const v = values[field.label] ?? field.value ?? "";
          if (!String(v).trim()) return `${field.label} is required`;
        }
      }
    }
    return null;
  };
  return (
    <Sheet
      open={open}
      onOpenChange={(v) => {
        if (pending) return;
        setOpen(v);
        if (!v) setValues({});
      }}
    >
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
        </SheetHeader>
        <div className="mt-4">
          <FormBody sections={wiredSections} />
        </div>
        <div className="mt-auto pt-6">
          <div className="sticky bottom-0 z-10 flex justify-end gap-2 border-t border-border/70 bg-card pt-4">
            <Button
              variant="outline"
              onClick={() => {
                setValues({});
                setOpen(false);
              }}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button
              disabled={pending}
              onClick={async () => {
                const err = validate();
                if (err) { toast.error(err); return; }
                setPending(true);
                try {
                  if (onSubmit) {
                    // Fields the user never touched still carry their initial value,
                    // so applying one filter never resets the others to empty.
                    const defaults: Record<string, string> = {};
                    for (const section of sections) {
                      for (const field of section.fields) {
                        if (field.value !== undefined) defaults[field.label] = field.value;
                      }
                    }
                    await onSubmit({ ...defaults, ...values });
                  } else toast.success(`${title} saved`);
                  setOpen(false);
                  setValues({});
                } catch (error) {
                  // Stays open so the failing field can be corrected; errorMessage
                  // names that field instead of the API's bare "Validation failed".
                  toast.error(errorMessage(error));
                } finally {
                  setPending(false);
                }
              }}
            >
              {pending ? "Saving…" : submit}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function FormModal({
  trigger,
  title,
  fields,
  submit = "Save",
  children,
  onSubmit,
}: {
  trigger: ReactNode;
  title: string;
  fields?: Field[];
  submit?: string;
  children?: ReactNode;
  onSubmit?: (values: Record<string, string>) => void | Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  return (
    <Dialog open={open} onOpenChange={(v) => { if (!pending) setOpen(v); }}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        {fields && (
          <div className="grid gap-3 sm:grid-cols-2">
            {fields.map((f) => (
              <FieldInput key={f.label} f={f} />
            ))}
          </div>
        )}
        {children}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => setOpen(false)} disabled={pending}>
            Cancel
          </Button>
          <Button
            disabled={pending}
            onClick={async () => {
              setPending(true);
              try {
                if (onSubmit) await onSubmit({});
                else toast.success(`${submit} done`);
                setOpen(false);
              } catch (error) {
                toast.error(error instanceof Error ? error.message : `${submit} failed`);
              } finally {
                setPending(false);
              }
            }}
          >
            {pending ? "Saving…" : submit}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function IconBtn({
  children,
  title,
  onClick,
  disabled = false,
}: {
  children: ReactNode;
  title: string;
  onClick?: () => void;
  disabled?: boolean;
}) {
  const isDisabled = disabled || !onClick;
  return (
    <button
      title={title}
      aria-label={title}
      disabled={isDisabled}
      onClick={onClick}
      className="grid h-7 w-7 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground disabled:cursor-not-allowed disabled:opacity-50"
    >
      {children}
    </button>
  );
}

export function Empty({
  text,
  action,
}: {
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className="grid place-items-center rounded-[18px] border border-dashed border-border bg-card py-14 text-sm text-muted-foreground">
      <Info className="mb-2 h-6 w-6 opacity-40" />
      <p className="max-w-md text-center">{text}</p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

/* ---------- Production primitives ---------- */

export function Avatar({
  name,
  size = 36,
  tone = "blue",
}: {
  name: string;
  size?: number;
  tone?: Tone;
}) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <div
      className={cn("grid shrink-0 place-items-center rounded-full font-semibold", tones[tone])}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}
    >
      {initials}
    </div>
  );
}

const barTones: Record<Tone, string> = {
  blue: "bg-primary",
  green: "bg-success",
  red: "bg-destructive",
  orange: "bg-warning",
  violet: "bg-violet",
  gray: "bg-muted-foreground",
};

export function Progress({
  value,
  max = 100,
  tone = "blue",
  showLabel,
  className,
}: {
  value: number;
  max?: number;
  tone?: Tone;
  showLabel?: boolean;
  className?: string;
}) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-foreground/10">
        <div
          className={cn("h-full rounded-full transition-all", barTones[tone])}
          style={{ width: `${pct}%` }}
        />
      </div>
      {showLabel && (
        <span className="w-9 shrink-0 text-right text-[11px] font-semibold text-muted-foreground">
          {pct}%
        </span>
      )}
    </div>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  className,
}: {
  options: { value: T; label: string; icon?: ReactNode }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div className={cn("inline-flex flex-wrap rounded-full bg-muted/80 p-0.5", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors",
            value === o.value
              ? "bg-card text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  );
}

export type NativeSelectOption = string | { value: string; label: string };

export function NativeSelect({
  value,
  onChange,
  options,
  placeholder,
  className,
  disabled,
}: {
  value?: string;
  onChange?: (v: string) => void;
  options: NativeSelectOption[];
  placeholder?: string | undefined;
  className?: string;
  disabled?: boolean;
}) {
  const normalized = options.map((option) =>
    typeof option === "string" ? { value: option, label: option } : option,
  );
  // A form can hold a value the list does not offer (an old owner, "Unassigned",
  // a renamed teammate). Showing the first option instead would let the control
  // display one person while the form saves another, so keep the real value.
  const current = value ?? placeholder ?? normalized[0]?.value ?? "";
  const hasCurrent = normalized.some((option) => option.value === current);
  const choices =
    current && !hasCurrent ? [{ value: current, label: current }, ...normalized] : normalized;
  // An empty form field must look empty; without this the browser shows the
  // first option while the form still holds "".
  const showEmptyChoice = current === "" && !placeholder && normalized.length > 0;
  return (
    <select
      disabled={disabled}
      value={current}
      onChange={(e) => onChange?.(e.target.value)}
      className={cn(
        "h-9 rounded-[10px] border border-border/80 bg-card px-2.5 text-[13px] outline-none transition-shadow focus:border-primary focus:ring-[3px] focus:ring-primary/15",
        className,
      )}
    >
      {placeholder && <option value="">{placeholder}</option>}
      {showEmptyChoice && <option value="">—</option>}
      {choices.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

export function FilterBar({
  children,
  right,
  flush,
}: {
  children: ReactNode;
  right?: ReactNode;
  flush?: boolean;
}) {
  return (
    <div
      className={
        flush
          ? "flex flex-wrap items-center gap-2 p-2.5"
          : "mb-4 flex flex-wrap items-center gap-2 rounded-[16px] border border-border/70 bg-card p-2 shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
      }
    >
      {children}
      {right && <div className="ml-auto flex flex-wrap items-center gap-2">{right}</div>}
    </div>
  );
}

export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <div className="mb-5 flex flex-wrap items-center gap-2">
      {steps.map((s, i) => (
        <div key={s} className="flex items-center gap-2">
          <div
            className={cn(
              "grid h-7 w-7 place-items-center rounded-full text-xs font-bold",
              i < current
                ? "bg-success text-white"
                : i === current
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground",
            )}
          >
            {i < current ? <Check className="h-3.5 w-3.5" /> : i + 1}
          </div>
          <span
            className={cn(
              "text-xs font-medium",
              i === current ? "text-foreground" : "text-muted-foreground",
            )}
          >
            {s}
          </span>
          {i < steps.length - 1 && (
            <div className={cn("h-0.5 w-6 rounded", i < current ? "bg-success" : "bg-muted")} />
          )}
        </div>
      ))}
    </div>
  );
}

export type TimelineItem = {
  title: string;
  time?: string;
  description?: string;
  tone?: Tone;
  icon?: ReactNode;
};
export function Timeline({ items }: { items: TimelineItem[] }) {
  return (
    <ol className="relative space-y-4 border-l pl-5">
      {items.map((it, i) => (
        <li key={`${it.title}-${i}`} className="relative">
          <span
            className={cn(
              "absolute -left-[27px] grid h-5 w-5 place-items-center rounded-full ring-4 ring-card",
              tones[it.tone ?? "blue"],
            )}
          >
            {it.icon ?? <span className="h-1.5 w-1.5 rounded-full bg-current" />}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-medium text-foreground">{it.title}</p>
            {it.time && <span className="text-[11px] text-muted-foreground">{it.time}</span>}
          </div>
          {it.description && (
            <p className="mt-0.5 text-xs text-muted-foreground">{it.description}</p>
          )}
        </li>
      ))}
    </ol>
  );
}

export function DescriptionList({
  items,
  cols = 2,
}: {
  items: { label: string; value: ReactNode }[];
  cols?: 1 | 2 | 3;
}) {
  return (
    <dl
      className={cn(
        "grid gap-x-6 gap-y-3",
        cols === 1 ? "grid-cols-1" : cols === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2",
      )}
    >
      {items.map((it) => (
        <div key={it.label} className="min-w-0">
          <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            {it.label}
          </dt>
          <dd className="mt-0.5 truncate text-sm text-foreground">{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export type ProCol<T> = {
  key: string;
  label: string;
  render?: (r: T, i: number) => ReactNode;
  className?: string;
  align?: "left" | "right" | "center";
  sortValue?: (r: T) => string | number;
  hideable?: boolean;
};

/**
 * Server-side paging for `DataTablePro`.
 *
 * Pass this when `rows` holds one API page instead of the whole set: the table
 * then stops slicing/sorting locally and asks the caller for the next page, so
 * records beyond the first fetch are still reachable.
 */
export type ServerPaging = {
  /** Zero-based page index. */
  page: number;
  perPage: number;
  total: number;
  loading?: boolean;
  onPageChange: (page: number) => void;
  onPerPageChange: (perPage: number) => void;
  onSortChange?: (key: string, dir: "asc" | "desc") => void;
};

export function DataTablePro<T extends object>({
  cols,
  rows,
  getRowId,
  selectable = true,
  bulkActions,
  onRowClick,
  total,
  server,
  label = "records",
  perPageOptions = [10, 15, 25, 50],
  defaultPerPage = 15,
  empty = "No records found",
  toolbar,
  className,
}: {
  cols: ProCol<T>[];
  rows: T[];
  getRowId?: (r: T, i: number) => string | number;
  selectable?: boolean;
  bulkActions?: (ids: (string | number)[], clear: () => void) => ReactNode;
  onRowClick?: (r: T) => void;
  total?: number;
  /** Server-side paging: rows are one API page, not the whole set. */
  server?: ServerPaging | undefined;
  label?: string;
  perPageOptions?: number[];
  defaultPerPage?: number;
  empty?: string;
  toolbar?: ReactNode;
  className?: string;
}) {
  const [page, setPage] = useState(0);
  const [perPage, setPerPage] = useState(defaultPerPage);
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [selected, setSelected] = useState<Set<string | number>>(new Set());
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const idOf = (r: T, i: number) => (getRowId ? getRowId(r, i) : i);
  const visible = cols.filter((c) => !hidden.has(c.key));
  let sorted = rows;
  if (sortKey) {
    const col = cols.find((c) => c.key === sortKey);
    if (col) {
      const valOf = (r: T) =>
        col.sortValue ? col.sortValue(r) : (r as Record<string, unknown>)[col.key];
      sorted = [...rows].sort((a, b) => {
        const va = valOf(a);
        const vb = valOf(b);
        const res =
          typeof va === "number" && typeof vb === "number"
            ? va - vb
            : String(va ?? "").localeCompare(String(vb ?? ""));
        return sortDir === "asc" ? res : -res;
      });
    }
  }
  const pageSize = server?.perPage ?? perPage;
  const pages = Math.max(1, Math.ceil((server ? server.total : sorted.length) / pageSize));
  const cur = server ? Math.min(server.page, pages - 1) : Math.min(page, pages - 1);
  const offset = cur * pageSize;
  const view = server ? rows : sorted.slice(offset, offset + pageSize);
  const pageIds = view.map((r, i) => idOf(r, offset + i));
  const goToPage = (next: number) => {
    if (server) server.onPageChange(next);
    else setPage(next);
  };
  const changePageSize = (next: number) => {
    if (server) server.onPerPageChange(next);
    else setPerPage(next);
    setPage(0);
  };
  const allChecked = pageIds.length > 0 && pageIds.every((id) => selected.has(id));
  const toggleAll = () =>
    setSelected((s) => {
      const n = new Set(s);
      if (allChecked) pageIds.forEach((id) => n.delete(id));
      else pageIds.forEach((id) => n.add(id));
      return n;
    });
  const toggleOne = (id: string | number) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const clear = () => setSelected(new Set());
  const onSort = (k: string) => {
    const nextDir = sortKey === k ? (sortDir === "asc" ? "desc" : "asc") : "asc";
    setSortKey(k);
    setSortDir(nextDir);
    server?.onSortChange?.(k, nextDir);
  };
  const totalShown = server ? server.total : (total ?? rows.length);
  return (
    <div
      className={cn(
        "min-w-0 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
        className,
      )}
    >
      {toolbar}
      {selectable && bulkActions && selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b bg-accent/60 px-3 py-2">
          <span className="text-xs font-semibold text-accent-foreground">
            {selected.size} selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {bulkActions(Array.from(selected), clear)}
          </div>
          <button
            onClick={clear}
            className="ml-auto text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            Clear
          </button>
        </div>
      )}
      <div className={cn("overflow-x-auto", server?.loading && "opacity-60")} aria-busy={server?.loading}>
        <table className="w-full text-sm">
          <thead className="sticky top-0 z-10 border-b border-border/60 bg-muted/40 text-left text-[10.5px] font-semibold uppercase tracking-[0.07em] text-muted-foreground backdrop-blur">
            <tr>
              {selectable && (
                <th className="w-12 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={allChecked}
                    onChange={toggleAll}
                    className="accent-primary"
                  />
                </th>
              )}
              {visible.map((c) => (
                <th
                  key={c.key}
                  className={cn(
                    "whitespace-nowrap px-4 py-3 font-semibold",
                    c.align === "right" && "text-right",
                    c.align === "center" && "text-center",
                  )}
                >
                  <button
                    onClick={() => onSort(c.key)}
                    className="inline-flex items-center gap-1 hover:text-foreground"
                  >
                    {c.label}
                    {sortKey === c.key ? (
                      sortDir === "asc" ? (
                        <ArrowUp className="h-3 w-3" />
                      ) : (
                        <ArrowDown className="h-3 w-3" />
                      )
                    ) : (
                      <ArrowUpDown className="h-3 w-3 opacity-40" />
                    )}
                  </button>
                </th>
              ))}
              <th className="w-10 px-2 py-3">
                <DropdownMenu>
                  <DropdownMenuTrigger
                    className="grid h-6 w-6 place-items-center rounded hover:bg-muted"
                    title="Columns"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-44">
                    <DropdownMenuLabel>Toggle columns</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {cols
                      .filter((c) => c.hideable !== false)
                      .map((c) => (
                        <DropdownMenuItem
                          key={c.key}
                          onClick={() =>
                            setHidden((h) => {
                              const n = new Set(h);
                              if (n.has(c.key)) n.delete(c.key);
                              else n.add(c.key);
                              return n;
                            })
                          }
                        >
                          <span
                            className={cn(
                              "mr-2 grid h-4 w-4 place-items-center rounded border",
                              !hidden.has(c.key) && "bg-primary text-primary-foreground",
                            )}
                          >
                            {!hidden.has(c.key) && <Check className="h-3 w-3" />}
                          </span>
                          {c.label}
                        </DropdownMenuItem>
                      ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </th>
            </tr>
          </thead>
          <tbody>
            {view.length === 0 && (
              <tr>
                <td
                  colSpan={visible.length + (selectable ? 2 : 1)}
                  className="px-3 py-10 text-center text-muted-foreground"
                >
                  {empty}
                </td>
              </tr>
            )}
            {view.map((r, i) => {
              const id = pageIds[i] ?? i;
              return (
                <tr
                  key={String(id)}
                  className={cn(
                    "border-t border-border/70 transition-colors hover:bg-muted/40",
                    onRowClick && "cursor-pointer",
                    selected.has(id) && "bg-accent/40",
                  )}
                >
                  {selectable && (
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selected.has(id)}
                        onChange={() => toggleOne(id)}
                        className="accent-primary"
                      />
                    </td>
                  )}
                  {visible.map((c) => (
                    <td
                      key={c.key}
                      onClick={() => onRowClick?.(r)}
                      className={cn(
                        "whitespace-nowrap px-4 py-3",
                        c.align === "right" && "text-right",
                        c.align === "center" && "text-center",
                        c.className,
                      )}
                    >
                      {c.render
                        ? c.render(r, offset + i)
                        : String((r as Record<string, unknown>)[c.key] ?? "")}
                    </td>
                  ))}
                  <td />
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 bg-muted/20 px-4 py-2.5 text-xs text-muted-foreground">
        <span>
          Total: {totalShown.toLocaleString("en-IN")} {label}
        </span>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-1">
            Rows:
            <NativeSelect
              className="h-7 px-1 text-xs"
              value={String(pageSize)}
              onChange={(v) => changePageSize(Number(v))}
              options={perPageOptions.map(String)}
            />
          </label>
          <span>
            Page {cur + 1} of {pages}
          </span>
          <button
            disabled={cur === 0 || Boolean(server?.loading)}
            onClick={() => goToPage(cur - 1)}
            className="rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-30 disabled:hover:bg-transparent"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            disabled={cur >= pages - 1 || Boolean(server?.loading)}
            onClick={() => goToPage(cur + 1)}
            className="rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-30 disabled:hover:bg-transparent"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

export type KanbanCol = { key: string; title: string; tone?: Tone };

export function KanbanBoard<T extends object>({
  columns,
  items,
  getColumn,
  getKey,
  renderCard,
  onMove,
  onCardClick,
}: {
  columns: KanbanCol[];
  items: T[];
  getColumn: (r: T) => string;
  getKey: (r: T) => string | number;
  renderCard: (r: T) => ReactNode;
  onMove?: (key: string | number, to: string) => void;
  onCardClick?: (r: T) => void;
}) {
  const [dragging, setDragging] = useState<{ key: string | number; col: string; index: number } | null>(null);
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);
  const [dropIndex, setDropIndex] = useState<{ col: string; index: number } | null>(null);

  const draggingKey = dragging?.key ?? null;
  const draggingCol = dragging?.col ?? null;

  const isDragging = (key: string | number) => key === draggingKey;

  return (
    <div className="flex gap-3 overflow-x-auto pb-2">
      {columns.map((c) => {
        const list = items.filter((it) => getColumn(it) === c.key);
        const isTargetCol = dragOverCol === c.key;
        const targetIndex = dropIndex?.col === c.key ? dropIndex.index : -1;

        return (
          <div
            key={c.key}
            onDragEnter={() => {
              if (draggingKey) setDragOverCol(c.key);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              if (!draggingKey) return;
              setDragOverCol(c.key);
              const rect = e.currentTarget.getBoundingClientRect();
              const colHeight = rect.height;
              const relY = e.clientY - rect.top;
              const perCard = colHeight / Math.max(list.length, 1);
              setDropIndex({ col: c.key, index: Math.min(Math.floor(relY / perCard), list.length) });
            }}
            onDragLeave={() => {
              setDragOverCol(null);
              setDropIndex(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              if (dragging) {
                onMove?.(dragging.key, c.key);
              }
              setDragging(null);
              setDragOverCol(null);
              setDropIndex(null);
            }}
            className={cn(
              "flex w-72 shrink-0 flex-col rounded-[16px] border p-2",
              isTargetCol
                ? "border-primary/70 bg-primary/5 shadow-[0_0_0_2px_rgba(99,102,241,0.3)]"
                : "border-border/70 bg-muted/40",
              "transition-colors duration-200 ease-out",
            )}
          >
            <div className="mb-2 flex items-center justify-between px-1">
              <Pill tone={c.tone ?? "gray"}>{c.title}</Pill>
              <span className="text-xs font-semibold text-muted-foreground">{list.length}</span>
            </div>
            <div className="space-y-2 overflow-y-auto min-h-[220px]">
              {list.map((it, i) => {
                const key = getKey(it);
                const isDraggingIt = isDragging(key);

                // While dragging from this column, render a placeholder so layout stays stable.
                if (isDraggingIt && dragging && dragging.col === c.key) {
                  return (
                    <div
                      key={String(key)}
                      className="h-40 rounded-[12px] border border-dashed border-primary/30 bg-primary/5"
                    />
                  );
                }

                // Insertion marker: shows where card will land when dropped here.
                const showInsertMarker = dropIndex?.col === c.key && dropIndex.index === i;

                return (
                  <div key={String(key)} className="relative">
                    {showInsertMarker && (
                      <div
                        className="h-1 w-full bg-primary/60 rounded-full mx-2 -mt-1 mb-1"
                      />
                    )}
                    <div
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData("text/plain", String(key));
                        e.dataTransfer.effectAllowed = "move";
                        setDragging({ key, col: c.key, index: i });
                      }}
                      onDragEnd={() => {
                        setDragging(null);
                        setDragOverCol(null);
                        setDropIndex(null);
                      }}
                      onClick={() => onCardClick?.(it)}
                      className={cn(
                        "relative z-10 cursor-grab rounded-[10px] border border-border/80 bg-card p-3 shadow-sm",
                        "transition-all duration-200 ease-out",
                        isDraggingIt
                          ? "opacity-50 scale-[0.98] -translate-y-2 shadow-xl border-primary/60 bg-white/90 z-50"
                          : "active:cursor-grabbing hover:shadow-md hover:border-border/60",
                      )}
                    >
                      {renderCard(it)}
                    </div>
                  </div>
                );
              })}
              {list.length === 0 && !dropIndex && (
                <p className="rounded-lg border border-dashed py-8 text-center text-xs text-muted-foreground">
                  Drop here
                </p>
              )}
              {dropIndex?.col === c.key && list.length === 0 && (
                <div className="h-40 w-full rounded-[12px] border border-dashed border-primary/50 bg-primary/5" />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* =========================================================
   UX POLISH UTILITIES (Phase 4)
   ========================================================= */

/* ---------- Skeleton ---------- */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn("animate-pulse rounded-md bg-muted/60", className)}
      aria-hidden="true"
    />
  );
}

export function SkeletonTable({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div className="overflow-hidden rounded-[20px] border border-border/70 bg-card">
      <div className="border-b border-border/60 bg-muted/40 px-4 py-3">
        <div className="flex gap-4">
          {Array.from({ length: cols }).map((_, i) => (
            <Skeleton key={i} className="h-4 flex-1" />
          ))}
        </div>
      </div>
      <div className="divide-y divide-border/60">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex gap-4 px-4 py-3">
            {Array.from({ length: cols }).map((_, j) => (
              <Skeleton key={j} className={cn("h-4", j === 0 ? "w-32" : "flex-1")} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function SkeletonStats({ count = 4 }: { count?: number }) {
  return (
    <div className={cn(
      "mb-6 grid grid-cols-1 gap-px overflow-hidden rounded-[20px] border border-border/70 bg-border/60",
      count > 1 && "sm:grid-cols-2",
      count >= 4 && "lg:grid-cols-4",
      count === 3 && "lg:grid-cols-3",
    )}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex items-center gap-3.5 bg-card px-5 py-4">
          <Skeleton className="h-9 w-9 rounded-[10px]" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-6 w-28" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="overflow-hidden rounded-[20px] border border-border/70 bg-card p-5 space-y-3">
      <Skeleton className="h-5 w-32" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-3/4" />
      <div className="flex gap-2 pt-2">
        <Skeleton className="h-4 w-16 rounded-full" />
        <Skeleton className="h-4 w-16 rounded-full" />
      </div>
    </div>
  );
}

/* ---------- Unsaved-changes guard ---------- */
/**
 * Returns `{ isDirty, setDirty, DirtyBanner }`.
 * Wrap long forms with `<DirtyBanner />` and call `setDirty(true)` on first change.
 * Prevents tab-close when dirty.
 */
export function useUnsavedGuard() {
  const [isDirty, setDirty] = useState(false);

  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  function DirtyBanner({ onDiscard, onSave, saving }: { onDiscard: () => void; onSave: () => void; saving?: boolean }) {
    if (!isDirty) return null;
    return (
      <div className="sticky top-[52px] z-30 flex items-center justify-between gap-3 border-b border-warning/40 bg-warning-soft px-4 py-2 text-sm text-warning">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span className="font-medium">You have unsaved changes</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onDiscard}
            className="rounded-md px-2.5 py-1 text-xs font-medium hover:bg-warning/20 transition-colors"
          >
            Discard
          </button>
          <button
            onClick={onSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-md bg-warning px-3 py-1 text-xs font-semibold text-white hover:bg-warning/90 disabled:opacity-60 transition-colors"
          >
            {saving && <Loader2 className="h-3 w-3 animate-spin" />}
            Save
          </button>
        </div>
      </div>
    );
  }

  return { isDirty, setDirty, DirtyBanner };
}

/* ---------- Autosave ---------- */
export type AutosaveStatus = "idle" | "saving" | "saved" | "error";

/**
 * Debounced autosave for long forms. Watches the live `value` against the
 * `saved` baseline (the last persisted snapshot the caller already holds) and,
 * once they diverge, fires `save` after the user pauses typing. Feed the
 * returned status straight into <AutosaveIndicator />.
 *
 * Keeping the baseline as a passed-in prop means the hook never autosaves a
 * value that was merely loaded from the server, and it settles back to a clean
 * state once the record refetches.
 */
export function useAutosave<T>(
  value: T,
  saved: T,
  save: (value: T) => Promise<unknown>,
  delay = 1200,
): AutosaveStatus {
  const [status, setStatus] = useState<AutosaveStatus>("idle");
  const saveRef = useRef(save);
  saveRef.current = save;
  const valueRef = useRef(value);
  valueRef.current = value;
  const serialized = JSON.stringify(value);
  const baseline = JSON.stringify(saved);

  useEffect(() => {
    if (serialized === baseline) return;
    const timer = setTimeout(() => {
      setStatus("saving");
      void Promise.resolve(saveRef.current(valueRef.current))
        .then(() => setStatus("saved"))
        .catch(() => setStatus("error"));
    }, delay);
    return () => clearTimeout(timer);
  }, [serialized, baseline, delay]);

  return status;
}

/* ---------- Autosave indicator ---------- */
export function AutosaveIndicator({ status }: { status: AutosaveStatus }) {
  if (status === "idle") return null;
  return (
    <span className={cn(
      "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium",
      status === "saving" && "bg-muted text-muted-foreground",
      status === "saved" && "bg-success-soft text-success",
      status === "error" && "bg-danger-soft text-destructive",
    )}>
      {status === "saving" && <Loader2 className="h-3 w-3 animate-spin" />}
      {status === "saved" && <CheckCircle2 className="h-3 w-3" />}
      {status === "error" && <AlertTriangle className="h-3 w-3" />}
      {status === "saving" ? "Saving…" : status === "saved" ? "Saved" : "Save failed"}
    </span>
  );
}

/* ---------- Toast with undo ---------- */
export function toastWithUndo(
  message: string,
  onUndo: () => void,
  duration = 5000,
) {
  toast(message, {
    duration,
    action: {
      label: "Undo",
      onClick: onUndo,
    },
  });
}

/* ---------- Confirm Dialog ---------- */
export function ConfirmDialog({
  trigger,
  title,
  description,
  confirmLabel = "Confirm",
  confirmVariant = "destructive",
  onConfirm,
}: {
  trigger: ReactNode;
  title: string;
  description: string;
  confirmLabel?: string;
  confirmVariant?: "destructive" | "default";
  onConfirm: () => void | Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  return (
    <>
      <span onClick={() => setOpen(true)}>{trigger}</span>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-foreground/40 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="relative w-full max-w-sm overflow-hidden rounded-[20px] border border-border/80 bg-card shadow-[0_30px_70px_-20px_rgba(0,0,0,0.4)]">
            <div className="p-5">
              <div className="mb-1 flex items-center gap-2">
                <AlertTriangle className={cn("h-5 w-5", confirmVariant === "destructive" ? "text-destructive" : "text-primary")} />
                <h2 className="text-base font-semibold">{title}</h2>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{description}</p>
            </div>
            <div className="flex justify-end gap-2 border-t px-5 py-3">
              <Button variant="outline" size="sm" onClick={() => setOpen(false)} disabled={pending}>
                Cancel
              </Button>
              <Button
                size="sm"
                variant={confirmVariant === "destructive" ? "destructive" : "default"}
                disabled={pending}
                onClick={async () => {
                  setPending(true);
                  try {
                    await onConfirm();
                    setOpen(false);
                  } catch {
                    // caller handles errors
                  } finally {
                    setPending(false);
                  }
                }}
              >
                {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {confirmLabel}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* ---------- Breadcrumbs ---------- */
export type BreadcrumbItem = { label: string; to?: string };

export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  if (!items.length) return null;
  return (
    <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-1 text-[12px] text-muted-foreground">
      {items.map((item, i) => {
        const isLast = i === items.length - 1;
        return (
          <span key={i} className="flex items-center gap-1">
            {i > 0 && <ChevronRight className="h-3 w-3 opacity-50" />}
            {!isLast && item.to ? (
              <a href={item.to} className="hover:text-foreground hover:underline transition-colors">
                {item.label}
              </a>
            ) : (
              <span className={cn(isLast && "font-medium text-foreground")}>{item.label}</span>
            )}
          </span>
        );
      })}
    </nav>
  );
}

/* ---------- Keyboard shortcut sheet ---------- */
const GLOBAL_SHORTCUTS = [
  { key: "Ctrl/⌘ + K", desc: "Open command palette / search" },
  { key: "?", desc: "Open keyboard shortcuts" },
  { key: "Esc", desc: "Close any open drawer or dialog" },
  { key: "↑ / ↓", desc: "Navigate command palette results" },
  { key: "Enter", desc: "Open selected result" },
];

export function KeyboardShortcutsSheet({ extra }: { extra?: { key: string; desc: string }[] }) {
  const all = [...GLOBAL_SHORTCUTS, ...(extra ?? [])];
  return (
    <Sheet>
      <SheetTrigger asChild>
        <button
          className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
          title="Keyboard shortcuts (?)"
          aria-label="Keyboard shortcuts"
        >
          <Keyboard className="h-3.5 w-3.5" />
          Shortcuts
        </button>
      </SheetTrigger>
      <SheetContent className="w-[360px]">
        <SheetHeader>
          <SheetTitle>Keyboard shortcuts</SheetTitle>
        </SheetHeader>
        <div className="mt-4 space-y-2">
          {all.map((s) => (
            <div key={s.key} className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5">
              <span className="text-sm text-muted-foreground">{s.desc}</span>
              <kbd className="shrink-0 rounded bg-muted px-2 py-0.5 text-xs font-mono font-semibold text-foreground">
                {s.key}
              </kbd>
            </div>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}

/* ---------- Mobile bottom action bar ---------- */
export function BottomActionBar({ children }: { children: ReactNode }) {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around gap-2 border-t border-border/80 bg-card/95 px-4 py-3 backdrop-blur-xl sm:hidden">
      {children}
    </div>
  );
}

/* ---------- Error state ---------- */
export function ErrorState({
  message,
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center gap-3 rounded-[18px] border border-destructive/30 bg-danger-soft px-6 py-10 text-center"
    >
      <AlertTriangle className="h-8 w-8 text-destructive opacity-70" />
      <p className="text-sm font-medium text-destructive">
        {message ?? "Something went wrong. Please try again."}
      </p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-1 inline-flex items-center gap-1.5 rounded-md bg-destructive/10 px-3 py-1.5 text-xs font-semibold text-destructive hover:bg-destructive/20 transition-colors"
        >
          Try again
        </button>
      )}
    </div>
  );
}

/* ---------- Line items editor (inclusions / exclusions) ---------- */
export function LineItemsEditor({
  label,
  items,
  onChange,
  placeholder = "Add item",
}: {
  label: string;
  items: string[];
  onChange: (items: string[]) => void;
  placeholder?: string;
}) {
  const add = () => onChange([...items, ""]);
  const update = (i: number, v: string) => onChange(items.map((x, j) => (j === i ? v : x)));
  const remove = (i: number) => onChange(items.filter((_, j) => j !== i));

  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <div className="space-y-2">
        {items.map((item, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">{i + 1}.</span>
            <input
              className="h-9 flex-1 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
              value={item}
              onChange={(e) => update(i, e.target.value)}
              placeholder={placeholder}
              aria-label={`${label} item ${i + 1}`}
            />
            <button
              onClick={() => remove(i)}
              aria-label={`Remove ${label} item ${i + 1}`}
              className="grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-danger-soft hover:text-destructive transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
      <Button variant="outline" size="sm" onClick={add} className="mt-2">
        <Check className="h-3.5 w-3.5" />
        Add {label.toLowerCase().replace(/s$/, "")}
      </Button>
    </div>
  );
}

export { ModuleStatusSettings } from "./module-status-settings";
