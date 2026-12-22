/**
 * TransitionDialog — a real workflow status change dialog.
 *
 * Instead of a blind status dropdown that fails with a generic toast, this
 * fetches the valid transitions from the backend state machine, shows the
 * human what they can actually do, which fields are required, and which roles
 * are allowed. If the user isn't allowed, it tells them who should do it.
 *
 * Used on lead, quotation, booking, finance, support record pages.
 */

import { useCallback, useState, type ReactNode } from "react";
import { ArrowRight, AlertTriangle, User, FileText, Clock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import { NativeSelect, Pill, Stat, Stats } from "@/components/crm/kit";
import {
  useTransitionRules,
  useTransitionApply,
} from "@/lib/api/hooks";
import type { TransitionRule } from "@/lib/api/types";
import { cn } from "@/lib/utils";

const inputCls =
  "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";

function RoleChip({ role }: { role: string }) {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-muted text-xs font-medium text-muted-foreground">
      <User className="h-3 w-3" />
      {role.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
    </span>
  );
}

export interface TransitionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  moduleId: string;
  recordId: string;
  recordName: string;
  currentStatus: string;
  recordExtra: Record<string, unknown> | undefined;
}

export function TransitionDialog({
  open,
  onOpenChange,
  moduleId,
  recordId,
  recordName,
  currentStatus,
  recordExtra,
}: TransitionDialogProps) {
  const [selected, setSelected] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [selectedRule, setSelectedRule] = useState<TransitionRule | null>(null);

  const rulesQuery = useTransitionRules(moduleId, currentStatus, {
    enabled: open,
  });
  const applyMutation = useTransitionApply();

  const rules = rulesQuery.data ?? [];
  const isLoading = rulesQuery.isLoading || applyMutation.isPending;

  const handleRuleSelect = useCallback(
    (rule: TransitionRule) => {
      setSelectedRule(rule);
      setSelected(rule.to);
      const next: Record<string, string> = {};
      for (const f of rule.required ?? []) {
        const existing = recordExtra?.[f];
        next[f] = existing != null ? String(existing) : "";
      }
      setFieldValues(next);
    },
    [recordExtra],
  );

  // Auto-select the first valid rule when dialog opens
  useCallback(() => {
    if (open && rules.length > 0 && !selectedRule) {
      handleRuleSelect(rules[0] as TransitionRule);
    }
  }, [open, rules, selectedRule, handleRuleSelect]);

  const missingFields = (rule: TransitionRule): string[] => {
    const missing: string[] = [];
    for (const f of rule.required ?? []) {
      const v = fieldValues[f];
      if (v === undefined || v === "") missing.push(f);
    }
    return missing;
  };

  const handleApply = async () => {
    if (!selectedRule) return;
    const missing = missingFields(selectedRule);
    if (missing.length > 0) {
      toast.error(`Please fill in: ${missing.join(", ")}`);
      return;
    }
    try {
      await applyMutation.mutateAsync({
        moduleId,
        recordId,
        toStatus: selectedRule.to,
        ...(notes ? { notes } : {}),
      });
      onOpenChange(false);
      setSelected("");
      setNotes("");
      setFieldValues({});
      setSelectedRule(null);
      toast.success(`Status changed to ${selectedRule.to}`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not change status",
      );
    }
  };

  if (rules.length === 0) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm" disabled>
            No valid transition
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>No valid next status</DialogTitle>
            <DialogDescription>
              "{currentStatus}" is a terminal status for this record. No
              further transitions are defined.
            </DialogDescription>
          </DialogHeader>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            OK
          </Button>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="h-8 px-3">
          Change Status
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Change Status — {recordName}</DialogTitle>
          <DialogDescription>
            Current status:{" "}
            <span className="font-medium">{currentStatus}</span>
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 p-4">
          <div className="border rounded-lg p-3 bg-muted/50">
            <p className="mb-2 text-xs font-semibold text-muted-foreground">
              Valid next statuses
            </p>
            <div className="flex flex-wrap gap-2">
              {rules.map((rule) => (
                <button
                  key={rule.to}
                  onClick={() => handleRuleSelect(rule)}
                  className={cn(
                    "px-3 py-2 rounded-md text-sm border transition-colors",
                    selected === rule.to
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-input text-foreground border-input hover:bg-muted",
                  )}
                >
                  {rule.to}
                </button>
              ))}
            </div>
          </div>

          {selectedRule && (
            <>
              <div className="space-y-2">
                <p className="text-xs font-medium">Role required:</p>
                <div className="flex flex-wrap gap-2">
                  {selectedRule.roles.length > 0 ? (
                    selectedRule.roles.map((r: string) => (
                      <RoleChip key={r} role={r} />
                    ))
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      Any authenticated user
                    </span>
                  )}
                </div>
              </div>

              {selectedRule.required && selectedRule.required.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium">Required fields:</p>
                  <div className="space-y-2">
                    {selectedRule.required.map((f: string) => (
                      <div key={f} className="space-y-1">
                        <label className="text-sm font-medium">
                          {f.replace(/_/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase())}{" "}
                          <span className="text-destructive">*</span>
                        </label>
                        <input
                          type="text"
                          value={fieldValues[f] ?? ""}
                          onChange={(e) =>
                            setFieldValues({ ...fieldValues, [f]: e.target.value })
                          }
                          placeholder={`Enter ${f}...`}
                          className={inputCls}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-sm font-medium">Remark (optional)</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  placeholder="Add a remark about this status change..."
                  className={inputCls}
                />
              </div>

              {selectedRule.createsTask && (
                <div className="flex items-start gap-2 rounded-md bg-muted/50 p-3 mt-2">
                  <Clock className="h-4 w-4 shrink-0 mt-0.5 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">Follow-up task will be created</p>
                    <p className="text-xs text-muted-foreground">
                      {selectedRule.taskTitle || "Auto-created follow-up"}
                    </p>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
        <div className="flex justify-end gap-2 pt-4 border-t">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            onClick={handleApply}
            disabled={
              isLoading ||
              !selectedRule ||
              missingFields(selectedRule).length > 0
            }
          >
            {isLoading ? "Changing…" : `Change to ${selectedRule?.to}`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export interface TransitionButtonProps {
  moduleId: string;
  recordId: string;
  recordName: string;
  currentStatus: string;
  recordExtra: Record<string, unknown> | undefined;
  label?: string;
  icon?: ReactNode;
}

export function TransitionButton({
  moduleId,
  recordId,
  recordName,
  currentStatus,
  recordExtra,
  label = "Change Status",
  icon,
}: TransitionButtonProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)} className="h-8 px-3">
        {icon && <span className="mr-2 h-3.5 w-3.5">{icon}</span>}
        {label}
      </Button>
      <TransitionDialog
        open={open}
        onOpenChange={setOpen}
        moduleId={moduleId}
        recordId={recordId}
        recordName={recordName}
        currentStatus={currentStatus}
        recordExtra={recordExtra}
      />
    </>
  );
}
