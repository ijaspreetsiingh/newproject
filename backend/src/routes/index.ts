import { Router } from "express";
import healthRoutes from "../modules/health.routes";
import authRoutes from "../modules/auth.routes";
import organizationRoutes from "../modules/organization.routes";
import memberRoutes from "../modules/members.routes";
import roleRoutes from "../modules/roles.routes";
import customFieldRoutes from "../modules/customFields.routes";
import workspaceRoutes from "../modules/workspace.routes";
import taskRoutes from "../modules/tasks.routes";
import auditRoutes from "../modules/audit.routes";
import domainRoutes from "../modules/domains.routes";
import notificationRoutes from "../modules/notifications.routes";
import dashboardRoutes from "../modules/dashboard.routes";
import reportRoutes from "../modules/reports.routes";
import assistantRoutes from "../modules/assistant.routes";
import aiAgentRoutes from "../modules/ai-agent.routes";
import conversationRoutes from "../modules/conversations.routes";
import workflowRoutes from "../modules/workflows.routes";
import integrationRoutes from "../modules/integrations.routes";
import billingRoutes from "../modules/billing.routes";
import platformRoutes from "../modules/platform.routes";
import financeRoutes, { webhookRouter as razorpayWebhook } from "../modules/finance.routes";
import paymentWebhooksRoutes from "../modules/payment-webhooks.routes";
import cronRoutes from "../modules/cron.routes";
import paymentRoutes from "../modules/payments.routes";
import payableRoutes from "../modules/payables.routes";
import expenseRoutes from "../modules/expenses.routes";
import hotelRateRoutes from "../modules/hotelRates.routes";
import activityRateRoutes from "../modules/activityRates.routes";
import transportRateRoutes from "../modules/transportRates.routes";
import quoteRoutes from "../modules/quotes.routes";
import campaignRoutes from "../modules/campaigns.routes";
import publicRoutes from "../modules/public.routes";
import flightsRoutes from "../modules/flights.routes";
import channelsRoutes from "../modules/channels.routes";
import oauthRoutes from "../modules/oauth.routes";
import commsRecordsRoutes from "../modules/comms-records.routes";
import searchRoutes from "../modules/search.routes";
import uploadRoutes from "../modules/uploads.routes";
import apiKeyRoutes from "../modules/apiKeys.routes";
import hotelAllotmentRoutes from "../modules/hotelAllotments.routes";
import groupRoutes from "../modules/groups.routes";
import visaRoutes from "../modules/visa.routes";
import tallyExportRoutes from "../modules/tally-export.routes";
import gstExportRoutes from "../modules/gst-export.routes";
import agentRoutes from "../modules/agents.routes";
import operationsRoutes from "../modules/operations.routes";
import inboundRoutes from "../modules/inbound.routes";
import packageRoutes from "../modules/packages.routes";
import teamChatRoutes from "../modules/team-chat.routes";
import hotelsRoutes from "../modules/hotels.routes";
import pushRoutes from "../modules/push.routes";
import pnrRoutes from "../modules/pnr.routes";
import portalRoutes from "../modules/portal.routes";
import customerAuthRoutes from "../modules/customer-auth.routes";
import customerPortalRoutes from "../modules/customer-portal.routes";
import reconciliationRoutes from "../modules/reconciliation.routes";
import integrationsTestRoutes from "../modules/integrations-test.routes";
import providerIntegrationRoutes from "../modules/provider-integrations.routes";
import supplierRoutes from "../modules/suppliers.routes";
import leadScoringRoutes from "../modules/lead-scoring.routes";
import transitionsRoutes from "../modules/transitions.routes";
import providerInboundRoutes from "../modules/provider-inbound.routes";
// New production-gap routes
import relationsRoutes from "../modules/relations.routes";
import timelineRoutes from "../modules/timeline.routes";
import savedViewsRoutes from "../modules/saved-views.routes";
import favoritesRoutes from "../modules/favorites.routes";
import preferencesRoutes from "../modules/preferences.routes";
import einvoiceRoutes from "../modules/einvoice.routes";
import exportRoutes from "../modules/export.routes";
// Priority module routes
import corporateRoutes from "../modules/corporate.routes";
import distributionRoutes from "../modules/distribution.routes";
import flyerRoutes from "../modules/flyers.routes";
import transfersExtRoutes from "../modules/transfers.routes";
import suppliersExtRoutes from "../modules/suppliers-ext.routes";
import operationsExtRoutes from "../modules/operations-ext.routes";
import moduleExtensionsRoutes from "../modules/module-extensions.routes";
import financeExtensionsRoutes from "../modules/finance-extensions.routes";
import assistantExtensionsRoutes from "../modules/assistant-extensions.routes";
import teamChatExtensionsRoutes from "../modules/team-chat-extensions.routes";
import privacyRoutes from "../modules/privacy.routes";
import attendanceRoutes from "../modules/attendance.routes";
import creditNoteRoutes from "../modules/creditNotes.routes";
import itineraryCatalogRoutes from "../modules/itinerary-catalog.routes";
import gdsRoutes from "../modules/gds.routes";
import providerFeedRoutes from "../modules/provider-feed.routes";
import dunningRoutes from "../modules/dunning.routes";
import slaRoutes from "../modules/sla.routes";
import recurringRoutes from "../modules/recurring.routes";
import loyaltyRoutes from "../modules/loyalty.routes";
import reviewsRoutes from "../modules/reviews.routes";
// Modules added after the frontend audit: dialer, leave management, field
// location tracking, academy, unified calendar, tool connections, chatbot flows.
import dialerRoutes from "../modules/dialer.routes";
import leavesRoutes from "../modules/leaves.routes";
import locationRoutes from "../modules/location.routes";

