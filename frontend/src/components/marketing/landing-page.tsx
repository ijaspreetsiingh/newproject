import { Link } from "@tanstack/react-router";
import { Check, ChevronRight, Plane } from "lucide-react";

import { PhoneShot } from "@/components/marketing/phone-shot";
import { TravlJsShowcase } from "@/components/marketing/trevion-showcase";
import "@/components/marketing/apple.css";

/** Shared <head> for `/` and `/landing`, so the public site has one identity. */
export function landingHead() {
  return {
    meta: [
      { title: "travl.js — The operating system for travel agencies" },
      {
        name: "description",
        content:
          "Leads, itineraries, GST-ready quotations, invoices and operations in one fast workspace built for travel agencies.",
      },
      { property: "og:title", content: "travl.js — The operating system for travel agencies" },
      {
        property: "og:description",
        content:
          "Leads, itineraries, GST-ready quotations, invoices and operations in one fast workspace built for travel agencies.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}

const NAV = [
  { label: "Product", href: "#product" },
  { label: "Why travl.js", href: "#why" },
  { label: "Pricing", href: "#pricing" },
  { label: "FAQ", href: "#faq" },
];

const CUSTOMERS = [
  "Horizon Travels",
  "Wanderlust Co",
  "Global Journeys",
  "Skyline Tours",
  "Voyage Plus",
  "Elite Escapes",
];

const FEATURES = [
  {
    title: "Leads",
    line: "Every enquiry, routed.",
    copy: "Capture from Meta, WhatsApp, the website or the phone. Score, assign round robin, and see what is due next before it is late.",
  },
  {
    title: "Follow-ups",
    line: "Nothing slips a day.",
    copy: "Calls, messages and meetings queue themselves. Overdue items surface first, with the last conversation attached.",
  },
  {
    title: "Itineraries",
    line: "Plans in minutes.",
    copy: "Multi-city, multi-country itineraries with live supplier pricing, ready to send as a branded, client-facing PDF.",
  },
  {
    title: "Quotations",
    line: "GST-ready, versioned.",
    copy: "Branded quotations with IGST, CGST and SGST worked out automatically. Accept, revise, and convert to a booking in one click.",
  },
  {
    title: "Invoices",
    line: "Collected, not chased.",
    copy: "Invoices, payment reminders, vouchers and aging reports, reconciled against the booking they belong to.",
  },
  {
    title: "Analytics",
    line: "The whole floor, live.",
    copy: "Revenue, conversion and team performance as the day happens — not a spreadsheet built on Monday.",
  },
];

const STATS = [
  { value: "50K+", label: "leads managed every month" },
  { value: "₹2.4B", label: "revenue processed on travl.js" },
  { value: "99.9%", label: "uptime across the last year" },
  { value: "3×", label: "faster lead-to-quote" },
];

const PLANS = [
  {
    name: "Starter",
    price: "₹2,999",
    period: "per month",
    copy: "For a small desk finding its rhythm.",
    features: [
      "Up to 5 team members",
      "2,000 leads a month",
      "Itinerary builder",
      "Quotation templates",
      "Email support",
    ],
    cta: "Start free trial",
    featured: false,
  },
  {
    name: "Professional",
    price: "₹7,999",
    period: "per month",
    copy: "For agencies running on automation.",
    features: [
      "Up to 20 team members",
      "Unlimited leads",
      "WhatsApp automation",
      "AI lead scoring",
      "Advanced analytics",
      "API access",
    ],
    cta: "Start free trial",
    featured: true,
  },
  {
    name: "Enterprise",
    price: "Custom",
    period: "annual",
    copy: "For multi-branch operations.",
    features: [
      "Unlimited team members",
      "Custom integrations",
      "Dedicated success manager",
      "SLA guarantee",
      "SSO and advanced security",
      "On-premise option",
    ],
    cta: "Talk to sales",
    featured: false,
  },
];

const FAQS = [
  {
    q: "How long is the trial?",
    a: "Fourteen days, with every feature on. No card, no automatic charge. If it is not earning its keep by then, let it lapse — your data stays available for 30 days.",
  },
  {
    q: "Can we import what we already have?",
    a: "Yes. Leads, clients, bookings and outstanding invoices import from CSV or Excel, and our onboarding team runs the migration for you on Professional and Enterprise plans.",
  },
  {
    q: "Is it GST-compliant?",
    a: "travl.js calculates IGST, CGST and SGST from the place of supply, issues e-invoices with IRN, and exports GSTR-1-ready reports built for Indian travel agencies.",
  },
  {
    q: "Does it work on phones?",
    a: "The whole workspace runs in a mobile browser, and approvals, booking alerts and WhatsApp replies are designed for one hand and a moving car.",
  },
  {
    q: "What happens to our data if we leave?",
    a: "You can export every record — leads, itineraries, invoices, files — at any time, in open formats. Nothing is held hostage.",
  },
];

export function LandingPage() {
  return (
    <main className="ap">
      {/* Nav */}
      <nav className="ap-nav">
        <div className="ap-nav__inner">
          <Link to="/" className="flex items-center gap-2" aria-label="travl.js home">
            <Plane size={18} strokeWidth={2.1} className="text-[#0071e3]" />
            <span className="text-[17px] font-semibold tracking-[-0.03em]">travl.js</span>
          </Link>
          <div className="hidden items-center gap-9 md:flex">
            {NAV.map((item) => (
              <a key={item.label} href={item.href} className="ap-nav__link">
                {item.label}
              </a>
            ))}
          </div>
          <div className="flex items-center gap-5">
            <Link to="/login" className="ap-nav__link hidden sm:block">
              Sign in
            </Link>
            <Link to="/signup" className="ap-btn ap-btn--sm">
              Start free trial
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden pt-[104px] md:pt-[132px]">
        <div className="ap-wrap text-center">
          <p className="ap-eyebrow">travl.js CRM 2.0</p>
          <h1 className="ap-display ap-h1 mx-auto mt-5 max-w-[900px]">
            Everything your agency runs on.
          </h1>
          <p className="ap-lead mx-auto mt-6 max-w-[620px]">
            Leads, itineraries, GST-ready quotations, invoices and operations — one fast workspace,
            built for travel.
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-7">
            <Link to="/signup" className="ap-btn">
              Start free trial
            </Link>
            <a href="#product" className="ap-link">
              See it work <ChevronRight size={15} strokeWidth={2.4} />
            </a>
          </div>
          <p className="ap-small mt-5">14 days free · No card · Cancel anytime</p>
        </div>

        {/* The product, cropped by the section's edge */}
        <div className="ap-shot relative mx-auto mt-14 w-full max-w-[1280px] md:mt-20">
          <TravlJsShowcase />
        </div>
      </section>

      {/* Customers */}
      <section className="ap-hair bg-white">
        <div className="ap-wrap py-10">
          <p className="ap-eyebrow text-center">Trusted by 500+ agencies</p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-10 gap-y-3">
            {CUSTOMERS.map((name) => (
              <span
                key={name}
                className="text-[15px] font-medium tracking-[-0.02em] text-[#86868b]"
              >
                {name}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="product" className="bg-white">
        <div className="ap-wrap py-[96px] md:py-[140px]">
          <div className="max-w-[760px]">
            <p className="ap-eyebrow">The workspace</p>
            <h2 className="ap-display ap-h2 mt-4">Every step of the sale, in one window.</h2>
            <p className="ap-lead mt-6 max-w-[600px]">
              No tab-hopping between a spreadsheet, an inbox and a WhatsApp window. The desk is the
              product.
            </p>
          </div>

          <div className="mt-16 grid gap-x-14 gap-y-12 md:mt-20 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => (
              <div key={feature.title}>
                <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#0071e3]">
                  {feature.title}
                </p>
                <h3 className="mt-2 text-[21px] font-semibold tracking-[-0.025em]">
                  {feature.line}
                </h3>
                <p className="mt-2.5 text-[14px] leading-[1.65] text-[#6e6e73]">{feature.copy}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Dark: the quote */}
      <section id="why" className="overflow-hidden bg-black text-white">
        <div className="ap-wrap pb-16 pt-[96px] text-center md:pb-24 md:pt-[140px]">
          <p className="ap-eyebrow text-[#86868b]">Quotations</p>
          <h2 className="ap-display ap-h2 mx-auto mt-4 max-w-[820px]">
            The quote goes out while the client is still on the phone.
          </h2>
          <p className="mx-auto mt-6 max-w-[620px] text-[17px] leading-[1.55] text-[#a1a1a6] md:text-[19px]">
            Price the itinerary, apply the tax, send it on WhatsApp — and know the moment it is
            opened. No exports. No spreadsheets. No “I’ll send it tonight”.
          </p>
        </div>
        <div className="ap-shot relative mx-auto w-full max-w-[1280px]">
          <TravlJsShowcase theme="dark" />
        </div>
      </section>

      {/* Phone */}
      <section className="bg-white">
        <div className="ap-wrap grid items-center gap-10 py-[96px] md:grid-cols-2 md:gap-16 md:py-[140px]">
          <div>
            <p className="ap-eyebrow">On the road</p>
            <h2 className="ap-display ap-h2 mt-4 max-w-[420px]">Your desk, in your pocket.</h2>
            <p className="ap-lead mt-6 max-w-[460px]">
              Approvals, replies and money landing — the moment they happen, in a screen built for
              one hand.
            </p>
            <ul className="mt-9 space-y-4">
              {[
                "Booking and payment alerts as they clear",
                "Reply on WhatsApp without switching apps",
                "Itineraries that open without a signal",
              ].map((line) => (
                <li
                  key={line}
                  className="flex items-start gap-3 text-[15px] leading-[1.5] text-[#424245]"
                >
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0071e3]" strokeWidth={2.6} />
                  {line}
                </li>
              ))}
            </ul>
            <Link to="/signup" className="ap-link mt-8">
              Try it on your phone <ChevronRight size={15} strokeWidth={2.4} />
            </Link>
          </div>
          <div className="mx-auto w-full max-w-[440px]">
            <PhoneShot />
          </div>
        </div>
      </section>

      {/* Numbers */}
      <section className="ap-tint">
        <div className="ap-wrap py-[80px] md:py-[120px]">
          <div className="grid grid-cols-2 gap-y-12 md:grid-cols-4">
            {STATS.map((stat) => (
              <div key={stat.value} className="px-2 text-center md:px-4">
                <p className="ap-num ap-display text-[clamp(36px,4.4vw,54px)]">{stat.value}</p>
                <p className="mx-auto mt-2 max-w-[160px] text-[13px] leading-[1.45] text-[#6e6e73]">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Quote */}
      <section className="bg-white">
        <div className="ap-wrap py-[96px] md:py-[150px]">
          <figure className="mx-auto max-w-[860px] text-center">
            <blockquote className="ap-display text-[clamp(24px,3.2vw,38px)] leading-[1.25] tracking-[-0.03em]">
              “We stopped losing quotes in WhatsApp threads. travl.js put the whole desk in one
              window, and our closure rate moved in the first month.”
            </blockquote>
            <figcaption className="mt-8 text-[13px] leading-[1.6] text-[#6e6e73]">
              <span className="font-semibold text-[#1d1d1f]">Priya Sharma</span> — Director, Horizon
              Travels
              <br />
              50 agents · Mumbai
            </figcaption>
          </figure>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="ap-tint">
        <div className="ap-wrap py-[96px] md:py-[140px]">
          <div className="text-center">
            <p className="ap-eyebrow">Pricing</p>
            <h2 className="ap-display ap-h2 mx-auto mt-4 max-w-[720px]">
              Priced for the desk you actually run.
            </h2>
            <p className="ap-lead mx-auto mt-6 max-w-[520px]">
              Every plan starts with 14 days free. No card, no setup fee, no annual handcuffs.
            </p>
          </div>

          <div className="mt-16 grid gap-5 md:grid-cols-3">
            {PLANS.map((plan) => (
              <div
                key={plan.name}
                className={
                  plan.featured
                    ? "ap-card relative flex flex-col p-8 ring-2 ring-[#0071e3]"
                    : "ap-card flex flex-col p-8 ring-1 ring-[#d2d2d7]"
                }
              >
                {plan.featured && (
                  <p className="absolute -top-3 left-8 rounded-full bg-[#0071e3] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-white">
                    Most popular
                  </p>
                )}
                <h3 className="text-[19px] font-semibold tracking-[-0.02em]">{plan.name}</h3>
                <p className="mt-1 text-[13px] text-[#6e6e73]">{plan.copy}</p>
                <p className="mt-6 flex items-baseline gap-2">
                  <span className="ap-num ap-display text-[38px]">{plan.price}</span>
                  <span className="text-[13px] text-[#6e6e73]">{plan.period}</span>
                </p>
                <ul className="mt-7 flex-1 space-y-3">
                  {plan.features.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-start gap-2.5 text-[14px] text-[#424245]"
                    >
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0071e3]" strokeWidth={2.6} />
                      {feature}
                    </li>
                  ))}
                </ul>
                <Link
                  to={plan.cta === "Talk to sales" ? "/login" : "/signup"}
                  className={
                    plan.featured ? "ap-btn mt-8 w-full" : "ap-btn ap-btn--ghost mt-8 w-full"
                  }
                >
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="bg-white">
        <div className="ap-wrap py-[96px] md:py-[140px]">
          <div className="mx-auto max-w-[760px]">
            <h2 className="ap-display ap-h2">Questions, answered.</h2>
            <div className="mt-10">
              {FAQS.map((faq) => (
                <details key={faq.q} className="ap-faq">
                  <summary>{faq.q}</summary>
                  <p className="ap-faq__body">{faq.a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-black text-white">
        <div className="ap-wrap py-[96px] text-center md:py-[140px]">
          <h2 className="ap-display ap-h2 mx-auto max-w-[720px]">Start the 14-day trial.</h2>
          <p className="mx-auto mt-5 max-w-[520px] text-[17px] leading-[1.55] text-[#a1a1a6]">
            Your workspace is ready in two minutes. Invite the team when you are ready — not before.
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link to="/signup" className="ap-btn">
              Create your workspace
            </Link>
            <Link
              to="/login"
              className="ap-btn ap-btn--ghost border-white/25 text-white hover:bg-white/10"
            >
              Sign in
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="ap-tint">
        <div className="ap-wrap py-12">
          <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
            <div>
              <div className="flex items-center gap-2">
                <Plane size={16} strokeWidth={2.1} className="text-[#0071e3]" />
                <span className="text-[15px] font-semibold tracking-[-0.02em]">travl.js</span>
              </div>
              <p className="ap-small mt-3 max-w-[240px]">
                The operating system for travel agencies. Built for the desk, the road and the
                follow-up.
              </p>
            </div>
            {(
              [
                {
                  title: "Product",
                  links: [
                    { label: "Leads", to: "/leads" },
                    { label: "Itineraries", to: "/itineraries" },
                    { label: "Quotations", to: "/quotations" },
                    { label: "Invoices", to: "/invoices" },
                    { label: "Analytics", to: "/reports" },
                  ],
                },
                {
                  title: "Company",
                  links: [
                    { label: "About" },
                    { label: "Careers" },
                    { label: "Press" },
                    { label: "Contact" },
                  ],
                },
                {
                  title: "Resources",
                  links: [
                    { label: "Help centre", to: "/help" },
                    { label: "Security" },
                    { label: "Status" },
                    { label: "Changelog" },
                  ],
                },
              ] as Array<{ title: string; links: Array<{ label: string; to?: string }> }>
            ).map((column) => (
              <div key={column.title}>
                <p className="text-[12px] font-semibold text-[#1d1d1f]">{column.title}</p>
                <ul className="mt-3 space-y-2">
                  {column.links.map((link) =>
                    link.to ? (
                      <li key={link.label}>
                        <Link to={link.to} className="text-[12px] text-[#424245] hover:text-[#1d1d1f]">
                          {link.label}
                        </Link>
                      </li>
                    ) : (
                      <li key={link.label}>
                        <span className="text-[12px] text-[#86868b]">{link.label}</span>
                      </li>
                    ),
                  )}
                </ul>
              </div>
            ))}
          </div>

          <div className="ap-rule mt-10 flex flex-col gap-3 pt-5 md:flex-row md:items-center md:justify-between">
            <p className="ap-small">© 2026 travl.js Technologies Pvt. Ltd. All rights reserved.</p>
            <div className="flex flex-wrap items-center gap-5">
              {["Privacy Policy", "Terms of Use", "Cookie Policy", "GST compliance"].map((item) => (
                <span key={item} className="text-[12px] text-[#86868b]">
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
