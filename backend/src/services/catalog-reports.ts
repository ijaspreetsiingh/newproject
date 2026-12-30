import { prisma } from "../lib/prisma";
import { parseJson } from "../lib/utils";

type Filters = { branch?: string; from?: string; to?: string };
type Row = Record<string, unknown>;

const asNumber = (value: unknown) => Number(value ?? 0);
const inRange = (date: Date | null | undefined, filters: Filters) => {
  if (!date) return !filters.from && !filters.to;
  return (!filters.from || date >= new Date(`${filters.from}T00:00:00`)) &&
    (!filters.to || date <= new Date(`${filters.to}T23:59:59.999`));
};
const recordDateInRange = (date: string, filters: Filters) =>
  (!filters.from || date >= filters.from) && (!filters.to || date <= filters.to);
const sum = (rows: Array<{ amount?: unknown; revenue?: unknown; sales?: unknown }>) => rows.reduce((total, row) => total + asNumber(row.amount ?? row.revenue ?? row.sales), 0);
const report = (key: string, rows: Row[], moduleId: string, filters: Filters) => ({
  report: key, moduleId, generatedAt: new Date().toISOString(),
  filters: { branch: filters.branch ?? "All branches", range: filters.from ? `${filters.from} → ${filters.to ?? "Now"}` : "All time" },
  summary: { records: rows.length, revenue: sum(rows as Array<{ amount?: unknown }>), grossMargin: 0, grossMarginPercent: null, conversionRate: 0, averageValue: rows.length ? Math.round(sum(rows as Array<{ amount?: unknown }>) / rows.length) : 0, won: 0 },
  rows, byDestination: [], byOwner: [], byStatus: [], bySource: [], series: [],
});
const json = (value: string | null | undefined) => parseJson<Record<string, unknown>>(value ?? "{}", {});
const tagList = (value: unknown): string[] => Array.isArray(value) ? value.map(String) : typeof value === "string" ? value.split(/[,;]/).map((x) => x.trim()).filter(Boolean) : [];

