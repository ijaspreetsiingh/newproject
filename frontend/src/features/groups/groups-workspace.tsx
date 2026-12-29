import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, RefreshCw, Trash2, Users } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, Empty, Pill, Stat, Stats, StatusPill, TabBar } from "@/components/crm/kit";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/auth";
import { useHotelAllotments, useModuleRecords } from "@/lib/api/hooks";
import { ModuleRecordsWorkspace } from "@/features/modules/module-records";

const inputCls =
  "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15";

type GroupMember = {
  id: string;
  name: string;
  email: string;
  phone: string;
  passport: string;
  passportExpiry: string;
  nationality: string;
  dateOfBirth: string;
  travellerType: string;
  roomType: string;
  roomNumber: string;
  sharingWith: string;
  bedPreference: string;
  dietary: string;
  emergencyContact: string;
  status: string;
  notes: string;
};

type MembersResponse = {
  items: GroupMember[];
  summary: {
    delegates: number;
    confirmed: number;
    pending: number;
    cancelled: number;
    rooms: number;
    unassigned: number;
    passportsMissing: number;
  };
};

type RoomingResponse = {
  group: { id: string; reference: string; name: string; destination: string; date: string; status: string };
  rooms: Array<{
    roomNumber: string;
    roomType: string;
    guests: Array<{ name: string; passport: string; dietary: string; bedPreference: string; age: string }>;
  }>;
  unassigned: string[];
};

type ManifestResponse = {
  group: { reference: string; name: string; destination: string; date: string; status: string; notes: string };
  generatedAt: string;
  travellers: Array<{
    name: string;
    passport: string;
    nationality: string;
    dateOfBirth: string;
    phone: string;
    room: string;
    roomType: string;
    status: string;
    dietary: string;
    emergencyContact: string;
    notes: string;
  }>;
  counts: { total: number; confirmed: number; withoutPassport: number };
};

type RoomBlock = {
  id: string;
  allotmentId: string;
  hotelName: string;
  roomType: string;
  roomsHeld: number;
  notes: string;
  linkedAt: string;
  allotment: {
    id: string;
    hotelName: string;
    city: string;
    roomType: string;
    mealPlan: string;
    contractFrom: string;
    contractTo: string;
    totalRooms: number;
    usedRooms: number;
    availableRooms: number;
    status: string;
  } | null;
};

type GroupsTab = "Delegates & Rooms" | "Rooming List" | "Manifest" | "Room Blocks" | "Group Records";

