import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type ComponentType, type CSSProperties, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Bell,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock3,
  Compass,
  CreditCard,
  Download,
  FileText,
  FolderDown,
  Headphones,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  Plane,
  ReceiptText,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Sun,
  Moon,
  UserRound,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { meta } from "@/components/crm/kit";
import "@/styles/customer-portal.css";

export const Route = createFileRoute("/customer")({
  head: () => meta("My travel portal", "Your trips, quotations, payments and travel documents."),
  component: CustomerPortal,
});

// ─── Types & API ─────────────────────────────────────────────────────────────

type Customer = {
  id: string;
  name: string;
  email: string;
  phone: string;
  ownerName?: string;
  organizationId: string;
  organizationName?: string;
  organizationLogo?: string;
  organizationBrandColor?: string;
  supportEmail?: string;
  supportPhone?: string;
};

type Rec = {
  id: string;
  moduleId: string;
  reference: string;
  name: string;
  status: string;
  destination: string;
  date: string;
  amount: number;
  currency: string;
  detail?: string | null;
  pax?: number | null;
  ownerName?: string | null;
  createdAt: string;
};

type PortalSection =
  | "overview"
  | "bookings"
  | "quotations"
  | "payments"
  | "documents"
  | "support"
  | "profile";

type Icon = ComponentType<{ className?: string }>;

type PageMeta = { id: PortalSection; label: string; icon: Icon; group: "workspace" | "account" };

const PAGES: PageMeta[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard, group: "workspace" },
  { id: "bookings", label: "My trips", icon: Plane, group: "workspace" },
  { id: "quotations", label: "Quotations", icon: FileText, group: "workspace" },
  { id: "payments", label: "Payments", icon: CreditCard, group: "workspace" },
  { id: "documents", label: "Documents", icon: FolderDown, group: "workspace" },
  { id: "support", label: "Help & support", icon: LifeBuoy, group: "account" },
  { id: "profile", label: "My profile", icon: UserRound, group: "account" },
];

function apiBase() {
  return (import.meta.env["VITE_API_URL"] as string | undefined)?.trim() || "http://localhost:4000/api/v1";
}

class CustomerApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

let customerCsrfToken: string | null = null;

async function ensureCsrfToken(): Promise<string> {
  if (customerCsrfToken) return customerCsrfToken;
  const res = await fetch(`${apiBase()}/auth/csrf`, { credentials: "include" });
  const json = (await res.json().catch(() => ({}))) as { data?: { csrfToken?: string } };
  customerCsrfToken = json?.data?.csrfToken || "";
  return customerCsrfToken;
}

async function custFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const method = (init.method || "GET").toUpperCase();
  const headers: Record<string, string> = { ...(init.headers as Record<string, string> | undefined) };
  if (method !== "GET" && method !== "HEAD") {
    headers["x-csrf-token"] = await ensureCsrfToken();
  }
  if (init.body && !headers["content-type"]) headers["content-type"] = "application/json";
  const res = await fetch(`${apiBase()}${path}`, { ...init, method, headers, credentials: "include" });
  const json = (await res.json().catch(() => ({}))) as { data?: T; error?: { message?: string } };
  if (!res.ok) throw new CustomerApiError(json?.error?.message || "Request failed", res.status);
  return json.data as T;
}

/**
 * The agency brand colour, but only when it is bright enough to read as an
 * accent on the portal's dark theme — a very dark brand colour would make the
 * links and highlights disappear, so we keep the shipped mint in that case.
 */
