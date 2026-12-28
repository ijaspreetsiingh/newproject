/**
 * quote-print.ts
 *
 * Generates a full printable HTML document (string) from a Quote object,
 * matching the exact visual design of trea.html (classic) and trea1.html
 * (modern). Call openQuotePrint(quote, profile) to open it in a new tab
 * where the user can Ctrl+P / Cmd+P → Save as PDF.
 */

export type PrintQuoteItem = {
  id: number;
  desc: string;
  hsn: string;
  qty: number;
  unit: string;
  rate: number;
  discount: number;
  tax: number;
};

export type PrintQuote = {
  no: string;
  subject: string;
  client: string;
  company: string;
  phone: string;
  email: string;
  dest: string;
  salesperson: string;
  pax: number;
  date: string;
  validUntil: string;
  items: PrintQuoteItem[];
  inclusions: string[];
  exclusions: string[];
  terms: string;
  notes?: string;
  travellers?: Array<{ name: string; type: string; age: string; passport: string; meal: string }>;
  hotels?: Array<{ city: string; hotel: string; category: string; room: string; mealPlan: string; nights: number }>;
  transports?: Array<{ service: string; vehicle: string; route: string; pickup: string }>;
  flightDetails?: string;
  optionalServices?: Array<{ service: string; price: string; notes: string }>;
  occupancyPricing?: Array<{ occupancy: string; perPerson: number; pax: number; amount: number }>;
  cancellationPolicy?: string;
  importantNotes?: string;
  status?: string;
  advancePct: number;
  supplyType: "intra" | "inter";
  /** Server-authoritative totals from the quote pricing engine, when present. */
  serverTotals?: {
    subtotal?: number;
    discount?: number;
    taxable: number;
    tax: number;
    total: number;
    cgst: number;
    sgst: number;
    igst: number;
    tcs?: number;
  };
  template?: "classic" | "modern";
  itineraryDays?: Array<Record<string, unknown>>;
};

export type PrintProfile = {
  companyName: string;
  logoUrl?: string;
  address?: string;
  gstin?: string;
  phone?: string;
  email?: string;
  bankName?: string;
  accountNumber?: string;
  ifsc?: string;
  branch?: string;
};

/* ------------------------------------------------------------------ */
/* Helpers                                                              */
/* ------------------------------------------------------------------ */

function inrFmt(n: number) {
  return "₹\u202f" + Math.round(n).toLocaleString("en-IN");
}

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
function fmtDate(iso: string) {
  const [y, m, d] = iso.split("-");
  return `${d ?? ""} ${MONTHS[(Number(m ?? 1)) - 1] ?? ""} ${y ?? ""}`;
}

const ONES = ["","One","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten",
  "Eleven","Twelve","Thirteen","Fourteen","Fifteen","Sixteen","Seventeen","Eighteen","Nineteen"];
const TENS = ["","","Twenty","Thirty","Forty","Fifty","Sixty","Seventy","Eighty","Ninety"];
function twoDigit(n: number): string {
  if (n < 20) return ONES[n] ?? "";
  return ((TENS[Math.floor(n/10)] ?? "") + (ONES[n%10] ? " " + ONES[n%10] : "")).trim();
}
function amountInWords(amount: number): string {
  const n = Math.round(amount);
  if (n <= 0) return "Zero Rupees Only";
  const cr = Math.floor(n / 10000000);
  const lk = Math.floor((n % 10000000) / 100000);
  const th = Math.floor((n % 100000) / 1000);
  const hu = Math.floor((n % 1000) / 100);
  const rs = n % 100;
  const parts: string[] = [];
  if (cr) parts.push(`${twoDigit(cr)} Crore`);
  if (lk) parts.push(`${twoDigit(lk)} Lakh`);
  if (th) parts.push(`${twoDigit(th)} Thousand`);
  if (hu) parts.push(`${ONES[hu] ?? ""} Hundred`);
  if (rs) parts.push(twoDigit(rs));
  return `${parts.join(" ")} Rupees Only`;
}

function lineNet(item: PrintQuoteItem) {
  return item.qty * item.rate * (1 - item.discount / 100);
}

function totals(
  items: PrintQuoteItem[],
  supplyType: "intra" | "inter",
  serverTotals?: PrintQuote["serverTotals"],
) {
  const subtotal = items.reduce((s, i) => s + i.qty * i.rate, 0);
  const discount = items.reduce((s, i) => s + i.qty * i.rate * i.discount / 100, 0);
  const taxable = subtotal - discount;
  const tax = items.reduce((s, i) => s + lineNet(i) * i.tax / 100, 0);
  const computed = { subtotal, discount, taxable, tax, total: Math.round(taxable + tax), cgst: supplyType === "intra" ? tax / 2 : 0, sgst: supplyType === "intra" ? tax / 2 : 0, igst: supplyType === "inter" ? tax : 0 };
  if (!serverTotals) return computed;
  // Server-priced quote (markup, meal supplements, TCS) wins over the local sum.
  return {
    subtotal: serverTotals.subtotal ?? computed.subtotal,
    discount: serverTotals.discount ?? computed.discount,
    taxable: serverTotals.taxable,
    tax: serverTotals.tax,
    total: serverTotals.total,
    cgst: serverTotals.cgst,
    sgst: serverTotals.sgst,
    igst: serverTotals.igst,
  };
}

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/* ------------------------------------------------------------------ */
/* CLASSIC template (trea.html design)                                 */
/* ------------------------------------------------------------------ */

