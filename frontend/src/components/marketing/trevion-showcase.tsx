import { Avatar, Bar, Button, Chart, Meter, Segmented, Stage, Text, Window } from "@/stageshow/kit";
import {
  BarChart3,
  Bell,
  CalendarClock,
  Check,
  Clock,
  FileText,
  IndianRupee,
  LayoutDashboard,
  Map,
  PhoneForwarded,
  Plane,
  Plus,
  Receipt,
  Search,
  TrendingUp,
  Users,
} from "lucide-react";

import "./trevion-showcase.css";

// A product shot of the CRM's command centre: the app window pinned top-left,
// masked by the stage so it crops at the page edge, and one detail card
// straddling its sidebar edge to carry the payoff (a won booking).
// Real words only where they carry the story; filler bars for the rest.

const NAV = [
  { label: "Dashboard", Icon: LayoutDashboard, on: true },
  { label: "Leads", Icon: Users },
  { label: "Follow Ups", Icon: PhoneForwarded },
  { label: "Meetings", Icon: CalendarClock },
  { label: "Itineraries", Icon: Map },
  { label: "Quotations", Icon: FileText },
  { label: "Invoices", Icon: Receipt },
  { label: "Bookings", Icon: Plane },
  { label: "Reports", Icon: BarChart3 },
];

const KPIS = [
  { label: "Total leads", value: "248", delta: "+12.4%", up: true, tone: "blue", Icon: Users },
  { label: "Follow-ups due", value: "12", delta: "-4.2%", up: false, tone: "orange", Icon: Clock },
  { label: "Revenue", value: "₹18.4L", delta: "+8.1%", up: true, tone: "green", Icon: IndianRupee },
  {
    label: "Conversion",
    value: "12.2%",
    delta: "+3.3%",
    up: true,
    tone: "violet",
    Icon: TrendingUp,
  },
];

