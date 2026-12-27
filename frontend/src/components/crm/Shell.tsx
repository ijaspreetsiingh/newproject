import { useState, useEffect, useCallback, useMemo, useRef, type ReactNode } from "react";
import { LiquidSurface } from "@/components/ui/liquid-surface";
import { Link, useRouter, useRouterState, useNavigate } from "@tanstack/react-router";
import {
  LayoutDashboard, Users, PhoneForwarded, CalendarClock, CalendarDays,
  BarChart3, MessageCircle, Mail, FolderOpen, Receipt, Map, Plane, Radio,
  ListChecks, FileText, Ticket, UserCog, Plug, Wrench, Building2, Settings,
  ChevronDown, Box, Search, Plus, Bell, Menu, X, CheckCircle2, AlertTriangle, Info, Tag,
  FilePlus2, Calendar, Users2, PhoneOutgoing, Download, ArrowRight, Clock, CreditCard,
  Workflow, ClipboardList, Rocket, Globe, Keyboard, LifeBuoy, PanelLeftClose, PanelLeftOpen, Check,
  Inbox as InboxIcon, Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { AppearanceToggle } from "@/components/appearance-toggle";
import { toast } from "sonner";
import { useAuth } from "@/lib/api/auth";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
  useSearch,
} from "@/lib/api/hooks";
import { formatDateTime, numericId } from "@/lib/api/adapters";
import type { AlertDto, Permissions, SearchGroupDto } from "@/lib/api/types";
import { KeyboardShortcutsSheet } from "@/components/crm/kit";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { WhatsAppAskHost } from "@/components/crm/whatsapp-ask";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useLeadDetails } from "@/components/crm/lead-details-host";

/* ------------------------------------------------------------------ */
/* Nav tree                                                             */
/* ------------------------------------------------------------------ */
type Item = { label: string; to?: string; icon: typeof Users; children?: { label: string; to: string }[] };
const NAV: { section: string; items: Item[] }[] = [
  {
    section: "Home",
    items: [
      { label: "Today", to: "/dashboard", icon: LayoutDashboard },
    ],
  },
  {
    section: "Trip Pipeline",
    items: [
      { label: "Leads", to: "/leads", icon: Users },
      { label: "Itineraries", to: "/itineraries", icon: Map },
      { label: "Quotations", to: "/quotations", icon: FileText },
      { label: "Bookings", to: "/bookings", icon: Plane },
      { label: "Invoices", to: "/invoices", icon: Receipt },
    ],
  },
  {
    section: "Work",
    items: [
      { label: "Follow Ups", to: "/follow-ups", icon: PhoneForwarded },
      { label: "Tasks & Calendar", icon: ListChecks, children: [
        { label: "Tasks", to: "/tasks" },
        { label: "Meetings", to: "/meetings" },
        { label: "Deadlines", to: "/deadlines" },
        { label: "Calendar", to: "/calendar" },
      ] },
      {
        label: "Sales tools", icon: ClipboardList,
        children: [
          { label: "Cold Data", to: "/cold-data" },
          { label: "Lost Leads", to: "/lost-leads" },
          { label: "AutoDialer", to: "/autodialer" },
        ],
      },
    ],
  },
  {
    section: "Travel",
    items: [
      { label: "Packages & Inventory", to: "/packages", icon: Box },
      { label: "Plan a trip", icon: Map, children: [
        { label: "Master Listings", to: "/master-listings" },
        { label: "Assets Library", to: "/assets" },
      ] },
      { label: "On-trip work", icon: Radio, children: [
        { label: "Visa Desk", to: "/visa" },
        { label: "Vouchers", to: "/vouchers" },
        { label: "Live Operations", to: "/live-operations" },
      ] },
    ],
  },
  {
    section: "Messages & Growth",
    items: [
      { label: "Shared Inbox", to: "/inbox", icon: InboxIcon },
      {
        label: "Campaigns", icon: BarChart3,
        children: [
          { label: "WhatsApp & SMS Campaigns", to: "/whatsapp/marketing" },
          { label: "Flyer Studio", to: "/flyers" },
        ],
      },
      { label: "Automation", icon: Workflow, children: [
        { label: "Workflows", to: "/workflows" },
        { label: "Automated Chats", to: "/whatsapp/automated-chats" },
        { label: "Website & Forms", to: "/builder" },
      ] },
    ],
  },
  {
    section: "Customers & Sales",
    items: [
      { label: "Customers", to: "/contacts", icon: Users },
      { label: "Finance", to: "/finance", icon: Wallet },
      { label: "Reports", to: "/reports", icon: BarChart3 },
    ],
  },
  {
    section: "Setup",
    items: [
      {
        label: "Staff", icon: UserCog,
        children: [
          { label: "Sales Executive", to: "/staff/sales-executive" },
        ],
      },
      { label: "Integrations", to: "/integrations", icon: Plug },
      { label: "Workspace settings", icon: Settings, children: [
        { label: "Setup wizard", to: "/onboarding" },
        { label: "Tags", to: "/tags" },
        { label: "Billing", to: "/billing" },
        { label: "About Company", to: "/about-company" },
        { label: "Profile", to: "/profile" },
        { label: "Settings", to: "/settings" },
        { label: "Help Center", to: "/help" },
      ] },
      {
        label: "More modules", icon: Box,
        children: [
          { label: "Transfers", to: "/m/transfers" },
          { label: "Groups", to: "/m/groups" },
          { label: "Agents", to: "/m/agents" },
          { label: "Suppliers", to: "/m/suppliers" },
          { label: "Distribution", to: "/m/distribution" },
          { label: "Support", to: "/m/support" },
          { label: "Customers", to: "/m/customers" },
          { label: "Operations", to: "/m/operations" },
          { label: "Flights", to: "/m/flights" },
          { label: "Hotels", to: "/m/hotels" },
          { label: "Flight search", to: "/flights" },
          { label: "Hotel search", to: "/hotels" },
        ],
      },
      { label: "Tools", to: "/tools", icon: Wrench },
    ],
  },
];

/* Flat list for command palette search */
const ALL_ROUTES: { label: string; to: string; section: string }[] = NAV.flatMap((s) =>
  s.items.flatMap((item) =>
    item.to
      ? [{ label: item.label, to: item.to, section: s.section }]
      : (item.children ?? []).map((c) => ({ label: `${item.label} › ${c.label}`, to: c.to, section: s.section })),
  ),
);

/**
 * Nav route â†’ the backend module that owns its data.
 *
 * RBAC hides a menu entry only when a route maps to a module the signed-in
 * member cannot view; anything not listed here stays visible, so a new screen
 * is never silently lost because someone forgot to map it.
 */