function brandAccent(value?: string): string | null {
  if (!value) return null;
  const raw = value.trim();
  if (!/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(raw)) return null;
  const hex = raw.length === 4 ? `#${raw[1]}${raw[1]}${raw[2]}${raw[2]}${raw[3]}${raw[3]}` : raw;
  const luma =
    (0.299 * parseInt(hex.slice(1, 3), 16) +
      0.587 * parseInt(hex.slice(3, 5), 16) +
      0.114 * parseInt(hex.slice(5, 7), 16)) /
    255;
  return luma >= 0.35 ? hex : null;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const DAY = 86_400_000;

function money(amount: number, currency = "INR") {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: currency || "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);
}

function parseDate(value?: string | null): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function fmtDate(value?: string | null) {
  const d = parseDate(value);
  if (!d) return "To be confirmed";
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function fmtShort(value?: string | null) {
  const d = parseDate(value);
  if (!d) return "—";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}

function dayParts(value?: string | null) {
  const d = parseDate(value);
  if (!d) return { day: "—", month: "TBC", year: "" };
  return {
    day: d.toLocaleDateString("en-IN", { day: "2-digit" }),
    month: d.toLocaleDateString("en-IN", { month: "short" }),
    year: String(d.getFullYear()),
  };
}

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

function daysFromToday(value?: string | null) {
  const d = parseDate(value);
  if (!d) return null;
  return Math.round((startOfDay(d) - startOfDay(new Date())) / DAY);
}

function tripTiming(value?: string | null) {
  const days = daysFromToday(value);
  if (days === null) return "Travel date to be confirmed";
  if (days > 1) return `In ${days} days`;
  if (days === 1) return "Tomorrow";
  if (days === 0) return "Today";
  return "Completed";
}

function initials(name?: string) {
  const parts = (name || "Guest").trim().split(/\s+/).filter(Boolean);
  return `${parts[0]?.[0] ?? "G"}${parts[1]?.[0] ?? ""}`.toUpperCase();
}

function firstName(name?: string) {
  return (name || "traveller").trim().split(/\s+/)[0];
}

function statusTone(status: string) {
  const s = (status || "").toLowerCase();
  if (["confirmed", "paid", "completed", "accepted", "won", "approved"].includes(s)) return "green";
  if (["pending", "sent", "quoted", "new", "in review", "processing"].includes(s)) return "blue";
  if (["expired", "cancelled", "canceled", "lost", "overdue", "failed", "rejected"].includes(s)) return "red";
  if (["partial", "on trip", "negotiating", "draft", "due"].includes(s)) return "amber";
  if (["refunded", "archived"].includes(s)) return "violet";
  return "slate";
}

function StatusPill({ status }: { status: string }) {
  return (
    <span className={`cp-pill cp-pill--${statusTone(status)}`}>{status || "Unknown"}</span>
  );
}

function sortNewest(records: Rec[]) {
  return [...records].sort((a, b) => {
    const ad = parseDate(a.date || a.createdAt)?.getTime() ?? 0;
    const bd = parseDate(b.date || b.createdAt)?.getTime() ?? 0;
    return bd - ad;
  });
}

function sectionForRecord(rec: Rec): PortalSection {
  if (rec.moduleId === "bookings") return "bookings";
  if (rec.moduleId === "quotations") return "quotations";
  if (rec.moduleId === "finance") return "payments";
  return "documents";
}

function moduleLabel(moduleId: string) {
  if (moduleId === "bookings") return "Booking";
  if (moduleId === "quotations") return "Quotation";
  if (moduleId === "finance") return "Invoice";
  if (moduleId === "itineraries") return "Itinerary";
  if (moduleId === "leads") return "Enquiry";
  return "Document";
}

function moduleIcon(moduleId: string): Icon {
  if (moduleId === "bookings") return Plane;
  if (moduleId === "quotations") return FileText;
  if (moduleId === "finance") return ReceiptText;
  if (moduleId === "itineraries") return Compass;
  return FolderDown;
}

function isOpenQuote(rec: Rec) {
  return ["pending", "sent", "quoted", "new", "in review", "draft"].includes(
    (rec.status || "").toLowerCase(),
  );
}

function isUnpaid(rec: Rec) {
  return ["pending", "overdue", "partial", "due", "unpaid"].includes(
    (rec.status || "").toLowerCase(),
  );
}

function openMail(email: string | undefined, subject: string, body: string) {
  if (!email) {
    toast.info("Your agency's email isn't listed here. Please use the phone number or ask your travel expert.");
    return;
  }
  window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function openTel(phone: string | undefined) {
  if (!phone) {
    toast.info("A direct phone number isn't listed yet. Please email your travel desk.");
    return;
  }
  window.location.href = `tel:${phone.replace(/[^\d+]/g, "")}`;
}

function openWhatsApp(phone: string | undefined, text: string) {
  const digits = (phone || "").replace(/\D/g, "");
  if (!digits) {
    toast.info("WhatsApp isn't available for this agency yet.");
    return;
  }
  window.open(`https://wa.me/${digits}?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
}

function readInitialSection(): PortalSection {
  if (typeof window === "undefined") return "overview";
  const view = new URLSearchParams(window.location.search).get("view");
  return PAGES.some((p) => p.id === view) ? (view as PortalSection) : "overview";
}

// ─── Portal ──────────────────────────────────────────────────────────────────

function CustomerPortal() {
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [records, setRecords] = useState<Rec[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [section, setSection] = useState<PortalSection>(readInitialSection);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [lightMode, setLightMode] = useState(false);
  const [lang, setLang] = useState<"en" | "hi">("en");
  const [installEvent, setInstallEvent] = useState<any>(null);
  useEffect(() => {
    const stored = localStorage.getItem("cp-lang");
    if (stored === "hi") setLang("hi");
  }, []);
  const [installDismissed, setInstallDismissed] = useState(false);
  useEffect(() => {
    const stored = localStorage.getItem("cp-theme");
    setLightMode(stored === "light");
  }, []);
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);
  function toggleTheme() {
    const next = !lightMode;
    setLightMode(next);
    localStorage.setItem("cp-theme", next ? "light" : "dark");
  }
  function toggleLang() {
    const next = lang === "en" ? "hi" : "en";
    setLang(next);
    localStorage.setItem("cp-lang", next);
  }
  const [query, setQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [noticesOpen, setNoticesOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [selected, setSelected] = useState<Rec | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const [me, recs] = await Promise.all([
          custFetch<Customer>("/customer/me"),
          custFetch<Rec[]>("/customer/records"),
        ]);
        setCustomer(me);
        setRecords(Array.isArray(recs) ? recs : []);
      } catch (e) {
        if (e instanceof CustomerApiError && e.status === 401) {
          void navigate({ to: "/customer-login" });
          return;
        }
        setError(e instanceof Error ? e.message : "Could not load your portal");
      } finally {
        setLoading(false);
      }
    })();
  }, [navigate]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (section === "overview") url.searchParams.delete("view");
    else url.searchParams.set("view", section);
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [section]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        const input = document.querySelector<HTMLInputElement>(".cp-search input");
        input?.focus();
        if (input) setSearchFocused(true);
        return;
      }
      if (e.key !== "Escape") return;
      setSidebarOpen(false);
      setNoticesOpen(false);
      setProfileOpen(false);
      setSearchFocused(false);
      setSelected(null);
    }
    function onPointerDown(e: PointerEvent) {
      const target = e.target;
      if (!(target instanceof Element) || !target.closest("[data-cp-menu]")) {
        setNoticesOpen(false);
        setProfileOpen(false);
        setSearchFocused(false);
      }
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  const bookings = useMemo(
    () => sortNewest(records.filter((r) => r.moduleId === "bookings")),
    [records],
  );
  const quotations = useMemo(
    () => sortNewest(records.filter((r) => r.moduleId === "quotations")),
    [records],
  );
  const invoices = useMemo(
    () => sortNewest(records.filter((r) => r.moduleId === "finance")),
    [records],
  );
  const documents = useMemo(
    () =>
      sortNewest(
        records.filter((r) => ["bookings", "quotations", "finance", "itineraries"].includes(r.moduleId)),
      ),
    [records],
  );
  const openQuotes = quotations.filter(isOpenQuote);
  const unpaid = invoices.filter(isUnpaid);
  const agentName =
    customer?.ownerName ||
    bookings[0]?.ownerName ||
    records.find((r) => r.moduleId === "leads")?.ownerName ||
    "Your travel expert";
  const supportEmail = customer?.supportEmail || "";
  const supportPhone = customer?.supportPhone || "";

  const notices = useMemo(() => {
    const items: { id: string; title: string; body: string; section: PortalSection; rec?: Rec }[] = [];
    for (const inv of unpaid.slice(0, 2)) {
      items.push({
        id: `due-${inv.id}`,
        title: `${inv.reference || "Invoice"} needs attention`,
        body: `${money(inv.amount, inv.currency)} · ${inv.status}`,
        section: "payments",
        rec: inv,
      });
    }
    for (const quote of openQuotes.slice(0, 2)) {
      items.push({
        id: `quote-${quote.id}`,
        title: `${quote.reference || "Quotation"} is ready`,
        body: quote.destination || quote.name,
        section: "quotations",
        rec: quote,
      });
    }
    const upcoming = bookings.find((b) => {
      const days = daysFromToday(b.date);
      return days !== null && days >= 0 && days <= 45;
    });
    if (upcoming) {
      items.push({
        id: `trip-${upcoming.id}`,
        title: `${upcoming.destination || "Your trip"} is coming up`,
        body: `${fmtDate(upcoming.date)} · ${tripTiming(upcoming.date)}`,
        section: "bookings",
        rec: upcoming,
      });
    }
    return items;
  }, [unpaid, openQuotes, bookings]);

  function go(next: PortalSection) {
    setSection(next);
    setSidebarOpen(false);
    setNoticesOpen(false);
    setProfileOpen(false);
    setSearchFocused(false);
  }

  function logout() {
    void fetch(`${apiBase()}/auth/customer/logout`, { method: "POST", credentials: "include" })
      .catch(() => undefined)
      .finally(() => {
        customerCsrfToken = null;
        toast.success("You've been signed out");
        void navigate({ to: "/customer-login" });
      });
  }

  function contactAgent(subject = "Help with my trip", body = "") {
    openMail(
      supportEmail,
      subject,
      body ||
        `Hi ${agentName},\n\nI'd like some help with my travel booking.\n\nName: ${customer?.name ?? ""}\nEmail: ${customer?.email ?? ""}\nPhone: ${customer?.phone ?? ""}\n\nThanks!`,
    );
  }

  const navCounts: Partial<Record<PortalSection, number>> = {
    bookings: bookings.length,
    quotations: openQuotes.length,
    payments: unpaid.length,
    documents: documents.length,
  };

  const sectionLabel = PAGES.find((p) => p.id === section)?.label ?? "Overview";

  if (loading) {
    return (
      <div className="cp-loading">
        <div className="cp-loading__ring" />
        <p>Preparing your travel workspace…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="cp-error">
        <AlertCircle className="h-7 w-7 text-[#fb7185]" />
        <strong>We couldn't open your portal</strong>
        <p>{error}</p>
        <Link to="/customer-login">Sign in again</Link>
      </div>
    );
  }

  const menuResults = query.trim()
    ? records
        .filter((r) => {
          const hay = `${r.reference} ${r.name} ${r.destination} ${r.status} ${moduleLabel(r.moduleId)}`.toLowerCase();
          return hay.includes(query.trim().toLowerCase());
        })
        .slice(0, 6)
    : [];
  const pageResults = query.trim()
    ? PAGES.filter((p) => p.label.toLowerCase().includes(query.trim().toLowerCase()))
    : PAGES.filter((p) => p.group === "workspace");

  const accent = brandAccent(customer?.organizationBrandColor);
  return (
    <div
      className={`cp-root ${lightMode ? "cp-light" : ""}`}
      style={accent ? ({ "--cp-mint": accent, "--cp-mint-deep": accent } as CSSProperties) : undefined}
    >
      {sidebarOpen && (
        <button
          type="button"
          className="cp-overlay cp-overlay--show"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="cp-shell">
        <aside className={`cp-sidebar ${sidebarOpen ? "cp-sidebar--open" : ""}`}>
          <div className="cp-sidebar__logo">
            <div className={`cp-logo-mark ${customer?.organizationLogo ? "cp-logo-mark--image" : ""}`}>
              {customer?.organizationLogo ? (
                <img src={customer.organizationLogo} alt="" className="cp-logo-img" />
              ) : (
                <Plane className="h-4 w-4" />
              )}
            </div>
            <div>
              <div className="cp-logo-word">{customer?.organizationName || "Travel portal"}</div>
              <div className="cp-logo-sub">Customer portal</div>
            </div>
            <button
              type="button"
              className="cp-sidebar__close"
              aria-label="Close menu"
              onClick={() => setSidebarOpen(false)}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <nav className="cp-nav">
            <p className="cp-nav__label">Workspace</p>
            {PAGES.filter((p) => p.group === "workspace").map((item) => {
              const ItemIcon = item.icon;
              const count = navCounts[item.id];
              return (
                <button
                  type="button"
                  key={item.id}
                  className={`cp-nav__item ${section === item.id ? "cp-nav__item--active" : ""}`}
                  onClick={() => go(item.id)}
                >
                  <ItemIcon />
                  <span>{item.label}</span>
                  {count !== undefined && count > 0 && <span className="cp-nav__count">{count}</span>}
                </button>
              );
            })}

            <p className="cp-nav__label">Account</p>
            {PAGES.filter((p) => p.group === "account").map((item) => {
              const ItemIcon = item.icon;
              return (
                <button
                  type="button"
                  key={item.id}
                  className={`cp-nav__item ${section === item.id ? "cp-nav__item--active" : ""}`}
                  onClick={() => go(item.id)}
                >
                  <ItemIcon />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="cp-sidebar__help">
            <div className="cp-sidebar__help-icon">
              <Headphones className="h-3.5 w-3.5" />
            </div>
            <p>
              <strong>Need a hand?</strong>
              {agentName} and the team are here for every step.
            </p>
            <button type="button" onClick={() => contactAgent("I need help with my trip")}>
              Message travel desk <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>

          <div className="cp-sidebar__account">
            <span className="cp-avatar cp-avatar--sm">{initials(customer?.name)}</span>
            <div className="cp-sidebar__account-copy">
              <p>{customer?.name}</p>
              <span>{customer?.organizationName || "Customer account"}</span>
            </div>
            <button type="button" className="cp-icon-btn" title="Switch language" onClick={toggleLang}>
              {lang === "en" ? "EN" : "HI"}
            </button>
            <button type="button" className="cp-icon-btn" title={lightMode ? "Switch to dark mode" : "Switch to light mode"} onClick={toggleTheme}>
              {lightMode ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
            <button type="button" className="cp-icon-btn" title="Sign out" onClick={logout}>
              <LogOut />
            </button>
          </div>
        </aside>

        <div className="cp-main">
          {installEvent && !installDismissed && (
            <div className="cp-card" style={{ margin: "12px 16px 0", padding: 12, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
              <span style={{ fontSize: 13, color: "var(--cp-text)" }}>Install this portal as an app for quick access on your phone.</span>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="button"
                  className="cp-btn cp-btn--primary cp-btn--sm"
                  onClick={async () => {
                    try { await installEvent.prompt(); } catch { /* ignore */ }
                    setInstallEvent(null);
                  }}
                >
                  Install
                </button>
                <button type="button" className="cp-btn cp-btn--ghost cp-btn--sm" onClick={() => setInstallDismissed(true)}>Not now</button>
              </div>
            </div>
          )}
          <header className="cp-topbar">
            <button
              type="button"
              className="cp-icon-btn cp-topbar__menu"
              aria-label="Open menu"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu />
            </button>

            <div className="cp-topbar__crumb">
              <span>Customer workspace</span>
              <strong>{sectionLabel}</strong>
            </div>

            <div className="cp-search" data-cp-menu>
              <div className="cp-search__field">
                <Search />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onFocus={() => setSearchFocused(true)}
                  placeholder="Search trips, quotes, invoices…"
                  aria-label="Search your travel records"
                />
                <kbd>⌘K</kbd>
              </div>

              {searchFocused && (
                <div className="cp-popover">
                  <div className="cp-popover__head">
                    <span>{query.trim() ? "Search results" : "Quick navigation"}</span>
                    {query.trim() && <span>{menuResults.length + pageResults.length} found</span>}
                  </div>
                  <div className="cp-popover__list">
                    {pageResults.map((p) => {
                      const ResultIcon = p.icon;
                      return (
                        <button
                          type="button"
                          key={p.id}
                          className="cp-popover__item"
                          onClick={() => {
                            go(p.id);
                            setQuery("");
                          }}
                        >
                          <span className="cp-popover__icon">
                            <ResultIcon />
                          </span>
                          <span className="cp-popover__copy">
                            <strong>{p.label}</strong>
                            <span>{p.group === "workspace" ? "Customer workspace" : "Account settings"}</span>
                          </span>
                          <ChevronRight className="h-3 w-3 text-[#627d76]" />
                        </button>
                      );
                    })}
                    {menuResults.map((r) => {
                      const ResultIcon = moduleIcon(r.moduleId);
                      return (
                        <button
                          type="button"
                          key={r.id}
                          className="cp-popover__item"
                          onClick={() => {
                            go(sectionForRecord(r));
                            setSelected(r);
                            setQuery("");
                          }}
                        >
                          <span className="cp-popover__icon">
                            <ResultIcon />
                          </span>
                          <span className="cp-popover__copy">
                            <strong>{r.destination || r.name || r.reference || "Travel record"}</strong>
                            <span>
                              {moduleLabel(r.moduleId)} · {r.reference || r.status}
                            </span>
                          </span>
                          <StatusPill status={r.status} />
                        </button>
                      );
                    })}
                    {query.trim() && menuResults.length === 0 && pageResults.length === 0 && (
                      <div className="cp-popover__empty">No records match “{query.trim()}”.</div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="cp-topbar__right">
              <div style={{ position: "relative" }} data-cp-menu>
                <button
                  type="button"
                  className="cp-icon-btn"
                  aria-label="Notifications"
                  onClick={() => {
                    setNoticesOpen((v) => !v);
                    setProfileOpen(false);
                  }}
                >
                  <Bell />
                  {notices.length > 0 && <span className="cp-topbar__dot" />}
                </button>
                {noticesOpen && (
                  <div className="cp-popover" style={{ width: 310 }}>
                    <div className="cp-popover__head">
                      <span>Updates</span>
                      <span>{notices.length ? `${notices.length} new` : "Nothing new"}</span>
                    </div>
                    <div className="cp-popover__list">
                      {notices.length === 0 && (
                        <div className="cp-popover__empty">You're all caught up. Enjoy the journey.</div>
                      )}
                      {notices.map((n) => (
                        <button
                          type="button"
                          key={n.id}
                          className="cp-popover__item"
                          onClick={() => {
                            go(n.section);
                            if (n.rec) setSelected(n.rec);
                            setNoticesOpen(false);
                          }}
                        >
                          <span className="cp-popover__icon">
                            {n.section === "payments" ? <Wallet /> : n.section === "quotations" ? <FileText /> : <Plane />}
                          </span>
                          <span className="cp-popover__copy">
                            <strong>{n.title}</strong>
                            <span>{n.body}</span>
                          </span>
                          <ChevronRight className="h-3 w-3 text-[#627d76]" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div style={{ position: "relative" }} data-cp-menu>
                <button
                  type="button"
                  className="cp-topbar__avatar"
                  aria-label="Account menu"
                  onClick={() => {
                    setProfileOpen((v) => !v);
                    setNoticesOpen(false);
                  }}
                >
                  <span className="cp-avatar cp-avatar--sm">{initials(customer?.name)}</span>
                  <ChevronDown />
                </button>
                {profileOpen && (
                  <div style={{ position: "absolute", top: "calc(100% + 8px)", right: 0, width: 220, zIndex: 70 }}>
                    <div className="cp-menu">
                      <div className="cp-menu__head">
                        <strong>{customer?.name}</strong>
                        <span>{customer?.email}</span>
                      </div>
                      <button type="button" onClick={() => go("profile")}>
                        <UserRound /> My profile
                      </button>
                      <button type="button" onClick={() => go("support")}>
                        <LifeBuoy /> Get help
                      </button>
                      <button type="button" onClick={logout}>
                        <LogOut /> Sign out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>

          <main className="cp-content">
            {section === "overview" && (
              <OverviewPage
                customer={customer}
                records={records}
                bookings={bookings}
                quotations={quotations}
                invoices={invoices}
                documents={documents}
                agentName={agentName}
                onNavigate={go}
                onSelect={setSelected}
                onContact={contactAgent}
                supportEmail={supportEmail}
                supportPhone={supportPhone}
              />
            )}
            {section === "bookings" && (
              <BookingsPage
                bookings={bookings}
                agentName={agentName}
                onSelect={setSelected}
                onContact={contactAgent}
              />
            )}
            {section === "quotations" && (
              <QuotationsPage
                quotations={quotations}
                onSelect={setSelected}
                onContact={contactAgent}
              />
            )}
            {section === "payments" && (
              <PaymentsPage
                invoices={invoices}
                bookings={bookings}
                onSelect={setSelected}
                onContact={contactAgent}
                supportPhone={supportPhone}
              />
            )}
            {section === "documents" && (
              <DocumentsPage documents={documents} onSelect={setSelected} onContact={contactAgent} />
            )}
            {section === "support" && (
              <SupportPage
                customer={customer}
                agentName={agentName}
                supportEmail={supportEmail}
                supportPhone={supportPhone}
                records={records}
                onContact={contactAgent}
              />
            )}
            {section === "profile" && (
              <ProfilePage
                customer={customer}
                records={records}
                bookings={bookings}
                agentName={agentName}
                supportEmail={supportEmail}
                supportPhone={supportPhone}
                onLogout={logout}
                onContact={contactAgent}
              />
            )}

            <footer className="cp-footer">
              {customer?.organizationName || "travl.js"} · Customer portal ·{" "}
              <a href={`mailto:${supportEmail || ""}`} onClick={(e) => { if (!supportEmail) e.preventDefault(); }}>
                {supportEmail || "Contact your travel desk"}
              </a>
            </footer>
          </main>
        </div>
      </div>

      {selected && (
        <DetailDrawer
          rec={selected}
          customer={customer}
          agentName={agentName}
          supportEmail={supportEmail}
          supportPhone={supportPhone}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}

// ─── Overview ────────────────────────────────────────────────────────────────

function OverviewPage({
  customer,
  records,
  bookings,
  quotations,
  invoices,
  documents,
  agentName,
  onNavigate,
  onSelect,
  onContact,
  supportEmail,
  supportPhone,
}: {
  customer: Customer | null;
  records: Rec[];
  bookings: Rec[];
  quotations: Rec[];
  invoices: Rec[];
  documents: Rec[];
  agentName: string;
  onNavigate: (s: PortalSection) => void;
  onSelect: (r: Rec) => void;
  onContact: (subject?: string, body?: string) => void;
  supportEmail: string;
  supportPhone: string;
}) {
  const latest = bookings[0];
  const nextTrip = [...bookings]
    .filter((b) => (daysFromToday(b.date) ?? -1) >= 0)
    .sort((a, b) => (parseDate(a.date)?.getTime() ?? 0) - (parseDate(b.date)?.getTime() ?? 0))[0];
  const featured = nextTrip || latest;
  const openQuotes = quotations.filter(isOpenQuote);
  const unpaid = invoices.filter(isUnpaid);
  const paid = invoices.filter((i) => (i.status || "").toLowerCase() === "paid");
  const paidTotal = paid.reduce((sum, i) => sum + i.amount, 0);
  const dueTotal = unpaid.reduce((sum, i) => sum + i.amount, 0);
  const confirmed = bookings.filter((b) =>
    ["confirmed", "on trip", "completed"].includes((b.status || "").toLowerCase()),
  ).length;
  const activity = buildActivity(records);
  const activityTotal = activity.reduce((sum, m) => sum + m.bookings + m.quotes, 0);
  const latestQuote = quotations[0];
  const latestInvoice = invoices[0];
  const customerSince = records.reduce<string | null>(
    (oldest, r) => (!oldest || (parseDate(r.createdAt)?.getTime() ?? 0) < (parseDate(oldest)?.getTime() ?? 0) ? r.createdAt : oldest),
    null,
  );
  const featuredDate = dayParts(featured?.date);
  const paymentProgress = paidTotal + dueTotal > 0 ? Math.round((paidTotal / (paidTotal + dueTotal)) * 100) : 100;

  return (
    <>
      <div className="cp-page-head">
        <div>
          <p className="cp-eyebrow">Customer workspace</p>
          <h1>Welcome back, {firstName(customer?.name)}.</h1>
          <p>
            Every trip, quote and payment in one calm place — curated by{" "}
            {customer?.organizationName || "your travel team"}.
          </p>
        </div>
        <div className="cp-page-actions">
          <button type="button" className="cp-btn cp-btn--ghost" onClick={() => onContact("I need help with my trip")}>
            <Headphones /> Contact agent
          </button>
          <button type="button" className="cp-btn cp-btn--primary" onClick={() => onNavigate("support")}>
            <Sparkles /> Plan a trip
          </button>
        </div>
      </div>

      <div className="cp-stats cp-stats--four">
        <div className="cp-stat cp-stat--mint">
          <div className="cp-stat__top">
            <span className="cp-stat__icon">
              <Plane />
            </span>
            <span className="cp-stat__trend">
              <CheckCircle2 /> LIVE
            </span>
          </div>
          <p className="cp-stat__label">My trips</p>
          <p className="cp-stat__value">{bookings.length}</p>
          <p className="cp-stat__note">{confirmed} confirmed · {bookings.length - confirmed} in progress</p>
        </div>
        <div className="cp-stat">
          <div className="cp-stat__top">
            <span className="cp-stat__icon">
              <Wallet />
            </span>
            <span className="cp-stat__trend">PAID</span>
          </div>
          <p className="cp-stat__label">Total paid</p>
          <p className="cp-stat__value">{money(paidTotal)}</p>
          <p className="cp-stat__note">{paid.length} settled invoice{paid.length === 1 ? "" : "s"}</p>
        </div>
        <div className="cp-stat cp-stat--violet">
          <div className="cp-stat__top">
            <span className="cp-stat__icon">
              <FileText />
            </span>
            <span className="cp-stat__trend">{openQuotes.length ? "REVIEW" : "CLEAR"}</span>
          </div>
          <p className="cp-stat__label">Open quotations</p>
          <p className="cp-stat__value">{openQuotes.length}</p>
          <p className="cp-stat__note">
            {openQuotes.length ? "Waiting for your approval" : "No quotes need attention"}
          </p>
        </div>
        <div className={`cp-stat ${dueTotal > 0 ? "cp-stat--amber" : ""}`}>
          <div className="cp-stat__top">
            <span className="cp-stat__icon">
              <CreditCard />
            </span>
            <span className="cp-stat__trend">{dueTotal > 0 ? "DUE" : "SETTLED"}</span>
          </div>
          <p className="cp-stat__label">Balance due</p>
          <p className="cp-stat__value">{dueTotal > 0 ? money(dueTotal) : "Nil"}</p>
          <p className="cp-stat__note">
            {dueTotal > 0 ? `${unpaid.length} invoice${unpaid.length === 1 ? "" : "s"} awaiting payment` : "Everything is paid — relax"}
          </p>
        </div>
      </div>

      <div className="cp-dashboard-grid">
        <div className="cp-dashboard-main">
          <div className="cp-trip-hero">
            <div className="cp-trip-hero__content">
              {featured ? (
                <>
                  <div className="cp-trip-hero__top">
                    <div>
                      <div className="cp-trip-hero__kicker">
                        <Plane /> {nextTrip ? "Your next journey" : "Your latest journey"}
                      </div>
                      <h2>{featured.destination || featured.name || "Your trip"}</h2>
                      <p className="cp-trip-hero__route">
                        <MapPin /> {featured.reference || "Booking"} · {tripTiming(featured.date)}
                      </p>
                    </div>
                    <StatusPill status={featured.status} />
                  </div>
                  <div className="cp-trip-hero__meta">
                    <span>
                      <CalendarDays /> {fmtDate(featured.date)}
                    </span>
                    <span>
                      <Users /> {featured.pax ? `${featured.pax} travellers` : featured.detail || "Traveller details in booking"}
                    </span>
                    <span>
                      <Wallet /> {money(featured.amount, featured.currency)}
                    </span>
                  </div>
                  <div className="cp-trip-hero__bottom">
                    <div className="cp-trip-hero__date">
                      <div>
                        <strong>{tripTiming(featured.date)}</strong>
                        <span>All set for {featured.destination || "your trip"}</span>
                      </div>
                    </div>
                    <button type="button" className="cp-btn cp-btn--soft" onClick={() => onSelect(featured)}>
                      View trip <ArrowRight />
                    </button>
                    <div className="cp-trip-hero__ribbon">
                      <div>
                        <strong>{featuredDate.day}</strong>
                        <span>{featuredDate.month}</span>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="cp-trip-hero__empty">
                  <div className="cp-trip-hero__kicker">
                    <Compass /> Your next story starts here
                  </div>
                  <h2>Where to next?</h2>
                  <p>Your confirmed trips will appear here with dates, documents and everything you need.</p>
                  <button type="button" className="cp-btn cp-btn--soft" onClick={() => onContact("I'd like to plan a trip")}>
                    Talk to a travel expert <ArrowUpRight />
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="cp-card">
            <div className="cp-card__head">
              <div>
                <h2>Travel activity</h2>
                <p>Trips and quotes across your travel timeline</p>
              </div>
              <div className="cp-chart__legend">
                <span><i /> Trips</span>
                <span><i /> Quotes</span>
              </div>
            </div>
            <div className="cp-chart">
              <div className="cp-chart__summary">
                <strong>{activityTotal}</strong>
                <span>travel moments in the last 6 months</span>
              </div>
              <div className="cp-bars">
                {activity.map((month) => {
                  const max = Math.max(1, ...activity.map((m) => Math.max(m.bookings, m.quotes)));
                  return (
                    <div className="cp-bar-group" key={month.key}>
                      <div
                        className="cp-bar"
                        style={{ height: `${Math.max(month.bookings ? 12 : 4, (month.bookings / max) * 100)}%` }}
                        title={`${month.bookings} trip${month.bookings === 1 ? "" : "s"} in ${month.label}`}
                      >
                        <span className="cp-bar__tooltip">{month.bookings}</span>
                      </div>
                      <div
                        className="cp-bar cp-bar--violet"
                        style={{ height: `${Math.max(month.quotes ? 12 : 4, (month.quotes / max) * 100)}%` }}
                        title={`${month.quotes} quote${month.quotes === 1 ? "" : "s"} in ${month.label}`}
                      >
                        <span className="cp-bar__tooltip">{month.quotes}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="cp-chart__axis">
                {activity.map((m) => (
                  <span key={m.key}>{m.label}</span>
                ))}
              </div>
            </div>
          </div>

          <div className="cp-card">
            <div className="cp-card__head">
              <div>
                <h2>Recent trips</h2>
                <p>{bookings.length} booking{bookings.length === 1 ? "" : "s"} in your account</p>
              </div>
              <button type="button" className="cp-card__link" onClick={() => onNavigate("bookings")}>
                View all <ArrowUpRight />
              </button>
            </div>
            {bookings.length === 0 ? (
              <div style={{ padding: 14 }}>
                <EmptyState
                  icon={<Plane />}
                  title="No trips booked yet"
                  description="Once your first booking is confirmed, it will show up here."
                />
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table className="cp-table">
                  <thead>
                    <tr>
                      <th>Journey</th>
                      <th>Reference</th>
                      <th>Travel date</th>
                      <th>Status</th>
                      <th>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.slice(0, 4).map((b) => (
                      <tr
                        key={b.id}
                        onClick={() => onSelect(b)}
                        style={{ cursor: "pointer" }}
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") onSelect(b);
                        }}
                      >
                        <td>
                          <div className="cp-table__trip">
                            <span className="cp-table__thumb"><Plane /></span>
                            <div>
                              <strong>{b.destination || b.name || "Trip"}</strong>
                              <span>{b.detail || "Travel booking"}</span>
                            </div>
                          </div>
                        </td>
                        <td><span className="cp-table__ref">{b.reference || "—"}</span></td>
                        <td>{fmtDate(b.date)}</td>
                        <td><StatusPill status={b.status} /></td>
                        <td className="cp-table__amount">{money(b.amount, b.currency)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="cp-dashboard-side">
          <div className="cp-card">
            <div className="cp-card__head">
              <div>
                <h3>Your travel expert</h3>
                <p>One person who knows your journey</p>
              </div>
              <span className="cp-pill cp-pill--green">Online</span>
            </div>
            <div className="cp-insight">
              <div className="cp-insight__agent">
                <span className="cp-avatar cp-avatar--md">{initials(agentName)}</span>
                <div className="cp-insight__agent-copy">
                  <strong>{agentName}</strong>
                  <span>Travel consultant · {customer?.organizationName || "Travel desk"}</span>
                </div>
                <div className="cp-insight__actions">
                  <button type="button" className="cp-icon-btn" aria-label="Call travel expert" onClick={() => openTel(supportPhone)}>
                    <Phone />
                  </button>
                  <button type="button" className="cp-icon-btn" aria-label="Email travel expert" onClick={() => onContact("Hi, I'd like some help")}>
                    <Mail />
                  </button>
                </div>
              </div>
              <div className="cp-insight__rows">
                <div className="cp-insight__row">
                  <span>Next trip</span>
                  <strong>
                    {nextTrip ? fmtDate(nextTrip.date) : featured ? "Most recent" : "Not planned"}
                    <small>{nextTrip ? tripTiming(nextTrip.date) : featured?.destination || "Let's plan something"}</small>
                  </strong>
                </div>
                <div className="cp-insight__row">
                  <span>Latest quotation</span>
                  <strong>
                    {latestQuote ? money(latestQuote.amount, latestQuote.currency) : "None yet"}
                    <small>{latestQuote ? `${latestQuote.reference} · ${latestQuote.status}` : "Ask for a new quote"}</small>
                  </strong>
                </div>
                <div className="cp-insight__row">
                  <span>Customer since</span>
                  <strong>{fmtDate(customerSince)}</strong>
                </div>
              </div>
            </div>
          </div>

          <div className="cp-card">
            <div className="cp-card__head">
              <div>
                <h3>Payment snapshot</h3>
                <p>Your account at a glance</p>
              </div>
              <button type="button" className="cp-card__link" onClick={() => onNavigate("payments")}>
                Details <ChevronRight />
              </button>
            </div>
            <div className="cp-payment">
              <div className="cp-payment__amount">
                {dueTotal > 0 ? money(dueTotal) : "All settled"} <small>{dueTotal > 0 ? "due" : "balance"}</small>
              </div>
              <div className="cp-progress">
                <span style={{ width: `${Math.min(100, Math.max(0, paymentProgress))}%` }} />
              </div>
              <div className="cp-payment__caption">
                <span><strong>{money(paidTotal)}</strong> paid</span>
                <span>{paymentProgress}% complete</span>
              </div>
              {latestInvoice && (
                <div className="cp-payment__row">
                  <span className="cp-payment__row-copy">
                    <strong>{latestInvoice.reference || "Invoice"}</strong>
                    <span>{fmtDate(latestInvoice.date)} · {latestInvoice.status}</span>
                  </span>
                  <b>{money(latestInvoice.amount, latestInvoice.currency)}</b>
                </div>
              )}
            </div>
          </div>

          <div className="cp-card">
            <div className="cp-card__head">
              <div>
                <h3>Travel documents</h3>
                <p>Ready when you need them</p>
              </div>
              <button type="button" className="cp-card__link" onClick={() => onNavigate("documents")}>
                All <ChevronRight />
              </button>
            </div>
            {documents.length === 0 ? (
              <div className="cp-popover__empty">Your booking documents will appear here.</div>
            ) : (
              <div className="cp-mini-list">
                {documents.slice(0, 3).map((doc) => {
                  const DocIcon = moduleIcon(doc.moduleId);
                  return (
                    <button
                      type="button"
                      key={doc.id}
                      className="cp-mini-list__item"
                      style={{ width: "100%", background: "transparent", borderLeft: 0, borderRight: 0, borderTop: 0, textAlign: "left", cursor: "pointer", font: "inherit" }}
                      onClick={() => {
                        onNavigate("documents");
                        onSelect(doc);
                      }}
                    >
                      <span className="cp-mini-list__icon"><DocIcon /></span>
                      <span className="cp-mini-list__copy">
                        <strong>{doc.reference || doc.name || moduleLabel(doc.moduleId)}</strong>
                        <span>{moduleLabel(doc.moduleId)} · {fmtShort(doc.date)}</span>
                      </span>
                      <ChevronRight className="cp-chevron" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="cp-card">
            <div className="cp-card__head">
              <h3>Need anything?</h3>
              <StatusPill status="Support" />
            </div>
            <div className="cp-info-panel">
              <p>Last-minute change, extra baggage or a special request — your travel desk can help.</p>
              <div className="cp-drawer__actions" style={{ marginTop: 11 }}>
                <button type="button" className="cp-btn cp-btn--soft cp-btn--sm" onClick={() => onContact("Special request for my trip")}>
                  <MessageCircle /> Message
                </button>
                <button type="button" className="cp-btn cp-btn--ghost cp-btn--sm" onClick={() => onNavigate("support")}>
                  Help centre
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function buildActivity(records: Rec[]) {
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
    return {
      key: `${date.getFullYear()}-${date.getMonth()}`,
      label: date.toLocaleDateString("en-IN", { month: "short" }),
      bookings: 0,
      quotes: 0,
    };
  });
  for (const rec of records) {
    if (!["bookings", "quotations"].includes(rec.moduleId)) continue;
    const date = parseDate(rec.date || rec.createdAt);
    if (!date) continue;
    const match = months.find((m) => m.key === `${date.getFullYear()}-${date.getMonth()}`);
    if (!match) continue;
    if (rec.moduleId === "bookings") match.bookings += 1;
    else match.quotes += 1;
  }
  return months;
}

// ─── Bookings ────────────────────────────────────────────────────────────────

function BookingsPage({
  bookings,
  agentName,
  onSelect,
  onContact,
}: {
  bookings: Rec[];
  agentName: string;
  onSelect: (r: Rec) => void;
  onContact: (subject?: string, body?: string) => void;
}) {
  const [filter, setFilter] = useState<"all" | "confirmed" | "progress" | "completed">("all");
  const filtered = bookings.filter((b) => {
    const status = (b.status || "").toLowerCase();
    if (filter === "confirmed") return ["confirmed", "accepted"].includes(status);
    if (filter === "progress") return ["pending", "on trip", "partial"].includes(status);
    if (filter === "completed") return ["completed", "cancelled"].includes(status);
    return true;
  });
  const totalValue = bookings.reduce((sum, b) => sum + b.amount, 0);

  return (
    <div className="cp-section">
      <div className="cp-page-head">
        <div>
          <p className="cp-eyebrow">My trips</p>
          <h1>Every journey, beautifully organised.</h1>
          <p>Full details, documents and support for all your bookings with {agentName}.</p>
        </div>
        <div className="cp-page-actions">
          <button type="button" className="cp-btn cp-btn--primary" onClick={() => onContact("I'd like to plan a new trip")}>
            <Sparkles /> Plan a new trip
          </button>
        </div>
      </div>

      <div className="cp-substats">
        <div className="cp-substat"><span>Total trips</span><strong>{bookings.length}</strong></div>
        <div className="cp-substat"><span>Confirmed</span><strong>{bookings.filter((b) => ["confirmed", "completed"].includes((b.status || "").toLowerCase())).length}</strong></div>
        <div className="cp-substat"><span>Total trip value</span><strong>{money(totalValue)}</strong></div>
      </div>

      <div className="cp-filter-row">
        {([
          ["all", "All trips"],
          ["confirmed", "Confirmed"],
          ["progress", "In progress"],
          ["completed", "Completed"],
        ] as const).map(([value, label]) => (
          <button
            type="button"
            key={value}
            className={`cp-filter ${filter === value ? "cp-filter--active" : ""}`}
            onClick={() => setFilter(value)}
          >
            {label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={<Plane />} title="No trips here yet" description="Your bookings will appear here as soon as they are confirmed." />
      ) : (
        <div className="cp-trip-grid">
          {filtered.map((trip) => {
            const date = dayParts(trip.date);
            return (
              <article className="cp-trip-card" key={trip.id}>
                <div className="cp-trip-card__banner">
                  <div className="cp-trip-card__banner-copy">
                    <span>{tripTiming(trip.date)}</span>
                    <strong>{trip.destination || trip.name || "Your journey"}</strong>
                  </div>
                  <div className="cp-trip-card__banner-date">
                    <strong>{date.day}</strong>
                    <span>{date.month}</span>
                  </div>
                </div>
                <div className="cp-trip-card__body">
                  <div className="cp-trip-card__status">
                    <span>{trip.reference || "Booking reference pending"}</span>
                    <StatusPill status={trip.status} />
                  </div>
                  <div className="cp-trip-card__meta">
                    <span><CalendarDays /> {fmtDate(trip.date)}</span>
                    <span><Users /> {trip.pax ? `${trip.pax} travellers` : trip.detail || "Traveller details inside"}</span>
                  </div>
                  <div className="cp-trip-card__foot">
                    <strong>{money(trip.amount, trip.currency)}</strong>
                    <button type="button" className="cp-btn cp-btn--soft cp-btn--sm" onClick={() => onSelect(trip)}>
                      Trip details <ArrowRight />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Quotations ──────────────────────────────────────────────────────────────

function QuotationsPage({
  quotations,
  onSelect,
  onContact,
}: {
  quotations: Rec[];
  onSelect: (r: Rec) => void;
  onContact: (subject?: string, body?: string) => void;
}) {
  const open = quotations.filter(isOpenQuote);
  const accepted = quotations.filter((q) => ["accepted", "won", "confirmed"].includes((q.status || "").toLowerCase()));
  const totalQuoted = quotations.reduce((sum, q) => sum + q.amount, 0);

  return (
    <div className="cp-section">
      <div className="cp-page-head">
        <div>
          <p className="cp-eyebrow">Quotations</p>
          <h1>Ideas, priced and ready to review.</h1>
          <p>Every proposal your travel team has prepared for you, with the latest status.</p>
        </div>
        <div className="cp-page-actions">
          <button type="button" className="cp-btn cp-btn--primary" onClick={() => onContact("I'd like a new travel quotation")}>
            <Send /> Request a quote
          </button>
        </div>
      </div>

      <div className="cp-substats">
        <div className="cp-substat"><span>All quotations</span><strong>{quotations.length}</strong></div>
        <div className="cp-substat"><span>Awaiting review</span><strong>{open.length}</strong></div>
        <div className="cp-substat"><span>Total quoted</span><strong>{money(totalQuoted)}</strong></div>
      </div>

      {quotations.length === 0 ? (
        <EmptyState icon={<FileText />} title="No quotations yet" description="Your travel agent will send personalised trip quotes here." />
      ) : (
        <div className="cp-card">
          <div className="cp-card__head">
            <div>
              <h2>Your proposals</h2>
              <p>{accepted.length} accepted · newest first</p>
            </div>
          </div>
          <div className="cp-quote-list" style={{ padding: 10 }}>
            {quotations.map((quote) => (
              <article className="cp-list-row" key={quote.id}>
                <span className={`cp-list-row__icon ${isOpenQuote(quote) ? "cp-list-row__icon--violet" : ""}`}>
                  <FileText />
                </span>
                <div className="cp-list-row__copy">
                  <strong>{quote.reference || quote.name || "Travel quotation"}</strong>
                  <span>
                    {quote.destination || "Destination in quote"} · {fmtDate(quote.date)} · {quote.status}
                  </span>
                </div>
                <div className="cp-list-row__amount">
                  {money(quote.amount, quote.currency)}
                  <small>{isOpenQuote(quote) ? "Ready to review" : "Quoted value"}</small>
                </div>
                <div className="cp-list-row__actions">
                  <button
                    type="button"
                    className="cp-icon-btn"
                    title="Ask about this quote"
                    onClick={() =>
                      onContact(
                        `Question about quotation ${quote.reference}`,
                        `Hi,\n\nI'd like to talk about quotation ${quote.reference} for ${quote.destination}.\n\nThanks,\n`,
                      )
                    }
                  >
                    <MessageCircle />
                  </button>
                  <button type="button" className="cp-btn cp-btn--ghost cp-btn--sm" onClick={() => onSelect(quote)}>
                    View
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      <div className="cp-card cp-info-panel">
        <h3>Not sure which option fits?</h3>
        <p>
          Share your dates, budget or traveller count and your travel expert will refine the options. Quotes are
          updated by the agency — this portal always shows the latest shared version.
        </p>
        <div className="cp-drawer__actions" style={{ marginTop: 10 }}>
          <button type="button" className="cp-btn cp-btn--soft cp-btn--sm" onClick={() => onContact("Help me choose a quotation")}>
            <Headphones /> Ask for guidance
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Payments ────────────────────────────────────────────────────────────────

function PaymentsPage({
  invoices,
  bookings,
  onSelect,
  onContact,
  supportPhone,
}: {
  invoices: Rec[];
  bookings: Rec[];
  onSelect: (r: Rec) => void;
  onContact: (subject?: string, body?: string) => void;
  supportPhone: string;
}) {
  const paid = invoices.filter((i) => (i.status || "").toLowerCase() === "paid");
  const unpaid = invoices.filter(isUnpaid);
  const paidTotal = paid.reduce((sum, i) => sum + i.amount, 0);
  const dueTotal = unpaid.reduce((sum, i) => sum + i.amount, 0);
  const total = paidTotal + dueTotal;
  const progress = total > 0 ? Math.round((paidTotal / total) * 100) : 100;
  const latest = invoices[0];

  return (
    <div className="cp-section">
      <div className="cp-page-head">
        <div>
          <p className="cp-eyebrow">Payments & invoices</p>
          <h1>A clear view of every rupee.</h1>
          <p>Invoices, payment status and a direct line to your travel desk for any billing question.</p>
        </div>
        <div className="cp-page-actions">
          <button type="button" className="cp-btn cp-btn--primary" onClick={() => onContact("Payment help for my booking")}>
            <Headphones /> Get payment help
          </button>
        </div>
      </div>

      <div className="cp-substats">
        <div className="cp-substat"><span>Total paid</span><strong>{money(paidTotal)}</strong></div>
        <div className="cp-substat"><span>Balance due</span><strong>{dueTotal > 0 ? money(dueTotal) : "Nil"}</strong></div>
        <div className="cp-substat"><span>Invoices</span><strong>{invoices.length}</strong></div>
      </div>

      <div className="cp-pay-grid">
        <div className="cp-card">
          <div className="cp-card__head">
            <div>
              <h2>Invoices</h2>
              <p>{unpaid.length ? `${unpaid.length} awaiting payment` : "All invoices are settled"}</p>
            </div>
            <span className="cp-pill cp-pill--green">{progress}% paid</span>
          </div>
          {invoices.length === 0 ? (
            <div style={{ padding: 14 }}>
              <EmptyState icon={<CreditCard />} title="No invoices yet" description="Your billing history will appear here once a booking is invoiced." />
            </div>
          ) : (
            <div className="cp-invoice-list" style={{ padding: 10 }}>
              {invoices.map((inv) => (
                <div className="cp-list-row" key={inv.id}>
                  <span className={`cp-list-row__icon ${isUnpaid(inv) ? "cp-list-row__icon--amber" : ""}`}>
                    <ReceiptText />
                  </span>
                  <div className="cp-list-row__copy">
                    <strong>{inv.reference || inv.name || "Invoice"}</strong>
                    <span>{fmtDate(inv.date || inv.createdAt)} · {inv.destination || "Travel booking"} · {inv.status}</span>
                  </div>
                  <div className="cp-list-row__amount">
                    {money(inv.amount, inv.currency)}
                    <small>{isUnpaid(inv) ? "Payment due" : "Settled"}</small>
                  </div>
                  <div className="cp-list-row__actions">
                    <button type="button" className="cp-btn cp-btn--ghost cp-btn--sm" onClick={() => onSelect(inv)}>
                      View
                    </button>
                    <button
                      type="button"
                      className="cp-btn cp-btn--ghost cp-btn--sm"
                      onClick={async () => {
                        try {
                          const res = await fetch(`${apiBase()}/customer/invoices/${encodeURIComponent(inv.reference)}/pdf`, {
                            credentials: "include",
                          });
                          if (!res.ok) throw new Error("Could not download invoice");
                          const blob = await res.blob();
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement("a");
                          a.href = url;
                          a.download = `invoice-${inv.reference}.pdf`;
                          a.click();
                          URL.revokeObjectURL(url);
                        } catch (e) {
                          toast.error(e instanceof Error ? e.message : "Download failed");
                        }
                      }}
                    >
                      <Download /> PDF
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="cp-dashboard-side">
          <div className="cp-card">
            <div className="cp-card__head">
              <div>
                <h3>Payment progress</h3>
                <p>Across all your invoices</p>
              </div>
            </div>
            <div className="cp-payment">
              <div className="cp-payment__amount">
                {money(paidTotal)} <small>paid of {money(total)}</small>
              </div>
              <div className="cp-progress"><span style={{ width: `${progress}%` }} /></div>
              <div className="cp-payment__caption">
                <span>{progress}% complete</span>
                <span>{dueTotal > 0 ? `${money(dueTotal)} remaining` : "All clear"}</span>
              </div>
              {latest && (
                <div className="cp-payment__row">
                  <span className="cp-payment__row-copy">
                    <strong>{latest.reference || "Latest invoice"}</strong>
                    <span>{latest.status} · {fmtDate(latest.date)}</span>
                  </span>
                  <StatusPill status={latest.status} />
                </div>
              )}
            </div>
          </div>

          <div className="cp-card cp-info-panel">
            <h3>How payments work</h3>
            <ol className="cp-steps">
              <li><span>1</span> Your agency shares the invoice and payment instructions.</li>
              <li><span>2</span> Pay through the method agreed with your travel expert.</li>
              <li><span>3</span> The invoice status updates here once the agency confirms receipt.</li>
            </ol>
            <p style={{ marginTop: 12 }}>
              Never share card details over chat. If unsure, call your travel desk first.
            </p>
            <div className="cp-drawer__actions" style={{ marginTop: 11 }}>
              <button type="button" className="cp-btn cp-btn--soft cp-btn--sm" onClick={() => openTel(supportPhone)}>
                <Phone /> Call travel desk
              </button>
            </div>
          </div>

          <div className="cp-card cp-info-panel">
            <h3>Need a copy?</h3>
            <p>Ask your agency to resend an invoice or share a payment link for an outstanding balance.</p>
            <button
              type="button"
              className="cp-btn cp-btn--ghost cp-btn--sm"
              style={{ marginTop: 10 }}
              onClick={() => onContact("Please resend my invoice", `Hi,\n\nCould you please resend my latest invoice and payment instructions?\n\nName: ${bookings[0]?.name ?? ""}\n\nThanks.`)}
            >
              <Mail /> Email my travel desk
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Documents ───────────────────────────────────────────────────────────────

function DocumentsPage({
  documents,
  onSelect,
  onContact,
}: {
  documents: Rec[];
  onSelect: (r: Rec) => void;
  onContact: (subject?: string, body?: string) => void;
}) {
  const [filter, setFilter] = useState<"all" | "bookings" | "quotations" | "finance" | "itineraries">("all");
  const filtered = documents.filter((d) => filter === "all" || d.moduleId === filter);
  const filters: { value: typeof filter; label: string }[] = [
    { value: "all", label: "All documents" },
    { value: "bookings", label: "Bookings" },
    { value: "quotations", label: "Quotations" },
    { value: "finance", label: "Invoices" },
    { value: "itineraries", label: "Itineraries" },
  ];

  return (
    <div className="cp-section">
      <div className="cp-page-head">
        <div>
          <p className="cp-eyebrow">Documents</p>
          <h1>Everything you need, in one folder.</h1>
          <p>Booking confirmations, quotations, invoices and itineraries shared by your travel team.</p>
        </div>
        <div className="cp-page-actions">
          <button
            type="button"
            className="cp-btn cp-btn--ghost"
            onClick={() => onContact("Please email my travel documents", "Hi,\n\nPlease email me the latest copies of all my travel documents.\n\nThanks.")}
          >
            <Mail /> Email all documents
          </button>
        </div>
      </div>

      <div className="cp-filter-row">
        {filters.map((f) => (
          <button
            type="button"
            key={f.value}
            className={`cp-filter ${filter === f.value ? "cp-filter--active" : ""}`}
            onClick={() => setFilter(f.value)}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="cp-card" style={{ marginBottom: 14 }}>
        <div className="cp-card__head">
          <div>
            <h2>Document checklist</h2>
            <p>Track what you've received and shared</p>
          </div>
        </div>
        <div style={{ padding: 14, display: "grid", gap: 8 }}>
          {["Passport copy", "Visa", "Flight tickets", "Hotel vouchers", "Travel insurance", "Final itinerary"].map((item) => {
            const key = `cp-checklist-${item}`;
            const checked = typeof window !== "undefined" && localStorage.getItem(key) === "1";
            return (
              <label key={item} style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer", fontSize: 13, color: "var(--cp-text)" }}>
                <input
                  type="checkbox"
                  defaultChecked={checked}
                  onChange={(e) => { localStorage.setItem(key, e.target.checked ? "1" : "0"); }}
                  style={{ accentColor: "var(--cp-mint)" }}
                />
                <span style={{ textDecoration: checked ? "line-through" : "none", opacity: checked ? 0.6 : 1 }}>{item}</span>
              </label>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={<FolderDown />} title="No documents in this view" description="Documents shared by your agency will appear here automatically." />
      ) : (
        <div className="cp-card">
          <div className="cp-card__head">
            <div>
              <h2>Your travel file</h2>
              <p>{filtered.length} document{filtered.length === 1 ? "" : "s"} ready</p>
            </div>
            <span className="cp-pill cp-pill--green"><ShieldCheck /> Private</span>
          </div>
          <div className="cp-document-list" style={{ padding: 10 }}>
            {filtered.map((doc) => {
              const DocIcon = moduleIcon(doc.moduleId);
              return (
                <div className="cp-list-row" key={doc.id}>
                  <span className="cp-list-row__icon"><DocIcon /></span>
                  <div className="cp-list-row__copy">
                    <strong>{doc.reference || doc.name || "Travel document"}</strong>
                    <span>{moduleLabel(doc.moduleId)} · {fmtDate(doc.date || doc.createdAt)} · {doc.status}</span>
                  </div>
                  <div className="cp-list-row__actions">
                    <button type="button" className="cp-btn cp-btn--ghost cp-btn--sm" onClick={() => onSelect(doc)}>
                      View details
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="cp-card cp-info-panel">
        <h3>Looking for a document that isn't here?</h3>
        <p>Some documents are shared directly by your agent. Ask the travel desk and they'll send it to your email.</p>
        <button type="button" className="cp-btn cp-btn--soft cp-btn--sm" style={{ marginTop: 10 }} onClick={() => onContact("Document request")}>
          <Mail /> Request a document
        </button>
      </div>
    </div>
  );
}

// ─── Support ─────────────────────────────────────────────────────────────────

function SupportPage({
  customer,
  agentName,
  supportEmail,
  supportPhone,
  records,
  onContact,
}: {
  customer: Customer | null;
  agentName: string;
  supportEmail: string;
  supportPhone: string;
  records: Rec[];
  onContact: (subject?: string, body?: string) => void;
}) {
  const [subject, setSubject] = useState("Help with my trip");
  const [message, setMessage] = useState("");
  const latestBooking = sortNewest(records.filter((r) => r.moduleId === "bookings"))[0];

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!message.trim()) {
      toast.error("Please add a short message first.");
      return;
    }
    onContact(
      subject || "Help with my trip",
      `Hi ${agentName},\n\n${message.trim()}\n\nName: ${customer?.name ?? ""}\nEmail: ${customer?.email ?? ""}\nPhone: ${customer?.phone ?? ""}${latestBooking ? `\nBooking: ${latestBooking.reference || ""}` : ""}\n\nThanks.`,
    );
    toast.success("Opening your email app…");
  }

  return (
    <div className="cp-section">
      <div className="cp-page-head">
        <div>
          <p className="cp-eyebrow">Help & support</p>
          <h1>Real people, ready to help.</h1>
          <p>{agentName} and the team are a message away — before, during and after your trip.</p>
        </div>
      </div>

      <div className="cp-support-hero">
        <div>
          <p className="cp-eyebrow" style={{ color: "#b8f5e6" }}>Your dedicated travel desk</p>
          <h2>How can we make your trip easier?</h2>
          <p>
            Ask about dates, payments, documents or special requests. Share as much detail as you can and your
            travel expert will take it from there.
          </p>
          <div className="cp-support-hero__actions">
            <button type="button" className="cp-btn cp-btn--primary" onClick={() => onContact("Help with my trip")}>
              <Mail /> Email travel desk
            </button>
            <button type="button" className="cp-btn cp-btn--soft" onClick={() => openTel(supportPhone)}>
              <Phone /> Call now
            </button>
          </div>
        </div>
        <div className="cp-support-hero__agent">
          <span className="cp-avatar cp-avatar--lg">{initials(agentName)}</span>
          <strong>{agentName}</strong>
          <span>Travel consultant<br />{customer?.organizationName || "Travel desk"}</span>
        </div>
      </div>

      <div className="cp-support-grid">
        <button
          type="button"
          className="cp-contact-card"
          style={{ textAlign: "left", cursor: "pointer", font: "inherit", color: "inherit" }}
          onClick={() => openTel(supportPhone)}
        >
          <span className="cp-contact-card__icon"><Phone /></span>
          <strong>Call the travel desk</strong>
          <span>{supportPhone || "Phone number shared by your agent"}</span>
        </button>
        <button
          type="button"
          className="cp-contact-card"
          style={{ textAlign: "left", cursor: "pointer", font: "inherit", color: "inherit" }}
          onClick={() => onContact("Help with my trip")}
        >
          <span className="cp-contact-card__icon"><Mail /></span>
          <strong>Email us</strong>
          <span>{supportEmail || "Reply to your booking email"}</span>
        </button>
        <button
          type="button"
          className="cp-contact-card"
          style={{ textAlign: "left", cursor: "pointer", font: "inherit", color: "inherit" }}
          onClick={() => openWhatsApp(supportPhone, `Hi ${agentName}, I need help with my trip.`)}
        >
          <span className="cp-contact-card__icon"><MessageCircle /></span>
          <strong>WhatsApp</strong>
          <span>Quick questions, quick answers</span>
        </button>
      </div>

      <div className="cp-card">
        <div className="cp-card__head">
          <div>
            <p className="cp-eyebrow">In-portal messages</p>
            <h2>Chat with your travel desk</h2>
            <p>Messages are shared with your agency and appear in their CRM.</p>
          </div>
          <MessageCircle className="h-4 w-4 text-[#62f0d0]" />
        </div>
        <InPortalChat customer={customer} agentName={agentName} />
      </div>

      <div className="cp-card" style={{ marginTop: 16, borderColor: "rgba(251, 113, 133, 0.35)", background: "linear-gradient(135deg, rgba(251,113,133,0.08), rgba(251,113,133,0.02))" }}>
        <div className="cp-card__head">
          <div>
            <p className="cp-eyebrow" style={{ color: "#fb7185" }}>Emergency & SOS</p>
            <h2>Need urgent help while travelling?</h2>
            <p>Save these numbers before you leave. Tap to call instantly.</p>
          </div>
          <AlertCircle className="h-5 w-5 text-[#fb7185]" />
        </div>
        <div className="cp-support-grid">
          <button type="button" className="cp-contact-card" style={{ textAlign: "left", cursor: "pointer", font: "inherit", color: "inherit" }} onClick={() => openTel(supportPhone)}>
            <span className="cp-contact-card__icon"><Phone /></span>
            <strong>Travel desk</strong>
            <span>{supportPhone || "Your travel expert"}</span>
          </button>
          <button type="button" className="cp-contact-card" style={{ textAlign: "left", cursor: "pointer", font: "inherit", color: "inherit" }} onClick={() => (window.location.href = "tel:112")}>
            <span className="cp-contact-card__icon"><AlertCircle /></span>
            <strong>Emergency (112)</strong>
            <span>National emergency helpline</span>
          </button>
          <button type="button" className="cp-contact-card" style={{ textAlign: "left", cursor: "pointer", font: "inherit", color: "inherit" }} onClick={() => onContact("Cancellation request for my trip", "Hi, I would like to request a cancellation/modification for my booking.\n\nPlease advise on the process and any fees.\n\nThanks.")}>
            <span className="cp-contact-card__icon"><X /></span>
            <strong>Cancel / modify trip</strong>
            <span>Request a change or cancellation</span>
          </button>
        </div>
      </div>

      <div className="cp-card" style={{ marginTop: 16 }}>
        <div className="cp-card__head">
          <div>
            <p className="cp-eyebrow">Feedback</p>
            <h2>How was your trip?</h2>
            <p>Share your experience — it helps us serve you better.</p>
          </div>
          <Sparkles className="h-4 w-4 text-[#a78bfa]" />
        </div>
        <form className="cp-form" onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); const rating = fd.get("rating") || "5"; const comment = fd.get("comment") || ""; onContact("Trip feedback", `Rating: ${rating}/5\n\n${comment}\n\nName: ${customer?.name}\nEmail: ${customer?.email}`); toast.success("Opening your email app…"); }}>
          <label>
            Rating
            <select name="rating" defaultValue="5">
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} star{n === 1 ? "" : "s"}</option>)}
            </select>
          </label>
          <label>
            Comments
            <textarea name="comment" rows={3} placeholder="What did you love? What could be better?" />
          </label>
          <button type="submit" className="cp-btn cp-btn--primary cp-btn--sm">Send feedback</button>
        </form>
      </div>

      <div className="cp-pay-grid">
        <div className="cp-card cp-faq">
          <div className="cp-card__head">
            <div>
              <h2>Quick answers</h2>
              <p>The things travellers ask us most</p>
            </div>
            <LifeBuoy className="h-4 w-4 text-[#62f0d0]" />
          </div>
          <details>
            <summary>Where can I find my booking documents?</summary>
            <p>Open <strong>Documents</strong> in the sidebar. Booking confirmations, invoices and itineraries shared by your agency are collected there.</p>
          </details>
          <details>
            <summary>How do I pay an outstanding invoice?</summary>
            <p>Your agency shares the payment method with the invoice. If you're unsure, contact your travel expert before transferring any money — never share card details over chat.</p>
          </details>
          <details>
            <summary>Can I change my travel dates?</summary>
            <p>Send a message with your booking reference and the new dates. Date changes depend on the airline or hotel's policy and may carry a fee.</p>
          </details>
          <details>
            <summary>What should I do if my plans change during the trip?</summary>
            <p>Call the travel desk as early as possible. Keep your booking reference handy so the team can act quickly with suppliers.</p>
          </details>
          <details>
            <summary>How do I update my contact details?</summary>
            <p>Your travel expert can update the details on your customer profile. Use the form on this page or the details in My profile.</p>
          </details>
        </div>

        <div className="cp-card">
          <div className="cp-card__head">
            <div>
              <h2>Send a message</h2>
              <p>We'll open your email app with this ready to send</p>
            </div>
          </div>
          <form className="cp-form" onSubmit={submit}>
            <label>
              Subject
              <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="How can we help?" />
            </label>
            <label>
              Message
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={`Hi ${agentName}, I'd like to ask about…`}
              />
            </label>
            <button type="submit" className="cp-btn cp-btn--primary" style={{ width: "100%" }}>
              <Send /> Prepare email
            </button>
            <p style={{ margin: 0, color: "#627d76", fontSize: 8.5, lineHeight: 1.5 }}>
              This opens your email app. Nothing is sent automatically from this page.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}

// ─── Profile ─────────────────────────────────────────────────────────────────

function ProfilePage({
  customer,
  records,
  bookings,
  agentName,
  supportEmail,
  supportPhone,
  onLogout,
  onContact,
}: {
  customer: Customer | null;
  records: Rec[];
  bookings: Rec[];
  agentName: string;
  supportEmail: string;
  supportPhone: string;
  onLogout: () => void;
  onContact: (subject?: string, body?: string) => void;
}) {
  const latestLead = sortNewest(records.filter((r) => r.moduleId === "leads"))[0];
  const customerSince = records.reduce<string | null>(
    (oldest, r) => (!oldest || (parseDate(r.createdAt)?.getTime() ?? 0) < (parseDate(oldest)?.getTime() ?? 0) ? r.createdAt : oldest),
    null,
  );

  function downloadData() {
    const payload = {
      exportedAt: new Date().toISOString(),
      profile: customer,
      records,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `travl-account-${(customer?.name || "customer").toLowerCase().replace(/\s+/g, "-")}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast.success("Your account data has been downloaded");
  }

  return (
    <div className="cp-section">
      <div className="cp-page-head">
        <div>
          <p className="cp-eyebrow">My profile</p>
          <h1>Your travel identity.</h1>
          <p>The contact details and preferences your travel team uses to look after you.</p>
        </div>
        <div className="cp-page-actions">
          <button type="button" className="cp-btn cp-btn--ghost" onClick={downloadData}>
            <Download /> Download my data
          </button>
          <button type="button" className="cp-btn cp-btn--primary" onClick={() => onContact("Please update my profile details")}>
            <Mail /> Request a change
          </button>
        </div>
      </div>

      <div className="cp-profile-grid">
        <div className="cp-card cp-profile-card">
          <div className="cp-profile-head">
            <span className="cp-avatar cp-avatar--lg">{initials(customer?.name)}</span>
            <div>
              <h2>{customer?.name}</h2>
              <p>Customer since {fmtDate(customerSince)} · {customer?.organizationName || "Travel account"}</p>
            </div>
            <span className="cp-pill cp-pill--green" style={{ marginLeft: "auto" }}><ShieldCheck /> Verified</span>
          </div>
          <div className="cp-profile-rows">
            <ProfileRow icon={<Mail />} label="Email address" value={customer?.email || "—"} />
            <ProfileRow icon={<Phone />} label="Phone number" value={customer?.phone || "Not shared"} />
            <ProfileRow icon={<UserRound />} label="Customer ID" value={customer?.id ? customer.id.slice(0, 14) : "—"} />
            <ProfileRow icon={<Plane />} label="Trips with us" value={`${bookings.length} booking${bookings.length === 1 ? "" : "s"}`} />
          </div>
          <p style={{ margin: "12px 0 0", color: "#627d76", fontSize: 9, lineHeight: 1.6 }}>
            To change your name, email or phone, ask your travel expert — the details are linked to your bookings.
          </p>
        </div>

        <div className="cp-dashboard-side">
          <div className="cp-card">
            <div className="cp-card__head">
              <h3>Notification preferences</h3>
              <StatusPill status="Active" />
            </div>
            <div style={{ padding: 14, display: "grid", gap: 10 }}>
              {[
                { key: "cp-notify-whatsapp", label: "WhatsApp reminders" },
                { key: "cp-notify-email", label: "Email updates" },
                { key: "cp-notify-sms", label: "SMS alerts" },
              ].map((item) => {
                const checked = localStorage.getItem(item.key) !== "0";
                return (
                  <label key={item.key} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", fontSize: 13, color: "var(--cp-text)" }}>
                    <span>{item.label}</span>
                    <input
                      type="checkbox"
                      defaultChecked={checked}
                      onChange={(e) => { localStorage.setItem(item.key, e.target.checked ? "1" : "0"); }}
                      style={{ accentColor: "var(--cp-mint)" }}
                    />
                  </label>
                );
              })}
            </div>
          </div>

          <div className="cp-card">
            <div className="cp-card__head">
              <h3>Your travel expert</h3>
              <StatusPill status="Active" />
            </div>
            <div className="cp-insight">
              <div className="cp-insight__agent">
                <span className="cp-avatar cp-avatar--md">{initials(agentName)}</span>
                <div className="cp-insight__agent-copy">
                  <strong>{agentName}</strong>
                  <span>{customer?.organizationName || "Travel desk"}</span>
                </div>
              </div>
              <div className="cp-drawer__actions">
                <button type="button" className="cp-btn cp-btn--soft cp-btn--sm" onClick={() => onContact("A question for my travel expert")}>
                  <Mail /> Email
                </button>
                <button type="button" className="cp-btn cp-btn--ghost cp-btn--sm" onClick={() => openTel(supportPhone)}>
                  <Phone /> Call
                </button>
              </div>
              <div className="cp-insight__rows" style={{ marginTop: 12 }}>
                <div className="cp-insight__row">
                  <span>Support email</span>
                  <strong>{supportEmail || "Shared by your agent"}</strong>
                </div>
                <div className="cp-insight__row">
                  <span>Latest enquiry</span>
                  <strong>
                    {latestLead?.destination || "No open enquiry"}
                    <small>{latestLead ? `${latestLead.reference} · ${latestLead.status}` : "Ask us anything"}</small>
                  </strong>
                </div>
              </div>
            </div>
          </div>

          <div className="cp-card cp-info-panel">
            <h3>Travel preferences</h3>
            <p>
              {latestLead?.destination
                ? `Your latest enquiry was for ${latestLead.destination}. Tell your expert about seat, meal, hotel or accessibility preferences so they can personalise future trips.`
                : "Tell your travel expert about seat, meal, hotel or accessibility preferences so future trips are tailored to you."}
            </p>
            <button type="button" className="cp-btn cp-btn--ghost cp-btn--sm" style={{ marginTop: 10 }} onClick={() => onContact("My travel preferences")}>
              <Sparkles /> Share preferences
            </button>
          </div>

          <div className="cp-card cp-info-panel">
            <h3>Account & privacy</h3>
            <p>Your portal is private to your customer account. Sign out after using a shared device.</p>
            <div className="cp-drawer__actions" style={{ marginTop: 10 }}>
              <button type="button" className="cp-btn cp-btn--ghost cp-btn--sm" onClick={downloadData}>
                <Download /> Export data
              </button>
              <button type="button" className="cp-btn cp-btn--ghost cp-btn--sm" onClick={onLogout}>
                <LogOut /> Sign out
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProfileRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="cp-profile-row">
      <span className="cp-profile-row__icon">{icon}</span>
      <div className="cp-profile-row__copy">
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
    </div>
  );
}

// ─── Detail drawer ───────────────────────────────────────────────────────────

function DetailDrawer({
  rec,
  customer,
  agentName,
  supportEmail,
  supportPhone,
  onClose,
}: {
  rec: Rec;
  customer: Customer | null;
  agentName: string;
  supportEmail: string;
  supportPhone: string;
  onClose: () => void;
}) {
  const date = dayParts(rec.date);
  const Icon = moduleIcon(rec.moduleId);
  const subject = `${moduleLabel(rec.moduleId)} ${rec.reference || ""}`.trim();
  const body = `Hi ${agentName},\n\nI'd like to talk about ${moduleLabel(rec.moduleId).toLowerCase()} ${rec.reference || ""} for ${rec.destination || "my trip"}.\n\nName: ${customer?.name ?? ""}\n\nThanks.`;

  return (
    <div className="cp-drawer" role="dialog" aria-modal="true" aria-label={`${moduleLabel(rec.moduleId)} details`} onMouseDown={onClose}>
      <div className="cp-drawer__panel" onMouseDown={(e) => e.stopPropagation()}>
        <div className="cp-drawer__head">
          <div>
            <span>{moduleLabel(rec.moduleId)} details</span>
            <h2>{rec.reference || rec.name || "Travel record"}</h2>
          </div>
          <button type="button" className="cp-icon-btn" aria-label="Close details" onClick={onClose}>
            <X />
          </button>
        </div>
        <div className="cp-drawer__body">
          <div className="cp-drawer__banner">
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
              <div>
                <span>{moduleLabel(rec.moduleId)} · {rec.status}</span>
                <strong>{rec.destination || rec.name || "Your journey"}</strong>
                <span>{date.day} {date.month} {date.year}</span>
              </div>
              <StatusPill status={rec.status} />
            </div>
          </div>

          <div className="cp-drawer__facts">
            <div className="cp-fact"><span>Travel date</span><strong>{fmtDate(rec.date)}</strong></div>
            <div className="cp-fact"><span>Amount</span><strong>{money(rec.amount, rec.currency)}</strong></div>
            <div className="cp-fact"><span>Travellers</span><strong>{rec.pax ? `${rec.pax} people` : rec.detail || "See your agent"}</strong></div>
            <div className="cp-fact"><span>Booked on</span><strong>{fmtDate(rec.createdAt)}</strong></div>
            <div className="cp-fact"><span>Reference</span><strong>{rec.reference || "—"}</strong></div>
            <div className="cp-fact"><span>Managed by</span><strong>{rec.ownerName || agentName}</strong></div>
          </div>

          <div className="cp-drawer__note">
            <span>Notes</span>
            <p>
              {rec.detail ||
                `${moduleLabel(rec.moduleId)} for ${rec.destination || "your trip"}. Contact your travel expert for the full document or any changes.`}
            </p>
          </div>

          <div className="cp-drawer__note">
            <span>Trip status timeline</span>
            <p style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
              {["Confirmed", "Payment pending", "Documents issued", "Departed", "Completed"].map((step, i) => {
                const current = (rec.status || "").toLowerCase();
                const done = i === 0 || current.includes("confirm") || current.includes("paid") || current.includes("complet") || current.includes("depart");
                return (
                  <span key={step} style={{ fontSize: 9, padding: "3px 8px", borderRadius: 999, background: done ? "rgba(74,222,128,0.15)" : "rgba(154,217,204,0.08)", color: done ? "#4ade80" : "#627d76", border: `1px solid ${done ? "rgba(74,222,128,0.3)" : "rgba(154,217,204,0.12)"}` }}>
                    {i + 1}. {step}
                  </span>
                );
              })}
            </p>
          </div>
          <div className="cp-drawer__note">
            <span>What happens next?</span>
            <p>
              {rec.moduleId === "finance"
                ? isUnpaid(rec)
                  ? "This invoice is awaiting payment. Your agency will confirm receipt and update the status here."
                  : "This invoice is settled. Ask your travel desk if you need a PDF copy for records."
                : rec.moduleId === "quotations"
                  ? isOpenQuote(rec)
                    ? "Reply to your travel expert to accept, change or ask a question about this quotation."
                    : "This quotation is no longer open. Ask for a fresh quote if your plans have changed."
                  : "Your booking is being looked after by the travel desk. Reach out any time for changes or special requests."}
            </p>
          </div>

          <div className="cp-drawer__actions">
            <button
              type="button"
              className="cp-btn cp-btn--primary cp-btn--sm"
              onClick={() => openMail(supportEmail, subject, body)}
            >
              <MessageCircle /> Ask about this
            </button>
            <button type="button" className="cp-btn cp-btn--ghost cp-btn--sm" onClick={() => openTel(supportPhone)}>
              <Phone /> Call travel desk
            </button>
            <button
              type="button"
              className="cp-btn cp-btn--ghost cp-btn--sm"
              onClick={() =>
                openMail(
                  supportEmail,
                  `Copy of ${subject}`,
                  `Hi,\n\nPlease email me a copy of ${moduleLabel(rec.moduleId).toLowerCase()} ${rec.reference || ""}.\n\nThanks.`,
                )
              }
            >
              <Mail /> Email a copy
            </button>
          </div>
          <p style={{ margin: 0, color: "#627d76", fontSize: 8.5, lineHeight: 1.6 }}>
            <Icon className="inline h-3 w-3" /> Details are synced from your travel agency's CRM. Contact the desk if
            anything looks wrong.
          </p>
        </div>
      </div>
    </div>
  );
}

function InPortalChat({ customer, agentName }: { customer: Customer | null; agentName: string }) {
  const [msgs, setMsgs] = useState<{ id: string; body: string; fromCustomer: boolean; createdAt: string }[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);

  async function load() {
    try {
      const data = await custFetch<{ id: string; body: string; fromCustomer: boolean; createdAt: string }[]>("/customer/messages");
      setMsgs(Array.isArray(data) ? data : []);
    } catch {
      setMsgs([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function send() {
    if (!text.trim()) return;
    setSending(true);
    try {
      await custFetch("/customer/messages", {
        method: "POST",
        body: JSON.stringify({ body: text.trim() }),
      });
      setText("");
      await load();
    } catch {
      toast.error("Could not send message");
    } finally {
      setSending(false);
    }
  }

  return (
    <div style={{ padding: 14 }}>
      <div style={{ maxHeight: 260, overflowY: "auto", display: "grid", gap: 8, marginBottom: 10 }}>
        {loading ? (
          <p style={{ color: "#627d76", fontSize: 12 }}>Loading messages…</p>
        ) : msgs.length === 0 ? (
          <p style={{ color: "#627d76", fontSize: 12 }}>No messages yet. Say hello to your travel desk.</p>
        ) : (
          msgs.map((m) => (
            <div
              key={m.id}
              style={{
                alignSelf: m.fromCustomer ? "flex-end" : "flex-start",
                maxWidth: "80%",
                padding: "8px 12px",
                borderRadius: 12,
                background: m.fromCustomer ? "rgba(98,240,208,0.15)" : "rgba(154,217,204,0.08)",
                border: `1px solid ${m.fromCustomer ? "rgba(98,240,208,0.3)" : "rgba(154,217,204,0.12)"}`,
                fontSize: 13,
                color: "var(--cp-text)",
              }}
            >
              <div style={{ fontSize: 10, color: "#627d76", marginBottom: 2 }}>{m.fromCustomer ? "You" : agentName} · {new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</div>
              <div style={{ whiteSpace: "pre-wrap" }}>{m.body}</div>
            </div>
          ))
        )}
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && text.trim()) { e.preventDefault(); send(); } }}
          placeholder="Type a message…"
          style={{ flex: 1, height: 36, padding: "0 12px", borderRadius: 10, border: "1px solid var(--cp-line)", background: "var(--cp-card-2)", color: "var(--cp-text)", fontSize: 13 }}
        />
        <button type="button" className="cp-btn cp-btn--primary cp-btn--sm" disabled={sending || !text.trim()} onClick={send}>
          <Send /> Send
        </button>
      </div>
    </div>
  );
}

// ─── Empty state ─────────────────────────────────────────────────────────────

function EmptyState({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="cp-empty">
      <span className="cp-empty__icon">{icon}</span>
      <strong>{title}</strong>
      <p>{description}</p>
    </div>
  );
}
