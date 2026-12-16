import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Loader2, Plane, Search, Users } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/auth";
import { Button } from "@/components/ui/button";
import { Card, PageHeader, Pill, meta } from "@/components/crm/kit";

export const Route = createFileRoute("/flights")({
  head: () => meta("Flight search", "Search live flight inventory and create a booking."),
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

type FlightOffer = {
  id: string;
  airline: string;
  flightNumber: string;
  origin: string;
  destination: string;
  departure: { airport: string; time: string };
  arrival: { airport: string; time: string };
  durationMinutes: number;
  stops: number;
  cabin: string;
  price: number;
  supplierNet: number;
  currency: string;
  refundable: boolean;
  baggageSummary: string;
  seatsLeft: number;
  priceBreakup: PriceBreakup;
  expiresAt: string;
  mock: boolean;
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
  mock: boolean;
  currency: string;
  offers: FlightOffer[];
  pagination: Pagination;
};

type SearchForm = {
  from: string;
  to: string;
  date: string;
  adults: number;
  cabin: "ECONOMY" | "PREMIUM_ECONOMY" | "BUSINESS" | "FIRST";
};

const inputCls =
  "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15";

function isoDate(offsetDays: number): string {
  return new Date(Date.now() + offsetDays * 86_400_000).toISOString().slice(0, 10);
}

function formatTime(value: string): string {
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
  const [passengers, setPassengers] = useState<Array<{ firstName: string; lastName: string }>>([
    { firstName: "", lastName: "" },
  ]);
  const [contact, setContact] = useState({ email: "", phone: "" });
  const [bookingId, setBookingId] = useState("");
  const [confirmation, setConfirmation] = useState<{
    pnr: string;
    reference: string;
    mock: boolean;
  } | null>(null);

  const searchQuery = useQuery({
    queryKey: ["flights", "mock", submitted, page],
    enabled: Boolean(submitted),
    queryFn: () => {
      const params = new URLSearchParams({
        mock: "true",
        from: submitted!.from,
        to: submitted!.to,
        date: submitted!.date,
        adults: String(submitted!.adults),
        cabin: submitted!.cabin,
        page: String(page),
        pageSize: "20",
      });
      return api.get<FlightSearchResponse>(`/flights/search?${params.toString()}`);
    },
  });

  // One stable client reference per offer: retrying a booking after a network
  // error returns the original confirmation instead of booking again.
  const bookingRefs = useMemo(() => {
    const refs = new Map<string, string>();
    for (const offer of searchQuery.data?.offers ?? []) {
      refs.set(offer.id, crypto.randomUUID());
    }
    return refs;
  }, [searchQuery.data]);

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

  const updatePassenger = (
    index: number,
    field: "firstName" | "lastName",
    value: string,
  ) => {
    setPassengers((current) =>
      current.map((passenger, position) =>
        position === index ? { ...passenger, [field]: value } : passenger,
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

    setBookingId(offer.id);
    try {
      const response = await api.post<{
        duplicate: boolean;
        mock: boolean;
        booking: { supplierPnr: string | null } | null;
        intent: { clientReference: string };
      }>("/flights/book", {
        offerId: offer.id,
        origin: offer.origin,
        destination: offer.destination,
        departDate: submitted.date,
        airline: offer.airline,
        flightNumber: offer.flightNumber,
        departureAt: offer.departure.time,
        arrivalAt: offer.arrival.time,
        durationMinutes: offer.durationMinutes,
        cabin: offer.cabin,
        supplierNet: offer.supplierNet,
        currency: offer.currency,
        refundable: offer.refundable,
        baggage: offer.baggageSummary,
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
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBookingId("");
    }
  };

  const offers = searchQuery.data?.offers ?? [];
  const pagination = searchQuery.data?.pagination;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Flight search"
        subtitle="Demo inventory works without supplier credentials — booking creates a mock PNR."
      />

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
                  while (next.length < adults) next.push({ firstName: "", lastName: "" });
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
              className="grid gap-2 sm:grid-cols-2"
            >
              <label className="space-y-1 text-sm">
                <span className="text-xs font-medium text-muted-foreground">
                  Adult {index + 1} first name
                </span>
                <input
                  className={inputCls}
                  value={passenger.firstName}
                  placeholder="Asha"
                  onChange={(event) =>
                    updatePassenger(index, "firstName", event.target.value)
                  }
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
                  onChange={(event) => updatePassenger(index, "lastName", event.target.value)}
                />
              </label>
            </div>
          ))}
        </div>

        <p className="mt-2 text-xs text-muted-foreground">
          Every adult on this list is sent to the supplier. Mock PNRs are clearly marked and never
          charged.
        </p>
      </Card>

      {confirmation ? (
        <div className="rounded-xl border border-emerald-300/70 bg-emerald-50 p-4 text-sm text-emerald-900">
          <p className="font-semibold">
            {confirmation.mock ? "Mock booking confirmed" : "Booking confirmed"} — PNR{" "}
            {confirmation.pnr}
          </p>
          <p className="mt-1 text-xs">
            Client reference {confirmation.reference}. Pressing Book again with the same reference
            returns this same PNR instead of creating another booking.
          </p>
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
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              {pagination?.total ?? 0} fares found
              {pagination?.capped ? ` (capped at ${pagination.maxRows} rows)` : ""}
            </p>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={!pagination || pagination.page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                Previous
              </Button>
              <span className="text-xs text-muted-foreground">
                Page {pagination?.page ?? 1} of {pagination?.totalPages ?? 1}
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={!pagination || pagination.page >= pagination.totalPages}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
              </Button>
            </div>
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
                          {offer.airline} · {offer.flightNumber}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {offer.cabin.replace("_", " ").toLowerCase()} ·{" "}
                          {offer.stops === 0 ? "Non-stop" : `${offer.stops} stop`}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
                      <div>
                        <p className="text-base font-semibold">{formatTime(offer.departure.time)}</p>
                        <p className="text-xs text-muted-foreground">
                          {offer.departure.airport} · {formatTime(offer.departure.time)}
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-base font-semibold">{formatTime(offer.arrival.time)}</p>
                        <p className="text-xs text-muted-foreground">{offer.arrival.airport}</p>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {formatDuration(offer.durationMinutes)}
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                      <Pill tone={offer.refundable ? "green" : "gray"}>
                        {offer.refundable ? "Refundable" : "Non-refundable"}
                      </Pill>
                      <span>Baggage {offer.baggageSummary || "—"}</span>
                      <span>{offer.seatsLeft} seats left</span>
                      <Pill tone="blue">Mock</Pill>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-lg font-semibold">{inr(offer.price)}</p>
                    <p className="text-[11px] text-muted-foreground">
                      incl. {inr(offer.priceBreakup.tax.amount)} GST · markup{" "}
                      {inr(offer.priceBreakup.markup.amount)}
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
                No flights match this search.
              </p>
            ) : null}
          </div>
        </>
      ) : null}
    </div>
  );
}