const ROUTE_MODULE: Record<string, string> = {
  "/leads": "leads",
  "/lost-leads": "leads",
  "/contacts": "customers",
  "/companies": "companies",
  "/meetings": "meetings",
  "/cold-data": "cold-data",
  "/whatsapp/marketing": "campaigns",
  "/whatsapp/automated-chats": "automation",
  "/workflows": "automation",
  "/builder": "settings",
  "/inbox": "inbox",
  "/invoices": "finance",
  "/finance": "finance",
  "/vouchers": "finance",
  "/bookings": "bookings",
  "/live-operations": "operations",
  "/master-listings": "hotels",
  "/packages": "packages",
  "/inventory": "packages",
  "/itineraries": "itineraries",
  "/quotations": "quotations",
  "/integrations": "integrations",
  "/onboarding": "settings",
  "/help": "settings",
  "/settings": "settings",
  "/billing": "settings",
  "/tasks": "leads",
  "/follow-ups": "leads",
  "/deadlines": "operations",
  "/calendar": "reports",
  "/autodialer": "leads",
  "/assets": "distribution",
  "/flyers": "distribution",
  "/visa": "visa",
  "/m/visa": "visa",
  "/m/transfers": "transfers",
  "/m/groups": "groups",
  "/m/companies": "companies",
  "/m/agents": "agents",
  "/m/suppliers": "suppliers",
  "/m/distribution": "distribution",
  "/m/support": "support",
  "/m/customers": "customers",
  "/m/meetings": "meetings",
  "/m/cold-data": "cold-data",
  "/m/operations": "operations",
  "/m/flights": "flights",
  "/m/hotels": "hotels",
  "/notifications": "reports",
  "/tags": "settings",
  "/tools": "integrations",
  "/about-company": "settings",
  "/staff/sales-executive": "settings",
};

/** The module a nav route belongs to, or undefined when it is unrestricted. */
function moduleForRoute(route: string): string | undefined {
  if (ROUTE_MODULE[route]) return ROUTE_MODULE[route];
  if (route.startsWith("/leads/")) return "leads";
  if (route.startsWith("/reports")) return "reports";
  if (route.startsWith("/inventory")) return "packages";
  return undefined;
}

function canAccessRoute(route: string, _roleKey: string | null, isPlatformAdmin: boolean, perms: Permissions | undefined): boolean {
  if (route === "/admin" || route.startsWith("/superadmin")) return isPlatformAdmin;
  return canViewRoute(route, perms);
}

/**
 * Whether the signed-in member may see a route.
 *
 * Unmapped routes (Dashboard, Profile, Calendarâ€¦) are always visible, and while
 * permissions are still loading we show everything rather than flashing an
 * empty sidebar.
 */
function canViewRoute(route: string | undefined, perms: Permissions | undefined): boolean {
  if (!route || !perms) return true;
  const mod = moduleForRoute(route);
  if (!mod) return true;
  return perms.modules === "*" || perms.modules.includes(mod);
}

/** Drops nav children the member cannot open; returns undefined when none remain. */
function visibleChildren(
  item: Item,
  perms: Permissions | undefined,
  roleKey: string | null,
  isPlatformAdmin: boolean,
) {
  if (!item.children) return undefined;
  const children = item.children.filter((c) => canAccessRoute(c.to, roleKey, isPlatformAdmin, perms));
  return children.length ? children : undefined;
}

