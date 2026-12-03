import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Clock, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  DataTable,
  PageHeader,
  Pill,
  SrNo,
  Toolbar,
  meta,
  type Col,
} from "@/components/crm/kit";
import { cn } from "@/lib/utils";
import { useCalendarEvents, useRecord } from "@/lib/api/hooks";

export const Route = createFileRoute("/calendar")({
  head: () =>
    meta("Events Calendar", "Month, week, day and list views of follow ups and visits/meetings."),
  component: CalendarPage,
});

type Kind = "follow-up" | "visit" | "booking" | "leave" | "departure" | "deadline";
type CalEvent = {
  id: string;
  date: string;
  day: number;
  time: string;
  kind: Kind;
  lead: string;
  title: string;
  status?: string | undefined;
  moduleId?: string | null | undefined;
  recordId?: string | null | undefined;
  meta?: Record<string, unknown> | undefined;
};
const calendarDay = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

/** Accept both the current API envelope and older/alternate event payload shapes. */
function readCalendarEvents(payload: unknown): Array<Record<string, unknown>> {
  if (Array.isArray(payload)) return payload.filter(isEventObject);
  if (!payload || typeof payload !== "object") return [];

  const root = payload as Record<string, unknown>;
  const nested = root["data"];
  const candidates = [
    root["events"],
    root["items"],
    Array.isArray(nested) ? nested : undefined,
    nested && typeof nested === "object" ? (nested as Record<string, unknown>)["events"] : undefined,
  ];
  const rows = candidates.find(Array.isArray);
  return Array.isArray(rows) ? rows.filter(isEventObject) : [];
}

function isEventObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const VIEWS = ["Month", "Week", "Day", "List", "Year"] as const;
type View = (typeof VIEWS)[number];


type ListRow = CalEvent;
const labelForKind: Record<Kind, string> = { "follow-up": "Follow-up", visit: "Visit / meeting", booking: "Booking", leave: "Leave", departure: "Departure", deadline: "Deadline" };
const toneForKind: Record<Kind, "blue" | "green" | "orange" | "violet"> = { "follow-up": "blue", visit: "green", booking: "orange", leave: "violet", departure: "orange", deadline: "orange" };
const LIST_COLS: Col<ListRow>[] = [
  { key: "sr", label: "Sr No", render: SrNo },
  { key: "date", label: "Date", render: (r) => r.date },
  { key: "time", label: "Time", render: (r) => r.time },
  { key: "title", label: "Event", render: (r) => <span className="font-medium">{r.title}</span> },
  { key: "lead", label: "Lead", render: (r) => r.lead },
  {
    key: "kind",
    label: "Type",
    render: (r) => (
      <Pill tone={toneForKind[r.kind]}>
        {labelForKind[r.kind]}
      </Pill>
    ),
  },
];

function EventRow({ e, actions, onSelect }: { e: CalEvent; actions?: boolean; onSelect?: (event: CalEvent) => void }) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect?.(e)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") onSelect?.(e);
      }}
      className="flex w-full cursor-pointer items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3 text-left transition-colors hover:bg-muted/50"
    >
      <Clock className="h-4 w-4 text-muted-foreground" />
      <div className="flex-1">
        <p className="text-sm font-medium">{e.title}</p>
        <p className="text-xs text-muted-foreground">
          {e.lead} · {e.time}
        </p>
      </div>
      <Pill tone={toneForKind[e.kind]}>
        {labelForKind[e.kind]}
      </Pill>
      {actions && (
        <Button size="sm" variant="ghost" disabled title="No phone number is linked to this calendar item">
          <Phone className="h-3.5 w-3.5" />
        </Button>
      )}
    </div>
  );
}

