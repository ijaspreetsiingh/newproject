import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, Empty, Pill, StatusPill, TabBar } from "@/components/crm/kit";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/auth";
import { useModuleRecords } from "@/lib/api/hooks";
import { ModuleRecordsWorkspace } from "@/features/modules/module-records";

const inputCls =
  "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15";

type Vehicle = {
  id: string;
  registrationNo: string;
  name: string;
  type: string;
  capacity: number;
  fuel: string;
  active: boolean;
  notes: string;
};

type Driver = {
  id: string;
  name: string;
  phone: string;
  licenseNo: string;
  licenseExpiry: string | null;
  languages: string[];
  active: boolean;
  notes: string;
};

type RailBusCruise = {
  id: string;
  reference: string;
  transportMode: string;
  operator: string;
  route: string;
  departurePoint: string;
  arrivalPoint: string;
  departureTime: string;
  arrivalTime: string;
  pnrOrBookingRef: string;
  classType: string;
  seats: string[];
  amount: number;
  currency: string;
  date: string;
  status: string;
  notes: string;
};

type Assignment = {
  vehicleId: string | null;
  vehicleRef: string | null;
  vehicleName: string | null;
  driverId: string | null;
  driverName: string | null;
  driverPhone: string | null;
  pickupTime: string | null;
  pickupLocation: string | null;
  dropLocation: string | null;
  assigned: boolean;
};

type TransfersTab = "Vehicles & Drivers" | "Rail, Bus & Cruise" | "Assignments" | "Transfer Records";

