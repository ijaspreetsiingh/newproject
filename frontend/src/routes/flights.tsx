import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Loader2, Plane, Search, Users } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/auth";
import { Button } from "@/components/ui/button";
import { Card, PageHeader, Pill, SegmentedControl, TabBar, meta } from "@/components/crm/kit";
import { ModuleRecordsWorkspace } from "@/features/modules/module-records";
import { FlightDatesTab, FlightInventoryTab } from "@/features/packages/flights";

export const Route = createFileRoute("/flights")({
  head: () =>
    meta("Flight search", "Search flight inventory — live Amadeus fares when connected, demo otherwise."),
  component: FlightsPage,
});

type PriceBreakup = {
  supplierNet: { amount: number };
  markup: { amount: number };
  serviceFee: { amount: number };
  tax: { amount: number };
  tcs: { amount: number };
  total: { amount: number };
};

/**
 * A search result. Live Amadeus fares carry fewer fields than the demo
 * inventory (no flight number, stops, baggage or price breakup), so everything
 * beyond the core is optional and the card renders only what it was given.
 */
type FlightOffer = {
  id: string;
  searchId?: string;
  airline: string;
  flightNumber?: string;
  origin?: string;
  destination?: string;
  departure?: { airport?: string; time?: string };
  arrival?: { airport?: string; time?: string };
  durationMinutes?: number;
  stops?: number;
  cabin?: string;
  price: number;
  supplierNet?: number;
  currency: string;
  refundable?: boolean;
  baggageSummary?: string;
  seatsLeft?: number;
  priceBreakup?: PriceBreakup;
  expiresAt?: string;
  mock?: boolean;
};

type Pagination = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  maxRows: number;
  capped: boolean;
};

type FlightSearchResponse = {
  /** True when the fare came from a connected supplier; false for demo/contract. */
  configured?: boolean;
  mock?: boolean;
  message?: string;
  currency?: string;
  offers: FlightOffer[];
  pagination?: Pagination;
};

type SearchMode = "live" | "demo";
type FlightSearchResult = { response: FlightSearchResponse; mode: SearchMode };

type SearchForm = {
  from: string;
  to: string;
  date: string;
  adults: number;
  cabin: "ECONOMY" | "PREMIUM_ECONOMY" | "BUSINESS" | "FIRST";
};

type Passenger = {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: "MALE" | "FEMALE";
};

const inputCls =
  "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15";

function isoDate(offsetDays: number): string {
  return new Date(Date.now() + offsetDays * 86_400_000).toISOString().slice(0, 10);
}

function formatTime(value: string | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return value;
  return date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return `${hours}h ${rest}m`;
}

function inr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

