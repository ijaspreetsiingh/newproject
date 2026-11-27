/**
 * Tags management — CRUD for the contact/company tag cloud, backed by the
 * organisation's `/tags` API. Usage counts are computed server-side: the
 * backend counts how many records carry each tag.
 */
import { useState } from "react";
import { Tag as TagIcon, Plus, Trash2, Pencil } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Stat, Stats, SearchBox, FilterBar, Pill } from "@/components/crm/kit";
import { useCreateTag, useDeleteTag, useTags, useUpdateTag, type TagDto } from "@/lib/api/hooks";
import { inputCls, Field, FormSheet, Card as FCard } from "./shared";

const TYPES: TagDto["type"][] = ["Lead", "Contact", "Company", "Package", "General"];
const COLORS = ["blue", "green", "red", "orange", "violet", "gray", "pink"];
const STATUSES: TagDto["status"][] = ["Active", "Inactive"];

type Draft = { name: string; type: TagDto["type"]; color: string; status: TagDto["status"] };

function emptyDraft(): Draft {
  return { name: "", type: "General", color: "blue", status: "Active" };
}

export function TagsTab() {
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<TagDto | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<Draft>(emptyDraft());

  const tagsQuery = useTags();
  const createTag = useCreateTag();
  const updateTag = useUpdateTag();
  const deleteTag = useDeleteTag();
  const rows = tagsQuery.data ?? [];

  const filtered = rows.filter((t) => !search || t.name.toLowerCase().includes(search.toLowerCase()));

  const stats = {
    total: rows.length,
    used: rows.filter((t) => t.count > 0).length,
    totalUsage: rows.reduce((s, t) => s + t.count, 0),
    mostUsed: [...rows].sort((a, b) => b.count - a.count)[0]?.name ?? "—",
  };

  function openCreate() { setEditing(null); setDraft(emptyDraft()); setCreating(true); }
  function openEdit(t: TagDto) {
    setEditing(t);
    setDraft({ name: t.name, type: t.type, color: t.color, status: t.status });
    setCreating(true);
  }

  function save() {
    const name = draft.name.trim();
    if (!name) { toast.error("Tag name is required"); return; }
    const done = (message: string) => {
      toast.success(message);
      setCreating(false);
      setEditing(null);
      setDraft(emptyDraft());
    };
    const failed = (e: unknown) => toast.error(e instanceof Error ? e.message : "Could not save tag");
    if (editing) {
      updateTag.mutate(
        { id: editing.id, input: { name, type: draft.type, color: draft.color, status: draft.status } },
        { onSuccess: () => done(`Tag "${name}" updated`), onError: failed },
      );
    } else {
      createTag.mutate(
        { name, type: draft.type, color: draft.color, status: draft.status },
        { onSuccess: () => done(`Tag "${name}" created`), onError: failed },
      );
    }
  }

  function remove(t: TagDto) {
    deleteTag.mutate(t.id, {
      onSuccess: () => toast.success(`Tag "${t.name}" deleted`),
      onError: (e) => toast.error(e instanceof Error ? e.message : "Could not delete tag"),
    });
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Tags"
        subtitle={`${rows.length} tags · ${stats.used} in use · ${stats.totalUsage} total assignments`}
        actions={<button className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors hover:bg-primary/90" onClick={openCreate}><Plus className="h-4 w-4" />New Tag</button>}
      />
      <Stats>
        <Stat label="Total Tags" value={stats.total} sub="Defined" icon={<TagIcon className="h-5 w-5" />} tone="blue" />
        <Stat label="In Use" value={stats.used} sub="Has assignments" icon={<TagIcon className="h-5 w-5" />} tone="green" />
        <Stat label="Assignments" value={stats.totalUsage} sub="Across all records" icon={<TagIcon className="h-5 w-5" />} tone="violet" />
        <Stat label="Most Used" value={stats.mostUsed} sub="Top tag" icon={<TagIcon className="h-5 w-5" />} tone="orange" />
      </Stats>
      <FilterBar><SearchBox placeholder="Search tags…" value={search} onChange={setSearch} /></FilterBar>

      {tagsQuery.isLoading && <FCard title="Tags"><p className="py-2 text-sm text-muted-foreground">Loading tags…</p></FCard>}
      {tagsQuery.isError && <FCard title="Tags"><p className="py-2 text-sm text-destructive">{tagsQuery.error instanceof Error ? tagsQuery.error.message : "Could not load tags."}</p></FCard>}

      {!tagsQuery.isLoading && !tagsQuery.isError && (
        <>
          <FCard title="Tag Cloud">
            <div className="flex flex-wrap gap-2">
              {filtered.map((t) => (
                <div key={t.id} className="group flex items-center gap-2 rounded-[10px] border border-input bg-card px-3 py-2">
                  <Pill tone={t.color as "blue"}>{t.name}</Pill>
                  <span className="text-xs text-muted-foreground">{t.count} uses</span>
                  <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                    <button className="grid h-6 w-6 place-items-center rounded hover:bg-accent" onClick={() => openEdit(t)} title="Edit"><Pencil className="h-3 w-3" /></button>
                    <button className="grid h-6 w-6 place-items-center rounded hover:bg-accent" onClick={() => remove(t)} title="Delete"><Trash2 className="h-3 w-3" /></button>
                  </div>
                </div>
              ))}
              {filtered.length === 0 && <p className="py-4 text-sm text-muted-foreground">No tags found.</p>}
            </div>
          </FCard>

          <FCard title="Tag List">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2.5 font-semibold">Tag</th>
                    <th className="px-3 py-2.5 font-semibold">Type</th>
                    <th className="px-3 py-2.5 font-semibold">Color</th>
                    <th className="px-3 py-2.5 font-semibold">Status</th>
                    <th className="px-3 py-2.5 text-center font-semibold">Usage</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((t) => (
                    <tr key={t.id} className="border-t hover:bg-muted/40">
                      <td className="px-3 py-2.5"><Pill tone={t.color as "blue"}>{t.name}</Pill></td>
                      <td className="px-3 py-2.5 text-muted-foreground">{t.type}</td>
                      <td className="px-3 py-2.5"><span className="text-xs capitalize text-muted-foreground">{t.color}</span></td>
                      <td className="px-3 py-2.5">
                        <span className={`text-xs font-medium ${t.status === "Active" ? "text-success" : "text-muted-foreground"}`}>{t.status}</span>
                      </td>
                      <td className="px-3 py-2.5 text-center font-semibold">{t.count}</td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center justify-end gap-1">
                          <button className="grid h-7 w-7 place-items-center rounded-md border hover:bg-accent" onClick={() => openEdit(t)} title="Edit"><Pencil className="h-3.5 w-3.5" /></button>
                          <button className="grid h-7 w-7 place-items-center rounded-md border hover:bg-accent" onClick={() => remove(t)} title="Delete"><Trash2 className="h-3.5 w-3.5" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr><td colSpan={6} className="px-3 py-6 text-center text-sm text-muted-foreground">No tags found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </FCard>
        </>
      )}

      <FormSheet open={creating} onOpenChange={setCreating} title={editing ? `Edit Tag — ${editing.name}` : "New Tag"} onSave={save}>
        <FCard title="Details">
          <div className="grid gap-3">
            <Field label="Tag Name *"><input className={inputCls} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="VIP" /></Field>
            <Field label="Type">
              <select className={inputCls} value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value as TagDto["type"] })}>
                {TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
              </select>
            </Field>
            <Field label="Status">
              <select className={inputCls} value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value as TagDto["status"] })}>
                {STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
              </select>
            </Field>
            <Field label="Color">
              <div className="flex flex-wrap gap-2">
                {COLORS.map((color) => (
                  <button key={color} type="button" onClick={() => setDraft({ ...draft, color })} className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium capitalize ${draft.color === color ? "border-primary ring-2 ring-ring/30" : ""}`}>
                    <span className={`inline-block h-3 w-3 rounded-full ${color === "blue" ? "bg-primary" : color === "green" ? "bg-success" : color === "red" ? "bg-destructive" : color === "orange" ? "bg-warning" : color === "violet" ? "bg-violet" : color === "pink" ? "bg-pink" : "bg-muted-foreground"}`} />
                    {color}
                  </button>
                ))}
              </div>
            </Field>
          </div>
        </FCard>
      </FormSheet>
    </div>
  );
}