/** Builds specialized catalogue reports from their actual tenant-owned data sources. */
export async function buildCatalogReport(organizationId: string, key: string, filters: Filters) {
  const recordWhere = (moduleId: string) => ({ organizationId, moduleId, deletedAt: null, ...(filters.branch ? { branchName: filters.branch } : {}) });
  switch (key) {
    case "daily-calls-data": {
      const calls = await prisma.callLog.findMany({ where: { organizationId, ...(filters.from || filters.to ? { calledAt: { ...(filters.from ? { gte: new Date(`${filters.from}T00:00:00`) } : {}), ...(filters.to ? { lte: new Date(`${filters.to}T23:59:59.999`) } : {}) } } : {}) }, orderBy: { calledAt: "desc" } });
      const days = new Map<string, { total: number; connected: number; missed: number; minutes: number }>();
      for (const c of calls) { const day = c.calledAt.toISOString().slice(0, 10); const v = days.get(day) ?? { total: 0, connected: 0, missed: 0, minutes: 0 }; v.total++; if (/connect/i.test(c.outcome)) v.connected++; if (/miss|no answer/i.test(c.outcome)) v.missed++; v.minutes += c.durationMinutes; days.set(day, v); }
      return report(key, [...days].map(([date, v]) => ({ date, total: v.total, connected: v.connected, missed: v.missed, avgDuration: v.total ? Math.round(v.minutes / v.total * 10) / 10 : 0 })), "calls", filters);
    }
    case "birthday-report-data": {
      const people = await prisma.record.findMany({ where: { organizationId, moduleId: "customers", deletedAt: null }, orderBy: { name: "asc" } });
      const today = new Date(); const horizon = new Date(today); horizon.setDate(today.getDate() + 30);
      const rows = people.flatMap((p) => { const e = json(p.extra); const birthday = String(e.birthday ?? e.dateOfBirth ?? ""); if (!birthday) return []; const d = new Date(birthday); if (Number.isNaN(d.valueOf())) return []; const next = new Date(today.getFullYear(), d.getMonth(), d.getDate()); if (next < new Date(today.getFullYear(), today.getMonth(), today.getDate())) next.setFullYear(today.getFullYear() + 1); return next <= horizon ? [{ customer: p.name, birthday, phone: p.phone, email: p.email, lastContact: "", daysUntil: Math.ceil((next.valueOf() - today.valueOf()) / 86400000) }] : []; });
      return report(key, rows.sort((a, b) => Number(a.daysUntil) - Number(b.daysUntil)), "customers", filters);
    }
    case "invoice-receipts":
    case "customer-payment-receipts": {
      const payments = await prisma.payment.findMany({ where: { organizationId, status: "paid", kind: "payment", ...(filters.from || filters.to ? { paidOn: { ...(filters.from ? { gte: new Date(`${filters.from}T00:00:00`) } : {}), ...(filters.to ? { lte: new Date(`${filters.to}T23:59:59.999`) } : {}) } } : {}) }, orderBy: { paidOn: "desc" } });
      const references = [...new Set(payments.flatMap((p) => [p.reference, p.recordReference]).filter(Boolean))];
      const invoices = await prisma.record.findMany({ where: { organizationId, moduleId: "finance", reference: { in: references } }, select: { reference: true, name: true } });
      const clientByReference = new Map(invoices.map((i) => [i.reference, i.name]));
      const rows = payments.map((p) => ({ receipt: p.receiptNo ?? "", invoice: p.reference || p.recordReference, client: clientByReference.get(p.recordReference) ?? clientByReference.get(p.reference) ?? p.note ?? "", amount: asNumber(p.amount), date: (p.paidOn ?? p.createdAt).toISOString().slice(0, 10), mode: p.method, reference: p.referenceNo }));
      return report(key, rows, "finance", filters);
    }
    case "supplier-payments-paid": {
      const payments = await prisma.payablePayment.findMany({ where: { organizationId, ...(filters.from || filters.to ? { paidOn: { ...(filters.from ? { gte: new Date(`${filters.from}T00:00:00`) } : {}), ...(filters.to ? { lte: new Date(`${filters.to}T23:59:59.999`) } : {}) } } : {}) }, include: { payable: true }, orderBy: { paidOn: "desc" } });
      return report(key, payments.map((p) => ({ supplier: p.payable.supplierName, payment: p.referenceNo, amount: asNumber(p.amount), date: (p.paidOn ?? p.createdAt).toISOString().slice(0, 10), mode: p.method, invoice: p.payable.invoiceNumber })), "payables", filters);
    }
    case "purchase-ledger": {
      const bills = await prisma.payable.findMany({ where: { organizationId }, include: { payments: true }, orderBy: { createdAt: "desc" } });
      const rows = bills.map((b) => ({ supplier: b.supplierName, po: b.poNumber, invoice: b.invoiceNumber, amount: asNumber(b.amount), paid: b.payments.reduce((s, p) => s + asNumber(p.amount), 0), balance: Math.max(0, asNumber(b.amount) - b.payments.reduce((s, p) => s + asNumber(p.amount), 0)), date: b.createdAt.toISOString().slice(0, 10), status: b.status, match: b.matchStatus }));
      return report(key, rows.filter((r) => recordDateInRange(String(r.date), filters)), "payables", filters);
    }
    case "hotel-rates": {
      const rates = await prisma.hotelRate.findMany({ where: { organizationId, deletedAt: null, ...(filters.from || filters.to ? { validFrom: { ...(filters.from ? { gte: filters.from } : {}), ...(filters.to ? { lte: filters.to } : {}) } } : {}) }, orderBy: [{ city: "asc" }, { hotelName: "asc" }] });
      return report(key, rates.map((r) => ({ hotel: r.hotelName, city: r.city, roomType: r.roomType, rate: asNumber(r.sellingPrice), cost: asNumber(r.costPrice), currency: r.currency, mealPlan: r.mealPlan, validFrom: r.validFrom ?? "", validTo: r.validTo ?? "", supplier: r.supplierName, active: r.active })), "hotel-rates", filters);
    }
    case "email-campaign-tracking":
    case "sms-campaign-schedule": {
      const campaigns = await prisma.campaign.findMany({ where: { organizationId, ...(key === "email-campaign-tracking" ? { channel: "email" } : { channel: "sms" }) }, orderBy: { createdAt: "desc" } });
      const rows = campaigns.map((c) => ({ campaign: c.name, channel: c.channel, sent: c.sent, opened: c.opens, clicked: c.clicks, failed: c.failed, scheduled: c.scheduledFor?.toISOString() ?? "", status: c.status }));
      return report(key, rows, "campaigns", filters);
    }
    case "audit-history": {
      const logs = await prisma.auditLog.findMany({ where: { organizationId, ...(filters.from || filters.to ? { createdAt: { ...(filters.from ? { gte: new Date(`${filters.from}T00:00:00`) } : {}), ...(filters.to ? { lte: new Date(`${filters.to}T23:59:59.999`) } : {}) } } : {}) }, orderBy: { createdAt: "desc" }, take: 1000 });
      return report(key, logs.map((x) => ({ date: x.createdAt.toISOString(), user: x.actorName, action: x.action, module: x.moduleId, details: x.label, ip: x.ip ?? "" })), "audit", filters);
    }
    case "login-history-data": {
      const logs = await prisma.auditLog.findMany({ where: { organizationId, action: "Login", ...(filters.from || filters.to ? { createdAt: { ...(filters.from ? { gte: new Date(`${filters.from}T00:00:00`) } : {}), ...(filters.to ? { lte: new Date(`${filters.to}T23:59:59.999`) } : {}) } } : {}) }, orderBy: { createdAt: "desc" }, take: 1000 });
      return report(key, logs.map((x) => ({ user: x.actorName, ip: x.ip ?? "", device: x.userAgent ?? "", loginTime: x.createdAt.toISOString(), status: "Successful" })), "audit", filters);
    }
    case "upcoming-bookings": {
      const bookings = await prisma.record.findMany({ where: { ...recordWhere("bookings"), date: { gte: new Date().toISOString().slice(0, 10) } }, orderBy: { date: "asc" } });
      return report(key, bookings.filter((b) => recordDateInRange(b.date, filters)).map((b) => ({ booking: b.reference, client: b.name, destination: b.destination, travelDate: b.date, pax: b.pax ?? 0, status: b.status, amount: asNumber(b.amount) })), "bookings", filters);
    }
    case "tour-date-data": {
      const bookings = await prisma.record.findMany({ where: recordWhere("bookings"), select: { date: true, pax: true, amount: true } });
      const byDate = new Map<string, { bookings: number; pax: number; revenue: number }>();
      for (const b of bookings.filter((x) => recordDateInRange(x.date, filters))) { const day = b.date || "Unscheduled"; const value = byDate.get(day) ?? { bookings: 0, pax: 0, revenue: 0 }; value.bookings++; value.pax += b.pax ?? 0; value.revenue += asNumber(b.amount); byDate.set(day, value); }
      return report(key, [...byDate].sort(([a], [b]) => a.localeCompare(b)).map(([tourDate, value]) => ({ tourDate, ...value })), "bookings", filters);
    }
    case "lead-booked-data":
    case "combine-lead-data": {
      const [leads, quotations, bookings, invoices, relations] = await Promise.all([
        prisma.record.findMany({ where: recordWhere("leads"), select: { id: true, name: true, reference: true, destination: true, status: true, amount: true, date: true } }),
        prisma.record.findMany({ where: recordWhere("quotations"), select: { id: true } }),
        prisma.record.findMany({ where: recordWhere("bookings"), select: { id: true, reference: true, destination: true, date: true, pax: true, amount: true, status: true } }),
        prisma.record.findMany({ where: recordWhere("finance"), select: { id: true, reference: true, amount: true } }),
        prisma.recordRelation.findMany({ where: { organizationId, kind: { in: ["quoted", "booked", "invoiced"] } } }),
      ]);
      const quoteIds = new Set(quotations.map((x) => x.id)); const bookingById = new Map(bookings.map((x) => [x.id, x])); const invoiceById = new Map(invoices.map((x) => [x.id, x]));
      const quoteForLead = new Map(relations.filter((r) => r.kind === "quoted" && quoteIds.has(r.toId)).map((r) => [r.fromId, r.toId]));
      const bookingForQuote = new Map(relations.filter((r) => r.kind === "booked").map((r) => [r.fromId, r.toId]));
      const invoiceForBooking = new Map(relations.filter((r) => r.kind === "invoiced").map((r) => [r.fromId, r.toId]));
      const rows = leads.map((lead) => { const quoteId = quoteForLead.get(lead.id); const bookingId = quoteId ? bookingForQuote.get(quoteId) : undefined; const booking = bookingId ? bookingById.get(bookingId) : undefined; const invoiceId = bookingId ? invoiceForBooking.get(bookingId) : undefined; const invoice = invoiceId ? invoiceById.get(invoiceId) : undefined; return { lead: lead.name, leadReference: lead.reference, destination: booking?.destination || lead.destination, status: lead.status, booking: booking?.reference ?? "", travelDate: booking?.date ?? lead.date, pax: booking?.pax ?? 0, value: asNumber(booking?.amount ?? lead.amount), invoice: invoice?.reference ?? "", revenue: asNumber(invoice?.amount ?? booking?.amount ?? 0) }; });
      const selected = key === "lead-booked-data" ? rows.filter((r) => Boolean(r.booking)) : rows;
      return report(key, selected, "leads", filters);
    }
    case "vouchers-issued":
    case "hotel-voucher-data":
    case "transport-voucher-data":
    case "flight-voucher-data": {
      const vouchers = await prisma.record.findMany({ where: recordWhere("vouchers"), orderBy: { createdAt: "desc" } });
      const typeFilter = key === "hotel-voucher-data" ? /hotel/i : key === "transport-voucher-data" ? /transfer|transport/i : key === "flight-voucher-data" ? /flight/i : null;
      const today = new Date().toISOString().slice(0, 10);
      const rows = vouchers.flatMap((v) => { const e = json(v.extra); const type = String(e.voucherType ?? v.tab ?? "Voucher"); const date = String(e.travelDates ?? v.date ?? ""); const datePart = date.match(/\d{4}-\d{2}-\d{2}/)?.[0] ?? date; if (!recordDateInRange(datePart, filters)) return []; if (typeFilter && !typeFilter.test(type)) return []; if (key === "vouchers-issued" && (datePart < today || /cancel/i.test(v.status))) return []; return [{ voucher: v.reference, type, client: v.name, date, status: v.status, amount: asNumber(v.amount), destination: v.destination }]; });
      return report(key, rows, "vouchers", filters);
    }
    case "lead-followups": {
      const tasks = await prisma.task.findMany({ where: { organizationId, relatedModule: "leads", ...(filters.from || filters.to ? { date: { ...(filters.from ? { gte: filters.from } : {}), ...(filters.to ? { lte: filters.to } : {}) } } : {}) }, orderBy: { date: "asc" } });
      return report(key, tasks.map((t) => ({ lead: t.title, phone: t.contactPhone, lastFollowup: t.updatedAt.toISOString().slice(0, 10), nextFollowup: t.date, status: t.done ? "Done" : "Open", assigned: t.ownerName, outcome: t.outcome })), "leads", filters);
    }
    case "lead-status-history":
    case "all-leads-history-data": {
      const events = await prisma.recordEvent.findMany({ where: { organizationId, ...(key === "lead-status-history" ? { type: "status_change" } : {}), ...(filters.from || filters.to ? { createdAt: { ...(filters.from ? { gte: new Date(`${filters.from}T00:00:00`) } : {}), ...(filters.to ? { lte: new Date(`${filters.to}T23:59:59.999`) } : {}) } } : {}) }, orderBy: { createdAt: "desc" }, take: 3000 });
      const ids = [...new Set(events.map((e) => e.recordId))]; const leads = await prisma.record.findMany({ where: { organizationId, moduleId: "leads", id: { in: ids } }, select: { id: true, name: true, reference: true } }); const byId = new Map(leads.map((x) => [x.id, x]));
      const rows = events.filter((e) => byId.has(e.recordId)).map((e) => { const meta = json(e.meta); const lead = byId.get(e.recordId)!; return { lead: lead.name, reference: lead.reference, from: String(meta.from ?? ""), to: String(meta.to ?? ""), action: e.type, by: e.actorName, date: e.createdAt.toISOString(), notes: e.body }; });
      return report(key, rows, "leads", filters);
    }
    case "group-departure-details-data": {
      const groups = await prisma.record.findMany({ where: recordWhere("groups"), include: { groupMembers: true }, orderBy: { date: "asc" } });
      return report(key, groups.filter((g) => recordDateInRange(g.date, filters)).flatMap((g) => g.groupMembers.length ? g.groupMembers.map((m) => ({ group: g.name, client: m.name, pax: g.groupMembers.length, room: `${m.roomType} ${m.roomNumber}`.trim(), payment: g.status, status: m.status, departure: g.date, phone: m.phone })) : [{ group: g.name, client: g.name, pax: g.pax ?? 0, room: "", payment: g.status, status: g.status, departure: g.date, phone: g.phone }]), "groups", filters);
    }
    case "all-travellers-data": {
      const members = await prisma.groupMember.findMany({ where: { organizationId }, include: { group: { select: { name: true, reference: true, date: true, destination: true } } }, orderBy: { name: "asc" } });
      return report(key, members.map((m) => ({ booking: m.group.reference, group: m.group.name, traveller: m.name, age: m.dateOfBirth, passport: m.passport, passportExpiry: m.passportExpiry, visa: "", nationality: m.nationality, phone: m.phone, destination: m.group.destination })), "travellers", filters);
    }
    case "branch-performance": {
      const branches = await prisma.branch.findMany({ where: { organizationId }, orderBy: { name: "asc" } });
      const records = await prisma.record.findMany({ where: { organizationId, deletedAt: null, ...(filters.from || filters.to ? { date: { ...(filters.from ? { gte: filters.from } : {}), ...(filters.to ? { lte: filters.to } : {}) } } : {}) }, select: { moduleId: true, branchId: true, branchName: true, amount: true } });
      const users = await prisma.membership.findMany({ where: { organizationId }, select: { branchId: true } });
      const rows = branches.map((b) => { const rs = records.filter((r) => r.branchId === b.id || r.branchName === b.name); return { branch: b.name, staff: users.filter((u) => u.branchId === b.id).length, leads: rs.filter((r) => r.moduleId === "leads").length, bookings: rs.filter((r) => r.moduleId === "bookings").length, revenue: rs.filter((r) => r.moduleId === "bookings").reduce((s, r) => s + asNumber(r.amount), 0) }; });
      return report(key, rows, "branches", filters);
    }
    case "invoice-detail-list":
    case "invoice-gst-details":
    case "overdue-invoices":
    case "b2b-invoices":
    case "b2c-invoices": {
      const invoices = await prisma.record.findMany({ where: recordWhere("finance"), orderBy: { date: "desc" } });
      const payments = await prisma.payment.findMany({ where: { organizationId, status: "paid", kind: "payment" } });
      const rows = invoices.map((i) => { const e = json(i.extra); const paid = payments.filter((p) => p.recordReference === i.reference || p.reference === i.reference).reduce((s, p) => s + asNumber(p.amount), 0); const tax = asNumber(e.tax ?? e.gstAmount); const due = String(e.dueDate ?? ""); const customerType = String(e.customerType ?? e.billingType ?? e.invoiceType ?? (e.companyName ? "B2B" : "B2C")); return { invoice: i.reference, client: i.name, destination: i.destination, amount: asNumber(i.amount), taxable: Math.max(0, asNumber(i.amount) - tax), gst: tax, cgst: asNumber(e.cgst), sgst: asNumber(e.sgst), igst: asNumber(e.igst), paid, balance: Math.max(0, asNumber(i.amount) - paid), dueDate: due, date: i.date, status: i.status, customerType }; }).filter((r) => recordDateInRange(String(r.date), filters));
      let selected = rows;
      if (key === "overdue-invoices") selected = rows.filter((r) => Number(r.balance) > 0 && r.dueDate && String(r.dueDate) < new Date().toISOString().slice(0, 10));
      if (key === "b2b-invoices") selected = rows.filter((r) => /b2b|company|corporate/i.test(String(r.customerType)));
      if (key === "b2c-invoices") selected = rows.filter((r) => !/b2b|company|corporate/i.test(String(r.customerType)));
      return report(key, selected, "finance", filters);
    }
    case "agent-kyc-data": {
      const [documents, agents] = await Promise.all([
        prisma.record.findMany({ where: { organizationId, moduleId: "agents", tab: "KYC approvals", deletedAt: null }, orderBy: { createdAt: "desc" } }),
        prisma.record.findMany({ where: recordWhere("agents"), select: { id: true, name: true } }),
      ]);
      const agentById = new Map(agents.map((a) => [a.id, a.name]));
      return report(key, documents.map((d) => { const e = json(d.extra); return { client: agentById.get(String(e.agentId ?? "")) ?? String(e.agentId ?? "Unknown agent"), type: String(e.documentType ?? d.name), status: d.status, verifiedBy: d.updatedById ?? "", date: d.updatedAt.toISOString().slice(0, 10), reference: d.reference }; }), "agents", filters);
    }
    case "passport-visa-data": {
      const applications = await prisma.record.findMany({ where: recordWhere("visa"), orderBy: { date: "asc" } });
      return report(key, applications.filter((a) => recordDateInRange(a.date, filters)).map((a) => { const e = json(a.extra); return { traveller: a.name, passport: String(e.passportNumber ?? ""), expiry: String(e.passportExpiry ?? ""), visa: a.destination || String(e.visaType ?? ""), status: a.status, nationality: String(e.nationality ?? ""), application: a.reference }; }), "visa", filters);
    }
    case "company-contacts-data": {
      const companies = await prisma.record.findMany({ where: recordWhere("companies"), orderBy: { name: "asc" } });
      return report(key, companies.map((c) => { const e = json(c.extra); return { company: c.name, contact: String(e.contactName ?? c.detail), designation: String(e.designation ?? ""), phone: c.phone, email: c.email }; }), "companies", filters);
    }
    case "contact-activity-data": {
      const [contacts, leads, bookings] = await Promise.all([
        prisma.record.findMany({ where: recordWhere("customers"), orderBy: { name: "asc" } }),
        prisma.record.findMany({ where: recordWhere("leads"), select: { name: true, phone: true, email: true } }),
        prisma.record.findMany({ where: recordWhere("bookings"), select: { name: true, phone: true, email: true, amount: true } }),
      ]);
      return report(key, contacts.map((c) => { const cExtra = json(c.extra); const company = String(cExtra.companyName ?? ""); const matches = (x: { name: string; phone: string; email: string }) => Boolean((c.email && x.email.toLowerCase() === c.email.toLowerCase()) || (c.phone && x.phone.replace(/\D/g, "").slice(-10) === c.phone.replace(/\D/g, "").slice(-10)) || (!c.email && !c.phone && x.name.toLowerCase() === c.name.toLowerCase())); const leadRows = leads.filter(matches); const bookingRows = bookings.filter(matches); return { contact: c.name, company, leads: leadRows.length, bookings: bookingRows.length, revenue: bookingRows.reduce((total, b) => total + asNumber(b.amount), 0) }; }), "customers", filters);
    }
    case "tag-usage": {
      const records = await prisma.record.findMany({ where: { organizationId, deletedAt: null }, select: { moduleId: true, extra: true } }); const counts = new Map<string, Map<string, number>>();
      for (const r of records) for (const tag of tagList(json(r.extra).tags)) { const byModule = counts.get(tag) ?? new Map<string, number>(); byModule.set(r.moduleId, (byModule.get(r.moduleId) ?? 0) + 1); counts.set(tag, byModule); }
      return report(key, [...counts].map(([tag, modules]) => ({ tag, leads: modules.get("leads") ?? 0, contacts: modules.get("customers") ?? 0, companies: modules.get("companies") ?? 0, usage: [...modules.values()].reduce((a, b) => a + b, 0) })).sort((a, b) => Number(b.usage) - Number(a.usage)), "tags", filters);
    }
    case "sales-monthly":
    case "sale-purchase-monthly": {
      const [bookings, payables] = await Promise.all([prisma.record.findMany({ where: recordWhere("bookings"), select: { date: true, amount: true } }), prisma.payable.findMany({ where: { organizationId }, select: { createdAt: true, amount: true } })]); const months = new Map<string, { sale: number; purchase: number; count: number }>();
      for (const b of bookings.filter((x) => recordDateInRange(x.date, filters))) { const k = b.date.slice(0, 7) || "Unassigned"; const x = months.get(k) ?? { sale: 0, purchase: 0, count: 0 }; x.sale += asNumber(b.amount); x.count++; months.set(k, x); }
      for (const p of payables.filter((x) => inRange(x.createdAt, filters))) { const k = p.createdAt.toISOString().slice(0, 7); const x = months.get(k) ?? { sale: 0, purchase: 0, count: 0 }; x.purchase += asNumber(p.amount); months.set(k, x); }
      return report(key, [...months].sort(([a], [b]) => a.localeCompare(b)).map(([period, x]) => ({ period, sales: x.sale, purchase: x.purchase, profit: x.sale - x.purchase, margin: x.sale ? Math.round((x.sale - x.purchase) / x.sale * 1000) / 10 : 0, bookings: x.count })), "finance", filters);
    }
    case "overview-kpis": {
      const [leads, bookings, customers, tasks] = await Promise.all([prisma.record.count({ where: recordWhere("leads") }), prisma.record.aggregate({ where: recordWhere("bookings"), _count: true, _sum: { amount: true } }), prisma.record.count({ where: recordWhere("customers") }), prisma.task.count({ where: { organizationId, done: false } })]);
      return report(key, [{ metric: "Leads", value: leads }, { metric: "Bookings", value: bookings._count, revenue: asNumber(bookings._sum.amount) }, { metric: "Customers", value: customers }, { metric: "Open tasks", value: tasks }], "overview", filters);
    }
    case "staff-performance-data": {
      const [users, leads, bookings, calls] = await Promise.all([
        prisma.membership.findMany({ where: { organizationId }, include: { user: { select: { id: true, name: true, active: true } } } }),
        prisma.record.findMany({ where: recordWhere("leads"), select: { ownerId: true, ownerName: true, status: true } }),
        prisma.record.findMany({ where: recordWhere("bookings"), select: { ownerId: true, ownerName: true, amount: true } }),
        prisma.callLog.findMany({ where: { organizationId }, select: { calledById: true, ownerName: true, durationMinutes: true, outcome: true } }),
      ]);
      return report(key, users.map((m) => { const ls = leads.filter((x) => x.ownerId === m.user.id || x.ownerName === m.user.name); const bs = bookings.filter((x) => x.ownerId === m.user.id || x.ownerName === m.user.name); const cs = calls.filter((x) => x.calledById === m.user.id || x.ownerName === m.user.name); const won = ls.filter((x) => /won|converted|booked/i.test(x.status)).length; return { staff: m.user.name, leads: ls.length, calls: cs.length, converted: won, revenue: bs.reduce((s, b) => s + asNumber(b.amount), 0), conversion: ls.length ? Math.round(won / ls.length * 1000) / 10 : 0 }; }), "staff", filters);
    }
    case "calls-by-outcome": {
      const calls = await prisma.callLog.findMany({ where: { organizationId, ...(filters.from || filters.to ? { calledAt: { ...(filters.from ? { gte: new Date(`${filters.from}T00:00:00`) } : {}), ...(filters.to ? { lte: new Date(`${filters.to}T23:59:59.999`) } : {}) } } : {}) } });
      const counts = new Map<string, number>();
      for (const c of calls) { const outcome = c.outcome || "Unknown"; counts.set(outcome, (counts.get(outcome) ?? 0) + 1); }
      return report(key, [...counts].map(([outcome, calls]) => ({ outcome, calls })).sort((a, b) => b.calls - a.calls), "calls", filters);
    }
    case "call-history-data": {
      const calls = await prisma.callLog.findMany({ where: { organizationId, ...(filters.from || filters.to ? { calledAt: { ...(filters.from ? { gte: new Date(`${filters.from}T00:00:00`) } : {}), ...(filters.to ? { lte: new Date(`${filters.to}T23:59:59.999`) } : {}) } } : {}) }, orderBy: { calledAt: "desc" }, take: 200 });
      return report(key, calls.map((c) => ({ calledAt: c.calledAt.toISOString(), owner: c.ownerName || "Unassigned", contactName: c.contactName, contactPhone: c.contactPhone, direction: c.direction, outcome: c.outcome, durationMinutes: c.durationMinutes })), "calls", filters);
    }
    case "user-calls-data": {
      const calls = await prisma.callLog.findMany({ where: { organizationId, ...(filters.from || filters.to ? { calledAt: { ...(filters.from ? { gte: new Date(`${filters.from}T00:00:00`) } : {}), ...(filters.to ? { lte: new Date(`${filters.to}T23:59:59.999`) } : {}) } } : {}) } });
      const users = new Map<string, { calls: number; converted: number; minutes: number }>();
      for (const c of calls) { const owner = c.ownerName || "Unassigned"; const v = users.get(owner) ?? { calls: 0, converted: 0, minutes: 0 }; v.calls++; if (/convert/i.test(c.outcome)) v.converted++; v.minutes += c.durationMinutes; users.set(owner, v); }
      return report(key, [...users].map(([owner, v]) => ({ owner, ...v })).sort((a, b) => b.calls - a.calls), "calls", filters);
    }
    case "profit-loss-data": {
      const [invoices, payables, expenses] = await Promise.all([
        prisma.record.findMany({ where: recordWhere("finance"), select: { amount: true, status: true, date: true, extra: true } }),
        prisma.payable.findMany({ where: { organizationId }, select: { amount: true, gstRate: true, dueDate: true, createdAt: true } }),
        prisma.expense.findMany({ where: { organizationId, deletedAt: null }, select: { amount: true, gstRate: true, spentOn: true, createdAt: true } }),
      ]);
      const netOfTax = (amount: number, rawRate: number) => rawRate > 50 ? Math.max(0, amount - Math.min(rawRate, amount)) : rawRate > 0 ? amount / (1 + rawRate / 100) : amount;
      const round2 = (v: number) => Math.round(v * 100) / 100;
      const months = new Map<string, { revenue: number; cost: number; expenses: number }>();
      const bucket = (k: string) => { const e = months.get(k) ?? { revenue: 0, cost: 0, expenses: 0 }; months.set(k, e); return e; };
      for (const inv of invoices) {
        if (!recordDateInRange(inv.date, filters)) continue;
        const status = (inv.status || "").toLowerCase();
        if (status === "draft" || status === "cancelled") continue;
        const e = json(inv.extra);
        bucket(inv.date.slice(0, 7) || "Unknown").revenue += netOfTax(asNumber(inv.amount), asNumber(e.gst));
      }
      for (const bill of payables) { const when = bill.dueDate ?? bill.createdAt; if (!inRange(when, filters)) continue; bucket(when.toISOString().slice(0, 7)).cost += netOfTax(asNumber(bill.amount), asNumber(bill.gstRate)); }
      for (const ex of expenses) { const when = ex.spentOn ?? ex.createdAt; if (!inRange(when, filters)) continue; bucket(when.toISOString().slice(0, 7)).expenses += netOfTax(asNumber(ex.amount), asNumber(ex.gstRate)); }
      const rows = [...months].sort(([a], [b]) => a.localeCompare(b)).map(([month, v]) => ({ month, revenue: round2(v.revenue), cost: round2(v.cost), expenses: round2(v.expenses), profit: round2(v.revenue - v.cost - v.expenses), margin: v.revenue > 0 ? Math.round(((v.revenue - v.cost - v.expenses) / v.revenue) * 1000) / 10 : null })).filter((r) => r.revenue > 0.5 || r.cost > 0.5 || r.expenses > 0.5);
      return report(key, rows, "finance", filters);
    }
    case "lead-traveller-data": {
      const leads = await prisma.record.findMany({ where: recordWhere("leads") });
      const rows = leads.filter((l) => recordDateInRange(l.date, filters)).flatMap((l) => {
        const e = json(l.extra);
        const list = Array.isArray(e.travellers) ? e.travellers : Array.isArray(e.travelers) ? e.travelers : [];
        return list.filter((item) => item && typeof item === "object").map((item) => { const t = item as Record<string, unknown>; return { lead: l.name, traveller: String(t.name ?? ""), age: String(t.age ?? t.dob ?? ""), passport: String(t.passport ?? ""), visa: e.visa ? "Required" : "" }; });
      });
      return report(key, rows, "leads", filters);
    }
    case "lead-flight-data": {
      const leads = await prisma.record.findMany({ where: recordWhere("leads") });
      const rows = leads.filter((l) => recordDateInRange(l.date, filters)).flatMap((l) => {
        const e = json(l.extra);
        const details = String(e.flightDetails ?? "").trim();
        if (!e.flight && !details) return [];
        return [{ lead: l.name, route: l.destination, airline: "", cabin: String(e.cabinClass ?? e.cabin ?? ""), pax: l.pax ?? 0, fare: asNumber(l.amount) }];
      });
      return report(key, rows, "leads", filters);
    }
    case "lead-bill-data": {
      const [leads, quotations, bookings, invoices, relations, payments] = await Promise.all([
        prisma.record.findMany({ where: recordWhere("leads"), select: { id: true, name: true, reference: true, destination: true, status: true, amount: true, date: true } }),
        prisma.record.findMany({ where: recordWhere("quotations"), select: { id: true } }),
        prisma.record.findMany({ where: recordWhere("bookings"), select: { id: true } }),
        prisma.record.findMany({ where: recordWhere("finance"), select: { id: true, reference: true, amount: true, status: true } }),
        prisma.recordRelation.findMany({ where: { organizationId, kind: { in: ["quoted", "booked", "invoiced"] } } }),
        prisma.payment.findMany({ where: { organizationId, status: "paid", kind: "payment" }, select: { reference: true, recordReference: true, amount: true } }),
      ]);
      const quoteIds = new Set(quotations.map((x) => x.id)); const bookingIds = new Set(bookings.map((x) => x.id)); const invoiceById = new Map(invoices.map((x) => [x.id, x]));
      const quoteForLead = new Map(relations.filter((r) => r.kind === "quoted" && quoteIds.has(r.toId)).map((r) => [r.fromId, r.toId]));
      const bookingForQuote = new Map(relations.filter((r) => r.kind === "booked" && bookingIds.has(r.toId)).map((r) => [r.fromId, r.toId]));
      const invoiceForBooking = new Map(relations.filter((r) => r.kind === "invoiced" && invoiceById.has(r.toId)).map((r) => [r.fromId, r.toId]));
      const paidFor = (ref: string) => payments.filter((p) => p.reference === ref || p.recordReference === ref).reduce((s, p) => s + asNumber(p.amount), 0);
      const rows = leads.filter((l) => recordDateInRange(l.date, filters)).flatMap((l) => {
        const quoteId = quoteForLead.get(l.id); const bookingId = quoteId ? bookingForQuote.get(quoteId) : undefined; const invoiceId = bookingId ? invoiceForBooking.get(bookingId) : undefined; const invoice = invoiceId ? invoiceById.get(invoiceId) : undefined;
        if (!invoice) return [];
        const amount = asNumber(invoice.amount); const paid = paidFor(invoice.reference);
        return [{ lead: l.name, invoice: invoice.reference, amount, paid, balance: Math.max(0, amount - paid), status: invoice.status }];
      });
      return report(key, rows, "leads", filters);
    }
    default: return null;
  }
}
