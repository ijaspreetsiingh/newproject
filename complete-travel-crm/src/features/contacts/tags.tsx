/**
 * Tags management — CRUD for the contact/company tag cloud with live usage
 * counts derived from contacts and companies.
 */
import { useMemo, useState } from "react";
import { Tag as TagIcon, Plus, Trash2, Pencil, Search } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Stat, Stats, SearchBox, FilterBar, Pill } from "@/components/crm/kit";
import { TAGS, TAG_NAMES, CONTACTS, COMPANIES } from "./data";
import { type Tag } from "./types";
import { inputCls, Field, FieldRow, FormSheet, nextId, Card as FCard } from "./shared";

const TONE_OPTIONS = ["blue", "green", "red", "orange", "violet", "gray"];

function emptyTag(): Tag {
  return { id: 0, name: "", tone: "blue", usage: 0 };
}

export function TagsTab() {
  const [rows, setRows] = useState<Tag[]>(TAGS);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Tag | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<Tag>(emptyTag());

  // Live usage = contacts + companies tagged with this tag name
  const usageByTag = useMemo(() => {
    const map = new Map<string, number>();
    CONTACTS.forEach((c) => c.tags.forEach((t) => map.set(t, (map.get(t) ?? 0) + 1)));
    COMPANIES.forEach((c) => c.tags.forEach((t) => map.set(t, (map.get(t) ?? 0) + 1)));
    return map;
  }, []);

  const filtered = rows.filter((t) => !search || t.name.toLowerCase().includes(search.toLowerCase()));

  const stats = {
    total: rows.length,
    used: rows.filter((t) => (usageByTag.get(t.name) ?? 0) > 0).length,
    totalUsage: rows.reduce((s, t) => s + (usageByTag.get(t.name) ?? 0), 0),
    mostUsed: [...rows].sort((a, b) => (usageByTag.get(b.name) ?? 0) - (usageByTag.get(a.name) ?? 0))[0]?.name ?? "—",
  };

  function openCreate() { setEditing(null); setDraft(emptyTag()); setCreating(true); }
  function openEdit(t: Tag) { setEditing(t); setDraft({ ...t }); setCreating(true); }
  function save() {
    if (!draft.name.trim()) { toast.error("Tag name is required"); return; }
    if (editing) {
      setRows((prev) => prev.map((t) => (t.id === editing.id ? { ...draft, id: editing.id } : t)));
      toast.success(`Tag "${draft.name}" updated`);
    } else {
      if (TAG_NAMES.includes(draft.name)) { toast.error("Tag already exists"); return; }
      setRows((prev) => [...prev, { ...draft, id: nextId(rows) }]);
      toast.success(`Tag "${draft.name}" created`);
    }
    setCreating(false); setEditing(null); setDraft(emptyTag());
  }
  function remove(t: Tag) {
    setRows((prev) => prev.filter((x) => x.id !== t.id));
    toast.success(`Tag "${t.name}" deleted`);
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
        <Stat label="Assignments" value={stats.totalUsage} sub="Across contacts & companies" icon={<TagIcon className="h-5 w-5" />} tone="violet" />
        <Stat label="Most Used" value={stats.mostUsed} sub="Top tag" icon={<TagIcon className="h-5 w-5" />} tone="orange" />
      </Stats>
      <FilterBar><SearchBox placeholder="Search tags…" value={search} onChange={setSearch} /></FilterBar>

      <FCard title="Tag Cloud">
        <div className="flex flex-wrap gap-2">
          {filtered.map((t) => {
            const usage = usageByTag.get(t.name) ?? 0;
            return (
              <div key={t.id} className="group flex items-center gap-2 rounded-[10px] border border-input bg-card px-3 py-2">
                <Pill tone={t.tone as "blue"}>{t.name}</Pill>
                <span className="text-xs text-muted-foreground">{usage} uses</span>
                <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                  <button className="grid h-6 w-6 place-items-center rounded hover:bg-accent" onClick={() => openEdit(t)} title="Edit"><Pencil className="h-3 w-3" /></button>
                  <button className="grid h-6 w-6 place-items-center rounded hover:bg-accent" onClick={() => remove(t)} title="Delete"><Trash2 className="h-3 w-3" /></button>
                </div>
              </div>
            );
          })}
          {filtered.length === 0 && <p className="py-4 text-sm text-muted-foreground">No tags found.</p>}
        </div>
      </FCard>

      <FCard title="Tag List">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-3 py-2.5 font-semibold">Tag</th>
                <th className="px-3 py-2.5 font-semibold">Color</th>
                <th className="px-3 py-2.5 text-center font-semibold">Contact Uses</th>
                <th className="px-3 py-2.5 text-center font-semibold">Company Uses</th>
                <th className="px-3 py-2.5 text-center font-semibold">Total</th>
                <th className="px-3 py-2.5 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((t) => {
                const cUses = CONTACTS.filter((c) => c.tags.includes(t.name)).length;
                const coUses = COMPANIES.filter((c) => c.tags.includes(t.name)).length;
                return (
                  <tr key={t.id} className="border-t hover:bg-muted/40">
                    <td className="px-3 py-2.5"><Pill tone={t.tone as "blue"}>{t.name}</Pill></td>
                    <td className="px-3 py-2.5"><span className="text-xs capitalize text-muted-foreground">{t.tone}</span></td>
                    <td className="px-3 py-2.5 text-center">{cUses}</td>
                    <td className="px-3 py-2.5 text-center">{coUses}</td>
                    <td className="px-3 py-2.5 text-center font-semibold">{cUses + coUses}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center justify-end gap-1">
                        <button className="grid h-7 w-7 place-items-center rounded-md border hover:bg-accent" onClick={() => openEdit(t)} title="Edit"><Pencil className="h-3.5 w-3.5" /></button>
                        <button className="grid h-7 w-7 place-items-center rounded-md border hover:bg-accent" onClick={() => remove(t)} title="Delete"><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </FCard>

      <FormSheet open={creating} onOpenChange={setCreating} title={editing ? `Edit Tag — ${editing.name}` : "New Tag"} onSave={save}>
        <FCard title="Details">
          <div className="grid gap-3">
            <Field label="Tag Name *"><input className={inputCls} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="VIP" /></Field>
            <Field label="Color">
              <div className="flex flex-wrap gap-2">
                {TONE_OPTIONS.map((tone) => (
                  <button key={tone} type="button" onClick={() => setDraft({ ...draft, tone })} className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium capitalize ${draft.tone === tone ? "border-primary ring-2 ring-ring/30" : ""}`}>
                    <span className={`inline-block h-3 w-3 rounded-full ${tone === "blue" ? "bg-primary" : tone === "green" ? "bg-success" : tone === "red" ? "bg-destructive" : tone === "orange" ? "bg-warning" : tone === "violet" ? "bg-violet" : "bg-muted-foreground"}`} />
                    {tone}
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