function FlightsPage() {
  const [form, setForm] = useState<SearchForm>({
    from: "DEL",
    to: "BOM",
    date: isoDate(1),
    adults: 1,
    cabin: "ECONOMY",
  });
  const [submitted, setSubmitted] = useState<SearchForm | null>(null);
  const [page, setPage] = useState(1);
  // One entry per adult selected in the search form. Booking sends all of
  // them, so a 3-passenger search books three passengers instead of one.
  const [passengers, setPassengers] = useState<Passenger[]>([
    { firstName: "", lastName: "", dateOfBirth: "", gender: "MALE" },
  ]);
  const [contact, setContact] = useState({ email: "", phone: "" });
  const [bookingId, setBookingId] = useState("");
  const [confirmation, setConfirmation] = useState<{
    pnr: string;
    reference: string;
    mock: boolean;
  } | null>(null);

  const searchQuery = useQuery({
    queryKey: ["flights", "search", submitted, page],
    enabled: Boolean(submitted),
    queryFn: async (): Promise<FlightSearchResult> => {
      const base = new URLSearchParams({
        from: submitted!.from,
        to: submitted!.to,
        date: submitted!.date,
        adults: String(submitted!.adults),
        cabin: submitted!.cabin,
        page: String(page),
        pageSize: "20",
      });
      // Live inventory first. Without supplier credentials the server answers
      // `configured: false` without charging anyone, so we then ask for the
      // clearly-labelled demo fares instead of showing an empty page.
      const live = await api.get<FlightSearchResponse>(`/flights/search?${base.toString()}`);
      if (live.configured) return { response: live, mode: "live" };
      const demoParams = new URLSearchParams(base);
      demoParams.set("mock", "true");
      const demo = await api.get<FlightSearchResponse>(`/flights/search?${demoParams.toString()}`);
      return { response: demo, mode: "demo" };
    },
  });

  const result = searchQuery.data;
  const mode: SearchMode = result?.mode ?? "demo";
  const offers = result?.response.offers ?? [];
  const pagination = result?.response.pagination;
  const live = mode === "live";

  // One stable client reference per offer: retrying a booking after a network
  // error returns the original confirmation instead of booking again.
  const bookingRefs = useMemo(() => {
    const refs = new Map<string, string>();
    for (const offer of result?.response.offers ?? []) {
      refs.set(offer.id, crypto.randomUUID());
    }
    return refs;
  }, [result]);

  const runSearch = () => {
    if (!/^[A-Za-z]{3}$/.test(form.from) || !/^[A-Za-z]{3}$/.test(form.to)) {
      toast.error("Use 3-letter airport codes, for example DEL and BOM");
      return;
    }
    if (!form.date) {
      toast.error("Choose a departure date");
      return;
    }
    setSubmitted({
      ...form,
      from: form.from.toUpperCase(),
      to: form.to.toUpperCase(),
    });
    setPage(1);
    setConfirmation(null);
  };

  const updatePassenger = (index: number, patch: Partial<Passenger>) => {
    setPassengers((current) =>
      current.map((passenger, position) =>
        position === index ? { ...passenger, ...patch } : passenger,
      ),
    );
  };

  const book = async (offer: FlightOffer) => {
    if (!submitted) return;
    const email = contact.email.trim();
    const phone = contact.phone.trim();
    const names = passengers.map((passenger) => ({
      firstName: passenger.firstName.trim(),
      lastName: passenger.lastName.trim(),
    }));

    if (!email || !phone) {
      toast.error("Enter the contact email and phone before booking");
      return;
    }
    if (names.some((passenger) => !passenger.firstName || !passenger.lastName)) {
      toast.error("Enter the first and last name of every passenger");
      return;
    }
    if (names.length !== submitted.adults) {
      toast.error(
        `This search is for ${submitted.adults} passenger(s) — fill ${submitted.adults} names`,
      );
      return;
    }
    if (live && passengers.some((passenger) => !passenger.dateOfBirth)) {
      toast.error("Enter every passenger's date of birth — a live PNR needs it");
      return;
    }

    setBookingId(offer.id);
    try {
      if (live) {
        // Live Amadeus path: the signed offer id is the only handle the server
        // accepts. A real PNR is issued.
        const response = await api.post<{ pnr: string; orderId: string }>("/flights/book", {
          flightOfferId: offer.id,
          passengers: passengers.map((passenger) => ({
            firstName: passenger.firstName.trim(),
            lastName: passenger.lastName.trim(),
            dateOfBirth: passenger.dateOfBirth,
            gender: passenger.gender,
          })),
          contactEmail: email,
          contactPhone: phone,
        });
        setConfirmation({ pnr: response.pnr, reference: response.orderId, mock: false });
        toast.success(`Booking confirmed: ${response.pnr}`);
      } else {
        const response = await api.post<{
          duplicate: boolean;
          mock: boolean;
          booking: { supplierPnr: string | null } | null;
          intent: { clientReference: string };
        }>("/flights/book", {
          offerId: offer.id,
          origin: offer.origin ?? submitted.from,
          destination: offer.destination ?? submitted.to,
          departDate: submitted.date,
          airline: offer.airline,
          flightNumber: offer.flightNumber ?? "",
          departureAt: offer.departure?.time ?? "",
          arrivalAt: offer.arrival?.time ?? "",
          durationMinutes: offer.durationMinutes ?? 0,
          cabin: offer.cabin ?? submitted.cabin,
          supplierNet: offer.supplierNet ?? offer.price,
          currency: offer.currency,
          refundable: offer.refundable ?? false,
          baggage: offer.baggageSummary ?? "",
          passengers: names.map((passenger) => ({ type: "ADT" as const, ...passenger })),
          contactEmail: email,
          contactPhone: phone,
          clientReference: bookingRefs.get(offer.id) ?? crypto.randomUUID(),
        });

        const pnr = response.booking?.supplierPnr ?? "—";
        setConfirmation({
          pnr,
          reference: response.intent.clientReference,
          mock: response.mock,
        });
        toast.success(
          response.duplicate
            ? `Already booked — original confirmation ${pnr}`
            : `Booking confirmed: ${pnr}`,
        );
      }
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBookingId("");
    }
  };

  const [tab, setTab] = useState<"Search & Book" | "Ticketing Records" | "Seat Blocks & Dates">("Search & Book");
  const [inventoryTab, setInventoryTab] = useState<"blocks" | "dates">("blocks");

  return (
    <div className="space-y-5">
      <PageHeader
        title="Flights"
        subtitle="Search live fares and book tickets, keep PNR/ticketing records and manage seat blocks in one place."
      />
      <TabBar
        tabs={["Search & Book", "Ticketing Records", "Seat Blocks & Dates"]}
        value={tab}
        onChange={(next) => setTab(next as typeof tab)}
      />

      {tab === "Search & Book" && (
        <>
      <Card title="Search flights">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <label className="space-y-1 text-sm">
            <span className="text-xs font-medium text-muted-foreground">From</span>
            <input
              className={inputCls}
              value={form.from}
              maxLength={3}
              placeholder="DEL"
              onChange={(event) => setForm({ ...form, from: event.target.value.toUpperCase() })}
            />
          </label>
          <label className="space-y-1 text-sm">
            <span className="text-xs font-medium text-muted-foreground">To</span>
            <input
              className={inputCls}
              value={form.to}
              maxLength={3}
              placeholder="BOM"
              onChange={(event) => setForm({ ...form, to: event.target.value.toUpperCase() })}
            />
          </label>
          <label className="space-y-1 text-sm">
            <span className="text-xs font-medium text-muted-foreground">Date</span>
            <input
              type="date"
              className={inputCls}
              value={form.date}
              min={isoDate(0)}
              onChange={(event) => setForm({ ...form, date: event.target.value })}
            />
          </label>
          <label className="space-y-1 text-sm">
            <span className="text-xs font-medium text-muted-foreground">Adults</span>
            <input
              type="number"
              min={1}
              max={9}
              className={inputCls}
              value={form.adults}
              onChange={(event) => {
                const adults = Math.max(1, Math.min(9, Number(event.target.value) || 1));
                setForm({ ...form, adults });
                setPassengers((current) => {
                  const next = [...current];
                  while (next.length < adults)
                    next.push({ firstName: "", lastName: "", dateOfBirth: "", gender: "MALE" });
                  return next.slice(0, adults);
                });
              }}
            />
          </label>
          <label className="space-y-1 text-sm">
            <span className="text-xs font-medium text-muted-foreground">Cabin</span>
            <select
              className={inputCls}
              value={form.cabin}
              onChange={(event) =>
                setForm({ ...form, cabin: event.target.value as SearchForm["cabin"] })
              }
            >
              <option value="ECONOMY">Economy</option>
              <option value="PREMIUM_ECONOMY">Premium economy</option>
              <option value="BUSINESS">Business</option>
              <option value="FIRST">First</option>
            </select>
          </label>
          <div className="flex items-end">
            <Button className="w-full" onClick={runSearch}>
              <Search className="h-4 w-4" />
              Search
            </Button>
          </div>
        </div>
      </Card>

      <Card title={`Passengers (${form.adults})`}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="space-y-1 text-sm">
            <span className="text-xs font-medium text-muted-foreground">Contact email</span>
            <input
              className={inputCls}
              type="email"
              value={contact.email}
              placeholder="asha@example.com"
              onChange={(event) => setContact({ ...contact, email: event.target.value })}
            />
          </label>
          <label className="space-y-1 text-sm">
            <span className="text-xs font-medium text-muted-foreground">Contact phone</span>
            <input
              className={inputCls}
              value={contact.phone}
              placeholder="9876543210"
              onChange={(event) => setContact({ ...contact, phone: event.target.value })}
            />
          </label>
        </div>

        <div className="mt-3 space-y-2">
          {passengers.map((passenger, index) => (
            <div
              key={index}
              className={
                live ? "grid gap-2 sm:grid-cols-4" : "grid gap-2 sm:grid-cols-2"
              }
            >
              <label className="space-y-1 text-sm">
                <span className="text-xs font-medium text-muted-foreground">
                  Adult {index + 1} first name
                </span>
                <input
                  className={inputCls}
                  value={passenger.firstName}
                  placeholder="Asha"
                  onChange={(event) => updatePassenger(index, { firstName: event.target.value })}
                />
              </label>
              <label className="space-y-1 text-sm">
                <span className="text-xs font-medium text-muted-foreground">
                  Adult {index + 1} last name
                </span>
                <input
                  className={inputCls}
                  value={passenger.lastName}
                  placeholder="Verma"
                  onChange={(event) => updatePassenger(index, { lastName: event.target.value })}
                />
              </label>
              {live ? (
                <>
                  <label className="space-y-1 text-sm">
                    <span className="text-xs font-medium text-muted-foreground">Date of birth</span>
                    <input
                      type="date"
                      className={inputCls}
                      value={passenger.dateOfBirth}
                      onChange={(event) =>
                        updatePassenger(index, { dateOfBirth: event.target.value })
                      }
                    />
                  </label>
                  <label className="space-y-1 text-sm">
                    <span className="text-xs font-medium text-muted-foreground">Gender</span>
                    <select
                      className={inputCls}
                      value={passenger.gender}
                      onChange={(event) =>
                        updatePassenger(index, {
                          gender: event.target.value as Passenger["gender"],
                        })
                      }
                    >
                      <option value="MALE">Male</option>
                      <option value="FEMALE">Female</option>
                    </select>
                  </label>
                </>
              ) : null}
            </div>
          ))}
        </div>

        <p className="mt-2 text-xs text-muted-foreground">
          {live
            ? "Live Amadeus booking needs each passenger's name, date of birth and gender to issue a PNR."
            : "Demo fares do not require a date of birth — the mock PNR is clearly marked and never charged."}
        </p>
      </Card>

      {confirmation ? (
        <div className="rounded-xl border border-emerald-300/70 bg-emerald-50 p-4 text-sm text-emerald-900">
          <p className="font-semibold">
            {confirmation.mock ? "Mock booking confirmed" : "Booking confirmed"} — PNR{" "}
            {confirmation.pnr}
          </p>
          <p className="mt-1 text-xs">Client reference {confirmation.reference}.</p>
        </div>
      ) : null}

      {searchQuery.isLoading ? (
        <p className="text-sm text-muted-foreground">Searching flights…</p>
      ) : null}

      {searchQuery.isError ? (
        <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          Could not search flights: {errorMessage(searchQuery.error)}
        </p>
      ) : null}

      {searchQuery.data ? (
        <>
          <div
            className={
              live
                ? "rounded-xl border border-emerald-300/70 bg-emerald-50 p-3 text-sm text-emerald-900"
                : "rounded-xl border border-amber-300/70 bg-amber-50 p-3 text-sm text-amber-900"
            }
          >
            {live ? (
              <>
                <p className="font-medium">Live Amadeus inventory</p>
                <p className="mt-0.5 text-xs">
                  Fares, availability and the PNR come from your connected Amadeus account.
                </p>
              </>
            ) : (
              <>
                <p className="font-medium">Demo inventory</p>
                <p className="mt-0.5 text-xs">
                  No Amadeus account is connected, so these fares are simulated and no real ticket
                  is issued.{" "}
                  <Link to="/integrations" className="underline">
                    Connect Amadeus in Integrations
                  </Link>{" "}
                  to search live.
                </p>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              {pagination?.total ?? offers.length} fares found
              {pagination?.capped ? ` (capped at ${pagination.maxRows} rows)` : ""}
            </p>
            {pagination ? (
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                >
                  Previous
                </Button>
                <span className="text-xs text-muted-foreground">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage((current) => current + 1)}
                >
                  Next
                </Button>
              </div>
            ) : null}
          </div>

          <div className="space-y-3">
            {offers.map((offer) => (
              <div
                key={offer.id}
                className="rounded-[16px] border border-border/70 bg-card p-4 shadow-card"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="grid h-9 w-9 place-items-center rounded-lg bg-slate-900 text-white">
                        <Plane className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold">
                          {offer.airline || "Flight"}
                          {offer.flightNumber ? ` · ${offer.flightNumber}` : ""}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {offer.cabin ? `${offer.cabin.replace("_", " ").toLowerCase()} · ` : ""}
                          {typeof offer.stops === "number"
                            ? offer.stops === 0
                              ? "Non-stop"
                              : `${offer.stops} stop`
                            : "Scheduled service"}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
                      <div>
                        <p className="text-base font-semibold">{formatTime(offer.departure?.time)}</p>
                        <p className="text-xs text-muted-foreground">
                          {offer.departure?.airport || offer.origin || "—"}
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-base font-semibold">{formatTime(offer.arrival?.time)}</p>
                        <p className="text-xs text-muted-foreground">
                          {offer.arrival?.airport || offer.destination || "—"}
                        </p>
                      </div>
                      {typeof offer.durationMinutes === "number" ? (
                        <span className="text-xs text-muted-foreground">
                          {formatDuration(offer.durationMinutes)}
                        </span>
                      ) : null}
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                      {typeof offer.refundable === "boolean" ? (
                        <Pill tone={offer.refundable ? "green" : "gray"}>
                          {offer.refundable ? "Refundable" : "Non-refundable"}
                        </Pill>
                      ) : null}
                      {offer.baggageSummary ? <span>Baggage {offer.baggageSummary}</span> : null}
                      {typeof offer.seatsLeft === "number" ? (
                        <span>{offer.seatsLeft} seats left</span>
                      ) : null}
                      {offer.mock ? <Pill tone="blue">Mock</Pill> : null}
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-lg font-semibold">{inr(offer.price)}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {offer.priceBreakup
                        ? `incl. ${inr(offer.priceBreakup.tax.amount)} GST · markup ${inr(
                            offer.priceBreakup.markup.amount,
                          )}`
                        : `${offer.currency} · gross fare`}
                    </p>
                    <Button
                      className="mt-2"
                      size="sm"
                      disabled={bookingId !== ""}
                      onClick={() => void book(offer)}
                    >
                      {bookingId === offer.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Users className="h-3.5 w-3.5" />
                      )}
                      Book
                    </Button>
                  </div>
                </div>
              </div>
            ))}

            {offers.length === 0 ? (
              <p className="rounded-xl border border-dashed bg-card py-10 text-center text-sm text-muted-foreground">
                {result?.response.message ?? "No flights match this search."}
              </p>
            ) : null}
          </div>
        </>
      ) : null}
        </>
      )}

      {tab === "Ticketing Records" && <ModuleRecordsWorkspace moduleId="flights" embedded />}

      {tab === "Seat Blocks & Dates" && (
        <div className="space-y-4">
          <SegmentedControl
            value={inventoryTab}
            onChange={(next) => setInventoryTab(next as typeof inventoryTab)}
            options={[
              { value: "blocks", label: "Seat Blocks" },
              { value: "dates", label: "Flight Dates" },
            ]}
          />
          {inventoryTab === "blocks" ? <FlightInventoryTab /> : <FlightDatesTab />}
        </div>
      )}
    </div>
  );
}