/* ------------------------------------------------------------------ */
/* NavItem                                                              */
/* ------------------------------------------------------------------ */
function NavItem({
  item,
  path,
  perms,
  roleKey,
  isPlatformAdmin,
  compact = false,
  flyoutOpen = false,
  onFlyoutOpen,
  onFlyoutClose,
}: {
  item: Item;
  path: string;
  perms: Permissions | undefined;
  roleKey: string | null;
  isPlatformAdmin: boolean;
  compact?: boolean;
  flyoutOpen?: boolean;
  onFlyoutOpen?: () => void;
  onFlyoutClose?: () => void;
}) {
  const childActive = item.children?.some((c) => path.startsWith(c.to));
  const [open, setOpen] = useState(!!childActive);

  /* Hover bridge for the compact flyout: a short grace period lets the pointer
     travel from the rail icon into the panel without the menu flickering shut. */
  const flyoutTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelFlyoutTimer = () => {
    if (flyoutTimer.current !== null) {
      clearTimeout(flyoutTimer.current);
      flyoutTimer.current = null;
    }
  };
  const scheduleFlyoutClose = () => {
    cancelFlyoutTimer();
    flyoutTimer.current = setTimeout(() => onFlyoutClose?.(), 160);
  };
  useEffect(() => () => cancelFlyoutTimer(), []);

  const base = "flex w-full items-center gap-2.5 rounded-[10px] px-2.5 py-[7px] text-[13px] font-normal tracking-[-0.005em] transition-colors";
  const compactBase = "relative mx-auto grid h-10 w-10 place-items-center rounded-[11px] transition-colors";
  const children = visibleChildren(item, perms, roleKey, isPlatformAdmin);
  // Most-specific child wins, so "/reports" does not also light up "/reports/lead".
  const activeChildTo = children
    ?.filter((c) => path === c.to || path.startsWith(`${c.to}/`))
    .sort((a, b) => b.to.length - a.to.length)[0]?.to;

  if (!children) {
    const active = path === item.to || path.startsWith(`${item.to}/`);
    const link = (
      <Link
        to={item.to!}
        preload="intent"
        aria-label={compact ? item.label : undefined}
        aria-current={active ? "page" : undefined}
        className={cn(compact ? compactBase : base, active
          ? "bg-sidebar-primary font-medium text-sidebar-primary-foreground"
          : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground")}
      >
        <item.icon className={cn("shrink-0 opacity-80", compact ? "h-[17px] w-[17px]" : "h-[15px] w-[15px]")} strokeWidth={1.8} />
        {!compact && item.label}
      </Link>
    );
    if (!compact) return link;
    return (
      <Tooltip>
        <TooltipTrigger asChild>{link}</TooltipTrigger>
        <TooltipContent
          side="right"
          sideOffset={20}
          className="rounded-[10px] border border-border/70 bg-popover px-3 py-2 text-[12.5px] font-medium text-popover-foreground shadow-[0_14px_34px_-14px_rgba(0,0,0,0.35)]"
        >
          <span className="flex items-center gap-2">
            <item.icon className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.8} />
            {item.label}
          </span>
        </TooltipContent>
      </Tooltip>
    );
  }

  /* Compact rail: the parent opens a flyout with its sub-pages to the right. */
  if (compact) {
    return (
      <DropdownMenu modal={false} open={flyoutOpen} onOpenChange={(next) => (next ? onFlyoutOpen?.() : onFlyoutClose?.())}>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            onPointerEnter={() => {
              cancelFlyoutTimer();
              onFlyoutOpen?.();
            }}
            onPointerLeave={scheduleFlyoutClose}
            aria-label={item.label}
            aria-haspopup="menu"
            className={cn(compactBase, childActive || flyoutOpen
              ? "bg-sidebar-accent text-sidebar-accent-foreground"
              : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground")}
          >
            <item.icon className="h-[17px] w-[17px] shrink-0 opacity-80" strokeWidth={1.8} />
            {/* Subtle affordance: this rail icon opens a submenu. */}
            <span
              aria-hidden="true"
              className="absolute bottom-1.5 right-1.5 h-1 w-1 rounded-full bg-muted-foreground/45"
            />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          side="right"
          align="start"
          sideOffset={20}
          className="w-60 p-2"
          onPointerEnter={cancelFlyoutTimer}
          onPointerLeave={scheduleFlyoutClose}
        >
          <div className="flex items-center gap-2.5 px-1.5 pb-2 pt-1">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[9px] bg-primary/10 text-primary">
              <item.icon className="h-4 w-4" strokeWidth={1.9} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold leading-tight text-foreground">{item.label}</p>
              <p className="text-[11px] text-muted-foreground">{children.length} pages</p>
            </div>
          </div>
          <DropdownMenuSeparator />
          {children.map((c) => {
            const active = c.to === activeChildTo;
            return (
              <DropdownMenuItem key={c.to} asChild>
                <Link
                  to={c.to}
                  preload="intent"
                  onClick={() => onFlyoutClose?.()}
                  className={cn(
                    "flex items-center justify-between gap-2 rounded-[8px] px-2.5 py-[7px] text-[12.5px] outline-none transition-colors",
                    active
                      ? "bg-accent font-semibold text-accent-foreground"
                      : "text-foreground hover:bg-accent hover:text-accent-foreground",
                  )}
                >
                  <span className="truncate">{c.label}</span>
                  {active && <Check className="h-3.5 w-3.5 shrink-0 text-primary" />}
                </Link>
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <div>
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className={cn(base, childActive ? "text-sidebar-accent-foreground" : "text-sidebar-foreground hover:bg-sidebar-accent")}
      >
        <item.icon className="h-[15px] w-[15px] shrink-0 opacity-80" strokeWidth={1.8} />
        {item.label}
        <ChevronDown className={cn("ml-auto h-3.5 w-3.5 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="ml-[18px] mt-0.5 space-y-0.5 border-l border-border pl-3">
          {children.map((c) => (
            <Link
              key={c.to}
              to={c.to}
              preload="intent"
              className={cn("block rounded-[7px] px-2 py-1.5 text-[12.5px]",
                c.to === activeChildTo
                  ? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground"
                  : "text-sidebar-foreground hover:bg-sidebar-accent")}
            >
              {c.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Command Palette                                                      */
/* ------------------------------------------------------------------ */
const QUICK_ACTIONS = [
  { label: "New Lead", icon: FilePlus2, action: "new-lead", path: "/leads" },
  { label: "New Booking", icon: Plane, action: "new-booking", path: "/bookings" },
  { label: "New Quotation", icon: FileText, action: "new-quotation", path: "/quotations" },
  { label: "New Invoice", icon: Receipt, action: "new-invoice", path: "/invoices" },
  { label: "Schedule Meeting", icon: Calendar, action: "new-meeting", path: "/meetings" },
  { label: "Start AutoDialer", icon: PhoneOutgoing, action: "autodialer", path: "/autodialer" },
  { label: "Export Report", icon: Download, action: "export", path: "/reports" },
];

/**
 * Backend `moduleId` â†’ the screen that owns that entity, so a global search hit
 * opens the right page. Modules without their own screen fall back to the page
 * that lists them (a flight lands on Bookings, a supplier on Master Listings).
 */
const ENTITY_LINK: Record<string, string> = {
  leads: "/leads",
  customers: "/contacts",
  contacts: "/contacts",
  companies: "/companies",
  meetings: "/meetings",
  "cold-data": "/cold-data",
  quotations: "/quotations",
  bookings: "/bookings",
  flights: "/bookings",
  transfers: "/bookings",
  visa: "/bookings",
  groups: "/bookings",
  hotels: "/master-listings",
  suppliers: "/master-listings",
  packages: "/packages",
  operations: "/live-operations",
  inbox: "/inbox",
  support: "/inbox",
  campaigns: "/whatsapp/marketing",
  automation: "/workflows",
  finance: "/invoices",
  reports: "/reports",
  integrations: "/integrations",
  settings: "/settings",
};

/** One navigable global-search hit, flattened for keyboard selection. */
type EntityHit = { group: string; title: string; subtitle: string; id: string; moduleId: string };

/** The screen a search hit opens, or undefined when no screen owns it yet. */
function entityRoute(item: { moduleId: string; id: string }): { to: string; params?: { id: string } } | undefined {
  if (item.moduleId === "leads") return { to: "/leads" };
  const to = ENTITY_LINK[item.moduleId];
  return to ? { to } : undefined;
}

function CommandPalette({ open, onClose, perms }: { open: boolean; onClose: () => void; perms: Permissions | undefined }) {
  const [q, setQ] = useState("");
  const [cursor, setCursor] = useState(0);
  const navigate = useNavigate();
  const { openLead } = useLeadDetails();
  const inputRef = useRef<HTMLInputElement>(null);
  const search = useSearch(q);

  useEffect(() => {
    if (open) {
      setQ("");
      setCursor(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  const routeResults = q.length > 0
    ? ALL_ROUTES.filter((r) => canViewRoute(r.to, perms) && r.label.toLowerCase().includes(q.toLowerCase())).slice(0, 8)
    : [];

  /** Live entity hits, grouped by family, keeping only those a screen can open. */
  const entitySections = useMemo<SearchGroupDto[]>(() => {
    if (q.trim().length < 2) return [];
    return (search.data?.groups ?? [])
      .map((g) => ({ group: g.group, items: g.items.filter((it) => entityRoute(it)) }))
      .filter((g) => g.items.length > 0);
  }, [q, search.data]);

  const entityHits = useMemo<EntityHit[]>(
    () => entitySections.flatMap((s) => s.items.map((it) => ({ group: s.group, title: it.title, subtitle: it.subtitle, id: it.id, moduleId: it.moduleId }))),
    [entitySections],
  );

  const entityIndex = useMemo(() => {
    const index: Record<string, number> = {};
    entityHits.forEach((h, i) => {
      index[`${h.moduleId}:${h.id}`] = routeResults.length + i;
    });
    return index;
  }, [entityHits, routeResults.length]);

  const total = q ? routeResults.length + entityHits.length : QUICK_ACTIONS.length;

  const openEntity = useCallback(
    (hit: EntityHit) => {
      if (hit.moduleId === "leads") openLead(hit.id);
      else {
        const to = ENTITY_LINK[hit.moduleId];
        if (to) navigate({ to });
      }
      onClose();
    },
    [navigate, onClose, openLead],
  );

  const handleKey = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "ArrowDown") { e.preventDefault(); setCursor((c) => Math.min(c + 1, Math.max(total - 1, 0))); }
      if (e.key === "ArrowUp") { e.preventDefault(); setCursor((c) => Math.max(c - 1, 0)); }
      if (e.key === "Escape") onClose();
      if (e.key === "Enter") {
        if (!q) {
          const action = QUICK_ACTIONS[cursor];
          if (action) {
            navigate({ to: action.path });
            onClose();
          }
          return;
        }
        if (cursor < routeResults.length) {
          const route = routeResults[cursor];
          if (route) { navigate({ to: route.to }); onClose(); }
          return;
        }
        const hit = entityHits[cursor - routeResults.length];
        if (hit) openEntity(hit);
      }
    },
    [q, cursor, routeResults, entityHits, navigate, onClose, total, openEntity],
  );

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh]">
      <div className="absolute inset-0 bg-foreground/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-xl overflow-hidden rounded-[20px] border border-border/80 bg-card shadow-[0_30px_70px_-20px_rgba(0,0,0,0.4)]">
        {/* Search bar */}
        <div className="flex items-center gap-3 border-b px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => { setQ(e.target.value); setCursor(0); }}
            onKeyDown={handleKey}
            placeholder="Search pages, actions, leads, bookings..."
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
          />
          {q && <button onClick={() => setQ("")}><X className="h-4 w-4 text-muted-foreground" /></button>}
          <kbd className="rounded border bg-muted px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground">ESC</kbd>
        </div>

        {/* Results */}
        <div className="max-h-80 overflow-y-auto p-2">
          {!q && (
            <>
              <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">Quick Actions</p>
              {QUICK_ACTIONS.map((a, i) => {
                const Icon = a.icon;
                return (
                  <button
                    key={a.action}
                    onClick={() => { navigate({ to: a.path }); onClose(); }}
                    className={cn("flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-left text-[13px] transition-colors", cursor === i ? "bg-accent text-foreground" : "hover:bg-accent/60")}
                    onMouseEnter={() => setCursor(i)}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {a.label}
                    <ArrowRight className="ml-auto h-3.5 w-3.5 opacity-40" />
                  </button>
                );
              })}
            </>
          )}

          {q && routeResults.length === 0 && entityHits.length === 0 && (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">
              {q.trim().length >= 2 && search.isFetching ? "Searchingâ€¦" : `No matches for "${q}"`}
            </p>
          )}

          {q && routeResults.length > 0 && (
            <>
              <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">Pages</p>
              {routeResults.map((r, i) => (
                <button
                  key={r.to}
                  onClick={() => { navigate({ to: r.to }); onClose(); }}
                  className={cn("flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-left text-[13px] transition-colors", cursor === i ? "bg-accent text-foreground" : "hover:bg-accent/60")}
                  onMouseEnter={() => setCursor(i)}
                >
                  <span className="flex-1">{r.label}</span>
                  <span className={cn("text-[11px]", cursor === i ? "text-primary-foreground/60" : "text-muted-foreground")}>{r.section}</span>
                </button>
              ))}
            </>
          )}

          {q && entitySections.map((section) => (
            <div key={section.group}>
              <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">{section.group}</p>
              {section.items.map((it) => {
                const i = entityIndex[`${it.moduleId}:${it.id}`] ?? -1;
                return (
                  <button
                    key={`${it.moduleId}:${it.id}`}
                    onClick={() => openEntity({ group: section.group, title: it.title, subtitle: it.subtitle, id: it.id, moduleId: it.moduleId })}
                    className={cn("flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-left text-[13px] transition-colors", cursor === i ? "bg-accent text-foreground" : "hover:bg-accent/60")}
                    onMouseEnter={() => setCursor(i)}
                  >
                    <span className="min-w-0 flex-1 truncate">{it.title}</span>
                    <span className="max-w-[45%] truncate text-[11px] text-muted-foreground">{it.subtitle}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <div className="flex items-center gap-4 border-t px-4 py-2 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1"><kbd className="rounded border bg-muted px-1 py-0.5 font-mono">â†‘â†“</kbd> navigate</span>
          <span className="flex items-center gap-1"><kbd className="rounded border bg-muted px-1 py-0.5 font-mono">â†µ</kbd> open</span>
          <span className="flex items-center gap-1"><kbd className="rounded border bg-muted px-1 py-0.5 font-mono">ESC</kbd> close</span>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Notifications drawer                                                 */
/* ------------------------------------------------------------------ */
type Notif = {
  id: number;
  kind: "success" | "warning" | "info" | "error";
  title: string;
  body: string;
  time: string;
  read: boolean;
  /** Where a click should take the user â€” the screen that owns this data. */
  link: string;
  /** Opens the shared lead details panel when the alert belongs to a lead. */
  leadId?: string;
  /** Persisted notification id. Only these can be marked read on the server. */
  backendId: string | undefined;
};

/** Backend `moduleId` â†’ the screen that owns that data, so a notification deep-links to its entity. */
const NOTIF_LINK: Record<string, string> = {
  leads: "/leads",
  contacts: "/contacts",
  companies: "/companies",
  bookings: "/bookings",
  invoices: "/invoices",
  finance: "/invoices",
  quotations: "/quotations",
  meetings: "/meetings",
  followups: "/follow-ups",
  deadlines: "/deadlines",
  tasks: "/tasks",
  inbox: "/inbox",
  visa: "/bookings",
  flights: "/bookings",
};

/** Backend alert â†’ the shape the bell renders. `persisted` items can be marked read. */
function alertToNotif(alert: AlertDto, index: number, persisted: boolean): Notif {
  return {
    id: persisted ? numericId(alert.id) : -(index + 1),
    kind:
      alert.level === "danger"
        ? "error"
        : alert.level === "warning"
          ? "warning"
          : alert.level === "success"
            ? "success"
            : "info",
    title: alert.title,
    body: alert.body ?? "",
    time: alert.createdAt ? formatDateTime(alert.createdAt) : "Just now",
    read: Boolean(alert.read),
    link: NOTIF_LINK[alert.moduleId ?? ""] ?? "/notifications",
    ...(alert.moduleId === "leads" && alert.recordId ? { leadId: alert.recordId } : {}),
    backendId: persisted ? alert.id : undefined,
  };
}

const NOTIF_ICON: Record<Notif["kind"], typeof CheckCircle2> = {
  success: CheckCircle2,
  warning: AlertTriangle,
  info: Info,
  error: AlertTriangle,
};
const NOTIF_COLOR: Record<Notif["kind"], string> = {
  success: "text-success bg-success-soft",
  warning: "text-warning bg-warning-soft",
  info: "text-primary bg-info-soft",
  error: "text-destructive bg-danger-soft",
};

/* ------------------------------------------------------------------ */
/* Notifications popover (header dropdown)                             */
/* ------------------------------------------------------------------ */
type NotificationsPopoverProps = {
  notifs: Notif[];
  unread: number;
  onMarkAllRead: () => void;
  onDismiss: (notif: Notif) => void;
  onOpenItem: (notif: Notif) => void;
  onClose: () => void;
};

function NotificationsPopover({ notifs, unread, onMarkAllRead, onDismiss, onOpenItem, onClose }: NotificationsPopoverProps) {
  return (
    <div className="absolute right-0 top-12 z-50 w-[380px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-[18px] border border-border/80 bg-card shadow-[0_24px_60px_-20px_rgba(0,0,0,0.35)]">
      <div className="flex items-center justify-between border-b px-4 py-3">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-primary" />
          <span className="text-sm font-semibold">Notifications</span>
          {unread > 0 && (
            <span className="grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[11px] font-bold text-primary-foreground">
              {unread}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {unread > 0 && (
            <button onClick={onMarkAllRead} className="text-xs font-medium text-primary hover:underline">
              Mark all read
            </button>
          )}
          <button onClick={onClose} className="grid h-7 w-7 place-items-center rounded-lg hover:bg-accent">
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="max-h-96 overflow-y-auto">
        {notifs.length === 0 && (
          <div className="flex flex-col items-center justify-center gap-2 py-12 text-muted-foreground">
            <Bell className="h-8 w-8 opacity-30" />
            <p className="text-sm">All caught up!</p>
          </div>
        )}
        {notifs.map((n) => {
          const Icon = NOTIF_ICON[n.kind];
          return (
            <div
              key={n.id}
              onClick={() => onOpenItem(n)}
              className={cn("flex cursor-pointer gap-3 border-b px-4 py-3 transition-colors hover:bg-muted/40", !n.read && "bg-primary/5")}
            >
              <div className={cn("mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full", NOTIF_COLOR[n.kind])}>
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className={cn("text-sm", !n.read && "font-semibold")}>{n.title}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{n.body}</p>
                <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
                  <Clock className="h-3 w-3" />{n.time}
                </p>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); onDismiss(n); }}
                className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded hover:bg-accent"
                title="Dismiss"
              >
                <X className="h-3.5 w-3.5 text-muted-foreground" />
              </button>
            </div>
          );
        })}
      </div>

      <div className="border-t p-3">
        <Link
          to="/notifications"
          onClick={onClose}
          className="block w-full rounded-lg border py-2 text-center text-xs font-medium text-muted-foreground hover:bg-accent"
        >
          View all notifications
        </Link>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Quick-create dropdown                                                */
/* ------------------------------------------------------------------ */
function QuickCreateMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    if (open) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const items = [
    { label: "New Lead", icon: Users2, path: "/leads" },
    { label: "New Booking", icon: Plane, path: "/bookings" },
    { label: "New Quotation", icon: FileText, path: "/quotations" },
    { label: "New Invoice", icon: Receipt, path: "/invoices" },
    { label: "Schedule Meeting", icon: Calendar, path: "/meetings" },
    { label: "New Follow Up", icon: PhoneForwarded, path: "/follow-ups" },
  ];

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex h-9 items-center gap-1.5 rounded-full bg-primary px-3.5 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        title="Quick create"
      >
        <Plus className="h-4 w-4" />
        <span className="hidden sm:inline">Create</span>
        <ChevronDown className={cn("h-3.5 w-3.5 transition-transform hidden sm:block", open && "rotate-180")} />
      </button>
      {open && (
        <div className="absolute right-0 top-full z-30 mt-1.5 w-52 overflow-hidden rounded-[16px] border border-border/80 bg-card shadow-[0_18px_40px_-12px_rgba(0,0,0,0.25)]">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                to={item.path}
                onClick={() => { setOpen(false); toast.success(`Opening ${item.label}`); }}
                className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-accent"
              >
                <Icon className="h-4 w-4 text-muted-foreground" />
                {item.label}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* User menu                                                            */
/* ------------------------------------------------------------------ */
function UserMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { user, me, logout } = useAuth();

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    if (open) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const name = user?.name ?? "Workspace user";
  const role = me?.membership.roleKey.replace(/_/g, " ") ?? "member";
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="grid h-9 w-9 place-items-center rounded-full bg-foreground/[0.08] text-[11px] font-semibold text-foreground ring-1 ring-border transition-all hover:ring-foreground/20"
        title="User menu"
      >
        {initials || "U"}
      </button>
      {open && (
        <div className="absolute right-0 top-full z-30 mt-1.5 w-56 overflow-hidden rounded-[16px] border border-border/80 bg-card shadow-[0_18px_40px_-12px_rgba(0,0,0,0.25)]">
          <div className="border-b px-4 py-3">
            <p className="text-sm font-semibold">{name}</p>
            <p className="text-xs capitalize text-muted-foreground">{role}</p>
            <p className="mt-0.5 truncate text-xs text-primary">{user?.email}</p>
          </div>
          {[
            { label: "My Profile", path: "/profile" },
            { label: "Settings", path: "/settings" },
            { label: "About Company", path: "/about-company" },
          ].map((item) => (
            <Link
              key={item.label}
              to={item.path}
              onClick={() => setOpen(false)}
              className="block px-4 py-2.5 text-sm hover:bg-accent"
            >
              {item.label}
            </Link>
          ))}
          <div className="border-t">
            <button
              onClick={async () => {
                setOpen(false);
                await logout();
                toast("Signed out");
              }}
              className="w-full px-4 py-2.5 text-left text-sm text-destructive hover:bg-danger-soft"
            >
              Sign Out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Shell                                                                */
/* ------------------------------------------------------------------ */

/** Map of route prefix â†’ breadcrumb trail [section, page]. */
const ROUTE_BREADCRUMBS: Record<string, string[]> = {
  "/dashboard": ["Home", "Today"],
  "/leads": ["Sales", "Leads"],
  "/contacts": ["Sales", "Contacts"],
  "/companies": ["Sales", "Companies"],
  "/quotations": ["Sales", "Quotations"],
  "/itineraries": ["Sales", "Itineraries"],
  "/packages": ["Travel", "Packages & Inventory"],
  "/inventory": ["Travel", "Packages & Inventory"],
  "/cold-data": ["Sales", "Cold Data"],
  "/lost-leads": ["Sales", "Lost Leads"],
  "/autodialer": ["Sales", "AutoDialer"],
  "/follow-ups": ["My Work", "Follow Ups"],
  "/meetings": ["My Work", "Meetings"],
  "/tasks": ["My Work", "Tasks"],
  "/deadlines": ["My Work", "Deadlines"],
  "/calendar": ["My Work", "Calendar"],
  "/bookings": ["Trips", "Bookings"],
  "/visa": ["Trips", "Visa Desk"],
  "/vouchers": ["Trips", "Vouchers"],
  "/live-operations": ["Trips", "Live Operations"],
  "/assets": ["Trips", "Assets Library"],
  "/master-listings": ["Trips", "Master Listings"],
  "/whatsapp": ["Messages", "WhatsApp"],
  "/whatsapp/marketing": ["Campaigns", "WhatsApp & SMS Campaigns"],
  "/whatsapp/automated-chats": ["Automation", "Automated Chats"],
  "/inbox": ["Messages", "Shared Inbox"],
  "/flyers": ["Campaigns", "Flyer Studio"],
  "/invoices": ["Finance", "Invoices"],
  "/finance": ["Finance", "Finance"],
  "/reports": ["Reports", "Reports"],
  "/workflows": ["Automation", "Workflows"],
  "/builder": ["Automation", "Website & Forms"],
  "/staff": ["Admin & Setup", "Staff"],
  "/m/": ["Admin & Setup", "More Modules"],
  "/onboarding": ["Admin & Setup", "Setup Wizard"],
  "/help": ["Admin & Setup", "Help Center"],
  "/integrations": ["Admin & Setup", "Integrations"],
  "/tools": ["Admin & Setup", "Tools"],
  "/about-company": ["Admin & Setup", "About Company"],
  "/profile": ["Admin & Setup", "My Profile"],
  "/settings": ["Admin & Setup", "Settings"],
  "/billing": ["Admin & Setup", "Billing"],
  "/tags": ["Admin & Setup", "Tags"],
  "/notifications": ["Admin & Setup", "Notifications"],
};

function getBreadcrumbs(path: string): string[] {
  if (path === "/dashboard") return ROUTE_BREADCRUMBS["/dashboard"] ?? [];
  // Exact match first
  if (ROUTE_BREADCRUMBS[path]) return ROUTE_BREADCRUMBS[path]!;
  // Longest prefix match
  const sorted = Object.keys(ROUTE_BREADCRUMBS)
    .filter(k => k !== "/dashboard" && path.startsWith(k))
    .sort((a, b) => b.length - a.length);
  return sorted[0] ? ROUTE_BREADCRUMBS[sorted[0]]! : [];
}

export function Shell({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { user, me } = useAuth();
  const perms = me?.permissions;
  const roleKey = me?.membership.roleKey ?? null;
  const isPlatformAdmin = Boolean(user?.isPlatformAdmin);
  const navigate = useNavigate();
  const router = useRouter();
  const { data: notifData } = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const [mobile, setMobile] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [dismissed, setDismissed] = useState<number[]>([]);
  // Resolved after hydration so server and client render the same markup.
  const [isMac, setIsMac] = useState(false);

  /**
   * Desktop sidebar collapse (icon-only mini rail).
   * Read after hydration so SSR markup and the first client paint match, then
   * persisted in localStorage so a reload keeps the user's chosen width.
   */
  const [collapsed, setCollapsed] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem("travl.sidebar.collapsed") === "1");
    } catch {
      /* storage can be blocked; expanded is a safe default */
    }
    const mql = window.matchMedia("(min-width: 1024px)");
    const onChange = () => setIsDesktop(mql.matches);
    onChange();
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  const toggleCollapsed = useCallback(() => {
    setCollapsed((value) => {
      const next = !value;
      try {
        localStorage.setItem("travl.sidebar.collapsed", next ? "1" : "0");
      } catch {
        /* ignore blocked storage */
      }
      return next;
    });
  }, []);

  // Only the desktop rail becomes icon-only; the mobile drawer always shows labels.
  const compact = collapsed && isDesktop;

  /** One flyout at a time: the collapsed rail opens a parent's sub-pages. */
  const [flyout, setFlyout] = useState<string | null>(null);
  const handleFlyout = useCallback((label: string, open: boolean) => {
    setFlyout((current) => (open ? label : current === label ? null : current));
  }, []);

  useEffect(() => {
    if (!compact) setFlyout(null);
  }, [compact]);

  useEffect(() => {
    setFlyout(null);
  }, [path]);

  useEffect(() => {
    setIsMac(/Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent));
  }, []);

  /**
   * Warm the code-split route chunks for the sidebar once the current page has
   * settled. TanStack Start lazy-loads each route component; without this the
   * first click on every sidebar item had to wait for that chunk before the
   * screen could change. Production only: in `vite dev` the transform happens
   * on demand and flooding it with every route slows the screen you are on.
   */
  const prefetchedNavKey = useRef<string | null>(null);
  const permsKey = !perms
    ? "pending"
    : perms.modules === "*"
      ? "*"
      : Array.isArray(perms.modules)
        ? perms.modules.join(",")
        : "";
  const navPrefetchKey = `${roleKey ?? ""}|${isPlatformAdmin ? "1" : "0"}|${permsKey}`;
  useEffect(() => {
    if (!import.meta.env.PROD || typeof window === "undefined") return;
    if (prefetchedNavKey.current === navPrefetchKey) return;
    prefetchedNavKey.current = navPrefetchKey;

    const routes = NAV.flatMap((section) =>
      section.items.flatMap((item) => {
        if (item.children) {
          return (visibleChildren(item, perms, roleKey, isPlatformAdmin) ?? []).map((c) => c.to);
        }
        return item.to && canAccessRoute(item.to, roleKey, isPlatformAdmin, perms) ? [item.to] : [];
      }),
    ).filter((to) => !to.includes("$"));

    let cancelled = false;
    let active = 0;
    let next = 0;
    let timer: number | undefined;

    const runNext = () => {
      if (cancelled) return;
      while (active < 2 && next < routes.length) {
        const to = routes[next++]!;
        active += 1;
        let settled = false;
        const done = () => {
          if (settled) return;
          settled = true;
          active -= 1;
          if (!cancelled) timer = window.setTimeout(runNext, 60);
        };
        try {
          void Promise.resolve(router.preloadRoute({ to } as never)).then(done, done);
        } catch {
          done();
        }
      }
    };

    const start = window.setTimeout(runNext, 1200);
    return () => {
      cancelled = true;
      window.clearTimeout(start);
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [router, perms, roleKey, isPlatformAdmin, navPrefetchKey]);

  /* Persisted notifications (server-markable) plus live derived signals (informational). */
  const notifs = useMemo(() => {
    const persisted = (notifData?.items ?? []).map((alert, index) => alertToNotif(alert, index, true));
    const derived = (notifData?.derived ?? []).map((alert, index) =>
      alertToNotif(alert, index + persisted.length, false),
    );
    return [...persisted, ...derived].filter((n) => !dismissed.includes(n.id));
  }, [notifData, dismissed]);

  const unreadCount = notifData?.unread ?? 0;
  const { openLead: openLeadDetails } = useLeadDetails();

  const openNotif = useCallback(
    (notif: Notif) => {
      if (notif.backendId && !notif.read) markRead.mutate(notif.backendId);
      setNotifOpen(false);
      if (notif.leadId) openLeadDetails(notif.leadId);
      else navigate({ to: notif.link });
    },
    [markRead, navigate, openLeadDetails],
  );

  const dismissNotif = useCallback(
    (notif: Notif) => {
      setDismissed((ids) => [...ids, notif.id]);
      if (notif.backendId && !notif.read) markRead.mutate(notif.backendId);
    },
    [markRead],
  );

  const displayName = user?.name ?? "Workspace user";
  const roleLabel = (me?.membership.roleKey ?? "member").replace(/_/g, " ");
  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  /* Cmd/Ctrl + K â†’ command palette; Cmd/Ctrl + B â†’ collapse sidebar; ? â†’ shortcuts */
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        toggleCollapsed();
      }
      // ? key opens help â€” only when not typing in an input
      if (e.key === "?" && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        setShortcutsOpen((v) => !v);
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [toggleCollapsed]);

  return (
    <div className="flex min-h-screen bg-background font-sans">
      {/* Skip to main content (a11y) */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:outline-none"
      >
        Skip to main content
      </a>

      {/* Sidebar */}
      <TooltipProvider delayDuration={120}>
      <LiquidSurface
        as="aside"
        blur={26}
        frost={0.34}
        saturation={130}
        aberrationIntensity={0.06}
        radius={0}
        glassColor="rgba(255,255,255,0.22)"
        borderColor="rgba(255,255,255,0.6)"
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-[260px] flex-col border-r border-sidebar-border bg-sidebar transition-[transform,width] duration-200 ease-out lg:translate-x-0",
          compact ? "lg:w-[76px]" : "lg:w-[260px]",
          mobile ? "translate-x-0" : "-translate-x-full",
        )}
        aria-label="Main navigation"
        data-collapsed={compact ? "true" : "false"}
      >
        {/* Logo + collapse toggle */}
        <div
          className={cn(
            "flex h-[52px] items-center border-b border-sidebar-border",
            compact ? "justify-center gap-1.5 px-2" : "gap-2.5 px-4",
          )}
        >
          <div className="grid h-[26px] w-[26px] shrink-0 place-items-center rounded-[8px] bg-primary text-primary-foreground">
            <Plane className="h-[15px] w-[15px]" strokeWidth={2.1} />
          </div>
          {!compact && (
            <>
              <span className="text-[15px] font-semibold tracking-[-0.025em] text-foreground">travl.js</span>
              <span className="ml-auto rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold tracking-[0.05em] text-muted-foreground">CRM</span>
            </>
          )}
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={compact ? "Expand sidebar" : "Collapse sidebar"}
            aria-pressed={compact}
            title={`${compact ? "Expand" : "Collapse"} sidebar (Ctrl+B)`}
            className={cn(
              "hidden shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground lg:grid",
              compact ? "h-7 w-7" : "ml-1 h-8 w-8",
            )}
          >
            {compact ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        </div>

        {/* Nav */}
        <nav
          className={cn(
            "flex-1 overflow-y-auto",
            compact ? "space-y-2 px-2 py-3" : "space-y-5 px-2.5 py-3.5",
          )}
          onClick={() => setMobile(false)}
        >
          {NAV.map((s) => {
            const items = s.items.filter((i) =>
              i.children
                ? !!visibleChildren(i, perms, roleKey, isPlatformAdmin)
                : canAccessRoute(i.to!, roleKey, isPlatformAdmin, perms),
            );
            if (!items.length) return null;
            return (
              <div
                key={s.section}
                className={cn(
                  compact && "border-t border-sidebar-border/60 pt-2 first:border-t-0 first:pt-0",
                )}
              >
                {!compact && (
                  <p className="mb-1.5 px-2.5 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground/80">
                    {s.section}
                  </p>
                )}
                <div className={cn(compact ? "space-y-1" : "space-y-0.5")}>
                  {items.map((i) => (
                    <NavItem
                      key={i.label}
                      item={i}
                      path={path}
                      perms={perms}
                      roleKey={roleKey}
                      isPlatformAdmin={isPlatformAdmin}
                      compact={compact}
                      flyoutOpen={flyout === i.label}
                      onFlyoutOpen={() => handleFlyout(i.label, true)}
                      onFlyoutClose={() => handleFlyout(i.label, false)}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </nav>

        {/* User card */}
        <div
          className={cn(
            "m-2.5 flex items-center rounded-[14px] transition-colors hover:bg-muted/60",
            compact ? "justify-center p-2" : "gap-3 p-2.5",
          )}
          title={compact ? `${displayName} Â· ${roleLabel}` : undefined}
        >
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-foreground/[0.08] text-[11px] font-semibold text-foreground">
            {initials || "U"}
          </div>
          {!compact && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-foreground">{displayName}</p>
              <p className="truncate text-xs capitalize text-muted-foreground">{roleLabel}</p>
            </div>
          )}
        </div>
      </LiquidSurface>
      </TooltipProvider>

      {/* Mobile overlay */}
      {mobile && (
        <div
          className="fixed inset-0 z-30 bg-foreground/30 lg:hidden"
          onClick={() => setMobile(false)}
          aria-hidden="true"
        />
      )}

      {/* Main content */}
      <div
        className={cn(
          "flex min-w-0 flex-1 flex-col transition-[padding-left] duration-200 ease-out",
          compact ? "lg:pl-[76px]" : "lg:pl-[260px]",
        )}
      >
        {/* Header */}
        <LiquidSurface
          as="header"
          blur={24}
          frost={0.3}
          saturation={130}
          aberrationIntensity={0.06}
          radius={0}
          glassColor="rgba(255,255,255,0.2)"
          borderColor="rgba(255,255,255,0.0)"
          innerClassName="flex-row items-center gap-3"
          className="sticky top-0 z-20 flex h-[52px] items-center gap-3 border-b border-border/70 bg-background/80 px-4 backdrop-blur-xl lg:px-6"
        >
          {/* Mobile hamburger */}
          <button className="lg:hidden" aria-label="Open navigation menu" onClick={() => setMobile(true)}>
            <Menu className="h-5 w-5" />
          </button>

          {/* Search / command palette trigger */}
          <button
            onClick={() => setCmdOpen(true)}
            aria-label="Search pages, leads and bookings (Ctrl+K)"
            className="relative flex h-9 max-w-sm flex-1 items-center gap-2 rounded-full border border-transparent bg-card px-3.5 text-[13px] text-muted-foreground transition-colors hover:bg-accent"
          >
            <Search className="h-4 w-4 shrink-0" />
            <span className="flex-1 text-left">Search pages, leads, bookings...</span>
            <kbd className="hidden items-center gap-0.5 rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium sm:flex">
              {isMac ? "âŒ˜" : "Ctrl"} K
            </kbd>
          </button>

          {/* Right actions */}
          <div className="ml-auto flex items-center gap-2">
            <QuickCreateMenu />
            <AppearanceToggle />

            {/* Keyboard shortcuts */}
            <button
              onClick={() => setShortcutsOpen(true)}
              className="hidden lg:grid h-9 w-9 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              title="Keyboard shortcuts (?)"
              aria-label="Keyboard shortcuts"
            >
              <Keyboard className="h-4 w-4" />
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((v) => !v)}
                className="relative grid h-9 w-9 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                title="Notifications"
                aria-label={unreadCount > 0 ? `${unreadCount} unread notifications` : "Notifications"}
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-destructive px-0.5 text-[9px] font-bold text-white" aria-hidden="true">
                    {unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} aria-hidden="true" />
                  <NotificationsPopover
                    notifs={notifs}
                    unread={unreadCount}
                    onMarkAllRead={() => markAllRead.mutate()}
                    onDismiss={dismissNotif}
                    onOpenItem={openNotif}
                    onClose={() => setNotifOpen(false)}
                  />
                </>
              )}
            </div>

            <UserMenu />
          </div>
        </LiquidSurface>

        {/* Breadcrumb bar */}
        {(() => {
          const crumbs = getBreadcrumbs(path);
          if (crumbs.length < 2) return null;
          return (
            <div className="border-b border-border/40 bg-muted/20 px-4 py-1.5 lg:px-9" aria-label="Breadcrumb">
              <nav className="flex items-center gap-1 text-[11.5px] text-muted-foreground">
                {crumbs.map((crumb, i) => (
                  <span key={i} className="flex items-center gap-1">
                    {i > 0 && <span className="opacity-40">/</span>}
                    <span className={cn(i === crumbs.length - 1 ? "font-medium text-foreground" : "hover:text-foreground cursor-default")}>
                      {crumb}
                    </span>
                  </span>
                ))}
              </nav>
            </div>
          );
        })()}

        {/* Page content */}
        <main
          id="main-content"
          className={cn(
            "mx-auto w-full flex-1 px-4 pb-14 pt-6 lg:px-9 lg:pb-16 lg:pt-9",
            compact ? "max-w-[1720px]" : "max-w-[1560px]",
          )}
        >
          {canAccessRoute(path, roleKey, Boolean(user?.isPlatformAdmin), perms) ? children : (
            <div role="alert" className="mx-auto max-w-lg rounded-xl border border-border bg-card p-6 text-center">
              <h1 className="text-lg font-semibold">Access restricted</h1>
              <p className="mt-2 text-sm text-muted-foreground">Your workspace role does not have permission to open this page. Ask an administrator to update your access.</p>
            </div>
          )}
        </main>
      </div>

      {/* Overlays */}
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} perms={perms} />

      {/* One WhatsApp chooser for every "open WhatsApp" button in the app */}
      <WhatsAppAskHost />

      {/* Keyboard shortcuts sheet (? key) */}
      {shortcutsOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-end pt-16 pr-4">
          <div className="absolute inset-0 bg-foreground/20 backdrop-blur-sm" onClick={() => setShortcutsOpen(false)} aria-hidden="true" />
          <div className="relative w-80 overflow-hidden rounded-[18px] border border-border/80 bg-card shadow-[0_24px_60px_-20px_rgba(0,0,0,0.35)]">
            <div className="flex items-center justify-between border-b px-4 py-3">
              <div className="flex items-center gap-2">
                <Keyboard className="h-4 w-4 text-primary" />
                <span className="text-sm font-semibold">Keyboard shortcuts</span>
              </div>
              <button onClick={() => setShortcutsOpen(false)} className="grid h-7 w-7 place-items-center rounded-lg hover:bg-accent" aria-label="Close keyboard shortcuts">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-3 space-y-1">
              {[
                { key: "Ctrl/âŒ˜ K", desc: "Open search / command palette" },
                { key: "Ctrl/âŒ˜ B", desc: "Collapse or expand the sidebar" },
                { key: "?", desc: "Open this shortcuts panel" },
                { key: "Esc", desc: "Close any open drawer or dialog" },
                { key: "â†‘ / â†“", desc: "Navigate search results" },
                { key: "Enter", desc: "Open selected result" },
                { key: "Tab", desc: "Move focus to next element" },
              ].map((s) => (
                <div key={s.key} className="flex items-center justify-between gap-3 rounded-lg px-3 py-2 hover:bg-muted/60">
                  <span className="text-xs text-muted-foreground">{s.desc}</span>
                  <kbd className="shrink-0 rounded bg-muted px-2 py-0.5 text-[11px] font-mono font-semibold text-foreground">{s.key}</kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
