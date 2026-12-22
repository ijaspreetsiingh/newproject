import { createFileRoute } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import {
  Hash,
  Plus,
  Search,
  Tag,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useCreateTag, useDeleteTag, useTags, useUpdateTag } from "@/lib/api/hooks";
import { numericId } from "@/lib/api/adapters";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  Card,
  DataTablePro,
  DescriptionList,
  FilterBar,
  meta,
  NativeSelect,
  PageHeader,
  Pill,
  SearchBox,
  Stat,
  Stats,
  StatusPill,
  TabBar,
  type ProCol,
} from "@/components/crm/kit";

export const Route = createFileRoute("/tags")({
  head: () => meta("Tags Management", "Manage tags across leads, contacts, companies and packages."),
  component: Tags,
});

/* ------------------------------------------------------------------ */
/* Types & mock data                                                   */
/* ------------------------------------------------------------------ */

type TagType = "Lead" | "Contact" | "Company" | "Package" | "General";
type TagStatus = "Active" | "Inactive";

type TagItem = {
  id: number;
  backendId?: string;
  name: string;
  type: TagType;
  color: string;
  count: number;
  status: TagStatus;
  created: string;
};

const TAGS: TagItem[] = [
  { id: 1, name: "VIP", type: "Contact", color: "violet", count: 12, status: "Active", created: "2026-10-01" },
  { id: 2, name: "Corporate", type: "Company", color: "blue", count: 8, status: "Active", created: "2026-10-01" },
  { id: 3, name: "High Budget", type: "Lead", color: "green", count: 15, status: "Active", created: "2026-10-05" },
  { id: 4, name: "Honeymoon", type: "Lead", color: "pink", count: 9, status: "Active", created: "2026-10-05" },
  { id: 5, name: "Family", type: "Lead", color: "orange", count: 11, status: "Active", created: "2026-10-08" },
  { id: 6, name: "Group", type: "Package", color: "blue", count: 6, status: "Active", created: "2026-10-10" },
  { id: 7, name: "Repeat", type: "Contact", color: "green", count: 7, status: "Active", created: "2026-10-12" },
  { id: 8, name: "Referral", type: "Lead", color: "violet", count: 5, status: "Active", created: "2026-10-15" },
  { id: 9, name: "Prospect", type: "Company", color: "orange", count: 3, status: "Active", created: "2026-10-18" },
  { id: 10, name: "Archived", type: "General", color: "gray", count: 2, status: "Inactive", created: "2026-10-20" },
];

const TAG_TYPES: TagType[] = ["Lead", "Contact", "Company", "Package", "General"];

