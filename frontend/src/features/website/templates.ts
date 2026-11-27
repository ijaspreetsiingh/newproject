/**
 * Ready-made landing page templates for the Website Builder.
 *
 * Every template ships in two shapes:
 *   simple  → pre-filled fields for the guided form editor,
 *   builder → HTML/CSS installed straight into the drag & drop canvas.
 *
 * The builder HTML keeps two dynamic slots (`data-trevion="packages"` and
 * `data-trevion="form"`) which the renderer fills with live CRM data.
 */
import type { WebsitePage } from "@/lib/website";

export type WebsiteTemplate = {
  id: string;
  name: string;
  tagline: string;
  description: string;
  swatch: [string, string];
  simple: {
    headline: string;
    subheadline: string;
    about: string;
    accent: string;
    heroImage: string;
  };
  builder: {
    html: string;
    css: string;
  };
};

const PACKAGES_SLOT = `<div data-trevion="packages"></div>`;
const FORM_SLOT = `<div data-trevion="form"></div>`;

export const WEBSITE_TEMPLATES: WebsiteTemplate[] = [
  {
    id: "horizon",
    name: "Horizon",
    tagline: "Bold hero + package grid",
    description:
      "Deep teal hero, three-card package grid, about strip and a contact form. Best for agencies selling fixed itineraries.",
    swatch: ["#0f766e", "#0f172a"],
    simple: {
      headline: "Holidays planned by people who actually travel",
      subheadline:
        "Pick a package, tell us your dates and our travel desk sends a personalised plan with flights, hotels and transfers included.",
      about:
        "We have been designing holidays for Indian families for over a decade — from weekend escapes to multi-country journeys. Every itinerary is handled end to end by a dedicated consultant.",
      accent: "#0f766e",
      heroImage: "",
    },
    builder: {
      css: `.hzn-nav{position:sticky;top:0;z-index:20;background:rgba(255,255,255,.9);border-bottom:1px solid var(--tw-line);backdrop-filter:blur(10px)}
.hzn-nav-in{display:flex;align-items:center;justify-content:space-between;gap:18px;padding-top:14px;padding-bottom:14px}
.hzn-brand{display:flex;align-items:center;gap:10px;font-weight:700;font-size:15.5px;letter-spacing:-.01em}
.hzn-logo{display:grid;place-items:center;width:34px;height:34px;border-radius:999px;background:var(--tw-accent);color:#fff;font-size:14px;font-weight:700}
.hzn-links{display:flex;align-items:center;gap:24px;font-size:13.5px;font-weight:500;color:var(--tw-muted)}
.hzn-links a:hover{color:var(--tw-ink)}
.hzn-hero{position:relative;overflow:hidden;padding:104px 0 96px;background:linear-gradient(135deg,#0f766e 0%,#0b1220 100%);color:#fff}
.hzn-hero::after{content:"";position:absolute;right:-120px;top:-120px;width:420px;height:420px;border-radius:50%;background:rgba(255,255,255,.08)}
.hzn-hero-in{position:relative;max-width:760px}
.hzn-hero .tw-eyebrow{color:rgba(255,255,255,.72)}
.hzn-hero h1{margin-top:16px;font-size:54px;line-height:1.06;letter-spacing:-.035em;font-weight:700}
.hzn-hero p{margin-top:20px;max-width:600px;font-size:16.5px;line-height:1.65;color:rgba(255,255,255,.85)}
.hzn-hero-actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:32px}
.hzn-hero .tw-btn{background:#fff;color:#0f172a}
.hzn-hero .tw-btn-ghost{background:transparent;color:#fff;border:1px solid rgba(255,255,255,.45)}
.hzn-trust{display:flex;flex-wrap:wrap;gap:34px;margin-top:56px}
.hzn-trust div{display:flex;flex-direction:column}
.hzn-trust strong{font-size:22px;font-weight:700;letter-spacing:-.02em}
.hzn-trust span{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:rgba(255,255,255,.65)}
.hzn-about{padding:80px 0;border-bottom:1px solid var(--tw-line)}
.hzn-about-in{display:grid;gap:40px;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);align-items:center}
.hzn-about h2{font-size:34px;line-height:1.14;letter-spacing:-.025em;font-weight:700;margin-top:10px}
.hzn-about p{margin-top:14px;font-size:14.5px;line-height:1.75;color:var(--tw-muted)}
.hzn-points{display:grid;gap:14px;margin-top:24px}
.hzn-points li{display:flex;gap:10px;font-size:13.5px;color:#334155}
.hzn-tick{display:grid;place-items:center;flex:0 0 20px;width:20px;height:20px;border-radius:999px;background:var(--tw-accent);color:#fff;font-size:11px;font-weight:700}
.hzn-about-card{padding:30px;border-radius:22px;background:var(--tw-soft);border:1px solid var(--tw-line)}
.hzn-about-card h3{font-size:17px;font-weight:650}
.hzn-about-card p{font-size:13.5px;margin-top:8px}
.hzn-foot{padding:34px 0;border-top:1px solid var(--tw-line)}
.hzn-foot-in{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;font-size:12.5px;color:var(--tw-muted)}
@media(max-width:900px){.hzn-about-in{grid-template-columns:1fr}.hzn-hero h1{font-size:38px}.hzn-links{display:none}}`,
      html: `<header class="hzn-nav">
  <div class="tw-wrap hzn-nav-in">
    <a class="hzn-brand" href="#top"><span class="hzn-logo">H</span><span>{{company}}</span></a>
    <nav class="hzn-links"><a href="#packages">Packages</a><a href="#about">About</a><a href="#contact">Contact</a></nav>
    <a class="tw-btn" href="#packages">Plan my trip</a>
  </div>
</header>
<section class="hzn-hero" id="top">
  <div class="tw-wrap hzn-hero-in">
    <p class="tw-eyebrow">{{company}}</p>
    <h1>Holidays planned by people who actually travel</h1>
    <p>Pick a package, tell us your dates and our travel desk sends a personalised plan with flights, hotels and transfers included.</p>
    <div class="hzn-hero-actions">
      <a class="tw-btn" href="#packages">Browse packages</a>
      <a class="tw-btn tw-btn-ghost" href="#contact">Talk to an expert</a>
    </div>
    <div class="hzn-trust">
      <div><strong>12+</strong><span>Years planning</span></div>
      <div><strong>18k</strong><span>Travellers</span></div>
      <div><strong>4.8/5</strong><span>Average rating</span></div>
    </div>
  </div>
</section>
${PACKAGES_SLOT}
<section class="hzn-about" id="about">
  <div class="tw-wrap hzn-about-in">
    <div>
      <p class="tw-eyebrow">Why {{company}}</p>
      <h2>One consultant. One plan. Zero guesswork.</h2>
      <p>We have been designing holidays for Indian families for over a decade — from weekend escapes to multi-country journeys. Every itinerary is handled end to end by a dedicated consultant.</p>
      <ul class="hzn-points">
        <li><span class="hzn-tick">✓</span><span>Handpicked hotels and vetted local partners</span></li>
        <li><span class="hzn-tick">✓</span><span>Transparent pricing with no hidden charges</span></li>
        <li><span class="hzn-tick">✓</span><span>On-trip support on WhatsApp, 24×7</span></li>
      </ul>
    </div>
    <div class="hzn-about-card">
      <h3>Not sure which package fits?</h3>
      <p>Share your travel dates, budget and the kind of holiday you want. We will come back with two or three options that actually work.</p>
      <a class="tw-btn" href="#contact" style="margin-top:18px">Get a free plan</a>
    </div>
  </div>
</section>
${FORM_SLOT}
<footer class="hzn-foot">
  <div class="tw-wrap hzn-foot-in">
    <p>© {{year}} {{company}}. All rights reserved.</p>
    <p>Packages and prices are indicative; final quote is shared by our travel desk.</p>
  </div>
</footer>`,
    },
  },
  {
    id: "saffron",
    name: "Saffron",
    tagline: "Warm editorial layout",
    description:
      "Cream and terracotta palette with a centred headline, image band and a soft package grid. Best for boutique and honeymoon specialists.",
    swatch: ["#b45309", "#fdf6ec"],
    simple: {
      headline: "Slow travel, thoughtfully planned",
      subheadline:
        "Small-group journeys and private escapes designed around the way you like to travel — never a rushed checklist.",
      about:
        "We are a small team of travel designers who believe the best holidays leave room to breathe. Tell us what you love and we will build the itinerary around it.",
      accent: "#b45309",
      heroImage: "",
    },
    builder: {
      css: `.sf-nav{padding:22px 0;border-bottom:1px solid #f0e3d3;background:#fffdf9}
.sf-nav-in{display:flex;align-items:center;justify-content:space-between;gap:16px}
.sf-brand{display:flex;align-items:baseline;gap:9px;font-weight:700;font-size:16px;letter-spacing:-.01em}
.sf-brand span{font-size:10.5px;font-weight:600;letter-spacing:.22em;text-transform:uppercase;color:var(--tw-accent)}
.sf-links{display:flex;gap:22px;font-size:13px;color:#7c6a58}
.sf-hero{padding:92px 0 64px;background:linear-gradient(180deg,#fdf6ec 0%,#fffdf9 100%);text-align:center}
.sf-hero .tw-eyebrow{color:#a16207}
.sf-hero h1{max-width:860px;margin:18px auto 0;font-size:56px;line-height:1.04;letter-spacing:-.04em;font-weight:600;font-family:Georgia,"Times New Roman",serif;color:#2a1d10}
.sf-hero p{max-width:620px;margin:22px auto 0;font-size:16px;line-height:1.7;color:#7c6a58}
.sf-hero-actions{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;margin-top:30px}
.sf-band{display:grid;grid-template-columns:repeat(3,1fr);gap:2px;background:#f0e3d3}
.sf-band div{display:grid;place-items:center;gap:4px;padding:26px 16px;background:#fffdf9;text-align:center}
.sf-band strong{font-size:20px;font-weight:600;color:#2a1d10}
.sf-band span{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#a08a72}
.sf-note{padding:64px 0;background:#fffdf9}
.sf-note-in{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:44px;align-items:center}
.sf-note h2{font-size:32px;line-height:1.16;letter-spacing:-.02em;font-family:Georgia,"Times New Roman",serif;font-weight:600;color:#2a1d10}
.sf-note p{margin-top:14px;font-size:14.5px;line-height:1.75;color:#7c6a58}
.sf-quote{padding:34px;border-radius:20px;background:#fdf6ec;border:1px solid #f0e3d3;font-family:Georgia,serif;font-size:17px;line-height:1.7;color:#3f2d1a}
.sf-foot{padding:32px 0;border-top:1px solid #f0e3d3;background:#fffdf9}
.sf-foot-in{display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px;font-size:12px;color:#a08a72}
@media(max-width:880px){.sf-hero h1{font-size:38px}.sf-note-in{grid-template-columns:1fr}.sf-links{display:none}.sf-band{grid-template-columns:1fr}}`,
      html: `<header class="sf-nav">
  <div class="tw-wrap sf-nav-in">
    <div class="sf-brand">{{company}} <span>Travel studio</span></div>
    <nav class="sf-links"><a href="#packages">Journeys</a><a href="#about">Our approach</a><a href="#contact">Enquire</a></nav>
    <a class="tw-btn" href="#packages">See journeys</a>
  </div>
</header>
<section class="sf-hero" id="top">
  <div class="tw-wrap">
    <p class="tw-eyebrow">Small group &amp; private journeys</p>
    <h1>Slow travel, thoughtfully planned</h1>
    <p>Small-group journeys and private escapes designed around the way you like to travel — never a rushed checklist.</p>
    <div class="sf-hero-actions">
      <a class="tw-btn" href="#packages">Explore journeys</a>
      <a class="tw-btn tw-btn-ghost" href="#contact">Ask a question</a>
    </div>
  </div>
</section>
<div class="sf-band">
  <div><strong>Private</strong><span>Just your group</span></div>
  <div><strong>Curated</strong><span>Stays we have stayed in</span></div>
  <div><strong>Supported</strong><span>On-trip concierge</span></div>
</div>
${PACKAGES_SLOT}
<section class="sf-note" id="about">
  <div class="tw-wrap sf-note-in">
    <div>
      <p class="tw-eyebrow">Our approach</p>
      <h2>Fewer places, longer stays</h2>
      <p>We are a small team of travel designers who believe the best holidays leave room to breathe. Tell us what you love and we will build the itinerary around it.</p>
      <p>Every journey is capped in size so local guides, drivers and hosts have time for you.</p>
    </div>
    <div class="sf-quote">“We changed our plans twice before booking. Nobody made us feel like a nuisance — the itinerary that came back was exactly our pace.”<br /><strong style="display:block;margin-top:14px;font-size:13px;font-style:normal">— A travel family, Bengaluru</strong></div>
  </div>
</section>
${FORM_SLOT}
<footer class="sf-foot">
  <div class="tw-wrap sf-foot-in">
    <p>© {{year}} {{company}}. All rights reserved.</p>
    <p>Prices are indicative; final quote is shared by our travel desk.</p>
  </div>
</footer>`,
    },
  },
  {
    id: "coastal",
    name: "Coastal",
    tagline: "Clean, cool, conversion first",
    description:
      "Navy split hero with a quick-enquiry card beside it, then packages and contact. Best for beach and international holidays.",
    swatch: ["#1d4ed8", "#0b1b3a"],
    simple: {
      headline: "Beach days, sorted",
      subheadline:
        "Curated coastal holidays with flights, beachfront stays and airport transfers — everything booked in one place.",
      about:
        "From Goa weekends to Maldives honeymoons, we build coastal holidays with stays we personally check and transfers that actually show up.",
      accent: "#1d4ed8",
      heroImage: "",
    },
    builder: {
      css: `.co-nav{padding:18px 0;background:#0b1b3a;color:#fff}
.co-nav-in{display:flex;align-items:center;justify-content:space-between;gap:16px}
.co-brand{font-weight:700;font-size:15.5px;letter-spacing:-.01em}
.co-links{display:flex;gap:22px;font-size:13px;color:rgba(255,255,255,.7)}
.co-links a:hover{color:#fff}
.co-hero{padding:76px 0;background:radial-gradient(1200px 420px at 80% -10%,#1e40af 0%,#0b1b3a 60%);color:#fff}
.co-hero-in{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr);gap:52px;align-items:center}
.co-hero .tw-eyebrow{color:#93c5fd}
.co-hero h1{margin-top:14px;font-size:50px;line-height:1.06;letter-spacing:-.035em;font-weight:700}
.co-hero p{margin-top:18px;max-width:520px;font-size:16px;line-height:1.7;color:rgba(255,255,255,.8)}
.co-hero-actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:30px}
.co-hero .tw-btn-ghost{background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.28);color:#fff}
.co-card{padding:26px;border-radius:20px;background:#fff;color:#0f172a;box-shadow:0 24px 60px rgba(3,10,28,.45)}
.co-card h3{font-size:16px;font-weight:650}
.co-card p{margin-top:6px;font-size:12.5px;color:#64748b}
.co-rows{display:grid;gap:10px;margin-top:16px}
.co-rows li{display:flex;justify-content:space-between;gap:10px;padding-bottom:10px;border-bottom:1px dashed var(--tw-line);font-size:12.5px;color:#475569}
.co-rows strong{font-weight:600;color:#0f172a}
.co-strip{padding:64px 0;background:#f8fafc;border-bottom:1px solid var(--tw-line)}
.co-strip-in{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}
.co-strip h3{font-size:15px;font-weight:650;margin-top:10px}
.co-strip p{margin-top:6px;font-size:13px;color:var(--tw-muted)}
.co-ico{display:grid;place-items:center;width:36px;height:36px;border-radius:12px;background:#e0e7ff;color:#1d4ed8;font-size:16px;font-weight:700}
.co-foot{padding:28px 0;background:#0b1b3a;color:rgba(255,255,255,.65)}
.co-foot-in{display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px;font-size:12px}
@media(max-width:900px){.co-hero-in{grid-template-columns:1fr}.co-hero h1{font-size:36px}.co-strip-in{grid-template-columns:1fr}.co-links{display:none}}`,
      html: `<header class="co-nav">
  <div class="tw-wrap co-nav-in">
    <div class="co-brand">{{company}}</div>
    <nav class="co-links"><a href="#packages">Holidays</a><a href="#why">Why us</a><a href="#contact">Contact</a></nav>
    <a class="tw-btn" href="#packages">Get a quote</a>
  </div>
</header>
<section class="co-hero" id="top">
  <div class="tw-wrap co-hero-in">
    <div>
      <p class="tw-eyebrow">Coastal holidays</p>
      <h1>Beach days, sorted</h1>
      <p>Curated coastal holidays with flights, beachfront stays and airport transfers — everything booked in one place.</p>
      <div class="co-hero-actions">
        <a class="tw-btn" href="#packages">See packages</a>
        <a class="tw-btn tw-btn-ghost" href="#contact">Talk to us</a>
      </div>
    </div>
    <div class="co-card">
      <h3>Quick enquiry</h3>
      <p>Tell us the dates — we reply within a working day.</p>
      <ul class="co-rows">
        <li><span>Flights</span><strong>Included</strong></li>
        <li><span>Beachfront stay</span><strong>Handpicked</strong></li>
        <li><span>Transfers</span><strong>Private</strong></li>
        <li><span>Support</span><strong>24×7 on WhatsApp</strong></li>
      </ul>
      <a class="tw-btn" href="#contact" style="width:100%;margin-top:18px">Start my plan</a>
    </div>
  </div>
</section>
<section class="co-strip" id="why">
  <div class="tw-wrap co-strip-in">
    <div><span class="co-ico">✓</span><h3>Stays we have checked</h3><p>We only sell beachfront properties we have personally inspected.</p></div>
    <div><span class="co-ico">↺</span><h3>Free date changes</h3><p>Plans move. Reschedule once at no extra planning fee.</p></div>
    <div><span class="co-ico">₹</span><h3>One transparent price</h3><p>Flights, stay, transfers and taxes quoted together.</p></div>
  </div>
</section>
${PACKAGES_SLOT}
${FORM_SLOT}
<footer class="co-foot">
  <div class="tw-wrap co-foot-in">
    <p>© {{year}} {{company}}. All rights reserved.</p>
    <p>Prices are indicative; final quote is shared by our travel desk.</p>
  </div>
</footer>`,
    },
  },
];