function buildClassic(q: PrintQuote, p: PrintProfile): string {
  const t = totals(q.items, q.supplyType, q.serverTotals);
  const advance = Math.round((t.total * q.advancePct) / 100);
  const balance = t.total - advance;

  const itemRows = q.items.map((item, idx) => `
    <tr>
      <td>${idx + 1}</td>
      <td>${esc(item.desc)}${item.hsn ? `<br/><span style="color:#6b6b6b;font-size:7.5px;">${esc(item.hsn)}</span>` : ""}</td>
      <td class="ctr">${item.qty} ${esc(item.unit)}</td>
      <td class="num">${inrFmt(item.rate)}</td>
      <td class="num">${item.discount > 0 ? item.discount + "%" : "—"}</td>
      <td class="num">${item.tax}%</td>
      <td class="num">${inrFmt(lineNet(item))}</td>
    </tr>`).join("");

  const incRows = q.inclusions.map(x => `<li>${esc(x)}</li>`).join("");
  const excRows = q.exclusions.map(x => `<li>${esc(x)}</li>`).join("");

  const termsHtml = q.terms
    ? q.terms.split(/\n|\.(?=\s)/).filter(s => s.trim()).map(s => `<li>${esc(s.trim())}</li>`).join("")
    : "";

  const dayPlan = (q.itineraryDays ?? []).length > 0
    ? `<div class="sec">Day-wise Itinerary</div>
       <table class="day-plan"><tbody>
       ${(q.itineraryDays ?? []).map((d, i) => {
         const title = String(d["title"] ?? "");
         const desc = String(d["detail"] ?? d["desc"] ?? d["description"] ?? "");
         return `<tr><td>Day ${String(i + 1).padStart(2, "0")}</td><td><strong>${esc(title)}</strong>${desc ? `<br/><span style="color:#3d3d3d;">${esc(desc)}</span>` : ""}</td></tr>`;
       }).join("")}
       </tbody></table>`
    : "";

  const travellersHtml = (q.travellers ?? []).length > 0
    ? `<div class="sec">Traveller Details</div>
       <table><thead><tr><th style="width:25%">Name</th><th class="ctr" style="width:12%">Type</th><th class="ctr" style="width:10%">Age</th><th style="width:28%">Passport / ID</th><th style="width:25%">Meal Preference</th></tr></thead><tbody>
       ${(q.travellers ?? []).map(t => `<tr><td>${esc(t.name)}</td><td class="ctr">${esc(t.type)}</td><td class="ctr">${esc(t.age)}</td><td>${esc(t.passport)}</td><td>${esc(t.meal)}</td></tr>`).join("")}
       </tbody></table>`
    : "";

  const hotelsHtml = (q.hotels ?? []).length > 0
    ? `<div class="sec">Hotel Details</div>
       <table><thead><tr><th style="width:15%">City</th><th style="width:34%">Hotel</th><th style="width:14%">Category</th><th style="width:17%">Room Type</th><th class="ctr" style="width:12%">Meal Plan</th><th class="ctr">Nights</th></tr></thead><tbody>
       ${(q.hotels ?? []).map(h => `<tr><td>${esc(h.city)}</td><td>${esc(h.hotel)}</td><td>${esc(h.category)}</td><td>${esc(h.room)}</td><td class="ctr">${esc(h.mealPlan)}</td><td class="ctr">${h.nights}</td></tr>`).join("")}
       </tbody></table>`
    : "";

  const transportsHtml = (q.transports ?? []).length > 0
    ? `<div class="sec">Transport Details</div>
       <table><thead><tr><th style="width:22%">Service</th><th style="width:30%">Vehicle / Mode</th><th style="width:24%">Route</th><th style="width:24%">Pickup / Drop</th></tr></thead><tbody>
       ${(q.transports ?? []).map(t => `<tr><td>${esc(t.service)}</td><td>${esc(t.vehicle)}</td><td>${esc(t.route)}</td><td>${esc(t.pickup)}</td></tr>`).join("")}
       </tbody></table>`
    : "";

  const flightHtml = q.flightDetails
    ? `<div class="sec">Flight Details</div><div style="font-size:8.5px;color:var(--muted);padding:2mm 0;">${esc(q.flightDetails)}</div>`
    : "";

  const optionalHtml = (q.optionalServices ?? []).length > 0
    ? `<div class="sec">Additional / Optional Services</div>
       <table><thead><tr><th style="width:46%">Service</th><th class="num" style="width:18%">Price</th><th style="width:36%">Notes</th></tr></thead><tbody>
       ${(q.optionalServices ?? []).map(o => `<tr><td>${esc(o.service)}</td><td class="num">${esc(o.price)}</td><td>${esc(o.notes)}</td></tr>`).join("")}
       </tbody></table>`
    : "";

  const occupancyHtml = (q.occupancyPricing ?? []).length > 0
    ? `<div class="sec">Occupancy-wise Pricing</div>
       <table><thead><tr><th style="width:34%">Occupancy Type</th><th class="num" style="width:18%">Per Person</th><th class="ctr" style="width:14%">Pax</th><th class="num">Amount</th></tr></thead><tbody>
       ${(q.occupancyPricing ?? []).map(o => `<tr><td>${esc(o.occupancy)}</td><td class="num">${inrFmt(o.perPerson)}</td><td class="ctr">${o.pax}</td><td class="num">${inrFmt(o.amount)}</td></tr>`).join("")}
       </tbody></table>`
    : "";

  const cancellationHtml = q.cancellationPolicy
    ? `<div class="sec">Cancellation Policy</div><div style="font-size:8.5px;color:var(--ink-2);line-height:1.55;margin-bottom:3mm;">${esc(q.cancellationPolicy).replace(/\n/g, "<br/>")}</div>`
    : "";

  const importantHtml = q.importantNotes
    ? `<div class="sec">Important Notes</div><div class="notice">${esc(q.importantNotes).replace(/\n/g, "<br/>")}</div>`
    : "";

  const taxLines = q.supplyType === "intra"
    ? `<tr><td colspan="6" style="text-align:right;">CGST @ ${(t.taxable > 0 ? (t.cgst / t.taxable) * 100 : 0).toFixed(1)}%</td><td class="num">${inrFmt(t.cgst)}</td></tr>
       <tr><td colspan="6" style="text-align:right;">SGST @ ${(t.taxable > 0 ? (t.sgst / t.taxable) * 100 : 0).toFixed(1)}%</td><td class="num">${inrFmt(t.sgst)}</td></tr>`
    : `<tr><td colspan="6" style="text-align:right;">IGST @ ${(t.taxable > 0 ? (t.igst / t.taxable) * 100 : 0).toFixed(1)}%</td><td class="num">${inrFmt(t.igst)}</td></tr>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<title>Quotation — ${esc(q.no)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
  :root{--ink:#1a1a1a;--ink-2:#3d3d3d;--muted:#6b6b6b;--line:#cfcfcf;--line-2:#e8e8e8;--bg:#fff;--soft:#f7f7f7;--navy:#1a3a5c;--green:#0a6b3a;--red:#b3261e;--amber:#b45309;}
  *{box-sizing:border-box;margin:0;padding:0;}
  html,body{background:#d8d8d8;font-family:'Inter',Arial,sans-serif;font-size:10.5px;line-height:1.5;color:var(--ink);-webkit-print-color-adjust:exact;print-color-adjust:exact;}
  .page{width:210mm;min-height:297mm;background:var(--bg);margin:16px auto;padding:11mm 13mm;position:relative;box-shadow:0 2px 14px rgba(0,0,0,.18);page-break-after:always;}
  .page:last-child{page-break-after:auto;}
  .head{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid var(--navy);padding-bottom:3mm;margin-bottom:3.5mm;}
  .head .l .co{font-size:15px;font-weight:700;color:var(--navy);letter-spacing:-.02em;}
  .head .l .ad{font-size:8px;color:var(--muted);line-height:1.55;margin-top:1mm;}
  .head .r{text-align:right;font-size:8px;line-height:1.7;color:var(--ink-2);}
  .head .r strong{color:var(--navy);}
  .title{display:flex;justify-content:space-between;align-items:center;background:var(--navy);color:#fff;padding:2mm 3.2mm;margin-bottom:3mm;}
  .title h1{font-size:11.5px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;}
  .title .ref{font-size:8px;}
  .meta{display:grid;grid-template-columns:1fr 1fr;gap:3mm;margin-bottom:3mm;}
  .meta .box{border:1px solid var(--line);padding:2.4mm 2.8mm;}
  .meta .box .lb{font-size:7px;text-transform:uppercase;letter-spacing:.1em;color:var(--muted);font-weight:700;margin-bottom:1.2mm;padding-bottom:.8mm;border-bottom:1px solid var(--line-2);}
  .meta .box .vl{font-size:9px;line-height:1.65;color:var(--ink-2);}
  .meta .box .vl strong{color:var(--ink);}
  .sec{font-size:8px;font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:var(--navy);border-bottom:1.5px solid var(--navy);padding-bottom:1mm;margin-bottom:2.2mm;margin-top:3.2mm;}
  table{width:100%;border-collapse:collapse;font-size:9px;}
  th{background:var(--soft);text-align:left;padding:1.5mm 1.8mm;font-size:7px;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);border-bottom:1.5px solid var(--navy);font-weight:700;}
  td{padding:2mm 1.8mm;border-bottom:1px solid var(--line-2);vertical-align:top;}
  td.num,th.num{text-align:right;font-variant-numeric:tabular-nums;}
  td.ctr,th.ctr{text-align:center;}
  tr.total td{border-top:2px solid var(--navy);border-bottom:none;font-weight:700;font-size:10px;padding-top:2.5mm;}
  tr.sub td{border-top:1px solid var(--line);font-weight:600;}
  .day-plan td:first-child{font-weight:700;color:var(--navy);white-space:nowrap;width:13mm;}
  .day-plan td:last-child{color:var(--ink-2);font-size:8.5px;}
  .incexc{display:grid;grid-template-columns:1fr 1fr;gap:3.5mm;margin-bottom:3mm;}
  .incexc h4{font-size:7.5px;text-transform:uppercase;letter-spacing:.08em;margin-bottom:1.2mm;padding-bottom:.8mm;border-bottom:1px solid var(--line);}
  .incexc .in h4{color:var(--green);}
  .incexc .ex h4{color:var(--red);}
  .incexc ul{list-style:none;font-size:8.5px;line-height:1.65;color:var(--ink-2);}
  .incexc li{padding-left:3mm;position:relative;margin-bottom:.4mm;}
  .incexc .in li::before{content:"✓";position:absolute;left:0;color:var(--green);font-weight:700;font-size:8px;}
  .incexc .ex li::before{content:"✕";position:absolute;left:0;color:var(--red);font-weight:700;font-size:8px;}
  .pay{display:grid;grid-template-columns:1fr 1fr;gap:3mm;margin-bottom:3mm;}
  .pay .box{border:1px solid var(--line);padding:2.4mm 2.8mm;}
  .pay .box .lb{font-size:7px;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);font-weight:700;margin-bottom:.8mm;}
  .pay .box .am{font-size:12px;font-weight:700;color:var(--navy);margin-bottom:.6mm;}
  .pay .box p{font-size:8px;color:var(--ink-2);line-height:1.45;}
  .terms{list-style:none;counter-reset:t;font-size:8.5px;line-height:1.55;color:var(--ink-2);}
  .terms li{counter-increment:t;position:relative;padding:.9mm 0 .9mm 5mm;border-bottom:1px dotted var(--line-2);}
  .terms li::before{content:counter(t)".";position:absolute;left:0;font-weight:700;color:var(--navy);font-size:8px;}
  .sign{display:grid;grid-template-columns:1fr 1fr;gap:10mm;margin-top:4mm;padding-top:3mm;border-top:1.5px solid var(--navy);}
  .sign .c .lb{font-size:7px;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);font-weight:700;margin-bottom:7mm;}
  .sign .c .ln{border-bottom:1px solid var(--ink);height:9mm;margin-bottom:1.2mm;}
  .sign .c .nm{font-size:9px;font-weight:600;}
  .sign .c .dt{font-size:7.5px;color:var(--muted);margin-top:.4mm;}
  .foot{position:absolute;bottom:7mm;left:13mm;right:13mm;font-size:7px;color:var(--muted);border-top:1px solid var(--line);padding-top:1.2mm;display:flex;justify-content:space-between;}
  .words-strip{background:var(--soft);border:1px solid var(--line-2);padding:2mm 2.8mm;font-size:8px;color:var(--muted);font-style:italic;margin-top:1.5mm;}
  @media print{html,body{background:#fff;}.page{margin:0;box-shadow:none;width:210mm;min-height:297mm;}@page{size:A4;margin:0;}}
</style>
</head>
<body>
<section class="page">
  ${q.status && ["Draft","Expired","Declined"].includes(q.status) ? `<div style="position:absolute;top:45%;left:50%;transform:translate(-50%,-50%) rotate(-30deg);font-size:72px;font-weight:800;color:rgba(0,0,0,0.06);pointer-events:none;z-index:0;white-space:nowrap;">${esc(q.status).toUpperCase()}</div>` : ""}
  <div class="head">
    <div class="l">
      ${p.logoUrl ? `<img src="${esc(p.logoUrl)}" alt="logo" style="height:36px;margin-bottom:2mm;"/>` : ""}
      <div class="co">${esc(p.companyName)}</div>
      <div class="ad">
        ${p.address ? esc(p.address) + "<br/>" : ""}
        ${p.phone ? esc(p.phone) + " · " : ""}${p.email ? esc(p.email) : ""}
        ${p.gstin ? "<br/>GSTIN: " + esc(p.gstin) : ""}
      </div>
    </div>
    <div class="r">
      <strong>Quotation</strong><br/>
      No: ${esc(q.no)}<br/>
      Date: ${fmtDate(q.date)}<br/>
      Valid till: ${fmtDate(q.validUntil)}
    </div>
  </div>

  <div class="title">
    <h1>${esc(q.subject)}</h1>
    <div class="ref">${q.pax} Traveller${q.pax !== 1 ? "s" : ""}</div>
  </div>

  <div class="meta">
    <div class="box">
      <div class="lb">Quotation To</div>
      <div class="vl">
        <strong>${esc(q.client)}</strong><br/>
        ${q.company ? esc(q.company) + "<br/>" : ""}
        ${q.email ? esc(q.email) + "<br/>" : ""}
        ${q.phone ? esc(q.phone) : ""}
      </div>
    </div>
    <div class="box">
      <div class="lb">Package Overview</div>
      <div class="vl">
        <strong>Destination:</strong> ${esc(q.dest)}<br/>
        <strong>Travellers:</strong> ${q.pax} pax<br/>
        <strong>Salesperson:</strong> ${esc(q.salesperson)}
      </div>
    </div>
  </div>

  ${dayPlan}

  ${travellersHtml}
  ${hotelsHtml}
  ${transportsHtml}
  ${flightHtml}
  ${occupancyHtml}

  <div class="sec">Pricing Details</div>
  <table>
    <thead>
      <tr>
        <th style="width:4%">#</th>
        <th style="width:36%">Description / SAC</th>
        <th class="ctr" style="width:12%">Qty</th>
        <th class="num" style="width:14%">Rate</th>
        <th class="num" style="width:10%">Disc%</th>
        <th class="num" style="width:10%">Tax%</th>
        <th class="num">Amount</th>
      </tr>
    </thead>
    <tbody>
      ${itemRows}
      <tr class="sub">
        <td colspan="6" style="text-align:right;">Subtotal</td>
        <td class="num">${inrFmt(t.subtotal)}</td>
      </tr>
      ${t.discount > 0 ? `<tr><td colspan="6" style="text-align:right;color:#0a6b3a;">Discount</td><td class="num" style="color:#0a6b3a;">− ${inrFmt(t.discount)}</td></tr>` : ""}
      <tr><td colspan="6" style="text-align:right;">Taxable Value</td><td class="num">${inrFmt(t.taxable)}</td></tr>
      ${taxLines}
      <tr class="total">
        <td colspan="6" style="text-align:right;">Total Payable</td>
        <td class="num">${inrFmt(t.total)}</td>
      </tr>
    </tbody>
  </table>
  <div class="words-strip">Amount in words: ${amountInWords(t.total)}</div>

  ${(q.inclusions.length > 0 || q.exclusions.length > 0) ? `
  <div class="sec">Inclusions &amp; Exclusions</div>
  <div class="incexc">
    <div class="in"><h4>Included</h4><ul>${incRows}</ul></div>
    <div class="ex"><h4>Not Included</h4><ul>${excRows}</ul></div>
  </div>` : ""}

  ${optionalHtml}
  ${cancellationHtml}
  ${importantHtml}

  <div class="sec">Payment Schedule</div>
  <div class="pay">
    <div class="box">
      <div class="lb">Advance (${q.advancePct}%)</div>
      <div class="am">${inrFmt(advance)}</div>
      <p>Payable on confirmation of booking.</p>
    </div>
    <div class="box">
      <div class="lb">Balance (${100 - q.advancePct}%)</div>
      <div class="am">${inrFmt(balance)}</div>
      <p>Due before departure as per agreement.</p>
    </div>
  </div>

  ${p.bankName ? `
  <div class="sec">Bank Details</div>
  <table><tbody>
    <tr>
      <td style="width:22%;font-weight:600;color:var(--muted);font-size:8px;">Beneficiary</td>
      <td>${esc(p.companyName)}</td>
      <td style="width:22%;font-weight:600;color:var(--muted);font-size:8px;">Bank</td>
      <td>${esc(p.bankName)}${p.branch ? " — " + esc(p.branch) : ""}</td>
    </tr>
    <tr>
      <td style="font-weight:600;color:var(--muted);font-size:8px;">Account No.</td>
      <td>${esc(p.accountNumber ?? "")}</td>
      <td style="font-weight:600;color:var(--muted);font-size:8px;">IFSC</td>
      <td>${esc(p.ifsc ?? "")}</td>
    </tr>
  </tbody></table>` : ""}

  ${q.notes ? `
  <div class="sec">Notes</div>
  <p style="font-size:8.5px;color:var(--ink-2);line-height:1.55;margin-bottom:3mm;">${esc(q.notes)}</p>` : ""}
  ${termsHtml ? `
  <div class="sec">Terms &amp; Conditions</div>
  <ol class="terms">${termsHtml}</ol>` : ""}

  <div class="sign">
    <div class="c">
      <div class="lb">For ${esc(p.companyName)}</div>
      <div class="ln"></div>
      <div class="nm">Authorised Signatory</div>
      <div class="dt">Date: ${fmtDate(q.date)}</div>
    </div>
    <div class="c">
      <div class="lb">Accepted by Client</div>
      <div class="ln"></div>
      <div class="nm">${esc(q.client)}</div>
      <div class="dt">Date: _______________</div>
    </div>
  </div>

  <div class="foot">
    <span>${esc(p.companyName)}${p.gstin ? " · GSTIN " + esc(p.gstin) : ""}</span>
    <span>Quotation ${esc(q.no)} · Page 1 of 1</span>
  </div>
</section>
</body>
</html>`;
}