import calendarRoutes from "../modules/calendar.routes";
import toolsRoutes from "../modules/tools.routes";
import botFlowRoutes from "../modules/botFlows.routes";
import tagRoutes from "../modules/tags.routes";
import itineraryRoutes from "../modules/itineraries.routes";
import conversionRoutes from "../modules/conversions.routes";
import masterListingRoutes from "../modules/master-listings.routes";
import voucherRoutes, { voucherPublicRoutes } from "../modules/vouchers.routes";
import inventoryRoutes from "../modules/inventory.routes";
import websiteRoutes from "../modules/website.routes";
import mailboxRoutes from "../modules/mailbox.routes";
import staffRoutes from "../modules/staff.routes";
import formRoutes from "../modules/forms.routes";

/** Mounts every feature router under /api/v1. */
export function buildRoutes(): Router {
  const router = Router();

  // Platform (unauthenticated)
  router.use("/", healthRoutes);

  // Identity & tenancy
  router.use("/auth", authRoutes);
  router.use("/auth/customer", customerAuthRoutes);
  router.use("/organizations", organizationRoutes);
  router.use("/members", memberRoutes);
  router.use("/roles", roleRoutes);
  router.use("/api-keys", apiKeyRoutes);

  // Workspace & records
  router.use("/workspace", workspaceRoutes);
  router.use("/packages", packageRoutes);
  router.use("/custom-fields", customFieldRoutes);
  router.use("/payments", paymentRoutes);
  router.use("/payables", payableRoutes);
  router.use("/expenses", expenseRoutes);
  router.use("/hotel-rates", hotelRateRoutes);
  router.use("/activity-rates", activityRateRoutes);
  router.use("/transport-rates", transportRateRoutes);
  router.use("/quotes", quoteRoutes);
  router.use("/hotel-allotments", hotelAllotmentRoutes);
  router.use("/groups", groupRoutes);
  router.use("/visa", visaRoutes);
  router.use("/tally", tallyExportRoutes);
  router.use("/gst", gstExportRoutes);
  router.use("/agents", agentRoutes);
  router.use("/operations", operationsRoutes);

  // Inbound webhooks for the verified lead-source providers (no auth — the
  // sender is a provider, each route checks its own API key/signature).
  // Mounted before inboundRoutes so the verified Justdial/MMT/Booking/Yatra
  // handlers are not shadowed by legacy unverified duplicates.
  router.use("/inbound", providerInboundRoutes);
  // Inbound email / WhatsApp webhooks (no auth — signature checked per route)
  router.use("/inbound", inboundRoutes);
  router.use("/campaigns", campaignRoutes);
  router.use("/tasks", taskRoutes);

  // Team Chat
  router.use("/team-chat", teamChatRoutes);

  // Privacy (data-subject erasure) + attendance
  router.use("/privacy", privacyRoutes);
  router.use("/attendance", attendanceRoutes);
  router.use("/credit-notes", creditNoteRoutes);

  // Hotel search + contract rates
  router.use("/hotels", hotelsRoutes);

  // Browser push notifications (VAPID)
  router.use("/push", pushRoutes);

  // Flight PNR queue
  router.use("/pnr", pnrRoutes);

  // Customer self-service portal (public token-based + staff token generator)
  router.use("/portal", portalRoutes);
  router.use("/customer", customerPortalRoutes);

  // Payment reconciliation
  router.use("/reconciliation", reconciliationRoutes);

  // Insights
  router.use("/dashboard", dashboardRoutes);
  router.use("/reports", reportRoutes);
  router.use("/audit", auditRoutes);
  router.use("/domains", domainRoutes);
  router.use("/notifications", notificationRoutes);
  router.use("/search", searchRoutes);

  // Engagement
  router.use("/assistant", assistantRoutes);
  // The operating agent: workspace-owned provider key + tool-calling operator
  router.use("/ai-agent", aiAgentRoutes);
  router.use("/conversations", conversationRoutes);
  router.use("/comms", commsRecordsRoutes);
  router.use("/workflows", workflowRoutes);
  router.use("/integrations", integrationRoutes);
  router.use("/integrations/test", integrationsTestRoutes);
  // Provider-specific config (GET/PUT/DELETE /integrations/:provider/config)
  // Must come AFTER /integrations/test so "test" is not swallowed as a :id param.
  router.use("/integrations", providerIntegrationRoutes);
  // Travel suppliers: encrypted BYO credentials, kept apart from plaintext
  // business-integration config.
  router.use("/suppliers", supplierRoutes);
  router.use("/channels", channelsRoutes);
  router.use("/oauth", oauthRoutes);

  // Commerce & files
  router.use("/billing", billingRoutes);
  router.use("/platform", platformRoutes);
  router.use("/finance", financeRoutes);
  router.use("/flights", flightsRoutes);
  router.use("/uploads", uploadRoutes);

  // Public lead capture for every travel company's website
  router.use("/public", publicRoutes);

  // Signature-verified payment webhooks (no auth middleware)
  router.use("/webhooks", paymentWebhooksRoutes);
  router.use("/webhooks/razorpay", razorpayWebhook);

  // External scheduler tick for serverless / multi-node deploys (CRON_SECRET).
  router.use("/cron", cronRoutes);

  // New production-gap routes
  router.use("/relations", relationsRoutes);
  router.use("/timeline", timelineRoutes);
  router.use("/saved-views", savedViewsRoutes);
  router.use("/favorites", favoritesRoutes);
  router.use("/preferences", preferencesRoutes);
  router.use("/einvoice", einvoiceRoutes);
  router.use("/export", exportRoutes);
  router.use("/lead-scoring", leadScoringRoutes);
  router.use("/transitions", transitionsRoutes);
  // Priority module routes
  router.use("/corporate", corporateRoutes);
  router.use("/distribution", distributionRoutes);
  // Promotional flyers (branded A4 posters) — filed under distribution/assets.
  router.use("/flyers", flyerRoutes);
  router.use("/transfers", transfersExtRoutes);
  router.use("/suppliers-ext", suppliersExtRoutes);
  router.use("/operations-ext", operationsExtRoutes);
  router.use("/ext", moduleExtensionsRoutes);
  router.use("/finance-ext", financeExtensionsRoutes);
  router.use("/assistant-ext", assistantExtensionsRoutes);
  router.use("/team-chat-ext", teamChatExtensionsRoutes);
  router.use("/itinerary-catalog", itineraryCatalogRoutes);

  // Integration + automation scaffolding routes
  router.use("/gds", gdsRoutes);
  router.use("/provider-feed", providerFeedRoutes);
  router.use("/dunning", dunningRoutes);
  router.use("/sla", slaRoutes);
  router.use("/recurring", recurringRoutes);
  router.use("/loyalty", loyaltyRoutes);
  router.use("/reviews", reviewsRoutes);

  // Frontend-parity modules
  router.use("/dialer", dialerRoutes);
  router.use("/leaves", leavesRoutes);
  router.use("/location", locationRoutes);

  router.use("/calendar", calendarRoutes);
  router.use("/tools", toolsRoutes);
  router.use("/bot-flows", botFlowRoutes);
  router.use("/tags", tagRoutes);
  router.use("/forms", formRoutes);

  // Itineraries/deadlines are workspace records; this router only renders PDFs.
  router.use("/itineraries", itineraryRoutes);

  // Transactional, idempotent Lead → Quote → Booking → Invoice conversions.
  router.use("/conversions", conversionRoutes);
  router.use("/master-listings", masterListingRoutes);
  // Public voucher verification (a hotel scanning the voucher has no session)
  router.use("/vouchers", voucherPublicRoutes);
  router.use("/vouchers", voucherRoutes);
  router.use("/inventory", inventoryRoutes);
  router.use("/website", websiteRoutes);
  router.use("/mailbox", mailboxRoutes);
  router.use("/staff", staffRoutes);

  return router;
}