function emptyTag(): TagItem {
  return { id: 0, name: "", type: "General", color: "blue", count: 0, status: "Active", created: new Date().toISOString().slice(0, 10) };
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

function Tags() {
  const [tab, setTab] = useState<"Tag List" | "Add Tag" | "Usage">("Tag List");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All types");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const tagsQuery = useTags();
  const createTag = useCreateTag();
  const updateTag = useUpdateTag();
  const deleteTag = useDeleteTag();
  const rows: TagItem[] = (tagsQuery.data ?? []).map((t) => ({ ...t, id: numericId(t.id), backendId: t.id }));
  const [selected, setSelected] = useState<TagItem | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<TagItem>(emptyTag());
  const [editing, setEditing] = useState<TagItem | null>(null);

  const filtered = rows.filter((t) => {
    if (typeFilter !== "All types" && t.type !== typeFilter) return false;
    if (statusFilter !== "All statuses" && t.status !== statusFilter) return false;
    if (search && !`${t.name} ${t.type}`.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const stats = {
    total: rows.length,
    active: rows.filter((t) => t.status === "Active").length,
    usage: rows.reduce((s, t) => s + t.count, 0),
    types: new Set(rows.map((t) => t.type)).size,
  };

  const saveTag = () => {
    if (!draft.name.trim()) { toast.error("Tag name is required"); return; }
    if (editing) {
      if (!editing.backendId) return;
      updateTag.mutate({ id: editing.backendId, input: { name: draft.name.trim(), type: draft.type, color: draft.color, status: draft.status } }, { onSuccess: () => { toast.success(`Tag "${draft.name}" updated`); setCreating(false); setEditing(null); setDraft(emptyTag()); setTab("Tag List"); }, onError: (e) => toast.error(e instanceof Error ? e.message : "Could not update tag") });
    } else {
      createTag.mutate({ name: draft.name.trim(), type: draft.type, color: draft.color, status: draft.status }, { onSuccess: () => { toast.success(`Tag "${draft.name}" created`); setCreating(false); setDraft(emptyTag()); setTab("Tag List"); }, onError: (e) => toast.error(e instanceof Error ? e.message : "Could not create tag") });
    }
  };

  const openCreate = () => {
    setEditing(null);
    setDraft(emptyTag());
    setCreating(true);
    setTab("Add Tag");
  };

  const openEdit = (t: TagItem) => {
    setEditing(t);
    setDraft({ ...t });
    setCreating(true);
    setTab("Add Tag");
  };

  const remove = (t: TagItem) => {
    if (!t.backendId) return;
    deleteTag.mutate(t.backendId, { onSuccess: () => { if (selected?.id === t.id) setSelected(null); toast.success(`Tag "${t.name}" deleted`); }, onError: (e) => toast.error(e instanceof Error ? e.message : "Could not delete tag") });
  };

  const cols: ProCol<TagItem>[] = [
    { key: "name", label: "Tag", render: (t) => (
      <div className="flex items-center gap-2">
        <Tag className="h-4 w-4 text-muted-foreground" />
        <span className="font-medium">{t.name}</span>
      </div>
    ), sortValue: (t) => t.name },
    { key: "type", label: "Type", render: (t) => <Pill tone="blue">{t.type}</Pill>, sortValue: (t) => t.type },
    { key: "color", label: "Color", render: (t) => <Pill tone={t.color as "blue"}>{t.color}</Pill>, sortValue: (t) => t.color },
    { key: "count", label: "Usage", render: (t) => <span className="text-sm">{t.count}</span>, sortValue: (t) => t.count, align: "right" },
    { key: "status", label: "Status", render: (t) => <StatusPill v={t.status} />, sortValue: (t) => t.status },
    { key: "actions", label: "Actions", render: (t) => (
      <div className="flex items-center gap-1">
        <Button size="sm" variant="ghost" onClick={() => openEdit(t)}><Tag className="h-3.5 w-3.5" /></Button>
        <Button size="sm" variant="ghost" onClick={() => { if (window.confirm(`Delete tag "${t.name}"?`)) remove(t); }}><Trash2 className="h-3.5 w-3.5" /></Button>
      </div>
    ) },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Tags Management" subtitle={`${rows.length} tags · ${stats.active} active · ${stats.usage} total usages · ${stats.types} types`}
        actions={<Button size="sm" onClick={openCreate}><Plus className="h-4 w-4" />New Tag</Button>} />

      <Stats>
        <Stat label="Total Tags" value={stats.total} sub="All tags" icon={<Tag className="h-5 w-5" />} tone="blue" />
        <Stat label="Active" value={stats.active} sub="In use" icon={<Tag className="h-5 w-5" />} tone="green" />
        <Stat label="Total Usage" value={stats.usage} sub="Across records" icon={<Hash className="h-5 w-5" />} tone="violet" />
        <Stat label="Tag Types" value={stats.types} sub="Categories" icon={<Tag className="h-5 w-5" />} tone="orange" />
      </Stats>

      <TabBar tabs={["Tag List", "Add Tag", "Usage"]} value={tab} onChange={(v) => setTab(v as typeof tab)} />

      {tagsQuery.isLoading && <Card><p className="text-sm text-muted-foreground">Loading tags…</p></Card>}
      {tagsQuery.isError && <Card><p className="text-sm text-destructive">{tagsQuery.error instanceof Error ? tagsQuery.error.message : "Could not load tags."}</p></Card>}

      {tab === "Tag List" && (
        <>
          <FilterBar right={
            <div className="flex flex-wrap items-center gap-2">
              <NativeSelect value={typeFilter} onChange={setTypeFilter} options={["All types", ...TAG_TYPES]} placeholder="Type" />
              <NativeSelect value={statusFilter} onChange={setStatusFilter} options={["All statuses", "Active", "Inactive"]} placeholder="Status" />
            </div>
          }>
            <SearchBox placeholder="Search tags…" value={search} onChange={setSearch} />
          </FilterBar>
          <DataTablePro<TagItem> cols={cols} rows={filtered} getRowId={(t) => t.id} selectable={false} onRowClick={(t) => setSelected(t)} label="tags" total={filtered.length} empty="No tags found." />
        </>
      )}

      {tab === "Add Tag" && (
        <Card title={editing ? `Edit Tag — ${editing.name}` : "Add New Tag"}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Tag Name *"><input className={inputCls} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="e.g. VIP" /></Field>
            <Field label="Type"><NativeSelect value={draft.type} onChange={(v) => setDraft({ ...draft, type: v as TagType })} options={TAG_TYPES} /></Field>
            <Field label="Color"><NativeSelect value={draft.color} onChange={(v) => setDraft({ ...draft, color: v })} options={["blue", "green", "orange", "red", "violet", "gray", "pink"]} /></Field>
            <Field label="Status"><NativeSelect value={draft.status} onChange={(v) => setDraft({ ...draft, status: v as TagStatus })} options={["Active", "Inactive"]} /></Field>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => { setCreating(false); setEditing(null); setDraft(emptyTag()); setTab("Tag List"); }}>Cancel</Button>
            <Button onClick={saveTag}>{editing ? "Save Changes" : "Create Tag"}</Button>
          </div>
        </Card>
      )}

      {tab === "Usage" && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TAG_TYPES.map((type) => (
            <Card key={type} title={`${type} Tags`}>
              <div className="space-y-2">
                {rows.filter((t) => t.type === type).map((t) => (
                  <div key={t.id} className="flex items-center justify-between rounded-lg border p-2">
                    <div className="flex items-center gap-2">
                      <Tag className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium">{t.name}</span>
                    </div>
                    <Pill tone="blue">{t.count} used</Pill>
                  </div>
                ))}
                {rows.filter((t) => t.type === type).length === 0 && <p className="text-sm text-muted-foreground">No tags</p>}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Detail sheet */}
      <Sheet open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent className="w-full sm:max-w-[420px] overflow-y-auto">
          {selected && (
            <>
              <SheetHeader><SheetTitle>{selected.name}</SheetTitle></SheetHeader>
              <div className="mt-4 space-y-3">
                <DescriptionList items={[
                  { label: "Type", value: selected.type },
                  { label: "Color", value: selected.color },
                  { label: "Usage Count", value: selected.count },
                  { label: "Status", value: selected.status },
                  { label: "Created", value: selected.created },
                ]} cols={1} />
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => openEdit(selected)}>Edit</Button>
                  <Button size="sm" variant="outline" onClick={() => remove(selected)}>Delete</Button>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

const inputCls = "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <label className="text-xs font-medium text-muted-foreground">{label}</label>
      {children}
    </div>
  );
}