function CalendarPage() {
  const [view, setView] = useState<View>("Month");
  const [ym, setYm] = useState(() => ({ y: new Date().getFullYear(), m: new Date().getMonth() }));
  const [day, setDay] = useState(new Date().getDate());
  const [selectedEvent, setSelectedEvent] = useState<CalEvent | null>(null);
  const linkedRecord = useRecord(
    selectedEvent?.moduleId ?? "leads",
    selectedEvent?.recordId ?? undefined,
  );
  const from = `${ym.y}-${String(ym.m + 1).padStart(2, "0")}-01`;
  const to = `${ym.y}-${String(ym.m + 1).padStart(2, "0")}-${String(new Date(ym.y, ym.m + 1, 0).getDate()).padStart(2, "0")}`;
  const eventsQuery = useCalendarEvents({ from, to });
  const yearEventsQuery = useCalendarEvents({ from: `${ym.y}-01-01`, to: `${ym.y}-12-31` });
  // The API returns { from, to, modules, counts, events }; tolerate a raw list
  // or a nested data envelope too, so a response-shape mismatch never crashes
  // the calendar while the API is rolling forward.
  const apiEvents = readCalendarEvents(eventsQuery.data);
  const liveEvents: CalEvent[] = apiEvents.flatMap((event, index) => {
    const date = typeof event["date"] === "string" ? event["date"] : "";
    const title = typeof event["title"] === "string" ? event["title"] : "";
    if (!title || !/^\d{4}-\d{2}-\d{2}/.test(date)) return [];
    const kind: Kind = event["kind"] === "task" ? "follow-up" : event["kind"] === "deadline" ? "deadline" : event["kind"] === "booking" ? "booking" : event["kind"] === "leave" ? "leave" : event["kind"] === "departure" ? "departure" : "visit";
    return {
      id: typeof event["id"] === "string" ? event["id"] : `calendar-${date}-${index}`,
      date: date.slice(0, 10),
      day: Number(date.slice(8, 10)) || 1,
      time: typeof event["time"] === "string" && event["time"] ? event["time"] : "All day",
      kind,
      lead: typeof event["owner"] === "string" && event["owner"] ? event["owner"] : "—",
      title,
      status: typeof event["status"] === "string" ? event["status"] : undefined,
      moduleId: typeof event["moduleId"] === "string" ? event["moduleId"] : null,
      recordId: typeof event["recordId"] === "string" ? event["recordId"] : null,
      meta: event["meta"] && typeof event["meta"] === "object" ? (event["meta"] as Record<string, unknown>) : undefined,
    };
  });
  const displayEvents = eventsQuery.isSuccess ? liveEvents : [];
  const displayListRows: ListRow[] = displayEvents;
  const monthlyEventCounts = Array.from({ length: 12 }, (_, month) => (yearEventsQuery.data?.events ?? []).filter((event) => event.date.slice(5, 7) === String(month + 1).padStart(2, "0")).length);

  const goToday = () => {
    setYm({ y: new Date().getFullYear(), m: new Date().getMonth() });
    setDay(new Date().getDate());
    setView("Month");
  };
  const shift = (n: number) =>
    setYm((p) => {
      const m = p.m + n;
      return { y: p.y + Math.floor(m / 12), m: ((m % 12) + 12) % 12 };
    });

  const firstDay = new Date(ym.y, ym.m, 1).getDay();
  const daysInMonth = new Date(ym.y, ym.m + 1, 0).getDate();
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  // weekDates and weekEventsQuery must be declared BEFORE eventsForDate
  // because eventsForDate references weekEventsQuery.data
  const selectedDate = new Date(ym.y, ym.m, day);
  const weekStart = new Date(selectedDate);
  weekStart.setDate(weekStart.getDate() - weekStart.getDay());
  const weekDates = Array.from({ length: 7 }, (_, index) => { const date = new Date(weekStart); date.setDate(weekStart.getDate() + index); return date; });
  const weekEventsQuery = useCalendarEvents({ from: calendarDay(weekDates[0]!), to: calendarDay(weekDates[6]!) });

  const eventsForDate = (date: Date): CalEvent[] => {
    const key = calendarDay(date);
    const source = date.getMonth() === ym.m && date.getFullYear() === ym.y ? displayEvents : (weekEventsQuery.data?.events ?? []).flatMap((event, index) => {
      if (!event.title || !/^\d{4}-\d{2}-\d{2}/.test(event.date)) return [];
      const kind = event["kind"];
      const eventKind: Kind = kind === "task" ? "follow-up" : kind === "deadline" ? "deadline" : kind === "booking" ? "booking" : kind === "leave" ? "leave" : kind === "departure" ? "departure" : "visit";
      const time = event["time"];
      const owner = event["owner"];
      return [{ id: event.id || `week-${index}`, date: event.date.slice(0, 10), day: Number(event.date.slice(8, 10)), time: typeof time === "string" && time ? time : "All day", kind: eventKind, lead: typeof owner === "string" && owner ? owner : "—", title: event.title, status: typeof event["status"] === "string" ? event["status"] : undefined, moduleId: typeof event["moduleId"] === "string" ? event["moduleId"] : null, recordId: typeof event["recordId"] === "string" ? event["recordId"] : null }];
    });
    return source.filter((event) => event.date === key);
  };
  const eventsFor = (d: number): CalEvent[] => eventsForDate(new Date(ym.y, ym.m, d));

  return (
    <div>
      <PageHeader
        title="Events Calendar"
        subtitle="Follow-ups, meetings, bookings, departures and approved leave in one calendar."
      />
      <Toolbar>
        <Button variant="outline" size="sm" onClick={goToday}>
          Today
        </Button>
        <div className="flex items-center gap-1">
          <button
            onClick={() => shift(-1)}
            className="grid h-8 w-8 place-items-center rounded-[10px] border border-border/80"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[150px] text-center text-sm font-semibold">
            {MONTHS[ym.m]} {ym.y}
          </span>
          <button
            onClick={() => shift(1)}
            className="grid h-8 w-8 place-items-center rounded-[10px] border border-border/80"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        <div className="inline-flex rounded-full bg-muted/80 p-0.5">
          {VIEWS.map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={cn(
                "rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors",
                view === v
                  ? "bg-card text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {v}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-4 text-xs">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-primary" />
            Follow-up
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-success" />
            Visit / Meeting
          </span>
          <span className="hidden items-center gap-1.5 md:flex"><span className="h-2.5 w-2.5 rounded-full bg-warning" />Booking / Departure</span>
          <span className="hidden items-center gap-1.5 md:flex"><span className="h-2.5 w-2.5 rounded-full bg-violet" />Leave</span>
        </div>
      </Toolbar>
      {eventsQuery.isLoading && <p className="mb-3 text-sm text-muted-foreground">Loading calendar events from the backend…</p>}
      {eventsQuery.isError && <p role="alert" className="mb-3 text-sm text-destructive">Could not load calendar events: {eventsQuery.error instanceof Error ? eventsQuery.error.message : "Please try again."}</p>}

      {view === "Month" && (
        <div className="overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-card">
          <div className="grid grid-cols-7 border-b border-border/70 bg-muted/40 text-center text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
            {WEEKDAYS.map((w) => (
              <div key={w} className="py-2">
                {w}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {cells.map((d, i) => {
              const evs = d ? eventsFor(d) : [];
              const eventCounts = (Object.keys(labelForKind) as Kind[]).map((kind) => ({ kind, count: evs.filter((event) => event.kind === kind).length })).filter((entry) => entry.count > 0);
              return (
                <div key={i} className="min-h-[96px] border-b border-r border-border/60 p-1.5 last:border-r-0">
                  {d && (
                    <Sheet>
                      <SheetTrigger asChild>
                        <button className="h-full w-full rounded-md p-1 text-left hover:bg-muted/60" onClick={() => setDay(d)}>
                          <span
                            className={cn(
                              "inline-grid h-6 w-6 place-items-center rounded-full text-xs font-semibold",
                              ym.y === new Date().getFullYear() && ym.m === new Date().getMonth() && d === new Date().getDate()
                                ? "bg-primary text-primary-foreground"
                                : "text-foreground",
                            )}
                          >
                            {d}
                          </span>
                          <div className="mt-1 space-y-0.5">
                            {eventCounts.map(({ kind, count }) => <span key={kind} className={cn("block truncate rounded px-1 py-0.5 text-[10px] font-medium", kind === "follow-up" ? "bg-info-soft text-primary" : kind === "leave" ? "bg-violet-soft text-violet" : kind === "booking" || kind === "departure" ? "bg-warning-soft text-warning" : "bg-success-soft text-success")}>{count} {labelForKind[kind]}{count > 1 ? "s" : ""}</span>)}
                          </div>
                        </button>
                      </SheetTrigger>
                      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
                        <SheetHeader>
                          <SheetTitle>{`${d} ${MONTHS[ym.m]} ${ym.y}`}</SheetTitle>
                        </SheetHeader>
                        <div className="mt-4 space-y-2">
                          {evs.map((e) => (
                            <EventRow key={e.id} e={e} actions onSelect={setSelectedEvent} />
                          ))}
                          {evs.length === 0 && (
                            <p className="text-sm text-muted-foreground">
                              No events scheduled for this day.
                            </p>
                          )}
                        </div>
                      </SheetContent>
                    </Sheet>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {view === "Week" && (
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4 lg:grid-cols-7">
          {weekDates.map((date) => {
            const evs = eventsForDate(date);
            return (
              <div key={date.toISOString()} className="rounded-[20px] border border-border/70 bg-card p-2 shadow-card">
                <div className="mb-2 text-center">
                  <p className="text-xs text-muted-foreground">
                    {WEEKDAYS[date.getDay()]}
                  </p>
                  <p className="text-sm font-bold">{date.getDate()} {MONTHS[date.getMonth()]?.slice(0, 3)}</p>
                </div>
                <div className="space-y-1">
                  {evs.map((e) => (
                    <div
                      key={e.id}
                      className={cn(
                        "rounded-md border-l-2 bg-muted/40 p-1.5",
                        e.kind === "follow-up" ? "border-primary" : e.kind === "leave" ? "border-violet" : e.kind === "booking" || e.kind === "departure" ? "border-warning" : "border-success",
                      )}
                    >
                      <p className="truncate text-[11px] font-medium">{e.title}</p>
                      <p className="truncate text-[10px] text-muted-foreground">
                        {e.time} · {e.lead}
                      </p>
                    </div>
                  ))}
                  {evs.length === 0 && (
                    <p className="py-3 text-center text-[11px] text-muted-foreground">—</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {view === "Day" && (
        <div className="rounded-[20px] border border-border/70 bg-card p-4 shadow-card">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-semibold">{day} {MONTHS[ym.m]} {ym.y}</p>
            <div className="flex gap-1">
              <button
                onClick={() => { const date = new Date(ym.y, ym.m, day - 1); setYm({ y: date.getFullYear(), m: date.getMonth() }); setDay(date.getDate()); }}
                className="grid h-8 w-8 place-items-center rounded-[10px] border border-border/80"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => { const date = new Date(ym.y, ym.m, day + 1); setYm({ y: date.getFullYear(), m: date.getMonth() }); setDay(date.getDate()); }}
                className="grid h-8 w-8 place-items-center rounded-[10px] border border-border/80"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="space-y-2">
            {eventsFor(day).map((e) => (
              <EventRow key={e.id} e={e} actions onSelect={setSelectedEvent} />
            ))}
            {eventsFor(day).length === 0 && (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No events scheduled for this day.
              </p>
            )}
          </div>
        </div>
      )}

      {view === "List" && (
        <div className="space-y-2">
          {displayListRows.map((row) => (
            <EventRow key={row.id} e={row} onSelect={setSelectedEvent} />
          ))}
          {displayListRows.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No events scheduled in this period.
            </p>
          )}
        </div>
      )}

      {view === "Year" && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {MONTHS.map((m, i) => (
            <button
              key={m}
              onClick={() => {
                setYm({ y: ym.y, m: i });
                setView("Month");
              }}
              className={cn(
                "rounded-[20px] border border-border/70 bg-card p-4 text-left shadow-card hover:bg-muted/40",
                i === ym.m && "border-primary",
              )}
            >
              <p className="text-sm font-semibold">{m} {ym.y}</p>
              <p className="mt-1 text-2xl font-bold">{monthlyEventCounts[i] ?? 0}</p>
              <p className="text-xs text-muted-foreground">events</p>
            </button>
          ))}
        </div>
      )}

      <Sheet open={!!selectedEvent} onOpenChange={(open) => !open && setSelectedEvent(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          {selectedEvent && (
            <>
              <SheetHeader>
                <SheetTitle>{selectedEvent.title}</SheetTitle>
              </SheetHeader>
              <div className="mt-4 space-y-3">
                <div className="rounded-[14px] border border-border/70 bg-muted/25 p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    {labelForKind[selectedEvent.kind]} · {selectedEvent.date} · {selectedEvent.time}
                  </p>
                  <p className="mt-1 text-sm font-medium">{selectedEvent.title}</p>
                  {selectedEvent.status && (
                    <p className="mt-1 text-xs text-muted-foreground">Status: {selectedEvent.status}</p>
                  )}
                  <p className="text-xs text-muted-foreground">Assigned to: {selectedEvent.lead}</p>
                </div>

                {selectedEvent.recordId && (
                  <div className="rounded-[14px] border border-border/70 p-3">
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Linked lead / record
                    </p>
                    {linkedRecord.isLoading && (
                      <p className="text-sm text-muted-foreground">Loading linked record…</p>
                    )}
                    {linkedRecord.data && (
                      <div className="space-y-1.5 text-sm">
                        <p className="font-semibold">{linkedRecord.data.name}</p>
                        {linkedRecord.data.phone && <p className="text-muted-foreground">Phone: {linkedRecord.data.phone}</p>}
                        {linkedRecord.data.email && <p className="text-muted-foreground">Email: {linkedRecord.data.email}</p>}
                        {linkedRecord.data.destination && <p className="text-muted-foreground">Destination: {linkedRecord.data.destination}</p>}
                        <p className="text-muted-foreground">Status: {linkedRecord.data.status}</p>
                        {selectedEvent.moduleId === "leads" && (
                          <a
                            href={`/leads/${encodeURIComponent(selectedEvent.recordId)}`}
                            className="mt-2 inline-flex h-8 items-center rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground"
                          >
                            Open lead details
                          </a>
                        )}
                      </div>
                    )}
                    {linkedRecord.isError && (
                      <p className="text-sm text-muted-foreground">
                        This item is not linked to a lead record.
                      </p>
                    )}
                  </div>
                )}

                {!selectedEvent.recordId && (
                  <p className="text-sm text-muted-foreground">
                    This calendar item has no linked lead record yet.
                  </p>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