const REVENUE = [34, 40, 37, 45, 52, 48, 60, 66, 62, 74];
const MONTHS = ["Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];

const PIPELINE = [
  { label: "New", count: 96 },
  { label: "Contacted", count: 62 },
  { label: "Quotation", count: 41 },
  { label: "Won", count: 31 },
];

const SCHEDULE = [
  { time: "10:30", title: "Tushar Mohan · Manali Honeymoon", tag: "Follow up", tone: "warning" },
  { time: "12:00", title: "Priya Sharma · Bali 5N", tag: "Meeting", tone: "accent" },
  { time: "15:15", title: "Rohit Yadav · Visa documents", tag: "Follow up", tone: "warning" },
];

function Sidebar() {
  return (
    <div className="tv-side">
      <div className="tv-brand">
        <span className="tv-brand__mark">
          <Plane size={12} strokeWidth={2.4} />
        </span>
        <Text className="tv-brand__name">travl.js</Text>
      </div>
      <Text className="tv-side__label">General</Text>
      {NAV.map(({ label, Icon, on }) => (
        <div className="tv-nav" data-on={on || undefined} key={label}>
          <Icon className="tv-nav__icon" size={14} strokeWidth={1.7} />
          <Text className="tv-nav__label">{label}</Text>
        </div>
      ))}
    </div>
  );
}

function Kpi({ compact }: { compact?: boolean }) {
  const items = compact ? KPIS.slice(0, 4) : KPIS;
  return (
    <div className="tv-kpis" data-compact={compact || undefined}>
      {items.map(({ label, value, delta, up, tone, Icon }) => (
        <div className="tv-kpi" key={label}>
          <span className="tv-kpi__icon" data-tone={tone}>
            <Icon size={14} strokeWidth={1.9} />
          </span>
          <div className="tv-kpi__body">
            <Text className="tv-kpi__label">{label}</Text>
            <div className="tv-kpi__row">
              <Text className="tv-kpi__value">{value}</Text>
              <span className="tv-kpi__delta" data-up={up || undefined}>
                {delta}
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function Revenue({ compact }: { compact?: boolean }) {
  return (
    <section className="tv-card tv-revenue">
      <div className="tv-card__head">
        <Text className="tv-card__title">Revenue</Text>
        <Text className="tv-card__meta">Last 8 months</Text>
      </div>
      <div className="tv-revenue__row">
        <Text className="tv-revenue__value">₹18.4L</Text>
        <span className="tv-revenue__delta">+8.1%</span>
      </div>
      <Chart data={REVENUE} width={compact ? 320 : 470} height={compact ? 56 : 96} area dot />
      <div className="tv-axis" data-compact={compact || undefined}>
        {MONTHS.map((m) => (
          <span key={m}>{m}</span>
        ))}
      </div>
    </section>
  );
}

function Pipeline() {
  const top = PIPELINE[0]?.count ?? 1;
  return (
    <section className="tv-card tv-pipeline">
      <div className="tv-card__head">
        <Text className="tv-card__title">Sales pipeline</Text>
        <Text className="tv-card__meta">Last 30 days</Text>
      </div>
      {PIPELINE.map((stage) => (
        <div className="tv-stage" key={stage.label}>
          <div className="tv-stage__row">
            <Text className="tv-stage__label">{stage.label}</Text>
            <Text className="tv-stage__count">{String(stage.count)}</Text>
          </div>
          <Meter value={stage.count / top} tone={stage.label === "Won" ? "success" : "accent"} />
        </div>
      ))}
    </section>
  );
}

function Schedule() {
  return (
    <section className="tv-card tv-schedule">
      <div className="tv-card__head">
        <Text className="tv-card__title">Today's schedule</Text>
        <Text className="tv-card__meta">5 meetings</Text>
      </div>
      {SCHEDULE.map((item) => (
        <div className="tv-appt" key={item.time}>
          <Text className="tv-appt__time">{item.time}</Text>
          <Text className="tv-appt__title">{item.title}</Text>
          <span className="tv-appt__tag" data-tone={item.tone}>
            {item.tag}
          </span>
        </div>
      ))}
      {[0, 1].map((i) => (
        <div className="tv-appt" key={`fill-${i}`}>
          <Bar w={26} h={5} tone={2} />
          <Bar w={i === 0 ? 168 : 142} h={6} tone={3} />
          <Bar w={54} h={14} r={7} tone={2} />
        </div>
      ))}
    </section>
  );
}

function Satellite() {
  return (
    <div className="tv-sat">
      <div className="tv-sat__head">
        <span className="tv-sat__check">
          <Check size={10} strokeWidth={3} />
        </span>
        <Text className="tv-sat__title">Booking won</Text>
        <Text className="tv-sat__time">2 min ago</Text>
      </div>
      <Text className="tv-sat__amount">₹1,45,000</Text>
      <Text className="tv-sat__meta">Manali Honeymoon · 4 pax</Text>
      <div className="tv-sat__rule" />
      <div className="tv-sat__who">
        <Avatar name="Tushar Mohan" tone="accent" size={22} />
        <div className="tv-sat__who-text">
          <Text className="tv-sat__name">Tushar Mohan</Text>
          <Text className="tv-sat__by">Closed by Rahul Sharma</Text>
        </div>
      </div>
    </div>
  );
}

export function TravlJsShowcase({ theme = "light" }: { theme?: "light" | "dark" }) {
  return (
    <Stage
      theme={theme}
      width={1080}
      height={540}
      compact={{ below: 1024, width: 390, height: 400 }}
      className="tv-show"
      fill
      fidelity="realistic"
      greys="cool"
      accent="#0071e3"
      tokens={{
        "--ss-font": "Inter, ui-sans-serif, system-ui, sans-serif",
        "--ss-radius-window": "12px",
      }}
    >
      {(_state, _rect, layout) => {
        const compact = layout === "compact";
        return (
          <>
            <Window
              className={compact ? "tv-window tv-window--compact" : "tv-window"}
              sidebarWidth={216}
              sidebar={<Sidebar />}
              body={{ className: "tv-body" }}
              lead={
                <div className="tv-search">
                  <Search size={12} strokeWidth={2} />
                  <Text className="tv-search__text">Search leads, quotes…</Text>
                  <span className="tv-search__kbd">⌘K</span>
                </div>
              }
              toolbar={
                <div className="tv-top">
                  <Bell size={13} strokeWidth={1.8} />
                  <Avatar name="Rahul Sharma" size={20} />
                </div>
              }
            >
              <div className={compact ? "tv-main tv-main--compact" : "tv-main"}>
                <div className="tv-head">
                  <div className="tv-head__text">
                    <Text className="tv-head__title">CRM Command Centre</Text>
                    <Text className="tv-head__sub">
                      {compact
                        ? "248 leads · 12 due today"
                        : "248 leads · 12 follow-ups due · 5 meetings today"}
                    </Text>
                  </div>
                  <div className="tv-head__actions">
                    {!compact && <Segmented items={["Today", "7D", "30D"]} value={2} />}
                    <Button
                      variant="primary"
                      size="small"
                      icon={<Plus size={12} strokeWidth={2.6} />}
                    >
                      New lead
                    </Button>
                  </div>
                </div>

                <Kpi compact={compact} />

                <div className="tv-cols" data-compact={compact || undefined}>
                  <Revenue compact={compact} />
                  {!compact && <Pipeline />}
                </div>

                {!compact && <Schedule />}
              </div>
            </Window>
            {!compact && <Satellite />}
          </>
        );
      }}
    </Stage>
  );
}