/* ------------------------------------------------------------------ */
/* MODERN template (trea1.html design)                                 */
/* ------------------------------------------------------------------ */

function buildModern(q: PrintQuote, p: PrintProfile): string {
  const t = totals(q.items, q.supplyType, q.serverTotals);
  const advance = Math.round((t.total * q.advancePct) / 100);
  const balance = t.total - advance;

  const itemRows = q.items.map((item, idx) => `
    <tr>
      <td>${esc(item.desc)}${item.hsn ? `<br/><span style="color:var(--muted);font-size:8.5px;font-weight:400;">${esc(item.hsn)}</span>` : ""}</td>
      <td class="ctr">${item.qty} ${esc(item.unit)}</td>
      <td class="num">${inrFmt(item.rate)}</td>
      <td class="num">${inrFmt(lineNet(item))}</td>
    </tr>`).join("");

  const incList = q.inclusions.map(x => `<li>${esc(x)}</li>`).join("");
  const excList = q.exclusions.map(x => `<li>${esc(x)}</li>`).join("");

  const travellersHtml = (q.travellers ?? []).length > 0
    ? `<div class="sec">Traveller Details</div>
       <table><thead><tr><th style="width:25%">Name</th><th class="ctr" style="width:12%">Type</th><th class="ctr" style="width:10%">Age</th><th style="width:28%">Passport / ID</th><th style="width:25%">Meal Preference</th></tr></thead><tbody>
       ${(q.travellers ?? []).map(t => `<tr><td>${esc(t.name)}</td><td class="ctr">${esc(t.type)}</td><td class="ctr">${esc(t.age)}</td><td>${esc(t.passport)}</td><td>${esc(t.meal)}</td></tr>`).join("")}
       </tbody></table>`
    : "";

  const hotelsHtml = (q.hotels ?? []).length > 0
    ? `<div class="sec">Hotel Details</div>
       <table><thead><tr><th style="width:15%">City</th><th style="width:34%">Hotel</th><th style="width:14%">Category</th><th style="width:17%">Room Type</th><th class="ctr" style="width:12%">Meal Plan</th><th class="ctr">Nights</th></tr></thead><tbody>
       ${(q.hotels ?? []).map(h => `<tr><td>${esc(h.city)}</td><td>${esc(h.hotel)}</td><td>${esc(h.category)}</td><td>${esc(h.room)}</td><td class="ctr">${esc(h.mealPlan)}</td><td class="ctr">${h.nights}</td></tr>`).join("")}
       </tbody></table>`
    : "";

  const transportsHtml = (q.transports ?? []).length > 0
    ? `<div class="sec">Transport Details</div>
       <table><thead><tr><th style="width:22%">Service</th><th style="width:30%">Vehicle / Mode</th><th style="width:24%">Route</th><th style="width:24%">Pickup / Drop</th></tr></thead><tbody>
       ${(q.transports ?? []).map(t => `<tr><td>${esc(t.service)}</td><td>${esc(t.vehicle)}</td><td>${esc(t.route)}</td><td>${esc(t.pickup)}</td></tr>`).join("")}
       </tbody></table>`
    : "";

  const flightHtml = q.flightDetails
    ? `<div class="sec">Flight Details</div><div style="font-size:8.5px;color:var(--muted);padding:2mm 0;">${esc(q.flightDetails)}</div>`
    : "";

  const optionalHtml = (q.optionalServices ?? []).length > 0
    ? `<div class="sec">Additional / Optional Services</div>
       <table><thead><tr><th style="width:46%">Service</th><th class="num" style="width:18%">Price</th><th style="width:36%">Notes</th></tr></thead><tbody>
       ${(q.optionalServices ?? []).map(o => `<tr><td>${esc(o.service)}</td><td class="num">${esc(o.price)}</td><td>${esc(o.notes)}</td></tr>`).join("")}
       </tbody></table>`
    : "";

  const occupancyHtml = (q.occupancyPricing ?? []).length > 0
    ? `<div class="sec">Occupancy-wise Pricing</div>
       <table><thead><tr><th style="width:34%">Occupancy Type</th><th class="num" style="width:18%">Per Person</th><th class="ctr" style="width:14%">Pax</th><th class="num">Amount</th></tr></thead><tbody>
       ${(q.occupancyPricing ?? []).map(o => `<tr><td>${esc(o.occupancy)}</td><td class="num">${inrFmt(o.perPerson)}</td><td class="ctr">${o.pax}</td><td class="num">${inrFmt(o.amount)}</td></tr>`).join("")}
       </tbody></table>`
    : "";

  const cancellationHtml = q.cancellationPolicy
    ? `<div class="sec">Cancellation Policy</div><div style="font-size:8.5px;color:var(--ink-2);line-height:1.55;margin-bottom:3mm;">${esc(q.cancellationPolicy).replace(/\n/g, "<br/>")}</div>`
    : "";

  const importantHtml = q.importantNotes
    ? `<div class="sec">Important Notes</div><div class="notice">${esc(q.importantNotes).replace(/\n/g, "<br/>")}</div>`
    : "";

  const taxLines = q.supplyType === "intra"
    ? `<tr class="gst"><td colspan="3" style="text-align:right;">CGST @ ${(t.taxable > 0 ? (t.cgst / t.taxable) * 100 : 0).toFixed(1)}%</td><td class="num">${inrFmt(t.cgst)}</td></tr>
       <tr class="gst"><td colspan="3" style="text-align:right;">SGST @ ${(t.taxable > 0 ? (t.sgst / t.taxable) * 100 : 0).toFixed(1)}%</td><td class="num">${inrFmt(t.sgst)}</td></tr>`
    : `<tr class="gst"><td colspan="3" style="text-align:right;">IGST @ ${(t.taxable > 0 ? (t.igst / t.taxable) * 100 : 0).toFixed(1)}%</td><td class="num">${inrFmt(t.igst)}</td></tr>`;

  const dayPlanHtml = (q.itineraryDays ?? []).length > 0
    ? `<div class="sec"><div class="num">3</div><div class="t">Day-wise Itinerary <small>Highlights of each day</small></div></div>
       <div class="day-list">
       ${(q.itineraryDays ?? []).map((d, i) => {
         const title = String(d["title"] ?? "");
         const desc = String(d["detail"] ?? d["desc"] ?? d["description"] ?? "");
         return `<div class="day-row">
           <div class="dn"><div class="n">${String(i + 1).padStart(2, "0")}</div><div class="l">Day</div></div>
           <div class="dinfo"><div class="title">${esc(title || `Day ${i + 1}`)}</div>${desc ? `<div class="desc">${esc(desc)}</div>` : ""}</div>
         </div>`;
       }).join("")}
       </div>`
    : "";

  let secNum = q.itineraryDays?.length ? 4 : 3;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<title>Quotation — ${esc(q.no)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>
  :root{--ink:#111827;--ink-2:#374151;--muted:#6b7280;--line:#d1d5db;--line-2:#e5e7eb;--bg:#fff;--soft:#f9fafb;--soft-2:#f3f4f6;--navy:#1e3a5f;--green:#059669;--green-soft:#ecfdf5;--red:#dc2626;--red-soft:#fef2f2;--amber:#d97706;--amber-soft:#fffbeb;}
  *{box-sizing:border-box;margin:0;padding:0;}
  html,body{background:#d1d5db;font-family:'Inter',-apple-system,Arial,sans-serif;font-size:11px;line-height:1.55;color:var(--ink);-webkit-font-smoothing:antialiased;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
  .page{width:210mm;min-height:297mm;background:var(--bg);margin:16px auto;padding:10mm 12mm;position:relative;box-shadow:0 2px 14px rgba(0,0,0,.18);page-break-after:always;}
  .page:last-child{page-break-after:auto;}
  .head{display:flex;justify-content:space-between;align-items:flex-start;padding-bottom:4mm;margin-bottom:4mm;border-bottom:2px solid var(--navy);}
  .head .l .co{font-size:18px;font-weight:800;color:var(--navy);letter-spacing:-.02em;line-height:1.1;}
  .head .l .ad{font-size:9px;color:var(--muted);line-height:1.6;margin-top:1.5mm;}
  .head .r{text-align:right;}
  .head .r .qid{font-size:8px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);margin-bottom:1mm;}
  .head .r .qnum{font-size:14px;font-weight:700;color:var(--navy);margin-bottom:1mm;}
  .head .r .qmeta{font-size:9px;color:var(--ink-2);line-height:1.5;}
  .hero{background:var(--navy);color:#fff;padding:5mm 6mm;margin-bottom:5mm;border-radius:6px;display:grid;grid-template-columns:1fr auto;align-items:center;gap:4mm;}
  .hero h1{font-size:20px;font-weight:700;letter-spacing:-.02em;line-height:1.15;margin-bottom:1.5mm;}
  .hero .sub{font-size:10px;opacity:.85;line-height:1.5;}
  .hero .badge{background:rgba(255,255,255,.15);padding:3mm 5mm;border-radius:4px;text-align:center;border:1px solid rgba(255,255,255,.25);}
  .hero .badge .n{font-size:16px;font-weight:700;line-height:1;margin-bottom:1mm;}
  .hero .badge .l{font-size:8px;letter-spacing:.1em;text-transform:uppercase;opacity:.85;font-weight:600;}
  .sec{display:flex;align-items:center;gap:2mm;margin-bottom:3mm;margin-top:5mm;}
  .sec .num{width:22px;height:22px;background:var(--navy);color:#fff;font-size:10px;font-weight:700;display:grid;place-items:center;border-radius:50%;flex-shrink:0;}
  .sec .t{font-size:12px;font-weight:700;color:var(--navy);letter-spacing:-.01em;}
  .sec .t small{display:block;font-size:9px;font-weight:400;color:var(--muted);letter-spacing:0;margin-top:.5mm;}
  .sec:first-of-type{margin-top:0;}
  .info-grid{display:grid;grid-template-columns:1fr 1fr;gap:3mm;margin-bottom:4mm;}
  .info-card{border:1px solid var(--line-2);border-radius:6px;padding:3.5mm 4mm;background:#fff;}
  .info-card .lbl{font-size:8px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);margin-bottom:2mm;display:flex;align-items:center;gap:1.5mm;}
  .info-card .lbl::before{content:"";width:3px;height:10px;background:var(--navy);border-radius:2px;}
  .info-card .name{font-size:13px;font-weight:700;color:var(--ink);margin-bottom:1mm;letter-spacing:-.01em;}
  .info-card .detail{font-size:10px;line-height:1.7;color:var(--ink-2);}
  .info-card .detail strong{color:var(--ink);font-weight:600;}
  table{width:100%;border-collapse:collapse;font-size:10px;margin-bottom:3mm;}
  th{background:var(--soft-2);text-align:left;padding:2.2mm 2.5mm;font-size:8px;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);font-weight:700;border-bottom:1.5px solid var(--line);}
  td{padding:2.5mm 2.5mm;border-bottom:1px solid var(--line-2);vertical-align:top;}
  td.num,th.num{text-align:right;font-variant-numeric:tabular-nums;}
  td.ctr,th.ctr{text-align:center;}
  td:first-child{color:var(--ink);font-weight:500;}
  tr:last-child td{border-bottom:none;}
  .day-list{border:1px solid var(--line-2);border-radius:6px;overflow:hidden;margin-bottom:4mm;}
  .day-row{display:grid;grid-template-columns:18mm 1fr;border-bottom:1px solid var(--line-2);}
  .day-row:last-child{border-bottom:none;}
  .day-row .dn{background:var(--soft);padding:3mm;text-align:center;border-right:1px solid var(--line-2);}
  .day-row .dn .n{font-size:15px;font-weight:700;color:var(--navy);line-height:1;}
  .day-row .dn .l{font-size:7.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);font-weight:700;margin-top:1mm;}
  .day-row .dinfo{padding:2.8mm 4mm;}
  .day-row .dinfo .title{font-size:10.5px;font-weight:700;color:var(--ink);margin-bottom:1mm;}
  .day-row .dinfo .desc{font-size:9.5px;color:var(--ink-2);line-height:1.5;}
  .incexc{display:grid;grid-template-columns:1fr 1fr;gap:3mm;margin-bottom:4mm;}
  .inc-box{border:1px solid #d1fae5;border-radius:6px;padding:3.5mm 4mm;background:var(--green-soft);}
  .exc-box{border:1px solid #fecaca;border-radius:6px;padding:3.5mm 4mm;background:var(--red-soft);}
  .inc-box h4,.exc-box h4{font-size:10px;font-weight:700;margin-bottom:2.5mm;display:flex;align-items:center;gap:1.5mm;}
  .inc-box h4{color:var(--green);}
  .exc-box h4{color:var(--red);}
  .inc-box ul,.exc-box ul{list-style:none;}
  .inc-box li,.exc-box li{font-size:9.5px;line-height:1.6;color:var(--ink-2);padding:1mm 0;border-bottom:1px dashed rgba(0,0,0,.06);}
  .inc-box li:last-child,.exc-box li:last-child{border-bottom:none;}
  .price-table{border:1px solid var(--line-2);border-radius:6px;overflow:hidden;margin-bottom:3mm;}
  .price-table table{margin-bottom:0;}
  .price-table tr.subtotal td{background:var(--soft);font-weight:600;border-top:1px solid var(--line);}
  .price-table tr.discount td{color:var(--green);font-weight:600;}
  .price-table tr.taxable td{background:var(--soft);font-weight:600;}
  .price-table tr.gst td{color:var(--ink-2);font-size:9.5px;}
  .price-table tr.total td{background:var(--navy);color:#fff;font-weight:700;font-size:13px;padding:4mm 2.5mm;border-bottom:none;}
  .price-table tr.total td:first-child{color:#fff;font-weight:600;font-size:11px;}
  .price-table tr.total td.num{color:#fff;font-size:16px;letter-spacing:-.02em;}
  .total-callout{background:var(--navy);color:#fff;padding:5mm 6mm;border-radius:6px;display:grid;grid-template-columns:1fr auto;align-items:center;gap:4mm;margin-bottom:4mm;}
  .total-callout .lbl{font-size:8px;letter-spacing:.14em;text-transform:uppercase;font-weight:700;color:rgba(255,255,255,.7);margin-bottom:1.5mm;}
  .total-callout .note{font-size:9.5px;color:rgba(255,255,255,.85);line-height:1.5;}
  .total-callout .amt{font-size:26px;font-weight:700;letter-spacing:-.02em;line-height:1;text-align:right;}
  .total-callout .words{font-size:8px;color:rgba(255,255,255,.7);margin-top:1.5mm;font-style:italic;text-align:right;}
  .pay-flow{display:grid;grid-template-columns:1fr auto 1fr;gap:3mm;align-items:stretch;margin-bottom:4mm;}
  .pay-card{border:1px solid var(--line-2);border-radius:6px;padding:4mm;background:#fff;}
  .pay-card .lbl{font-size:8px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);margin-bottom:2mm;display:flex;align-items:center;gap:1.5mm;}
  .pay-card .lbl .dot{width:8px;height:8px;border-radius:50%;background:var(--navy);}
  .pay-card .amt{font-size:20px;font-weight:700;color:var(--navy);letter-spacing:-.02em;line-height:1;margin-bottom:1.5mm;}
  .pay-card .amt small{font-size:9px;font-weight:500;color:var(--muted);margin-left:2mm;letter-spacing:0;}
  .pay-card p{font-size:9px;color:var(--ink-2);line-height:1.5;}
  .pay-arrow{display:grid;place-items:center;color:var(--muted);font-size:20px;font-weight:300;}
  .bank-card{background:var(--soft);border:1px solid var(--line-2);border-radius:6px;padding:3.5mm 4mm;margin-bottom:4mm;}
  .bank-card .lbl{font-size:8px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--navy);margin-bottom:2mm;}
  .bank-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:3mm;}
  .bank-grid div .k{font-size:7.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);font-weight:700;margin-bottom:.8mm;}
  .bank-grid div .v{font-size:10px;font-weight:600;color:var(--ink);}
  .terms-block{font-size:9px;line-height:1.6;color:var(--ink-2);border:1px solid var(--line-2);border-radius:6px;padding:3.5mm 4mm;background:var(--soft);margin-bottom:4mm;}
  .terms-block .t{font-size:10px;font-weight:700;color:var(--navy);margin-bottom:2mm;}
  .sign-grid{display:grid;grid-template-columns:1fr 1fr;gap:8mm;margin-top:5mm;padding-top:4mm;border-top:1.5px solid var(--navy);}
  .sign-col .lbl{font-size:8px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);margin-bottom:8mm;}
  .sign-col .line{border-bottom:1px solid var(--ink);height:10mm;margin-bottom:1.5mm;}
  .sign-col .name{font-size:11px;font-weight:700;color:var(--ink);margin-bottom:.5mm;}
  .sign-col .detail{font-size:8.5px;color:var(--muted);line-height:1.5;}
  .foot{position:absolute;bottom:6mm;left:12mm;right:12mm;font-size:7.5px;color:var(--muted);border-top:1px solid var(--line);padding-top:1.5mm;display:flex;justify-content:space-between;}
  @media print{html,body{background:#fff;}.page{margin:0;box-shadow:none;width:210mm;min-height:297mm;}@page{size:A4;margin:0;}}
</style>
</head>
<body>
<section class="page">
  ${q.status && ["Draft","Expired","Declined"].includes(q.status) ? `<div style="position:absolute;top:45%;left:50%;transform:translate(-50%,-50%) rotate(-30deg);font-size:72px;font-weight:800;color:rgba(0,0,0,0.06);pointer-events:none;z-index:0;white-space:nowrap;">${esc(q.status).toUpperCase()}</div>` : ""}
  <div class="head">
    <div class="l">
      ${p.logoUrl ? `<img src="${esc(p.logoUrl)}" alt="logo" style="height:36px;margin-bottom:2mm;"/>` : ""}
      <div class="co">${esc(p.companyName)}</div>
      <div class="ad">
        ${p.address ? esc(p.address) + "<br/>" : ""}
        ${p.phone ? esc(p.phone) + " · " : ""}${p.email ? esc(p.email) : ""}
        ${p.gstin ? "<br/>GSTIN: " + esc(p.gstin) : ""}
      </div>
    </div>
    <div class="r">
      <div class="qid">Quotation</div>
      <div class="qnum">${esc(q.no)}</div>
      <div class="qmeta">
        Date: ${fmtDate(q.date)}<br/>
        Valid till: ${fmtDate(q.validUntil)}
      </div>
    </div>
  </div>

  <div class="hero">
    <div>
      <h1>${esc(q.subject)}</h1>
      <div class="sub">${esc(q.dest)} · ${q.pax} Traveller${q.pax !== 1 ? "s" : ""} · Prepared by ${esc(p.companyName)}</div>
    </div>
    <div class="badge">
      <div class="n">${q.pax}</div>
      <div class="l">Travellers</div>
    </div>
  </div>

  <div class="sec"><div class="num">1</div><div class="t">Client &amp; Package Overview <small>Who this quotation is for</small></div></div>
  <div class="info-grid">
    <div class="info-card">
      <div class="lbl">Quotation To</div>
      <div class="name">${esc(q.client)}</div>
      <div class="detail">
        ${q.company ? esc(q.company) + "<br/>" : ""}
        ${q.email ? esc(q.email) + "<br/>" : ""}
        ${q.phone ? esc(q.phone) : ""}
      </div>
    </div>
    <div class="info-card">
      <div class="lbl">Package Overview</div>
      <div class="detail">
        <strong>Destination:</strong> ${esc(q.dest)}<br/>
        <strong>Travellers:</strong> ${q.pax} pax<br/>
        <strong>Valid Until:</strong> ${fmtDate(q.validUntil)}<br/>
        <strong>Salesperson:</strong> ${esc(q.salesperson)}
      </div>
    </div>
  </div>

  <div class="sec"><div class="num">2</div><div class="t">Service Inclusions &amp; Exclusions <small>What's covered and what's not</small></div></div>
  ${(q.inclusions.length > 0 || q.exclusions.length > 0) ? `
  <div class="incexc">
    <div class="inc-box"><h4>Included in Package</h4><ul>${incList}</ul></div>
    <div class="exc-box"><h4>Not Included</h4><ul>${excList}</ul></div>
  </div>` : `<p style="font-size:9px;color:var(--muted);margin-bottom:4mm;">No inclusions / exclusions specified.</p>`}

  ${dayPlanHtml}

  ${travellersHtml}
  ${hotelsHtml}
  ${transportsHtml}
  ${flightHtml}
  ${occupancyHtml}
  ${optionalHtml}
  ${cancellationHtml}
  ${importantHtml}

  <div class="foot">
    <span>${esc(p.companyName)}${p.gstin ? " · GSTIN " + esc(p.gstin) : ""}</span>
    <span>Quotation ${esc(q.no)} · Page 1</span>
  </div>
</section>

<section class="page">
  <div class="head">
    <div class="l">
      <div class="co">${esc(p.companyName)}</div>
      <div class="ad">${p.address ? esc(p.address) : ""}${p.email ? " · " + esc(p.email) : ""}</div>
    </div>
    <div class="r">
      <div class="qid">Quotation — Continued</div>
      <div class="qnum">${esc(q.no)}</div>
    </div>
  </div>

  <div class="sec"><div class="num">${secNum++}</div><div class="t">Pricing Summary <small>Complete cost breakdown with GST</small></div></div>
  <div class="price-table">
    <table>
      <thead>
        <tr>
          <th style="width:46%">Particulars</th>
          <th class="ctr" style="width:12%">Qty</th>
          <th class="num" style="width:18%">Rate</th>
          <th class="num">Amount</th>
        </tr>
      </thead>
      <tbody>
        ${itemRows}
        <tr class="subtotal"><td colspan="3" style="text-align:right;">Subtotal</td><td class="num">${inrFmt(t.subtotal)}</td></tr>
        ${t.discount > 0 ? `<tr class="discount"><td colspan="3" style="text-align:right;">Discount</td><td class="num">− ${inrFmt(t.discount)}</td></tr>` : ""}
        <tr class="taxable"><td colspan="3" style="text-align:right;">Taxable Value</td><td class="num">${inrFmt(t.taxable)}</td></tr>
        ${taxLines}
        <tr class="total"><td colspan="3" style="text-align:right;">Total Payable</td><td class="num">${inrFmt(t.total)}</td></tr>
      </tbody>
    </table>
  </div>

  <div class="total-callout">
    <div>
      <div class="lbl">Final Payable Amount</div>
      <div class="note">For ${q.pax} traveller${q.pax !== 1 ? "s" : ""}, inclusive of all taxes. Pay the advance to confirm your booking.</div>
    </div>
    <div>
      <div class="amt">${inrFmt(t.total)}</div>
      <div class="words">${amountInWords(t.total)}</div>
    </div>
  </div>

  <div class="sec"><div class="num">${secNum++}</div><div class="t">Payment Schedule <small>Simple two-step payment process</small></div></div>
  <div class="pay-flow">
    <div class="pay-card">
      <div class="lbl"><span class="dot"></span>Step 1 · Advance (${q.advancePct}%)</div>
      <div class="amt">${inrFmt(advance)} <small>Due on confirmation</small></div>
      <p>Payable on acceptance of this quotation. Confirms your booking.</p>
    </div>
    <div class="pay-arrow">→</div>
    <div class="pay-card">
      <div class="lbl"><span class="dot"></span>Step 2 · Balance (${100 - q.advancePct}%)</div>
      <div class="amt">${inrFmt(balance)} <small>Due before departure</small></div>
      <p>Bank transfer or UPI only. Exact due date as per booking agreement.</p>
    </div>
  </div>

  ${p.bankName ? `
  <div class="sec"><div class="num">${secNum++}</div><div class="t">Bank Details <small>For NEFT / RTGS / UPI transfers</small></div></div>
  <div class="bank-card">
    <div class="lbl">Payment Information</div>
    <div class="bank-grid">
      <div><div class="k">Beneficiary</div><div class="v">${esc(p.companyName)}</div></div>
      <div><div class="k">Bank &amp; Branch</div><div class="v">${esc(p.bankName)}${p.branch ? ", " + esc(p.branch) : ""}</div></div>
      <div><div class="k">Account No.</div><div class="v">${esc(p.accountNumber ?? "")}</div></div>
      <div><div class="k">IFSC Code</div><div class="v">${esc(p.ifsc ?? "")}</div></div>
    </div>
  </div>` : ""}

  ${q.notes ? `
  <div class="sec"><div class="num">${secNum++}</div><div class="t">Notes</div></div>
  <div class="terms-block"><div class="t">Notes</div>${esc(q.notes).replace(/\n/g, "<br/>")}</div>` : ""}
  ${q.terms ? `
  <div class="sec"><div class="num">${secNum++}</div><div class="t">Terms &amp; Conditions</div></div>
  <div class="terms-block">
    <div class="t">Terms &amp; Conditions</div>
    ${esc(q.terms).replace(/\n/g, "<br/>")}
  </div>` : ""}

  <div class="sign-grid">
    <div class="sign-col">
      <div class="lbl">For ${esc(p.companyName)}</div>
      <div class="line"></div>
      <div class="name">Authorised Signatory</div>
      <div class="detail">Date: ${fmtDate(q.date)}</div>
    </div>
    <div class="sign-col">
      <div class="lbl">Accepted by Client</div>
      <div class="line"></div>
      <div class="name">${esc(q.client)}</div>
      <div class="detail">Date: _______________</div>
    </div>
  </div>

  <div class="foot">
    <span>${esc(p.companyName)}${p.gstin ? " · GSTIN " + esc(p.gstin) : ""}</span>
    <span>Quotation ${esc(q.no)} · Page 2</span>
  </div>
</section>
</body>
</html>`;
}

/* ------------------------------------------------------------------ */
/* Public API                                                           */
/* ------------------------------------------------------------------ */

export function buildQuoteHtml(q: PrintQuote, p: PrintProfile): string {
  return q.template === "modern" ? buildModern(q, p) : buildClassic(q, p);
}

/**
 * Opens a new browser tab with the full printable HTML, then triggers
 * window.print() after fonts load so the user just presses Cmd+P / Ctrl+P
 * and saves as PDF.
 */
export function openQuotePrint(q: PrintQuote, p: PrintProfile): void {
  const html = buildQuoteHtml(q, p);
  const win = window.open("", "_blank");
  if (!win) {
    alert("Pop-up blocked. Please allow pop-ups for this site, then try again.");
    return;
  }
  win.document.write(html);
  win.document.close();
  // Wait for fonts to load before printing
  win.addEventListener("load", () => {
    setTimeout(() => {
      win.focus();
      win.print();
    }, 600);
  });
}
