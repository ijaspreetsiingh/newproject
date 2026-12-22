/* Itinerary proposal designs ported from trea.html (Heritage Classic) and
 * trea1.html (Wayfarer Editorial). The same components render the dummy
 * preview in the create flow and the real document preview of saved trips. */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import "./itinerary-designs.css";

export type ItineraryDesignId = "classic" | "luxury";

export type DesignScheduleItem = { time: string; text: string };
export type DesignDay = {
  dayNumber: number;
  date: string;
  title: string;
  location: string;
  subtitle: string;
  schedule: DesignScheduleItem[];
  tags: string[];
  photo?: string;
};
export type DesignStat = { value: string; sub: string };
export type ItineraryDesignData = {
  design: ItineraryDesignId;
  brandName: string;
  brandSub: string;
  brandContact: string;
  brandAddress: string[];
  ref: string;
  title: string;
  subtitle: string;
  note: string;
  quote: string;
  destLabel: string;
  durationLabel: string;
  dateRangeLabel: string;
  travellersLabel: string;
  monthLabel: string;
  routeLabel: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  coverImage: string;
  days: DesignDay[];
  inclusions: string[];
  exclusions: string[];
  price: number;
  advancePct: number;
  priceRows: { label: string; basis: string; amount: number }[];
  statDuration: DesignStat;
  statRoute: DesignStat;
  statWindow: DesignStat;
  statParty: DesignStat;
  photos?: { url: string; caption: string }[];
};

export type ItineraryDesignMeta = {
  id: ItineraryDesignId;
  name: string;
  badge: string;
  description: string;
  style: string;
  pages: string;
  swatches: string[];
};

export const ITINERARY_DESIGNS: ItineraryDesignMeta[] = [
  {
    id: "classic",
    name: "Heritage Classic",
    badge: "Most popular",
    description:
      "Timeless serif layout with a full-bleed photo cover, crisp day-by-day timeline, inclusions, pricing table and booking policy.",
    style: "Classic serif · Single column",
    pages: "4 A4 pages",
    swatches: ["#1e3a5f", "#b8860b", "#eef0f3"],
  },
  {
    id: "luxury",
    name: "Wayfarer Editorial",
    badge: "Premium",
    description:
      "Magazine-style luxury proposal with framed hero cover, two-column day cards, pull quotes, photo strip and signature page.",
    style: "Editorial · Two column",
    pages: "6 A4 pages",
    swatches: ["#1b2f47", "#a8823c", "#fdfcf8"],
  },
];

export function normalizeDesignId(value: unknown): ItineraryDesignId {
  return value === "luxury" ? "luxury" : "classic";
}

export function getDesignMeta(id: ItineraryDesignId): ItineraryDesignMeta {
  return ITINERARY_DESIGNS.find((d) => d.id === id) ?? (ITINERARY_DESIGNS[0] as ItineraryDesignMeta);
}

export function designPageCount(id: ItineraryDesignId, dayCount: number): number {
  if (id === "classic") return 4;
  return Math.ceil(Math.max(1, dayCount) / 4) + 4;
}

/* ---------- small helpers ---------- */
const inrFmt = (n: number) => `₹ ${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(Math.round(Number.isFinite(n) ? n : 0))}`;
const pad2 = (n: number) => String(n).padStart(2, "0");
const wordNum = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

function rich(text: string): ReactNode {
  const parts = text.split("**");
  if (parts.length === 1) return text;
  return parts.map((part, i) => (i % 2 === 1 ? <strong key={i}>{part}</strong> : <span key={i}>{part}</span>));
}

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

const DEFAULT_COVER = "https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=1400&q=85";
const LUXURY_COVER = "https://images.unsplash.com/photo-1599661046289-e31897846e41?w=1400&q=85";
const DEFAULT_PHOTOS = [
  { url: "https://images.unsplash.com/photo-1477587458883-47145ed94245?w=800&q=80", caption: "Lake Pichola, Udaipur" },
  { url: "https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=600&q=80", caption: "Amber Fort" },
  { url: "https://images.unsplash.com/photo-1587293852726-70cdb56c2866?w=600&q=80", caption: "Blue City" },
];

const CLASSIC_TERMS = [
  ["Booking confirmation.", "The booking is confirmed only upon receipt of the advance amount mentioned in the cost summary."],
  ["Cancellation policy.", "Free cancellation up to 30 days before travel. 50% refund between 29 and 15 days. No refund within 14 days of departure."],
  ["Itinerary changes.", "The day-wise plan may be adjusted due to weather, local conditions, or monument closures. Any change will be communicated in advance and alternate arrangements provided."],
  ["Hotel substitutions.", "In case of unavailability, hotels of similar category and location will be provided without additional cost."],
  ["Travel documents.", "Valid government-issued photo ID required for all hotel check-ins. Timely arrival at the airport is the traveller's responsibility."],
  ["Liability.", "The agency is not liable for loss of personal belongings, medical emergencies, or delays caused by external factors beyond our control."],
  ["Payments.", "All payments to be made via bank transfer or UPI to the account details shared separately. Cheques are not accepted."],
  ["Acceptance.", "By making the advance payment, the traveller confirms acceptance of these terms."],
];
const LUXURY_TERMS = [
  ["Booking confirmation.", "This itinerary is confirmed only upon receipt of the advance mentioned in the pricing summary."],
  ["Cancellation.", "Free cancellation up to 30 days before travel. 50% refund between 29 and 15 days. No refund within 14 days of departure."],
  ["Itinerary changes.", "The day-wise plan may be adjusted for weather, monument closures or local conditions. Any change will be communicated in advance with suitable alternates."],
  ["Hotel substitutions.", "In case of unavailability, hotels of a similar category and location will be provided at no additional cost."],
  ["Travel documents.", "Valid government-issued photo ID is required for all hotel check-ins. Timely arrival at the airport is the traveller's responsibility."],
  ["Liability.", "The agency is not liable for loss of personal belongings, medical emergencies, or delays caused by external factors beyond our control."],
  ["Acceptance.", "By making the advance payment, the traveller confirms acceptance of these terms."],
];