export function GroupsWorkspace() {
  const qc = useQueryClient();
  const groupsQuery = useModuleRecords("groups", { page: 1, pageSize: 100, sort: "updatedAt", order: "desc" });
  const groups = groupsQuery.data?.items ?? [];
  const [selectedId, setSelectedId] = useState("");
  const [tab, setTab] = useState<GroupsTab>("Delegates & Rooms");

  useEffect(() => {
    if (!selectedId && groups.length > 0) setSelectedId(groups[0]!.id);
  }, [groups, selectedId]);

  const group = groups.find((g) => g.id === selectedId);

  const membersQuery = useQuery({
    queryKey: ["groups", selectedId, "members"],
    queryFn: () => api.get<MembersResponse>(`/groups/${selectedId}/members`),
    enabled: Boolean(selectedId),
  });
  const roomingQuery = useQuery({
    queryKey: ["groups", selectedId, "rooming"],
    queryFn: () => api.get<RoomingResponse>(`/groups/${selectedId}/rooming`),
    enabled: Boolean(selectedId) && tab === "Rooming List",
  });
  const manifestQuery = useQuery({
    queryKey: ["groups", selectedId, "manifest"],
    queryFn: () => api.get<ManifestResponse>(`/groups/${selectedId}/manifest`),
    enabled: Boolean(selectedId) && tab === "Manifest",
  });
  const blocksQuery = useQuery({
    queryKey: ["groups", selectedId, "room-blocks"],
    queryFn: () => api.get<RoomBlock[]>(`/groups/${selectedId}/room-blocks`),
    enabled: Boolean(selectedId) && tab === "Room Blocks",
  });
  const allotmentsQuery = useHotelAllotments();
  const allotments = (allotmentsQuery.data?.items ?? []).filter(
    (a) => a.status === "Open" && a.availableRooms > 0,
  );

  const refreshGroup = () => {
    void qc.invalidateQueries({ queryKey: ["groups"] });
  };

  const addMember = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      api.post(`/groups/${selectedId}/members`, payload),
    onSuccess: () => {
      toast.success("Delegate added");
      refreshGroup();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const deleteMember = useMutation({
    mutationFn: (memberId: string) => api.delete(`/groups/members/${memberId}`),
    onSuccess: () => {
      toast.success("Delegate removed");
      refreshGroup();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const autoRooms = useMutation({
    mutationFn: () => api.post<{ assigned: number; rooms: number }>(`/groups/${selectedId}/auto-rooms`, {}),
    onSuccess: (result) => {
      toast.success(`Assigned ${result.assigned} delegates into ${result.rooms} rooms`);
      refreshGroup();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const addBlock = useMutation({
    mutationFn: (payload: { allotmentId: string; roomsHeld: number; notes: string }) =>
      api.post(`/groups/${selectedId}/room-blocks`, payload),
    onSuccess: () => {
      toast.success("Room block linked to group");
      refreshGroup();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const removeBlock = useMutation({
    mutationFn: (blockId: string) => api.delete(`/groups/${selectedId}/room-blocks/${blockId}`),
    onSuccess: () => {
      toast.success("Room block released");
      refreshGroup();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const [memberDraft, setMemberDraft] = useState({
    name: "",
    phone: "",
    passport: "",
    roomType: "Double",
    roomNumber: "",
    sharingWith: "",
  });
  const [blockDraft, setBlockDraft] = useState({ allotmentId: "", roomsHeld: "1", notes: "" });

  const members = membersQuery.data?.items ?? [];
  const summary = membersQuery.data?.summary;

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="flex flex-wrap items-end gap-3">
          <label className="min-w-[260px] flex-1 space-y-1">
            <span className="text-xs font-medium text-muted-foreground">Select group</span>
            <select
              className={inputCls}
              value={selectedId}
              onChange={(event) => setSelectedId(event.target.value)}
            >
              <option value="">{groupsQuery.isLoading ? "Loading groups..." : "Choose a group"}</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.reference} - {g.name} ({g.destination || "No destination"})
                </option>
              ))}
            </select>
          </label>
          <Button variant="outline" size="sm" onClick={refreshGroup}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
        </div>
        {group ? (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Pill tone="blue">{group.status || "Group"}</Pill>
            <span>{group.destination || "No destination"}</span>
            <span>{group.date || "No date"}</span>
            {group.owner ? <span>Owner: {group.owner}</span> : null}
          </div>
        ) : null}
        {!groupsQuery.isLoading && groups.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            No group records yet. Create one in the Group Records tab, then manage its delegates here.
          </p>
        ) : null}
      </Card>

      <TabBar
        tabs={["Delegates & Rooms", "Rooming List", "Manifest", "Room Blocks", "Group Records"]}
        value={tab}
        onChange={(next) => setTab(next as GroupsTab)}
      />

      {tab === "Group Records" ? (
        <ModuleRecordsWorkspace moduleId="groups" embedded />
      ) : selectedId ? (
        <>
          <Stats>
            <Stat label="Delegates" value={summary?.delegates ?? 0} sub="All travellers" tone="blue" icon={<Users className="h-5 w-5" />} />
            <Stat label="Confirmed" value={summary?.confirmed ?? 0} sub="Ready to travel" tone="green" />
            <Stat label="Rooms" value={summary?.rooms ?? 0} sub="Assigned" tone="violet" />
            <Stat label="Unassigned / Missing passport" value={`${summary?.unassigned ?? 0} / ${summary?.passportsMissing ?? 0}`} sub="Needs attention" tone="orange" />
          </Stats>

          {tab === "Delegates & Rooms" && (
            <div className="space-y-4">
              <Card title="Add delegate">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
                  <input className={inputCls} placeholder="Full name *" value={memberDraft.name} onChange={(e) => setMemberDraft({ ...memberDraft, name: e.target.value })} />
                  <input className={inputCls} placeholder="Phone" value={memberDraft.phone} onChange={(e) => setMemberDraft({ ...memberDraft, phone: e.target.value })} />
                  <input className={inputCls} placeholder="Passport" value={memberDraft.passport} onChange={(e) => setMemberDraft({ ...memberDraft, passport: e.target.value })} />
                  <select className={inputCls} value={memberDraft.roomType} onChange={(e) => setMemberDraft({ ...memberDraft, roomType: e.target.value })}>
                    {["Single", "Double", "Twin", "Triple", "Child"].map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                  <input className={inputCls} placeholder="Room no." value={memberDraft.roomNumber} onChange={(e) => setMemberDraft({ ...memberDraft, roomNumber: e.target.value })} />
                  <input className={inputCls} placeholder="Sharing with" value={memberDraft.sharingWith} onChange={(e) => setMemberDraft({ ...memberDraft, sharingWith: e.target.value })} />
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <Button
                    size="sm"
                    disabled={addMember.isPending}
                    onClick={() => {
                      if (!memberDraft.name.trim()) { toast.error("Delegate name is required"); return; }
                      addMember.mutate(memberDraft, {
                        onSuccess: () => setMemberDraft({ name: "", phone: "", passport: "", roomType: "Double", roomNumber: "", sharingWith: "" }),
                      });
                    }}
                  >
                    <Plus className="h-3.5 w-3.5" /> Add delegate
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={autoRooms.isPending || members.length === 0}
                    onClick={() => autoRooms.mutate()}
                  >
                    Auto-assign rooms
                  </Button>
                </div>
              </Card>

              <Card title={`Delegates (${members.length})`} className="[&>div]:p-0">
                {members.length === 0 ? (
                  <Empty text="No delegates added to this group yet." />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b bg-muted/30 text-xs uppercase tracking-wide text-muted-foreground">
                        <tr>
                          <th className="px-4 py-2.5">Name</th>
                          <th className="px-4 py-2.5">Contact</th>
                          <th className="px-4 py-2.5">Passport</th>
                          <th className="px-4 py-2.5">Room</th>
                          <th className="px-4 py-2.5">Status</th>
                          <th className="px-4 py-2.5" />
                        </tr>
                      </thead>
                      <tbody>
                        {members.map((m) => (
                          <tr key={m.id} className="border-b last:border-0">
                            <td className="px-4 py-2.5 font-medium">{m.name}</td>
                            <td className="px-4 py-2.5 text-xs text-muted-foreground">{m.phone || "-"}<br />{m.email || ""}</td>
                            <td className="px-4 py-2.5 font-mono text-xs">{m.passport || "Missing"}</td>
                            <td className="px-4 py-2.5 text-xs">{m.roomNumber ? `${m.roomNumber} (${m.roomType})` : `Unassigned (${m.roomType})`}</td>
                            <td className="px-4 py-2.5"><StatusPill v={m.status} /></td>
                            <td className="px-4 py-2.5 text-right">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  if (window.confirm(`Remove ${m.name} from this group?`)) deleteMember.mutate(m.id);
                                }}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
            </div>
          )}

          {tab === "Rooming List" && (
            <Card title="Rooming list">
              {roomingQuery.isLoading ? <p className="text-sm text-muted-foreground">Building rooming list...</p> : null}
              {roomingQuery.data ? (
                <div className="space-y-3">
                  {roomingQuery.data.rooms.map((room) => (
                    <div key={room.roomNumber || "unassigned"} className="rounded-xl border p-3">
                      <div className="mb-2 flex items-center gap-2">
                        <p className="font-semibold">Room {room.roomNumber || "Unassigned"}</p>
                        <Pill tone="blue">{room.roomType}</Pill>
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {room.guests.map((guest) => (
                          <div key={guest.name} className="rounded-lg bg-muted/40 px-3 py-2 text-xs">
                            <p className="font-medium text-foreground">{guest.name}</p>
                            <p className="text-muted-foreground">Passport: {guest.passport || "Missing"} | Bed: {guest.bedPreference || "-"} | Dietary: {guest.dietary || "-"}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                  {roomingQuery.data.unassigned.length > 0 ? (
                    <p className="text-xs text-amber-700">Unassigned: {roomingQuery.data.unassigned.join(", ")}</p>
                  ) : null}
                </div>
              ) : null}
            </Card>
          )}

          {tab === "Manifest" && (
            <Card title="Group manifest" className="[&>div]:p-0">
              {manifestQuery.isLoading ? <p className="p-4 text-sm text-muted-foreground">Loading manifest...</p> : null}
              {manifestQuery.data ? (
                <div>
                  <div className="flex flex-wrap gap-2 border-b px-4 py-3 text-xs text-muted-foreground">
                    <Pill tone="blue">{manifestQuery.data.counts.total} travellers</Pill>
                    <Pill tone="green">{manifestQuery.data.counts.confirmed} confirmed</Pill>
                    <Pill tone={manifestQuery.data.counts.withoutPassport ? "orange" : "gray"}>{manifestQuery.data.counts.withoutPassport} missing passport</Pill>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b bg-muted/30 text-xs uppercase tracking-wide text-muted-foreground">
                        <tr>
                          <th className="px-4 py-2.5">Traveller</th>
                          <th className="px-4 py-2.5">Passport / Nationality</th>
                          <th className="px-4 py-2.5">Room</th>
                          <th className="px-4 py-2.5">Status</th>
                          <th className="px-4 py-2.5">Emergency / Notes</th>
                        </tr>
                      </thead>
                      <tbody>
                        {manifestQuery.data.travellers.map((t, index) => (
                          <tr key={`${t.name}-${index}`} className="border-b last:border-0">
                            <td className="px-4 py-2.5"><p className="font-medium">{t.name}</p><p className="text-xs text-muted-foreground">{t.phone || "-"}</p></td>
                            <td className="px-4 py-2.5 text-xs"><p className="font-mono">{t.passport || "Missing"}</p><p className="text-muted-foreground">{t.nationality || "-"} / {t.dateOfBirth || "-"}</p></td>
                            <td className="px-4 py-2.5 text-xs">{t.room ? `${t.room} (${t.roomType})` : "Unassigned"}</td>
                            <td className="px-4 py-2.5"><StatusPill v={t.status} /></td>
                            <td className="px-4 py-2.5 text-xs text-muted-foreground">{t.emergencyContact || "-"} {t.notes ? `- ${t.notes}` : ""}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : null}
            </Card>
          )}

          {tab === "Room Blocks" && (
            <div className="space-y-4">
              <Card title="Link hotel allotment to group">
                {allotments.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No open hotel allotments with free rooms. Add or free rooms under Hotels - Rates & Availability first.</p>
                ) : (
                  <div className="grid gap-3 lg:grid-cols-4">
                    <select className={inputCls + " lg:col-span-2"} value={blockDraft.allotmentId} onChange={(e) => setBlockDraft({ ...blockDraft, allotmentId: e.target.value })}>
                      <option value="">Choose allotment</option>
                      {allotments.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.hotelName} - {a.roomType} ({a.availableRooms} free, {a.contractFrom} to {a.contractTo})
                        </option>
                      ))}
                    </select>
                    <input type="number" min={1} className={inputCls} placeholder="Rooms held" value={blockDraft.roomsHeld} onChange={(e) => setBlockDraft({ ...blockDraft, roomsHeld: e.target.value })} />
                    <input className={inputCls} placeholder="Notes" value={blockDraft.notes} onChange={(e) => setBlockDraft({ ...blockDraft, notes: e.target.value })} />
                    <Button
                      size="sm"
                      className="lg:col-span-4 lg:justify-self-end"
                      disabled={addBlock.isPending}
                      onClick={() => {
                        if (!blockDraft.allotmentId) { toast.error("Choose an allotment"); return; }
                        addBlock.mutate(
                          { allotmentId: blockDraft.allotmentId, roomsHeld: Number(blockDraft.roomsHeld) || 1, notes: blockDraft.notes },
                          { onSuccess: () => setBlockDraft({ allotmentId: "", roomsHeld: "1", notes: "" }) },
                        );
                      }}
                    >
                      <Plus className="h-3.5 w-3.5" /> Hold rooms for group
                    </Button>
                  </div>
                )}
              </Card>
              <Card title="Room blocks" className="[&>div]:p-0">
                {(blocksQuery.data ?? []).length === 0 ? (
                  <Empty text="No hotel room blocks linked to this group." />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b bg-muted/30 text-xs uppercase tracking-wide text-muted-foreground">
                        <tr>
                          <th className="px-4 py-2.5">Hotel</th>
                          <th className="px-4 py-2.5">Room type</th>
                          <th className="px-4 py-2.5">Rooms held</th>
                          <th className="px-4 py-2.5">Contract</th>
                          <th className="px-4 py-2.5">Notes</th>
                          <th className="px-4 py-2.5" />
                        </tr>
                      </thead>
                      <tbody>
                        {(blocksQuery.data ?? []).map((block) => (
                          <tr key={block.id} className="border-b last:border-0">
                            <td className="px-4 py-2.5 font-medium">{block.hotelName}</td>
                            <td className="px-4 py-2.5">{block.roomType}</td>
                            <td className="px-4 py-2.5">{block.roomsHeld}</td>
                            <td className="px-4 py-2.5 text-xs text-muted-foreground">{block.allotment ? `${block.allotment.contractFrom} to ${block.allotment.contractTo}` : "-"}</td>
                            <td className="px-4 py-2.5 text-xs text-muted-foreground">{block.notes || "-"}</td>
                            <td className="px-4 py-2.5 text-right">
                              <Button size="sm" variant="ghost" onClick={() => { if (window.confirm("Release this room block?")) removeBlock.mutate(block.id); }}>
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
            </div>
          )}
        </>
      ) : (
        <Card>
          <Empty text="Select a group above to manage its delegates, rooming list, manifest and room blocks." />
        </Card>
      )}
    </div>
  );
}