export function TransfersWorkspace() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<TransfersTab>("Vehicles & Drivers");
  const [transferId, setTransferId] = useState("");

  const vehiclesQuery = useQuery({
    queryKey: ["transfers", "vehicles"],
    queryFn: () => api.get<Vehicle[]>("/transfers/vehicles"),
  });
  const driversQuery = useQuery({
    queryKey: ["transfers", "drivers"],
    queryFn: () => api.get<Driver[]>("/transfers/drivers"),
  });
  const railQuery = useQuery({
    queryKey: ["transfers", "rail-bus-cruise"],
    queryFn: () => api.get<RailBusCruise[]>("/transfers/rail-bus-cruise"),
  });
  const recordsQuery = useModuleRecords("transfers", { page: 1, pageSize: 100, sort: "updatedAt", order: "desc" });
  const assignableRecords = (recordsQuery.data?.items ?? []).filter(
    (r) => r.tab !== "Vehicles" && r.tab !== "Drivers" && r.tab !== "Rail, bus & cruise",
  );
  const assignmentQuery = useQuery({
    queryKey: ["transfers", transferId, "assignment"],
    queryFn: () => api.get<Assignment>(`/transfers/${transferId}/assignment`),
    enabled: Boolean(transferId) && tab === "Assignments",
  });

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["transfers"] });
    void qc.invalidateQueries({ queryKey: ["module-records", "transfers"] });
    void qc.invalidateQueries({ queryKey: ["records"] });
  };

  const addVehicle = useMutation({
    mutationFn: (payload: Record<string, unknown>) => api.post("/transfers/vehicles", payload),
    onSuccess: () => {
      toast.success("Vehicle added");
      refresh();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const deleteVehicle = useMutation({
    mutationFn: (id: string) => api.delete(`/transfers/vehicles/${id}`),
    onSuccess: () => {
      toast.success("Vehicle removed");
      refresh();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const addDriver = useMutation({
    mutationFn: (payload: Record<string, unknown>) => api.post("/transfers/drivers", payload),
    onSuccess: () => {
      toast.success("Driver added");
      refresh();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const deleteDriver = useMutation({
    mutationFn: (id: string) => api.delete(`/transfers/drivers/${id}`),
    onSuccess: () => {
      toast.success("Driver removed");
      refresh();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const addRail = useMutation({
    mutationFn: (payload: Record<string, unknown>) => api.post("/transfers/rail-bus-cruise", payload),
    onSuccess: () => {
      toast.success("Rail/bus/cruise record created");
      refresh();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const assign = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      api.post(`/transfers/${transferId}/assign`, payload),
    onSuccess: () => {
      toast.success("Transfer assigned");
      refresh();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const [vehicleDraft, setVehicleDraft] = useState({
    registrationNo: "",
    make: "",
    model: "",
    type: "Sedan",
    capacity: "4",
    fuel: "Petrol",
    notes: "",
  });
  const [driverDraft, setDriverDraft] = useState({
    name: "",
    phone: "",
    licenseNo: "",
    licenseExpiry: "",
    languages: "",
    notes: "",
  });
  const [railDraft, setRailDraft] = useState({
    transportMode: "Rail",
    operator: "",
    route: "",
    pnrOrBookingRef: "",
    classType: "",
    amount: "0",
    notes: "",
  });
  const [assignDraft, setAssignDraft] = useState({
    vehicleId: "",
    driverId: "",
    pickupTime: "",
    pickupLocation: "",
    dropLocation: "",
    notes: "",
  });

  const vehicles = vehiclesQuery.data ?? [];
  const drivers = driversQuery.data ?? [];
  const rail = railQuery.data ?? [];

  return (
    <div className="space-y-4">
      <TabBar
        tabs={["Vehicles & Drivers", "Rail, Bus & Cruise", "Assignments", "Transfer Records"]}
        value={tab}
        onChange={(next) => setTab(next as TransfersTab)}
      />
      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={refresh}><RefreshCw className="h-3.5 w-3.5" /> Refresh</Button>
      </div>

      {tab === "Vehicles & Drivers" && (
        <div className="space-y-4">
          <Card title="Fleet">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
              <input className={inputCls} placeholder="Registration no. *" value={vehicleDraft.registrationNo} onChange={(e) => setVehicleDraft({ ...vehicleDraft, registrationNo: e.target.value })} />
              <input className={inputCls} placeholder="Make" value={vehicleDraft.make} onChange={(e) => setVehicleDraft({ ...vehicleDraft, make: e.target.value })} />
              <input className={inputCls} placeholder="Model" value={vehicleDraft.model} onChange={(e) => setVehicleDraft({ ...vehicleDraft, model: e.target.value })} />
              <select className={inputCls} value={vehicleDraft.type} onChange={(e) => setVehicleDraft({ ...vehicleDraft, type: e.target.value })}>
                {["Sedan", "SUV", "Minivan", "Coach", "Bus", "Tempo traveller", "Luxury"].map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <input className={inputCls} type="number" min={1} max={60} placeholder="Capacity" value={vehicleDraft.capacity} onChange={(e) => setVehicleDraft({ ...vehicleDraft, capacity: e.target.value })} />
              <select className={inputCls} value={vehicleDraft.fuel} onChange={(e) => setVehicleDraft({ ...vehicleDraft, fuel: e.target.value })}>
                {["Petrol", "Diesel", "CNG", "Electric"].map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
              <Button
                size="sm"
                disabled={addVehicle.isPending}
                onClick={() => {
                  if (!vehicleDraft.registrationNo.trim()) { toast.error("Registration number is required"); return; }
                  addVehicle.mutate(
                    { ...vehicleDraft, capacity: Number(vehicleDraft.capacity) || 4, active: true },
                    { onSuccess: () => setVehicleDraft({ registrationNo: "", make: "", model: "", type: "Sedan", capacity: "4", fuel: "Petrol", notes: "" }) },
                  );
                }}
              >
                <Plus className="h-3.5 w-3.5" /> Add vehicle
              </Button>
            </div>
            {vehicles.length === 0 ? (
              <div className="mt-4"><Empty text="No vehicles in the fleet yet." /></div>
            ) : (
              <div className="mt-4 overflow-x-auto rounded-xl border">
                <table className="w-full text-left text-sm">
                  <thead className="border-b bg-muted/30 text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2">Registration</th>
                      <th className="px-3 py-2">Name</th>
                      <th className="px-3 py-2">Type</th>
                      <th className="px-3 py-2">Capacity</th>
                      <th className="px-3 py-2">Fuel</th>
                      <th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {vehicles.map((v) => (
                      <tr key={v.id} className="border-b last:border-0">
                        <td className="px-3 py-2 font-mono text-xs">{v.registrationNo}</td>
                        <td className="px-3 py-2 font-medium">{v.name}</td>
                        <td className="px-3 py-2">{v.type}</td>
                        <td className="px-3 py-2">{v.capacity}</td>
                        <td className="px-3 py-2">{v.fuel}</td>
                        <td className="px-3 py-2"><StatusPill v={v.active ? "Active" : "Inactive"} /></td>
                        <td className="px-3 py-2 text-right">
                          <Button size="sm" variant="ghost" onClick={() => { if (window.confirm(`Remove vehicle ${v.registrationNo}?`)) deleteVehicle.mutate(v.id); }}>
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

          <Card title="Driver roster">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
              <input className={inputCls} placeholder="Driver name *" value={driverDraft.name} onChange={(e) => setDriverDraft({ ...driverDraft, name: e.target.value })} />
              <input className={inputCls} placeholder="Phone" value={driverDraft.phone} onChange={(e) => setDriverDraft({ ...driverDraft, phone: e.target.value })} />
              <input className={inputCls} placeholder="Licence no." value={driverDraft.licenseNo} onChange={(e) => setDriverDraft({ ...driverDraft, licenseNo: e.target.value })} />
              <input className={inputCls} type="date" value={driverDraft.licenseExpiry} onChange={(e) => setDriverDraft({ ...driverDraft, licenseExpiry: e.target.value })} />
              <input className={inputCls} placeholder="Languages (comma separated)" value={driverDraft.languages} onChange={(e) => setDriverDraft({ ...driverDraft, languages: e.target.value })} />
              <input className={inputCls} placeholder="Notes" value={driverDraft.notes} onChange={(e) => setDriverDraft({ ...driverDraft, notes: e.target.value })} />
              <Button
                size="sm"
                disabled={addDriver.isPending}
                onClick={() => {
                  if (!driverDraft.name.trim()) { toast.error("Driver name is required"); return; }
                  addDriver.mutate(
                    {
                      name: driverDraft.name,
                      phone: driverDraft.phone,
                      licenseNo: driverDraft.licenseNo || undefined,
                      licenseExpiry: driverDraft.licenseExpiry || undefined,
                      languages: driverDraft.languages.split(",").map((s) => s.trim()).filter(Boolean),
                      active: true,
                      notes: driverDraft.notes,
                    },
                    { onSuccess: () => setDriverDraft({ name: "", phone: "", licenseNo: "", licenseExpiry: "", languages: "", notes: "" }) },
                  );
                }}
              >
                <Plus className="h-3.5 w-3.5" /> Add driver
              </Button>
            </div>
            {drivers.length === 0 ? (
              <div className="mt-4"><Empty text="No drivers in the roster yet." /></div>
            ) : (
              <div className="mt-4 overflow-x-auto rounded-xl border">
                <table className="w-full text-left text-sm">
                  <thead className="border-b bg-muted/30 text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2">Name</th>
                      <th className="px-3 py-2">Phone</th>
                      <th className="px-3 py-2">Licence</th>
                      <th className="px-3 py-2">Expiry</th>
                      <th className="px-3 py-2">Languages</th>
                      <th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {drivers.map((d) => (
                      <tr key={d.id} className="border-b last:border-0">
                        <td className="px-3 py-2 font-medium">{d.name}</td>
                        <td className="px-3 py-2">{d.phone || "-"}</td>
                        <td className="px-3 py-2 font-mono text-xs">{d.licenseNo || "-"}</td>
                        <td className="px-3 py-2">{d.licenseExpiry || "-"}</td>
                        <td className="px-3 py-2">{(d.languages ?? []).join(", ") || "-"}</td>
                        <td className="px-3 py-2"><StatusPill v={d.active ? "Active" : "Inactive"} /></td>
                        <td className="px-3 py-2 text-right">
                          <Button size="sm" variant="ghost" onClick={() => { if (window.confirm(`Remove driver ${d.name}?`)) deleteDriver.mutate(d.id); }}>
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

      {tab === "Rail, Bus & Cruise" && (
        <div className="space-y-4">
          <Card title="Add rail / bus / cruise booking">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
              <select className={inputCls} value={railDraft.transportMode} onChange={(e) => setRailDraft({ ...railDraft, transportMode: e.target.value })}>
                {["Rail", "Bus", "Cruise", "Ferry"].map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
              <input className={inputCls} placeholder="Operator *" value={railDraft.operator} onChange={(e) => setRailDraft({ ...railDraft, operator: e.target.value })} />
              <input className={inputCls} placeholder="Route" value={railDraft.route} onChange={(e) => setRailDraft({ ...railDraft, route: e.target.value })} />
              <input className={inputCls} placeholder="PNR / booking ref" value={railDraft.pnrOrBookingRef} onChange={(e) => setRailDraft({ ...railDraft, pnrOrBookingRef: e.target.value })} />
              <input className={inputCls} placeholder="Class / cabin" value={railDraft.classType} onChange={(e) => setRailDraft({ ...railDraft, classType: e.target.value })} />
              <input className={inputCls} type="number" min={0} placeholder="Amount" value={railDraft.amount} onChange={(e) => setRailDraft({ ...railDraft, amount: e.target.value })} />
              <Button
                size="sm"
                disabled={addRail.isPending}
                onClick={() => {
                  if (!railDraft.operator.trim()) { toast.error("Operator is required"); return; }
                  addRail.mutate(
                    { ...railDraft, amount: Number(railDraft.amount) || 0, currency: "INR" },
                    { onSuccess: () => setRailDraft({ transportMode: "Rail", operator: "", route: "", pnrOrBookingRef: "", classType: "", amount: "0", notes: "" }) },
                  );
                }}
              >
                <Plus className="h-3.5 w-3.5" /> Add booking
              </Button>
            </div>
          </Card>
          <Card title={`Rail, bus & cruise (${rail.length})`} className="[&>div]:p-0">
            {rail.length === 0 ? <Empty text="No rail, bus or cruise records yet." /> : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b bg-muted/30 text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="px-4 py-2.5">Mode</th>
                      <th className="px-4 py-2.5">Operator / route</th>
                      <th className="px-4 py-2.5">PNR / class</th>
                      <th className="px-4 py-2.5">Amount</th>
                      <th className="px-4 py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rail.map((r) => (
                      <tr key={r.id} className="border-b last:border-0">
                        <td className="px-4 py-2.5"><Pill tone="blue">{r.transportMode}</Pill></td>
                        <td className="px-4 py-2.5"><p className="font-medium">{r.operator}</p><p className="text-xs text-muted-foreground">{r.route || "-"}</p></td>
                        <td className="px-4 py-2.5 text-xs"><p className="font-mono">{r.pnrOrBookingRef || "-"}</p><p className="text-muted-foreground">{r.classType || "-"}</p></td>
                        <td className="px-4 py-2.5">{r.currency} {r.amount.toLocaleString("en-IN")}</td>
                        <td className="px-4 py-2.5"><StatusPill v={r.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === "Assignments" && (
        <div className="space-y-4">
          <Card title="Assign vehicle and driver">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <select className={inputCls} value={transferId} onChange={(e) => setTransferId(e.target.value)}>
                <option value="">{recordsQuery.isLoading ? "Loading transfers..." : "Choose a transfer record"}</option>
                {assignableRecords.map((r) => (
                  <option key={r.id} value={r.id}>{r.reference} - {r.name} {r.date ? `(${r.date})` : ""}</option>
                ))}
              </select>
              <select className={inputCls} value={assignDraft.vehicleId} onChange={(e) => setAssignDraft({ ...assignDraft, vehicleId: e.target.value })}>
                <option value="">Vehicle (optional)</option>
                {vehicles.filter((v) => v.active).map((v) => <option key={v.id} value={v.id}>{v.registrationNo} - {v.name}</option>)}
              </select>
              <select className={inputCls} value={assignDraft.driverId} onChange={(e) => setAssignDraft({ ...assignDraft, driverId: e.target.value })}>
                <option value="">Driver (optional)</option>
                {drivers.filter((d) => d.active).map((d) => <option key={d.id} value={d.id}>{d.name} - {d.phone || "no phone"}</option>)}
              </select>
              <input className={inputCls} placeholder="Pickup time" value={assignDraft.pickupTime} onChange={(e) => setAssignDraft({ ...assignDraft, pickupTime: e.target.value })} />
              <input className={inputCls} placeholder="Pickup location" value={assignDraft.pickupLocation} onChange={(e) => setAssignDraft({ ...assignDraft, pickupLocation: e.target.value })} />
              <input className={inputCls} placeholder="Drop location" value={assignDraft.dropLocation} onChange={(e) => setAssignDraft({ ...assignDraft, dropLocation: e.target.value })} />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                disabled={assign.isPending || !transferId}
                onClick={() => {
                  if (!transferId) { toast.error("Choose a transfer record"); return; }
                  if (!assignDraft.vehicleId && !assignDraft.driverId) { toast.error("Choose a vehicle or driver"); return; }
                  assign.mutate(
                    {
                      vehicleId: assignDraft.vehicleId || undefined,
                      driverId: assignDraft.driverId || undefined,
                      pickupTime: assignDraft.pickupTime || undefined,
                      pickupLocation: assignDraft.pickupLocation || undefined,
                      dropLocation: assignDraft.dropLocation || undefined,
                      notes: assignDraft.notes || undefined,
                    },
                    { onSuccess: () => setAssignDraft({ vehicleId: "", driverId: "", pickupTime: "", pickupLocation: "", dropLocation: "", notes: "" }) },
                  );
                }}
              >
                Save assignment
              </Button>
              {transferId && assignmentQuery.data?.assigned ? (
                <span className="text-xs text-muted-foreground">
                  Current: {assignmentQuery.data.vehicleRef || assignmentQuery.data.vehicleName || "No vehicle"} / {assignmentQuery.data.driverName || "No driver"}
                </span>
              ) : null}
            </div>
            {assignableRecords.length === 0 && !recordsQuery.isLoading ? (
              <p className="mt-3 text-sm text-muted-foreground">
                No dedicated transfer records yet. Add them in the Transfer Records tab.
              </p>
            ) : null}
          </Card>
        </div>
      )}

      {tab === "Transfer Records" && <ModuleRecordsWorkspace moduleId="transfers" embedded />}
    </div>
  );
}
