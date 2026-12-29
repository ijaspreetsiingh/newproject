import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BedDouble, Hotel, Loader2, MapPin, Search, Star } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/auth";
import { Button } from "@/components/ui/button";
import { Card, PageHeader, Pill, SegmentedControl, TabBar, meta } from "@/components/crm/kit";
import { ModuleRecordsWorkspace } from "@/features/modules/module-records";
import { HotelAvailabilityTab, PackageHotelsTab, RoomCategoriesTab } from "@/features/packages/package-hotels";

export const Route = createFileRoute("/hotels")({
  head: () =>
    meta(
      "Hotel search",
      "Search hotel inventory — live Hotelbeds rates when connected, contract rates or demo otherwise.",
    ),
  component: HotelsPage,
});

/**
 * A bookable room. Live Hotelbeds rates carry fewer fields than demo inventory
 * (no total, no supplier net) and contract rates have no supplier rate key, so
 * only the core is required and the card renders whatever it was given.
 */
type HotelRoom = {
  code: string;
  name: string;
  boardName: string;
  /** Hotelbeds rate key — the only handle accepted at booking. Null for contract rates. */
  rateKey: string | null;
  net: number;
  currency: string;
  allotment: number;
  cancellationPolicies: string;
  /** Present on demo inventory only. */
  total?: number;
  supplierNet?: number;
};

type HotelCard = {
  code: string;
  name: string;
  categoryName?: string;
  destinationName?: string;
  address?: string;
  starRating?: number;
  rooms: HotelRoom[];
};

type Pagination = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  maxRows: number;
  capped: boolean;
};

type HotelSearchResponse = {
  /** True when the rates came from a connected supplier; false for contract/demo. */
  configured?: boolean;
  mock?: boolean;
  message?: string;
  currency?: string;
  hotels: HotelCard[];
  pagination?: Pagination;
};

type SearchMode = "live" | "contract" | "demo";
type HotelSearchResult = { response: HotelSearchResponse; mode: SearchMode };

type SearchForm = {
  city: string;
  checkIn: string;
  checkOut: string;
  guests: number;
};

const inputCls =
  "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15";

function isoDate(offsetDays: number): string {
  return new Date(Date.now() + offsetDays * 86_400_000).toISOString().slice(0, 10);
}

function inr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

