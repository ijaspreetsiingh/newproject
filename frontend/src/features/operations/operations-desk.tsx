import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CalendarClock, FileText, Plus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, Empty, Pill, StatusPill, TabBar, type Tone } from "@/components/crm/kit";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/auth";
import { useModuleRecords } from "@/lib/api/hooks";

const inputCls =
  "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15";

type Incident = {
  id: string;
  reference: string;
  title: string;
  description: string;
  severity: "Low" | "Medium" | "High" | "Critical";
  category: string;
  tripId: string | null;
  tripReference: string | null;
  affectedPassengers: string[];
  reportedBy: string | null;
  status: string;
  resolution: string | null;
  createdAt: string;
};

type Deadline = {
  type: "ticketing" | "visa" | "departure";
  id: string;
  label: string;
  date: string;
  daysLeft: number;
  recordId: string | null;
  urgency: "High" | "Normal";
};

type DeadlinesResponse = { total: number; deadlines: Deadline[] };

type ManifestResponse = {
  tripId: string;
  tripReference: string;
  tripName: string;
  destination: string;
  departureDate: string;
  passengerCount: number;
  passengers: Array<{
    name?: string;
    passport?: string;
    nationality?: string;
    dob?: string;
    email?: string;
    phone?: string;
    roomType?: string;
    mealPreference?: string;
  }>;
};

type DeskTab = "Incidents" | "Deadlines" | "Trip Manifests";

const severityTone: Record<string, Tone> = {
  Low: "gray",
  Medium: "blue",
  High: "orange",
  Critical: "red",
};