export const BLANK_TEMPLATE: WebsiteTemplate = {
  id: "blank",
  name: "Blank canvas",
  tagline: "Start from scratch",
  description:
    "An empty canvas with a simple hero. Drag sections from the left panel and drop packages or forms wherever you want them.",
  swatch: ["#0f172a", "#e2e8f0"],
  simple: {
    headline: "Holidays planned by people who travel",
    subheadline:
      "Pick a package, tell us your dates and our travel desk will send a personalised plan.",
    about: "",
    accent: "#0f766e",
    heroImage: "",
  },
  builder: {
    css: `.bl-hero{padding:96px 0;background:linear-gradient(135deg,#0f766e 0%,#0f172a 100%);color:#fff}
.bl-hero-in{max-width:720px}
.bl-hero h1{margin-top:14px;font-size:48px;line-height:1.08;letter-spacing:-.03em;font-weight:700}
.bl-hero p{margin-top:18px;font-size:16px;line-height:1.7;color:rgba(255,255,255,.85)}
.bl-hero .tw-eyebrow{color:rgba(255,255,255,.7)}`,
    html: `<section class="bl-hero" id="top">
  <div class="tw-wrap bl-hero-in">
    <p class="tw-eyebrow">Welcome</p>
    <h1>Your headline goes here</h1>
    <p>Add your own headline and intro, then drag sections from the left panel. Drop the Packages block anywhere to show your live web packages.</p>
  </div>
</section>`,
  },
};

export function templateById(id: string | undefined): WebsiteTemplate | undefined {
  return WEBSITE_TEMPLATES.find((entry) => entry.id === id);
}

/** Replaces the few dynamic tokens a template may use. */
export function applyTemplateTokens(html: string, companyName: string): string {
  return html
    .replace(/\{\{company\}\}/g, companyName || "Your travel company")
    .replace(/\{\{year\}\}/g, String(new Date().getFullYear()));
}

export function pageFromTemplate(page: WebsitePage, template: WebsiteTemplate): WebsitePage {
  return {
    ...page,
    templateId: template.id,
    headline: template.simple.headline,
    subheadline: template.simple.subheadline,
    about: template.simple.about,
    accent: template.simple.accent,
    heroImage: template.simple.heroImage,
    html: applyTemplateTokens(template.builder.html, page.companyName),
    css: `:root{--tw-accent:${template.simple.accent}}\n${template.builder.css}`,
  };
}
