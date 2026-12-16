import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ListChecks, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Empty, IconBtn, StatusPill } from "@/components/crm/kit";
import { useAuth, errorMessage } from "@/lib/api/auth";
import { useModuleFacets, useModuleStatuses, useUpdateModuleStatuses } from "@/lib/api/hooks";

type Row = {
  key: string;
  value: string;
  /** The name this row had on the server; null for a newly added status. */
  original: string | null;
};

/**
 * Module pipeline editor, opened from any Kanban page.
 *
 * The saved order is the Kanban column order. Renaming migrates records that
 * carry the old name; a status still in use cannot be deleted (the API
 * refuses it too, so concurrent edits cannot strand rows).
 */
export function ModuleStatusSettings({
  moduleId,
  title,
  open,
  onOpenChange,
}: {
  moduleId: string;
  /** Heading shown in the sheet. Defaults to "<Module> statuses". */
  title?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const query = useModuleStatuses();
  const facets = useModuleFacets(moduleId);
  const update = useUpdateModuleStatuses();
  const { roleKey } = useAuth();
  const canEdit = roleKey === "company_admin";

  const [rows, setRows] = useState<Row[]>([]);
  const [dirty, setDirty] = useState(false);
  const seq = useRef(0);
  const makeKey = () => `status-row-${(seq.current += 1)}`;

  const configured = query.data?.modules.find((module) => module.id === moduleId);
  const serverStatuses =
    configured && configured.statuses.length > 0 ? configured.statuses : [];
  const serverKey = serverStatuses.join("\u0000");
  const heading = title ?? `${configured?.name ?? moduleId} statuses`;

  const loadRows = () => {
    setRows(serverStatuses.map((value) => ({ key: makeKey(), value, original: value })));
    setDirty(false);
  };

  // Load the saved pipeline each time the drawer opens, so an abandoned edit
  // does not leak into the next visit.
  useEffect(() => {
    if (!open) {
      setDirty(false);
      return;
    }
    loadRows();
    // A fresh open is the only moment that should discard local edits.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // If the catalogue was still loading on open, adopt it once it arrives.
  // While the person is editing, leave their draft alone.
  useEffect(() => {
    if (!open || dirty) return;
    loadRows();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serverKey]);

  const counts = facets.data?.statusCounts ?? {};
  const countFor = (row: Row) => {
    const name = row.original ?? row.value;
    return name ? (counts[name] ?? 0) : 0;
  };

  const move = (index: number, direction: -1 | 1) => {
    setDirty(true);
    setRows((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      const a = next[index];
      const b = next[target];
      if (!a || !b) return current;
      next[index] = b;
      next[target] = a;
      return next;
    });
  };

  const add = () => {
    setDirty(true);
    setRows((current) => [...current, { key: makeKey(), value: "", original: null }]);
  };

  const remove = (row: Row) => {
    const inUse = countFor(row);
    if (inUse > 0) {
      const noun = (configured?.name ?? "record").toLowerCase();
      toast.error(
        `“${row.original ?? row.value}” is used by ${inUse} ${noun}${inUse === 1 ? "" : "s"}. Move those ${noun}${inUse === 1 ? "" : "s"} to another status first.`,
      );
      return;
    }
    setDirty(true);
    setRows((current) => current.filter((entry) => entry.key !== row.key));
  };

  const save = async () => {
    const clean = rows.map((row) => ({ ...row, value: row.value.trim() }));
    if (clean.length === 0) {
      toast.error("Keep at least one status");
      return;
    }
    if (clean.some((row) => !row.value)) {
      toast.error("Every status needs a name");
      return;
    }
    const seen = new Set<string>();
    for (const row of clean) {
      const key = row.value.toLowerCase();
      if (seen.has(key)) {
        toast.error(`“${row.value}” appears twice`);
        return;
      }
      seen.add(key);
    }

    const renames: Record<string, string> = {};
    for (const row of clean) {
      if (row.original && row.original !== row.value) renames[row.original] = row.value;
    }

    try {
      await update.mutateAsync({
        statuses: { [moduleId]: clean.map((row) => row.value) },
        ...(Object.keys(renames).length > 0 ? { renames: { [moduleId]: renames } } : {}),
      });
      toast.success(`${heading} saved`);
      onOpenChange(false);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const pending = update.isPending;

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!pending) onOpenChange(next);
      }}
    >
      <SheetContent className="w-full overflow-y-auto sm:max-w-[460px]">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <ListChecks className="h-4 w-4 text-primary" />
            {heading}
          </SheetTitle>
          <SheetDescription>
            The order here is the Kanban column order. Renaming moves existing records to the new
            name; a status that still has records cannot be deleted.
          </SheetDescription>
        </SheetHeader>

        {query.isError ? (
          <div className="mt-5">
            <Empty text={errorMessage(query.error)} />
          </div>
        ) : (
          <>
            <div className="mt-5 flex items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">
                {rows.length} {rows.length === 1 ? "stage" : "stages"}
              </p>
              {canEdit && (
                <Button size="sm" variant="outline" onClick={add} disabled={pending}>
                  <Plus className="h-4 w-4" />
                  Add Status
                </Button>
              )}
            </div>

            {!canEdit && (
              <p className="mt-3 rounded-[10px] border border-border/70 bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
                Only a company admin can change statuses. You can review the pipeline here.
              </p>
            )}

            <div className="mt-3 space-y-2">
              {rows.map((row, index) => {
                const inUse = countFor(row);
                return (
                  <div
                    key={row.key}
                    className="flex flex-wrap items-center gap-2 rounded-[12px] border border-border/80 bg-muted/20 p-2"
                  >
                    <StatusPill v={row.value || "New"} />
                    <input
                      className="h-9 min-w-[150px] flex-1 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 disabled:opacity-70"
                      value={row.value}
                      placeholder="Status name"
                      disabled={!canEdit || pending}
                      onChange={(event) => {
                        setDirty(true);
                        setRows((current) =>
                          current.map((entry) =>
                            entry.key === row.key
                              ? { ...entry, value: event.target.value }
                              : entry,
                          ),
                        );
                      }}
                    />
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                      {inUse} {inUse === 1 ? "record" : "records"}
                    </span>
                    {canEdit && (
                      <>
                        <IconBtn
                          title="Move up"
                          onClick={() => move(index, -1)}
                          disabled={pending || index === 0}
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </IconBtn>
                        <IconBtn
                          title="Move down"
                          onClick={() => move(index, 1)}
                          disabled={pending || index === rows.length - 1}
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </IconBtn>
                        <IconBtn
                          title="Remove status"
                          onClick={() => remove(row)}
                          disabled={pending}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </IconBtn>
                      </>
                    )}
                  </div>
                );
              })}
              {rows.length === 0 && (
                <p className="rounded-[12px] border border-dashed border-border/80 py-8 text-center text-xs text-muted-foreground">
                  No statuses yet — add the first one.
                </p>
              )}
            </div>

            <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
              These statuses are used by the Kanban board, status tabs, filters and the “Update
              status” actions on this page.
            </p>
          </>
        )}

        <div className="mt-auto pt-6">
          <div className="sticky bottom-0 z-10 flex justify-end gap-2 border-t border-border/70 bg-card pt-4">
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
              {canEdit ? "Cancel" : "Close"}
            </Button>
            {canEdit && (
              <Button onClick={() => void save()} disabled={pending || query.isError}>
                {pending ? "Saving..." : "Save statuses"}
              </Button>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