function HotelsPage() {
  const [form, setForm] = useState<SearchForm>({
    city: "Goa",
    checkIn: isoDate(7),
    checkOut: isoDate(10),
    guests: 2,
  });
  const [submitted, setSubmitted] = useState<SearchForm | null>(null);
  const [page, setPage] = useState(1);
  const [traveller, setTraveller] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
  });
  const [bookingId, setBookingId] = useState("");
  const [confirmation, setConfirmation] = useState<{
    confirmation: string;
    reference: string;
    mock: boolean;
  } | null>(null);

  const searchQuery = useQuery({
    queryKey: ["hotels", "search", submitted, page],
    enabled: Boolean(submitted),
    queryFn: async (): Promise<HotelSearchResult> => {
      const base = new URLSearchParams({
        destination: submitted!.city,
        checkIn: submitted!.checkIn,
        checkOut: submitted!.checkOut,
        rooms: "1",
        adults: String(submitted!.guests),
        page: String(page),
        pageSize: "12",
      });
      // Live inventory first. With no Hotelbeds account the server answers
      // `configured: false` without charging anyone.
      const live = await api.get<HotelSearchResponse>(`/hotels/search?${base.toString()}`);
      if (live.configured) return { response: live, mode: "live" };
      // Not connected, but the agency's own negotiated contract rates are real
      // data — show those rather than hiding them behind a demo.
      if ((live.hotels?.length ?? 0) > 0) return { response: live, mode: "contract" };
      // Nothing configured at all: fall back to clearly-labelled demo inventory.
      const demoParams = new URLSearchParams(base);
      demoParams.set("mock", "true");
      const demo = await api.get<HotelSearchResponse>(`/hotels/search?${demoParams.toString()}`);
      return { response: demo, mode: "demo" };
    },
  });

  const result = searchQuery.data;
  const mode: SearchMode = result?.mode ?? "demo";
  const hotels = result?.response.hotels ?? [];
  const pagination = result?.response.pagination;
  const live = mode === "live";
  const demo = mode === "demo";

  // Stable per-room references: a retried demo Book returns the same confirmation.
  const bookingRefs = useMemo(() => {
    const refs = new Map<string, string>();
    for (const hotel of result?.response.hotels ?? []) {
      for (const room of hotel.rooms) {
        if (room.rateKey) refs.set(room.rateKey, crypto.randomUUID());
      }
    }
    return refs;
  }, [result]);

  const runSearch = () => {
    if (!form.city.trim()) {
      toast.error("Enter a city");
      return;
    }
    if (!form.checkIn || !form.checkOut || form.checkOut <= form.checkIn) {
      toast.error("Check-out must be after check-in");
      return;
    }
    setSubmitted({ ...form, city: form.city.trim() });
    setPage(1);
    setConfirmation(null);
  };

  const book = async (hotel: HotelCard, room: HotelRoom) => {
    if (!submitted || !room.rateKey) return;
    const firstName = traveller.firstName.trim();
    const lastName = traveller.lastName.trim();
    const email = traveller.email.trim();
    const phone = traveller.phone.trim();
    if (!firstName || !lastName || !email || !phone) {
      toast.error("Enter the guest name, email and phone before booking");
      return;
    }

    const amount = room.total ?? room.net;
    setBookingId(room.rateKey);
    try {
      if (live) {
        // Live Hotelbeds path: the rate key is the only handle the supplier
        // accepts. A real confirmation number is issued.
        const response = await api.post<{
          confirmation: string;
          status: string;
          recordId: string | null;
        }>("/hotels/book", {
          rateKey: room.rateKey,
          hotelName: hotel.name,
          roomName: room.name,
          checkIn: submitted.checkIn,
          checkOut: submitted.checkOut,
          amount,
          supplierNet: room.supplierNet ?? room.net,
          currency: room.currency,
          guests: submitted.guests,
          holder: { firstName, lastName, email, phone },
        });

        setConfirmation({
          confirmation: response.confirmation,
          reference: response.recordId ?? "",
          mock: false,
        });
        toast.success(`Hotel confirmed: ${response.confirmation}`);
      } else {
        const response = await api.post<{
          duplicate: boolean;
          mock: boolean;
          confirmation: string | null;
          intent: { clientReference: string };
        }>("/hotels/book", {
          mock: true,
          rateKey: room.rateKey,
          hotelName: hotel.name,
          roomName: room.name,
          checkIn: submitted.checkIn,
          checkOut: submitted.checkOut,
          amount,
          supplierNet: room.supplierNet ?? room.net,
          currency: room.currency,
          guests: submitted.guests,
          holder: { firstName, lastName, email, phone },
          clientReference: bookingRefs.get(room.rateKey) ?? crypto.randomUUID(),
        });

        const confirmationNo = response.confirmation ?? "—";
        setConfirmation({
          confirmation: confirmationNo,
          reference: response.intent.clientReference,
          mock: response.mock,
        });
        toast.success(
          response.duplicate
            ? `Already booked — original confirmation ${confirmationNo}`
            : `Hotel confirmed: ${confirmationNo}`,
        );
      }
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBookingId("");
    }
  };

  const [tab, setTab] = useState<"Search & Book" | "Rates & Availability" | "Hotel Records">("Search & Book");
  const [inventoryTab, setInventoryTab] = useState<"rates" | "rooms" | "availability">("rates");

  return (
    <div className="space-y-5">
      <PageHeader
        title="Hotels"
        subtitle="Search live and contract hotel rates, book rooms, manage rate cards/allotments and keep hotel records in one place."
      />
      <TabBar
        tabs={["Search & Book", "Rates & Availability", "Hotel Records"]}
        value={tab}
        onChange={(next) => setTab(next as typeof tab)}
      />

      {tab === "Search & Book" && (
        <>
      <Card title="Search hotels">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <label className="space-y-1 text-sm">
            <span className="text-xs font-medium text-muted-foreground">City</span>
            <input
              className={inputCls}
              value={form.city}
              placeholder="Goa"
              onChange={(event) => setForm({ ...form, city: event.target.value })}
            />
          </label>
          <label className="space-y-1 text-sm">
            <span className="text-xs font-medium text-muted-foreground">Check-in</span>
            <input
              type="date"
              className={inputCls}
              value={form.checkIn}
              min={isoDate(0)}
              onChange={(event) => setForm({ ...form, checkIn: event.target.value })}
            />
          </label>
          <label className="space-y-1 text-sm">
            <span className="text-xs font-medium text-muted-foreground">Check-out</span>
            <input
              type="date"
              className={inputCls}
              value={form.checkOut}
              min={form.checkIn || isoDate(0)}
              onChange={(event) => setForm({ ...form, checkOut: event.target.value })}
            />
          </label>
          <label className="space-y-1 text-sm">
            <span className="text-xs font-medium text-muted-foreground">Guests</span>
            <input
              type="number"
              min={1}
              max={20}
              className={inputCls}
              value={form.guests}
              onChange={(event) =>
                setForm({ ...form, guests: Math.max(1, Number(event.target.value) || 1) })
              }
            />
          </label>
          <div className="flex items-end">
            <Button className="w-full" onClick={runSearch}>
              <Search className="h-4 w-4" />
              Search
            </Button>
          </div>
        </div>
      </Card>

      <Card title="Guest details">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="space-y-1 text-sm">
            <span className="text-xs font-medium text-muted-foreground">First name</span>
            <input
              className={inputCls}
              value={traveller.firstName}
              placeholder="Asha"
              onChange={(event) => setTraveller({ ...traveller, firstName: event.target.value })}
            />
          </label>
          <label className="space-y-1 text-sm">
            <span className="text-xs font-medium text-muted-foreground">Last name</span>
            <input
              className={inputCls}
              value={traveller.lastName}
              placeholder="Verma"
              onChange={(event) => setTraveller({ ...traveller, lastName: event.target.value })}
            />
          </label>
          <label className="space-y-1 text-sm">
            <span className="text-xs font-medium text-muted-foreground">Email</span>
            <input
              className={inputCls}
              type="email"
              value={traveller.email}
              placeholder="asha@example.com"
              onChange={(event) => setTraveller({ ...traveller, email: event.target.value })}
            />
          </label>
          <label className="space-y-1 text-sm">
            <span className="text-xs font-medium text-muted-foreground">Phone</span>
            <input
              className={inputCls}
              value={traveller.phone}
              placeholder="9876543210"
              onChange={(event) => setTraveller({ ...traveller, phone: event.target.value })}
            />
          </label>
        </div>
      </Card>

      {confirmation ? (
        <div className="rounded-xl border border-emerald-300/70 bg-emerald-50 p-4 text-sm text-emerald-900">
          <p className="font-semibold">
            {confirmation.mock ? "Mock hotel confirmed" : "Hotel confirmed"} —{" "}
            {confirmation.confirmation}
          </p>
          <p className="mt-1 text-xs">
            {confirmation.mock
              ? `Client reference ${confirmation.reference}. Pressing Book again with the same reference returns this confirmation instead of creating another stay.`
              : "The stay was booked on Hotelbeds and the confirmation is attached to your workspace."}
          </p>
        </div>
      ) : null}

      {searchQuery.isLoading ? (
        <p className="text-sm text-muted-foreground">Searching hotels…</p>
      ) : null}

      {searchQuery.isError ? (
        <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          Could not search hotels: {errorMessage(searchQuery.error)}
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
                <p className="font-medium">Live Hotelbeds inventory</p>
                <p className="mt-0.5 text-xs">
                  Rates, availability and the confirmation come from your connected Hotelbeds
                  account.
                </p>
              </>
            ) : mode === "contract" ? (
              <>
                <p className="font-medium">Your contract rates</p>
                <p className="mt-0.5 text-xs">
                  {result?.response.message ??
                    "These are your own negotiated rates."}{" "}
                  <Link to="/integrations" className="underline">
                    Connect Hotelbeds in Integrations
                  </Link>{" "}
                  to search live availability and book online.
                </p>
              </>
            ) : (
              <>
                <p className="font-medium">Demo inventory</p>
                <p className="mt-0.5 text-xs">
                  No Hotelbeds account is connected, so these rates are simulated and no real stay
                  is booked.{" "}
                  <Link to="/integrations" className="underline">
                    Connect Hotelbeds in Integrations
                  </Link>{" "}
                  to search live.
                </p>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              {pagination?.total ?? hotels.length} properties found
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

          <div className="space-y-4">
            {hotels.map((hotel) => (
              <div
                key={hotel.code}
                className="rounded-[16px] border border-border/70 bg-card p-4 shadow-card"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="grid h-9 w-9 place-items-center rounded-lg bg-slate-900 text-white">
                        <Hotel className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold">{hotel.name}</p>
                        <p className="flex items-center gap-1 text-xs text-muted-foreground">
                          <MapPin className="h-3 w-3" />
                          {hotel.address || hotel.destinationName || "—"}
                        </p>
                      </div>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                      {hotel.starRating ? (
                        <Pill tone="blue">
                          <Star className="mr-1 inline h-3 w-3" />
                          {hotel.starRating}-star
                        </Pill>
                      ) : hotel.categoryName ? (
                        <Pill tone="blue">{hotel.categoryName}</Pill>
                      ) : null}
                      {demo ? <Pill tone="gray">Mock</Pill> : null}
                      {mode === "contract" ? <Pill tone="gray">Contract rate</Pill> : null}
                    </div>
                  </div>
                </div>

                <div className="mt-3 divide-y rounded-xl border border-border/60">
                  {hotel.rooms.map((room) => (
                    <div
                      key={room.rateKey ?? `${hotel.code}-${room.code}-${room.name}`}
                      className="flex flex-wrap items-center justify-between gap-2 p-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium">
                          {room.name}{" "}
                          {room.boardName ? (
                            <span className="text-xs text-muted-foreground">· {room.boardName}</span>
                          ) : null}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {room.cancellationPolicies} · {room.allotment} rooms left
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className="text-sm font-semibold">{inr(room.total ?? room.net)}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {room.total
                              ? "total, all guests"
                              : live
                                ? "supplier net"
                                : "contract rate"}
                          </p>
                        </div>
                        {room.rateKey ? (
                          <Button
                            size="sm"
                            disabled={bookingId !== ""}
                            onClick={() => void book(hotel, room)}
                          >
                            {bookingId === room.rateKey ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <BedDouble className="h-3.5 w-3.5" />
                            )}
                            Book
                          </Button>
                        ) : (
                          <span className="max-w-[7rem] text-right text-[11px] text-muted-foreground">
                            Confirm with supplier
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            {hotels.length === 0 ? (
              <p className="rounded-xl border border-dashed bg-card py-10 text-center text-sm text-muted-foreground">
                {result?.response.message ?? "No hotels match this search."}
              </p>
            ) : null}
          </div>
        </>
      ) : null}
        </>
      )}

      {tab === "Rates & Availability" && (
        <div className="space-y-4">
          <SegmentedControl
            value={inventoryTab}
            onChange={(next) => setInventoryTab(next as typeof inventoryTab)}
            options={[
              { value: "rates", label: "Room Rates" },
              { value: "rooms", label: "Room Categories" },
              { value: "availability", label: "Availability" },
            ]}
          />
          {inventoryTab === "rates" && <PackageHotelsTab />}
          {inventoryTab === "rooms" && <RoomCategoriesTab />}
          {inventoryTab === "availability" && <HotelAvailabilityTab />}
        </div>
      )}

      {tab === "Hotel Records" && <ModuleRecordsWorkspace moduleId="hotels" embedded />}
    </div>
  );
}