export function OperationsDesk() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<DeskTab>("Incidents");

  const tripsQuery = useModuleRecords("operations", {
    page: 1,
    pageSize: 100,
    sort: "date",
    order: "asc",
  });
  const trips = tripsQuery.data?.items ?? [];

  const incidentsQuery = useQuery({
    queryKey: ["operations-ext", "incidents"],
    queryFn: () => api.get<Incident[]>("/operations-ext/incidents?take=100"),
  });
  const deadlinesQuery = useQuery({
    queryKey: ["operations-ext", "deadlines"],
    queryFn: () => api.get<DeadlinesResponse>("/operations-ext/deadlines?days=30"),
  });

  const [tripId, setTripId] = useState("");
  const manifestQuery = useQuery({
    queryKey: ["operations-ext", "manifest", tripId],
    queryFn: () => api.get<ManifestResponse>(`/operations-ext/manifests/${tripId}`),
    enabled: Boolean(tripId),
  });

  const refreshIncidents = () => {
    void qc.invalidateQueries({ queryKey: ["operations-ext", "incidents"] });
    void qc.invalidateQueries({ queryKey: ["operations", "daily-dashboard"] });
  };

  const createIncident = useMutation({
    mutationFn: (payload: Record<string, unknown>) => api.post("/operations-ext/incidents", payload),
    onSuccess: () => {
      toast.success("Incident logged");
      refreshIncidents();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const updateIncident = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Record<string, unknown> }) =>
      api.patch(`/operations-ext/incidents/${id}`, payload),
    onSuccess: () => {
      toast.success("Incident updated");
      refreshIncidents();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const [incidentDraft, setIncidentDraft] = useState({
    title: "",
    description: "",
    severity: "Medium",
    category: "Other",
    tripId: "",
    reportedBy: "",
  });

  const incidents = incidentsQuery.data ?? [];
  const deadlines = deadlinesQuery.data?.deadlines ?? [];
  const tripsById = useMemo(() => new Map(trips.map((t) => [t.id, t])), [trips]);

  return (
    <div className="mt-6 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-[17px] font-semibold tracking-[-0.01em]">Operations Desk</h2>
          <p className="text-xs text-muted-foreground">
            Incident log, upcoming ticketing/visa/deadlines and trip manifests.
          </p>
        </div>
      </div>
      <TabBar
        tabs={["Incidents", "Deadlines", "Trip Manifests"]}
        value={tab}
        onChange={(next) => setTab(next as DeskTab)}
      />

      {tab === "Incidents" && (
        <div className="space-y-4">
          <Card title="Log an incident">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
              <input
                className={inputCls + " lg:col-span-2"}
                placeholder="Incident title *"
                value={incidentDraft.title}
                onChange={(e) => setIncidentDraft({ ...incidentDraft, title: e.target.value })}
              />
              <select
                className={inputCls}
                value={incidentDraft.severity}
                onChange={(e) => setIncidentDraft({ ...incidentDraft, severity: e.target.value })}
              >
                {["Low", "Medium", "High", "Critical"].map((s) => (
                  <option key={s} value={s}>{s} severity</option>
                ))}
              </select>
              <select
                className={inputCls}
                value={incidentDraft.category}
                onChange={(e) => setIncidentDraft({ ...incidentDraft, category: e.target.value })}
              >
                {["Medical", "Safety", "Service failure", "Weather", "Delay", "Complaint", "Other"].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select
                className={inputCls}
                value={incidentDraft.tripId}
                onChange={(e) => setIncidentDraft({ ...incidentDraft, tripId: e.target.value })}
              >
                <option value="">No linked trip</option>
                {trips.map((trip) => (
                  <option key={trip.id} value={trip.id}>
                    {trip.reference} - {trip.name}
                  </option>
                ))}
              </select>
              <input
                className={inputCls}
                placeholder="Reported by"
                value={incidentDraft.reportedBy}
                onChange={(e) => setIncidentDraft({ ...incidentDraft, reportedBy: e.target.value })}
              />
              <textarea
                className={inputCls + " min-h-[72px] py-2 lg:col-span-5"}
                placeholder="What happened? *"
                value={incidentDraft.description}
                onChange={(e) => setIncidentDraft({ ...incidentDraft, description: e.target.value })}
              />
              <Button
                size="sm"
                className="lg:self-start"
                disabled={createIncident.isPending}
                onClick={() => {
                  if (!incidentDraft.title.trim() || !incidentDraft.description.trim()) {
                    toast.error("Title and description are required");
                    return;
                  }
                  createIncident.mutate(
                    {
                      title: incidentDraft.title,
                      description: incidentDraft.description,
                      severity: incidentDraft.severity,
                      category: incidentDraft.category,
                      tripId: incidentDraft.tripId || undefined,
                      tripReference: incidentDraft.tripId
                        ? tripsById.get(incidentDraft.tripId)?.reference
                        : undefined,
                      reportedBy: incidentDraft.reportedBy || undefined,
                    },
                    {
                      onSuccess: () =>
                        setIncidentDraft({
                          title: "",
                          description: "",
                          severity: "Medium",
                          category: "Other",
                          tripId: "",
                          reportedBy: "",
                        }),
                    },
                  );
                }}
              >
                <Plus className="h-3.5 w-3.5" /> Log incident
              </Button>
            </div>
          </Card>
          <Card title={`Incident log (${incidents.length})`} className="[&>div]:p-0">
            {incidentsQuery.isLoading ? (
              <p className="p-4 text-sm text-muted-foreground">Loading incidents...</p>
            ) : incidents.length === 0 ? (
              <Empty text="No incidents logged yet." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b bg-muted/30 text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="px-4 py-2.5">Incident</th>
                      <th className="px-4 py-2.5">Severity / category</th>
                      <th className="px-4 py-2.5">Trip</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {incidents.map((incident) => (
                      <tr key={incident.id} className="border-b last:border-0 align-top">
                        <td className="px-4 py-2.5">
                          <p className="font-medium">{incident.title}</p>
                          <p className="font-mono text-xs text-muted-foreground">{incident.reference}</p>
                          <p className="mt-1 max-w-md text-xs text-muted-foreground">{incident.description}</p>
                          {incident.resolution ? (
                            <p className="mt-1 max-w-md text-xs text-emerald-700">Resolution: {incident.resolution}</p>
                          ) : null}
                        </td>
                        <td className="px-4 py-2.5">
                          <Pill tone={severityTone[incident.severity] ?? "gray"}>{incident.severity}</Pill>
                          <p className="mt-1 text-xs text-muted-foreground">{incident.category}</p>
                        </td>
                        <td className="px-4 py-2.5 text-xs">
                          {incident.tripReference || (incident.tripId ? tripsById.get(incident.tripId)?.reference : null) || "-"}
                        </td>
                        <td className="px-4 py-2.5"><StatusPill v={incident.status} /></td>
                        <td className="px-4 py-2.5">
                          <div className="flex flex-col gap-1">
                            {incident.status === "Open" && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => updateIncident.mutate({ id: incident.id, payload: { status: "In progress" } })}
                              >
                                Start
                              </Button>
                            )}
                            {incident.status !== "Resolved" && incident.status !== "Closed" && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  const resolution = window.prompt("Resolution notes");
                                  if (resolution === null) return;
                                  updateIncident.mutate({
                                    id: incident.id,
                                    payload: { status: "Resolved", resolution },
                                  });
                                }}
                              >
                                Resolve
                              </Button>
                            )}
                            {incident.status !== "Closed" && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => updateIncident.mutate({ id: incident.id, payload: { status: "Closed" } })}
                              >
                                Close
                              </Button>
                            )}
                          </div>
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

      {tab === "Deadlines" && (
        <Card title={`Upcoming deadlines — next 30 days (${deadlinesQuery.data?.total ?? 0})`} className="[&>div]:p-0">
          {deadlinesQuery.isLoading ? (
            <p className="p-4 text-sm text-muted-foreground">Loading deadlines...</p>
          ) : deadlines.length === 0 ? (
            <Empty text="No deadlines in the next 30 days." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b bg-muted/30 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2.5">Type</th>
                    <th className="px-4 py-2.5">Item</th>
                    <th className="px-4 py-2.5">Date</th>
                    <th className="px-4 py-2.5">Days left</th>
                    <th className="px-4 py-2.5">Urgency</th>
                  </tr>
                </thead>
                <tbody>
                  {deadlines.map((deadline) => (
                    <tr key={`${deadline.type}-${deadline.id}`} className="border-b last:border-0">
                      <td className="px-4 py-2.5">
                        <Pill tone={deadline.type === "ticketing" ? "blue" : deadline.type === "visa" ? "violet" : "gray"}>
                          {deadline.type === "ticketing" ? (
                            <span className="inline-flex items-center gap-1"><CalendarClock className="h-3 w-3" /> Ticketing</span>
                          ) : deadline.type === "visa" ? (
                            <span className="inline-flex items-center gap-1"><FileText className="h-3 w-3" /> Visa</span>
                          ) : (
                            <span className="inline-flex items-center gap-1"><AlertTriangle className="h-3 w-3" /> Departure</span>
                          )}
                        </Pill>
                      </td>
                      <td className="px-4 py-2.5 font-medium">{deadline.label}</td>
                      <td className="px-4 py-2.5 text-xs">{deadline.date || "-"}</td>
                      <td className="px-4 py-2.5 text-xs font-semibold">
                        {deadline.daysLeft <= 0 ? "Due today" : `${deadline.daysLeft} day${deadline.daysLeft === 1 ? "" : "s"}`}
                      </td>
                      <td className="px-4 py-2.5">
                        <Pill tone={deadline.urgency === "High" ? "red" : "green"}>{deadline.urgency}</Pill>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {tab === "Trip Manifests" && (
        <div className="space-y-4">
          <Card title="Passenger manifest">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-muted-foreground">Choose a trip record</span>
              <select className={inputCls} value={tripId} onChange={(e) => setTripId(e.target.value)}>
                <option value="">
                  {tripsQuery.isLoading ? "Loading trips..." : "Select a trip"}
                </option>
                {trips.map((trip) => (
                  <option key={trip.id} value={trip.id}>
                    {trip.reference} - {trip.name} {trip.date ? `(${trip.date})` : ""}
                  </option>
                ))}
              </select>
            </label>
            {!tripsQuery.isLoading && trips.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">
                No trip records yet. Create one in the Operations module records to build its manifest.
              </p>
            ) : null}
          </Card>

          {tripId && manifestQuery.data ? (
            <Card
              title={`${manifestQuery.data.tripReference} - ${manifestQuery.data.tripName}`}
              className="[&>div]:p-0"
            >
              <div className="flex flex-wrap gap-2 border-b px-4 py-3 text-xs text-muted-foreground">
                <Pill tone="blue">{manifestQuery.data.destination || "No destination"}</Pill>
                <Pill tone="violet">{manifestQuery.data.departureDate || "No date"}</Pill>
                <Pill tone="green">{manifestQuery.data.passengerCount} passengers</Pill>
              </div>
              {manifestQuery.data.passengerCount === 0 ? (
                <Empty text="No passengers linked. Link a group or add passengers in the trip record." />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b bg-muted/30 text-xs uppercase tracking-wide text-muted-foreground">
                      <tr>
                        <th className="px-4 py-2.5">#</th>
                        <th className="px-4 py-2.5">Passenger</th>
                        <th className="px-4 py-2.5">Passport / nationality</th>
                        <th className="px-4 py-2.5">Room / meal</th>
                        <th className="px-4 py-2.5">Contact</th>
                      </tr>
                    </thead>
                    <tbody>
                      {manifestQuery.data.passengers.map((p, index) => (
                        <tr key={`${p.name ?? "pax"}-${index}`} className="border-b last:border-0">
                          <td className="px-4 py-2.5 text-xs text-muted-foreground">{index + 1}</td>
                          <td className="px-4 py-2.5 font-medium">{p.name || "-"}</td>
                          <td className="px-4 py-2.5 text-xs">
                            <p className="font-mono">{p.passport || "Missing"}</p>
                            <p className="text-muted-foreground">{p.nationality || "-"} {p.dob ? `· ${p.dob}` : ""}</p>
                          </td>
                          <td className="px-4 py-2.5 text-xs">{p.roomType || "-"} / {p.mealPreference || "-"}</td>
                          <td className="px-4 py-2.5 text-xs text-muted-foreground">
                            {p.phone || "-"} {p.email ? `· ${p.email}` : ""}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          ) : null}
          {tripId && manifestQuery.isLoading ? (
            <p className="text-sm text-muted-foreground">Building manifest...</p>
          ) : null}
        </div>
      )}
    </div>
  );
}