/* ---------- classic (trea.html) ---------- */
function ClassicDoc({ data, coverOnly }: { data: ItineraryDesignData; coverOnly: boolean }) {
  const coverStyle: CSSProperties | undefined = data.coverImage
    ? { backgroundImage: `linear-gradient(180deg, rgba(20,32,52,.45) 0%, rgba(20,32,52,.78) 100%), url('${data.coverImage}')` }
    : undefined;
  const advance = Math.round((data.price * data.advancePct) / 100);
  return (
    <>
      <section className="page cover">
        <div className="cover-band" style={coverStyle}>
          <div className="brand">
            {data.brandName}
            <span>{data.brandSub}</span>
          </div>
          <div className="cover-title">
            <small>Travel Itinerary</small>
            {data.title}
          </div>
        </div>
        <div className="cover-body">
          <div className="cover-meta">
            <div><strong>Destination</strong><span>{data.destLabel}</span></div>
            <div><strong>Duration</strong><span>{data.durationLabel}</span></div>
            <div><strong>Travel Dates</strong><span>{data.dateRangeLabel}</span></div>
            <div><strong>Travellers</strong><span>{data.travellersLabel}</span></div>
          </div>
          <p className="cover-note">{data.note}</p>
          <div className="cover-footer">
            <span>Prepared for: {data.clientName}</span>
            <span>Ref: {data.ref}</span>
          </div>
        </div>
      </section>
      {!coverOnly && (
        <>
          <section className="page">
            <div className="section-head">Day-wise Itinerary</div>
            <h2>The Journey, Day by Day</h2>
            {data.days.map((d) => (
              <div className="day" key={d.dayNumber}>
                <div className="day-num">
                  Day
                  <strong>{pad2(d.dayNumber)}</strong>
                  <em>
                    {d.date}
                    {d.location ? ` · ${d.location}` : ""}
                  </em>
                </div>
                <div className="day-content">
                  <h3>{d.title}</h3>
                  {d.subtitle && <div className="sub">{d.subtitle}</div>}
                  {d.schedule.length > 0 && (
                    <ul>
                      {d.schedule.map((s, i) => (
                        <li key={i}>
                          {s.time && <strong>{s.time}</strong>}
                          {s.time ? " — " : ""}
                          {rich(s.text)}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            ))}
            <div className="page-footer">
              <span>{data.brandName} · {data.brandContact}</span>
              <span>Page 2 of 4</span>
            </div>
          </section>

          <section className="page">
            <div className="section-head">Package Details</div>
            <h2>Inclusions &amp; Exclusions</h2>
            <div className="two-col">
              <div>
                <h3 style={{ fontSize: 14, marginBottom: "4mm", fontFamily: "Inter, Arial, sans-serif", letterSpacing: ".06em", textTransform: "uppercase", color: "#059669" }}>
                  Inclusions
                </h3>
                <ul className="inc-list inc">
                  {data.inclusions.map((item, i) => <li key={i}>{item}</li>)}
                </ul>
              </div>
              <div>
                <h3 style={{ fontSize: 14, marginBottom: "4mm", fontFamily: "Inter, Arial, sans-serif", letterSpacing: ".06em", textTransform: "uppercase", color: "#b91c1c" }}>
                  Exclusions
                </h3>
                <ul className="inc-list exc">
                  {data.exclusions.map((item, i) => <li key={i}>{item}</li>)}
                </ul>
              </div>
            </div>
            <div style={{ marginTop: "14mm" }}>
              <div className="section-head">Cost Summary</div>
              <h2 style={{ marginBottom: "4mm" }}>Pricing for {data.travellersLabel}</h2>
              <table className="price-table">
                <thead>
                  <tr>
                    <th>Description</th>
                    <th>Basis</th>
                    <th>Amount (INR)</th>
                  </tr>
                </thead>
                <tbody>
                  {data.priceRows.map((row, i) => (
                    <tr key={i}>
                      <td>{row.label}</td>
                      <td>{row.basis}</td>
                      <td>{new Intl.NumberFormat("en-IN").format(row.amount)}</td>
                    </tr>
                  ))}
                  <tr className="total">
                    <td colSpan={2}>Total Payable</td>
                    <td>{inrFmt(data.price)}</td>
                  </tr>
                </tbody>
              </table>
              <p style={{ fontSize: 11, color: "var(--muted)", marginTop: "6mm", fontStyle: "italic" }}>
                Advance of {data.advancePct}% ({inrFmt(advance)}) required to confirm. Balance due 15 days before travel.
              </p>
            </div>
            <div className="page-footer">
              <span>{data.brandName} · {data.brandContact}</span>
              <span>Page 3 of 4</span>
            </div>
          </section>

          <section className="page">
            <div className="section-head">Terms &amp; Conditions</div>
            <h2>Booking Policy</h2>
            <div className="terms">
              <ol>
                {CLASSIC_TERMS.map(([head, body], i) => (
                  <li key={i}><strong>{head}</strong> {body}</li>
                ))}
              </ol>
            </div>
            <div style={{ marginTop: "16mm", paddingTop: "8mm", borderTop: "2px solid var(--accent)" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12mm" }}>
                <div>
                  <div style={{ fontFamily: "Inter, Arial, sans-serif", fontSize: 10, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--muted)", fontWeight: 700, marginBottom: "3mm" }}>
                    Prepared By
                  </div>
                  <div style={{ fontSize: 14 }}>{data.brandName}</div>
                  <div style={{ fontSize: 12, color: "var(--muted)", marginTop: "2mm" }}>
                    {data.brandAddress.map((line, i) => <span key={i}>{line}<br /></span>)}
                    {data.brandContact}
                  </div>
                </div>
                <div>
                  <div style={{ fontFamily: "Inter, Arial, sans-serif", fontSize: 10, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--muted)", fontWeight: 700, marginBottom: "3mm" }}>
                    Prepared For
                  </div>
                  <div style={{ fontSize: 14 }}>{data.clientName}</div>
                  <div style={{ fontSize: 12, color: "var(--muted)", marginTop: "2mm" }}>
                    {data.clientEmail && <>{data.clientEmail}<br /></>}
                    {data.clientPhone}
                  </div>
                </div>
              </div>
              <p style={{ fontSize: 11, color: "var(--muted)", marginTop: "14mm", fontStyle: "italic", textAlign: "center" }}>
                Thank you for choosing {data.brandName}. We look forward to planning a memorable trip for you.
              </p>
            </div>
            <div className="page-footer">
              <span>Ref: {data.ref}</span>
              <span>Page 4 of 4</span>
            </div>
          </section>
        </>
      )}
    </>
  );
}

/* ---------- luxury editorial (trea1.html) ---------- */
function LuxuryDoc({ data, coverOnly }: { data: ItineraryDesignData; coverOnly: boolean }) {
  const heroStyle: CSSProperties = {
    backgroundImage: `linear-gradient(180deg, rgba(15,30,50,.25) 0%, rgba(15,30,50,.75) 100%), url('${data.coverImage || LUXURY_COVER}')`,
  };
  const chunks = chunk(data.days, 4);
  const totalPages = chunks.length + 4;
  const titleParts = splitTitle(data.title);
  const photos = data.photos && data.photos.length >= 3 ? data.photos : DEFAULT_PHOTOS;
  const advance = Math.round((data.price * data.advancePct) / 100);
  const balance = Math.max(0, data.price - advance);

  return (
    <>
      <section className="page cover">
        <div className="cover-hero" style={heroStyle}>
          <div className="cover-top">
            <div className="logo-block">
              <div className="logo-mark">W</div>
              <div className="logo-text">
                {data.brandName}
                <small>{data.brandSub}</small>
              </div>
            </div>
            <div className="cover-ref">
              Itinerary Ref<br />
              <strong>{data.ref}</strong>
            </div>
          </div>
          <div className="cover-bottom">
            <div className="eyebrow">Curated Travel Proposal</div>
            <h1 className="cover-title">
              {titleParts.lead}
              <br />
              <em>{titleParts.accent}</em>
            </h1>
            <p className="cover-subtitle">{data.subtitle}</p>
          </div>
        </div>
        <div className="cover-panel">
          <div className="stat-grid">
            <div><small>Duration</small><span>{data.statDuration.value}</span><em>{data.statDuration.sub}</em></div>
            <div><small>Route</small><span>{data.statRoute.value}</span><em>{data.statRoute.sub}</em></div>
            <div><small>Travel Window</small><span>{data.statWindow.value}</span><em>{data.statWindow.sub}</em></div>
            <div><small>Party Size</small><span>{data.statParty.value}</span><em>{data.statParty.sub}</em></div>
          </div>
          <div className="cover-meta-row">
            <p className="cover-note">“{data.note}”</p>
            <div className="cover-prepared">
              Prepared for
              <strong>{data.clientName}</strong>
            </div>
          </div>
        </div>
      </section>

      {!coverOnly && (
        <>
          {chunks.map((group, gi) => {
            const pageNo = gi + 2;
            const isFirst = gi === 0;
            const isLast = gi === chunks.length - 1;
            const firstDay = group[0]?.dayNumber ?? 1;
            const lastDay = group[group.length - 1]?.dayNumber ?? firstDay;
            const word = wordNum[group.length] ?? String(group.length);
            const eyebrow = isFirst ? "Part One" : isLast ? "Part Two" : `Part ${gi + 1}`;
            return (
              <section className="page" key={gi}>
                <div className="inner">
                  <div className="running-head">
                    <div className="rh-logo"><span className="rh-dot" /> {data.brandName}</div>
                    <div>{data.title} · {data.monthLabel}</div>
                    <div>Day-wise Itinerary</div>
                  </div>
                  <div className="section-eyebrow">{eyebrow} · {isFirst ? "Arrival & first days" : isLast ? "Final days" : `Days ${firstDay} – ${lastDay}`}</div>
                  <h2 className="section-title">
                    {chunks.length === 1 ? (
                      <>Your <em>day-by-day</em></>
                    ) : isFirst ? (
                      <>The first <em>{word} days</em></>
                    ) : isLast ? (
                      <>The final <em>{word} days</em></>
                    ) : (
                      <>Days <em>{firstDay} – {lastDay}</em></>
                    )}
                  </h2>

                  <div className="day-2col">
                    {group.map((d) => (
                      <div className="day-item" key={d.dayNumber}>
                        <div className="day-marker">
                          <div className="day-label">Day</div>
                          <div className="day-num">{pad2(d.dayNumber)}</div>
                          <div className="day-date">{d.date}</div>
                        </div>
                        <div className="day-content">
                          <h3>{d.title}</h3>
                          {d.location && <span className="day-loc">{d.location}</span>}
                          {d.schedule.length > 0 && (
                            <ul className="schedule">
                              {d.schedule.map((s, i) => (
                                <li key={i}>
                                  <span className="time">{s.time}</span>
                                  <span className="desc">{rich(s.text)}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                          {d.tags.length > 0 && (
                            <div className="tag-row">
                              {d.tags.map((t, i) => (
                                <span key={i} className={cn("tag", i === 0 && /breakfast|dinner|lunch|meal/i.test(t) && "meal")}>
                                  {t}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {isFirst && (
                    <div className="pullquote">
                      “{data.quote}”
                      <cite>— Travel Notes, {data.brandName}</cite>
                    </div>
                  )}
                  {isLast && (
                    <div className="photo-strip" style={{ marginTop: "10mm" }}>
                      {photos.slice(0, 3).map((p, i) => (
                        <div key={i} className="ph" style={{ backgroundImage: `url('${p.url}')` }}>
                          <span>{p.caption}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="page-foot">
                    <span>{data.brandName} · {data.brandContact}</span>
                    <span className="num">{pad2(pageNo)}<em>/ {pad2(totalPages)}</em></span>
                  </div>
                </div>
              </section>
            );
          })}

          <section className="page">
            <div className="inner">
              <div className="running-head">
                <div className="rh-logo"><span className="rh-dot" /> {data.brandName}</div>
                <div>{data.title} · {data.monthLabel}</div>
                <div>Package Details</div>
              </div>
              <div className="section-eyebrow">What&apos;s Included</div>
              <h2 className="section-title">Inclusions &amp; <em>exclusions</em></h2>
              <div className="inc-grid">
                <div className="inc-col in">
                  <h3>Included in your package</h3>
                  <ul className="inc-list">
                    {data.inclusions.map((item, i) => <li key={i}>{item}</li>)}
                  </ul>
                </div>
                <div className="inc-col ex">
                  <h3>Not included</h3>
                  <ul className="inc-list">
                    {data.exclusions.map((item, i) => <li key={i}>{item}</li>)}
                  </ul>
                </div>
              </div>
              <div className="pullquote" style={{ marginTop: 0 }}>
                “Small group. Private transfers. Handpicked stays. The way travel should feel.”
                <cite>— {data.brandName} Promise</cite>
              </div>
              <div className="page-foot">
                <span>{data.brandName} · {data.brandContact}</span>
                <span className="num">{pad2(chunks.length + 2)}<em>/ {pad2(totalPages)}</em></span>
              </div>
            </div>
          </section>

          <section className="page">
            <div className="inner">
              <div className="running-head">
                <div className="rh-logo"><span className="rh-dot" /> {data.brandName}</div>
                <div>{data.title} · {data.monthLabel}</div>
                <div>Pricing</div>
              </div>
              <div className="section-eyebrow">Investment</div>
              <h2 className="section-title">The cost, <em>transparent</em></h2>
              <table className="price-table">
                <thead>
                  <tr>
                    <th style={{ width: "45%" }}>Description</th>
                    <th style={{ width: "30%" }}>Basis</th>
                    <th>Amount (INR)</th>
                  </tr>
                </thead>
                <tbody>
                  {data.priceRows.map((row, i) => (
                    <tr key={i}>
                      <td>{row.label}</td>
                      <td>{row.basis}</td>
                      <td>{new Intl.NumberFormat("en-IN").format(row.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="total-card">
                <div>
                  <div className="tc-label">Total Payable</div>
                  <p className="tc-note">
                    For {data.travellersLabel.toLowerCase()}, inclusive of all taxes. Final invoice issued at the time of confirmation.
                  </p>
                </div>
                <div className="tc-amount">
                  {inrFmt(data.price)}
                  <small>All inclusive · per party</small>
                </div>
              </div>
              <div className="payment-strip">
                <div className="payment-step">
                  <small>Step 01 · Advance</small>
                  <strong>{inrFmt(advance)}</strong>
                  <span>{data.advancePct}% payable to confirm the booking. Due on acceptance of this proposal.</span>
                </div>
                <div className="payment-step">
                  <small>Step 02 · Balance</small>
                  <strong>{inrFmt(balance)}</strong>
                  <span>Due 15 days before travel. Bank transfer or UPI — details shared separately.</span>
                </div>
              </div>
              <div className="page-foot">
                <span>{data.brandName} · {data.brandContact}</span>
                <span className="num">{pad2(chunks.length + 3)}<em>/ {pad2(totalPages)}</em></span>
              </div>
            </div>
          </section>

          <section className="page">
            <div className="inner">
              <div className="running-head">
                <div className="rh-logo"><span className="rh-dot" /> {data.brandName}</div>
                <div>{data.title} · {data.monthLabel}</div>
                <div>Terms &amp; Acceptance</div>
              </div>
              <div className="section-eyebrow">Booking Policy</div>
              <h2 className="section-title">Terms &amp; <em>conditions</em></h2>
              <ul className="terms-list">
                {LUXURY_TERMS.map(([head, body], i) => (
                  <li key={i}><strong>{head}</strong> {body}</li>
                ))}
              </ul>
              <div className="signature-block">
                <div className="sig-col">
                  <small>Prepared by</small>
                  <div className="sig-line" />
                  <div className="sig-name">{data.brandName}</div>
                  <div className="sig-detail">
                    {data.brandAddress.map((line, i) => <span key={i}>{line}<br /></span>)}
                    {data.brandContact}
                  </div>
                </div>
                <div className="sig-col">
                  <small>Accepted by</small>
                  <div className="sig-line" />
                  <div className="sig-name">{data.clientName}</div>
                  <div className="sig-detail">
                    {data.clientEmail && <>{data.clientEmail}<br /></>}
                    {data.clientPhone && <>{data.clientPhone}<br /></>}
                    Date: _______________
                  </div>
                </div>
              </div>
              <div className="stamp">
                <div>
                  {data.brandName.split(" ")[0] ?? "Travel"}
                  <em>Journeys</em>
                  Approved
                </div>
              </div>
              <div className="page-foot">
                <span>Ref · {data.ref}</span>
                <span className="num">{pad2(chunks.length + 4)}<em>/ {pad2(totalPages)}</em></span>
              </div>
            </div>
          </section>
        </>
      )}
    </>
  );
}

function splitTitle(title: string): { lead: string; accent: string } {
  const clean = title.trim() || "Travel Itinerary";
  const parts = clean.split(/\s+[—–-]\s+/);
  if (parts.length >= 2) {
    return { lead: parts[0] ?? clean, accent: parts.slice(1).join(" — ") };
  }
  const words = clean.split(/\s+/);
  if (words.length <= 2) return { lead: clean, accent: "Travel Itinerary" };
  const mid = Math.ceil(words.length / 2);
  return { lead: words.slice(0, mid).join(" "), accent: words.slice(mid).join(" ") };
}

/* ---------- scaled document shell ---------- */
const PAGE_WIDTH_PX = 794;

export function ItineraryDesignDocument({
  data,
  coverOnly = false,
  className,
}: {
  data: ItineraryDesignData;
  coverOnly?: boolean;
  className?: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [height, setHeight] = useState<number | null>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const content = contentRef.current;
    if (!wrap || !content) return;
    const update = () => {
      const width = wrap.clientWidth;
      if (!width) return;
      const nextScale = Math.min(1, width / PAGE_WIDTH_PX);
      setScale(nextScale);
      setHeight(Math.ceil(content.scrollHeight * nextScale));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(wrap);
    ro.observe(content);
    return () => ro.disconnect();
  }, [data, coverOnly]);

  return (
    <div ref={wrapRef} className={cn("itd-fit", className)} style={height ? { height: `${height}px` } : undefined}>
      <div
        ref={contentRef}
        className={cn("itd-scaler", data.design === "luxury" ? "itd-l" : "itd-c")}
        style={{ width: `${PAGE_WIDTH_PX}px`, transform: `scale(${scale})` }}
      >
        {data.design === "luxury" ? <LuxuryDoc data={data} coverOnly={coverOnly} /> : <ClassicDoc data={data} coverOnly={coverOnly} />}
      </div>
    </div>
  );
}

/* ---------- dummy proposal data for the design preview ---------- */
const DUMMY_CLIENT = {
  brandName: "Wayfarer Journeys",
  brandSub: "Journeys · Est. 2014",
  brandContact: "hello@wayfarer.in",
  brandAddress: ["C-14, Linking Road, Bandra West", "Mumbai 400050", "+91 98200 00000 · hello@wayfarer.in"],
  ref: "WF-RJ-2026-0312",
  clientName: "Mr. & Mrs. Arjun Rao",
  clientEmail: "arjun.rao@email.com",
  clientPhone: "+91 99876 54321",
  destLabel: "Rajasthan, India",
  routeLabel: "Jaipur · Jodhpur · Udaipur",
  title: "Rajasthan Heritage Circuit",
  subtitle:
    "A seven-night journey through the royal cities of Jaipur, Jodhpur and Udaipur — desert forts, lakeside palaces and handpicked heritage stays.",
  note: "Every detail of this journey has been designed around your pace — slow mornings, private transfers and evenings that end with a view.",
  quote: "Rajasthan is not a destination — it is a mood that stays with you long after the last fort fades from the rear-view mirror.",
  durationLabel: "7 Nights / 8 Days",
  dateRangeLabel: "12 – 19 March 2026",
  travellersLabel: "2 Adults",
  monthLabel: "Mar 2026",
  coverImage: DEFAULT_COVER,
  inclusions: [
    "7 nights accommodation in 4-star heritage hotels",
    "Daily breakfast & 3 dinners as per itinerary",
    "Private AC sedan for all transfers & sightseeing",
    "Licensed English-speaking local guides",
    "All monument entry fees (main sites)",
    "Lake Pichola boat ride (shared)",
    "24×7 on-ground trip coordinator",
  ],
  exclusions: [
    "Domestic or international airfare",
    "Travel insurance (recommended)",
    "Personal expenses — laundry, tips, phone",
    "Meals not mentioned in the itinerary",
    "Optional activities (cooking class, spa)",
    "Camera / video fees at monuments",
    "Any item not listed under inclusions",
  ],
  price: 47775,
  advancePct: 30,
  priceRows: [
    { label: "Heritage hotel accommodation", basis: "7 nights, twin sharing", amount: 26600 },
    { label: "Private AC car + driver", basis: "8 days, all transfers", amount: 9800 },
    { label: "Guides & monument entries", basis: "4 guided days", amount: 4200 },
    { label: "Meals & experiences", basis: "As per itinerary", amount: 3400 },
    { label: "On-ground coordination", basis: "Per booking", amount: 1500 },
    { label: "GST (5%)", basis: "—", amount: 2275 },
  ],
  statDuration: { value: "07 Nights", sub: "08 Days" },
  statRoute: { value: "3 Cities", sub: "Jaipur · Jodhpur · Udaipur" },
  statWindow: { value: "12 – 19", sub: "March 2026" },
  statParty: { value: "02 Adults", sub: "Twin Sharing" },
};

function dummyDay(
  dayNumber: number,
  date: string,
  title: string,
  location: string,
  subtitle: string,
  schedule: [string, string][],
  tags: string[],
): DesignDay {
  return {
    dayNumber,
    date,
    title,
    location,
    subtitle,
    schedule: schedule.map(([time, text]) => ({ time, text })),
    tags,
  };
}

const CLASSIC_DAYS: DesignDay[] = [
  dummyDay(1, "12 Mar", "Arrival in Jaipur & Old City Walk", "Jaipur", "Arrive at Jaipur International Airport · Hotel check-in", [
    ["11:00 AM", "Airport pickup, private transfer to hotel (~25 min)"],
    ["01:00 PM", "Check-in at Samode Haveli, welcome drink"],
    ["04:00 PM", "Guided walk through Johari Bazaar & Hawa Mahal exterior"],
    ["07:30 PM", "Dinner at Chokhi Dhani (traditional Rajasthani thali)"],
  ], []),
  dummyDay(2, "13 Mar", "Amber Fort & City Palace", "Jaipur", "Full-day sightseeing with licensed guide", [
    ["08:00 AM", "Breakfast at hotel"],
    ["09:30 AM", "Amber Fort, Sheesh Mahal, elephant gate"],
    ["01:00 PM", "Lunch at Ravla, Amer"],
    ["03:00 PM", "City Palace, Jantar Mantar, Albert Hall museum"],
    ["08:00 PM", "Free evening at leisure"],
  ], []),
  dummyDay(3, "14 Mar", "Drive to the Blue City", "Jodhpur", "Jaipur → Jodhpur · 335 km · ~5.5 hrs", [
    ["07:30 AM", "Breakfast, check-out"],
    ["08:30 AM", "Depart for Jodhpur via Ajmer highway"],
    ["01:30 PM", "Lunch stop at Ajmer"],
    ["03:30 PM", "Check-in at Raas Jodhpur"],
    ["06:00 PM", "Sunset at Mehrangarh Fort ramparts"],
  ], []),
  dummyDay(4, "15 Mar", "Mehrangarh & Blue City Streets", "Jodhpur", "Fort, Jaswant Thada, Toorji Ka Jhalra", [
    ["09:00 AM", "Mehrangarh Fort guided tour (3 hrs)"],
    ["12:30 PM", "Jaswant Thada cenotaphs"],
    ["02:00 PM", "Lunch at Indique rooftop"],
    ["04:30 PM", "Walking tour of old blue quarter & stepwell"],
  ], []),
  dummyDay(5, "16 Mar", "Drive to the City of Lakes", "Udaipur", "Jodhpur → Udaipur · 250 km · ~4.5 hrs", [
    ["08:00 AM", "Breakfast, check-out"],
    ["09:00 AM", "Scenic drive via Ranakpur"],
    ["12:30 PM", "Ranakpur Jain Temple visit"],
    ["03:30 PM", "Check-in at Trident Udaipur"],
    ["06:30 PM", "Evening boat ride on Lake Pichola"],
  ], []),
  dummyDay(6, "17 Mar", "Palaces of Udaipur", "Udaipur", "City Palace, Jagdish Temple, Saheliyon ki Bari", [
    ["09:00 AM", "City Palace complex guided tour"],
    ["12:30 PM", "Lunch at Ambrai, Lake Pichola view"],
    ["03:00 PM", "Saheliyon ki Bari & Fateh Sagar Lake"],
    ["07:30 PM", "Bagore Ki Haveli folk dance show"],
  ], []),
  dummyDay(7, "18 Mar", "Leisure & Local Experiences", "Udaipur", "Free day · optional activities", [
    ["Morning", "Optional cooking class (Rajasthani cuisine)"],
    ["Afternoon", "Shilpgram crafts village visit"],
    ["Evening", "Private rooftop dinner at hotel"],
  ], []),
  dummyDay(8, "19 Mar", "Departure from Udaipur", "Departure", "Check-out & airport transfer", [
    ["09:00 AM", "Breakfast, check-out"],
    ["11:30 AM", "Transfer to Maharana Pratap Airport"],
  ], []),
];

const LUXURY_DAYS: DesignDay[] = [
  dummyDay(1, "12 Mar", "Arrival in Jaipur", "Jaipur · Rajasthan", "", [
    ["11:00", "**Airport pickup** — private sedan to hotel"],
    ["13:00", "**Check-in** at Samode Haveli"],
    ["16:00", "Guided **old-city walk** — Johari Bazaar"],
    ["19:30", "**Dinner** at Chokhi Dhani"],
  ], ["Dinner", "Heritage Stay"]),
  dummyDay(2, "13 Mar", "Amber Fort & City Palace", "Jaipur", "", [
    ["09:30", "**Amber Fort** with licensed guide"],
    ["13:00", "Lunch at **Ravla, Amer**"],
    ["15:00", "**City Palace** & Jantar Mantar"],
    ["19:00", "Evening at leisure"],
  ], ["Breakfast", "Guided"]),
  dummyDay(3, "14 Mar", "Drive to Jodhpur", "Jaipur → Jodhpur", "", [
    ["08:30", "**Depart** via Ajmer highway · 335 km"],
    ["13:30", "Lunch stop at Ajmer"],
    ["15:30", "**Check-in** at Raas Jodhpur"],
    ["18:00", "Sunset at **Mehrangarh** ramparts"],
  ], ["Breakfast", "Private Car"]),
  dummyDay(4, "15 Mar", "The Blue City", "Jodhpur", "", [
    ["09:00", "**Mehrangarh Fort** guided tour"],
    ["12:30", "Jaswant Thada cenotaphs"],
    ["14:00", "Lunch at **Indique** rooftop"],
    ["16:30", "Blue quarter & stepwell walk"],
  ], ["Breakfast", "Guided"]),
  dummyDay(5, "16 Mar", "Drive to Udaipur", "Jodhpur → Udaipur", "", [
    ["09:00", "**Scenic drive** via Ranakpur"],
    ["12:30", "Ranakpur Jain Temple visit"],
    ["15:30", "**Check-in** at Trident Udaipur"],
    ["18:30", "Boat ride on **Lake Pichola**"],
  ], ["Breakfast", "Private Car"]),
  dummyDay(6, "17 Mar", "Palaces of Udaipur", "Udaipur", "", [
    ["09:00", "**City Palace** complex tour"],
    ["12:30", "Lunch at **Ambrai**, lake view"],
    ["15:00", "Saheliyon ki Bari & Fateh Sagar"],
    ["19:30", "Folk dance at Bagore Ki Haveli"],
  ], ["Breakfast", "Guided"]),
  dummyDay(7, "18 Mar", "Leisure & Local Life", "Udaipur", "", [
    ["AM", "Optional **cooking class**"],
    ["PM", "Shilpgram crafts village"],
    ["Eve", "Private rooftop dinner"],
  ], ["Breakfast · Dinner", "At Leisure"]),
  dummyDay(8, "19 Mar", "Departure", "Udaipur", "", [
    ["09:00", "**Breakfast** & check-out"],
    ["11:30", "Transfer to airport"],
  ], ["Breakfast"]),
];

export const DUMMY_DESIGN_DATA: Record<ItineraryDesignId, ItineraryDesignData> = {
  classic: { ...DUMMY_CLIENT, design: "classic", days: CLASSIC_DAYS },
  luxury: { ...DUMMY_CLIENT, design: "luxury", coverImage: LUXURY_COVER, days: LUXURY_DAYS, photos: DEFAULT_PHOTOS },
};

/* ---------- real itinerary → design data ---------- */
export type DesignSourceDay = {
  id?: number;
  title: string;
  desc?: string;
  hotel?: string;
  meals?: string;
  transport?: string;
  activities?: string;
  image?: string;
  inclusions?: string[];
  exclusions?: string[];
};
export type DesignSourceItinerary = {
  ref: string;
  subject: string;
  client: string;
  dest: string;
  duration: string;
  nights: number;
  pax: number;
  startDate: string;
  endDate?: string;
  price: number;
  costPrice?: number;
  locations: string;
  coverImage?: string;
  days: DesignSourceDay[];
  inclusions?: string[];
  exclusions?: string[];
  email?: string;
  phone?: string;
  design?: ItineraryDesignId;
};

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function parseLooseDate(value: string | undefined): Date | null {
  if (!value) return null;
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (iso) {
    const d = new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function addDays(base: Date, days: number): Date {
  const next = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  next.setDate(next.getDate() + days);
  return next;
}

function splitList(value: string | undefined): string[] {
  if (!value) return [];
  return value
    .split(/[,·\n]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function buildRealDays(itn: DesignSourceItinerary, start: Date | null): DesignDay[] {
  return itn.days.map((d, idx) => {
    const date = start ? addDays(start, idx) : null;
    const dateLabel = date ? `${date.getDate()} ${MONTHS_SHORT[date.getMonth()]}` : `Day ${idx + 1}`;
    const schedule: DesignScheduleItem[] = [];
    const activities = splitList(d.activities);
    if (activities.length > 0) {
      activities.forEach((activity, i) => {
        const m = /^(\d{1,2}[:.]\d{2}\s*(?:AM|PM|am|pm)?)\s*[-—:]?\s*(.+)$/.exec(activity);
        if (m && m[1] && m[2]) schedule.push({ time: m[1], text: m[2] });
        else schedule.push({ time: i === 0 ? "Plan" : "", text: activity });
      });
    } else if (d.desc) {
      splitList(d.desc.replace(/\.\s+/g, "·")).forEach((line) => schedule.push({ time: "", text: line }));
    } else {
      schedule.push({ time: "Day", text: d.title });
    }
    if (d.hotel && !/check-out/i.test(d.hotel)) schedule.push({ time: "Stay", text: d.hotel });
    if (d.transport) schedule.push({ time: "Drive", text: d.transport });

    const tags = [d.meals, d.hotel, d.transport]
      .map((t) => (t ?? "").trim())
      .filter((t) => t.length > 0 && !/check-out day/i.test(t));

    return {
      dayNumber: typeof d.id === "number" && d.id > 0 ? idx + 1 : idx + 1,
      date: dateLabel,
      title: d.title || `Day ${idx + 1}`,
      location: idx === 0 || idx === itn.days.length - 1 ? itn.dest : itn.dest,
      subtitle: d.desc || d.activities || d.hotel || "",
      schedule,
      tags,
      ...(d.image ? { photo: d.image } : {}),
    };
  });
}

export function toDesignData(itn: DesignSourceItinerary): ItineraryDesignData {
  const design = normalizeDesignId(itn.design);
  const days = itn.days.length;
  const nights = Math.max(0, Number.isFinite(itn.nights) ? itn.nights : days - 1);
  const pax = Math.max(1, Number.isFinite(itn.pax) ? itn.pax : 1);
  const start = parseLooseDate(itn.startDate);
  const end = parseLooseDate(itn.endDate) ?? (start ? addDays(start, Math.max(0, days - 1)) : null);
  const monthLabel = start ? `${MONTHS_SHORT[start.getMonth()]} ${start.getFullYear()}` : "Travel dates";

  let dateRangeLabel = "Dates on request";
  let windowValue = `${days} Days`;
  let windowSub = monthLabel;
  if (start && end) {
    const sameMonth = start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear();
    dateRangeLabel = sameMonth
      ? `${start.getDate()} – ${end.getDate()} ${MONTHS[start.getMonth()]} ${start.getFullYear()}`
      : `${start.getDate()} ${MONTHS_SHORT[start.getMonth()]} – ${end.getDate()} ${MONTHS_SHORT[end.getMonth()]} ${end.getFullYear()}`;
    windowValue = `${pad2(start.getDate())} – ${pad2(end.getDate())}`;
    windowSub = `${MONTHS[start.getMonth()]} ${start.getFullYear()}`;
  }

  const places = splitList((itn.locations || "").replace(/→/g, ",")).filter((p) => !/^(fly|arrive|depart)/i.test(p));
  const uniquePlaces = Array.from(new Set(places.map((p) => p.toLowerCase())));
  const routeShort = uniquePlaces.length > 0 ? `${uniquePlaces.length} ${uniquePlaces.length === 1 ? "City" : "Cities"}` : (itn.dest || "Custom route");

  const sourceTitle = (itn.subject || `${itn.dest || "Travel"} Itinerary`).trim();
  const defaultInclusions = ["Accommodation as per itinerary", "Daily breakfast", "All transfers", "Tour escort"];
  const defaultExclusions = ["Airfare", "Personal expenses", "Tips & gratuities", "Travel insurance"];
  const inclusions = itn.inclusions && itn.inclusions.length > 0 ? itn.inclusions : defaultInclusions;
  const exclusions = itn.exclusions && itn.exclusions.length > 0 ? itn.exclusions : defaultExclusions;
  const price = Math.max(0, Number.isFinite(itn.price) ? itn.price : 0);
  const priceRows = price > 0
    ? [{ label: `${itn.dest || "Travel"} tour package`, basis: `${days}D / ${nights}N · ${pax} ${pax === 1 ? "traveller" : "travellers"}`, amount: price }]
    : [];

  return {
    design,
    brandName: "Wayfarer Journeys",
    brandSub: "Curated Travel · Since 2014",
    brandContact: "hello@wayfarer.in · +91 98200 00000",
    brandAddress: ["C-14, Linking Road, Bandra West", "Mumbai 400050", "+91 98200 00000 · hello@wayfarer.in"],
    ref: itn.ref || "ITN-DRAFT",
    title: sourceTitle,
    subtitle: `${days}D / ${nights}N journey through ${itn.dest || "your destination"} — handpicked stays, private transfers and days planned to the last detail.`,
    note: "Every detail of this journey has been designed around your pace — slow mornings, private transfers and evenings that end with a view.",
    quote: "Travel is not a destination — it is a mood that stays with you long after the journey ends.",
    destLabel: itn.dest || "Destination on request",
    durationLabel: `${nights} Nights / ${days} Days`,
    dateRangeLabel,
    travellersLabel: `${pax} ${pax === 1 ? "Adult" : "Adults"}`,
    monthLabel,
    routeLabel: itn.locations || `${itn.dest || "Custom"} circuit`,
    clientName: itn.client || "Valued Traveller",
    clientEmail: itn.email ?? "",
    clientPhone: itn.phone ?? "",
    coverImage: itn.coverImage?.trim() ? itn.coverImage : design === "luxury" ? LUXURY_COVER : DEFAULT_COVER,
    days: buildRealDays(itn, start),
    inclusions,
    exclusions,
    price,
    advancePct: 30,
    priceRows,
    statDuration: { value: `${pad2(nights)} Nights`, sub: `${pad2(days)} Days` },
    statRoute: { value: routeShort, sub: itn.locations || itn.dest || "Custom route" },
    statWindow: { value: windowValue, sub: windowSub },
    statParty: { value: `${pad2(pax)} ${pax === 1 ? "Adult" : "Adults"}`, sub: "Private journey" },
  };
}
