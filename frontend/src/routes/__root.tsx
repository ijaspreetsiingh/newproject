import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  Navigate,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { Loader2 } from "lucide-react";

import { Shell } from "@/components/crm/Shell";
import { Chatbot } from "@/components/crm/Chatbot";
import { LeadDetailsProvider } from "@/components/crm/lead-details-host";
import { LiquidFilterDefs } from "@/components/ui/liquid-defs";
import { getSubdomain } from "@/lib/subdomain";
import { installGlassSheen } from "@/lib/glass-sheen";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider, useAuth } from "@/lib/api/auth";
import { RealtimeProvider } from "@/lib/api/realtime";
import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "travl.js CRM — Travel Agency CRM" },
      { name: "description", content: "Complete travel agency CRM: leads, follow-ups, itineraries, quotations, invoices, vouchers and bookings." },
      { name: "author", content: "Lovable" },
      { property: "og:title", content: "travl.js CRM — Travel Agency CRM" },
      { property: "og:description", content: "Complete travel agency CRM: leads, follow-ups, itineraries, quotations, invoices, vouchers and bookings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "theme-color", content: "#0f766e" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-title", content: "travl.js" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
      { rel: "icon", href: "/icon.svg", type: "image/svg+xml" },
      { rel: "apple-touch-icon", href: "/icon-192.png" },
      { rel: "manifest", href: "/manifest.webmanifest" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Applies the saved appearance (light · dark · liquid glass) before the
            first paint, so a reload never flashes the wrong theme. The retired
            `liquid-dark` value is folded into `dark` for devices that still have
            it in storage. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              '(function(){try{var r=document.documentElement,s=localStorage.getItem("trevion-theme"),g=localStorage.getItem("travl.glass.strength"),ok=(s==="light"||s==="dark"||s==="liquid"),m=!ok&&s==="liquid-dark"?"dark":ok?s:(window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"),dark=(m==="dark"),b=(g==="soft"||g==="standard"||g==="vivid")?g:"standard";r.dataset.appearance=m;delete r.dataset.tone;r.dataset.glass=b;r.classList.toggle("dark",dark);r.style.colorScheme=dark?"dark":"light"}catch(e){}})();',
          }}
        />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function AuthGate({ children, skipLoading = false }: { children: ReactNode; skipLoading?: boolean }) {
  const { status } = useAuth();

  if (status === "loading" && !skipLoading) {
    // Centered spinner while the session is confirmed.
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
      </div>
    );
  }

  return <>{children}</>;
}

/** Public/marketing pages render standalone — no CRM shell (sidebar/topbar). */
function isPublicPath(pathname: string): boolean {
  return (
    pathname === "/" ||
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname === "/landing" ||
    pathname === "/customer" ||
    pathname === "/customer-login" ||
    pathname === "/customer/login" ||
    pathname.startsWith("/f/") ||
    pathname.startsWith("/w/") ||
    pathname.startsWith("/superadmin") ||
    pathname.startsWith("/quote/") ||
    pathname.startsWith("/portal/") ||
    pathname.startsWith("/itinerary/") ||
    pathname === "/forgot-password" ||
    pathname === "/reset-password" ||
    pathname === "/verify-email" ||
    getSubdomain() !== null
  );
}

/**
 * The one CRM frame.
 *
 * Mounted here only: a page that wrapped itself in `Shell` rendered a second
 * sidebar/topbar for the length of a route transition, which read as a broken
 * page. `/` is always the public marketing site; the signed-in dashboard lives
 * at `/dashboard`.
 */
function AppFrame() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  if (isPublicPath(pathname)) {
    return <Outlet />;
  }
  return (
    <Shell>
      <Outlet />
    </Shell>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  // Only subscribe to whether the current route is public, not the full
  // pathname. A CRM-to-CRM navigation must not re-render the root providers
  // (and the assistant / shell wrappers) just because the path changed.
  const isPublicPage = useRouterState({
    select: (state) => isPublicPath(state.location.pathname),
  });

  // Liquid glass: the specular highlight follows the pointer. Mounted once for
  // every screen; the helper does nothing outside the liquid appearance.
  useEffect(() => installGlassSheen(), []);

  return (
    <QueryClientProvider client={queryClient}>
      {/* One hidden SVG defs block: the refraction map used by popovers,
          dialogs and toasts in liquid mode. */}
      <LiquidFilterDefs />
      <AuthProvider>
        <RealtimeProvider>
          {/* Handles logout → /landing, login → / redirect, and super admin routing */}
          <AuthRedirect />
          <AuthGate skipLoading={isPublicPage}>
            <LeadDetailsProvider>
              <AppFrame />
              {!isPublicPage && <Chatbot />}
            </LeadDetailsProvider>
          </AuthGate>
        </RealtimeProvider>
        <PwaRegistrar />
        <Toaster />
      </AuthProvider>
    </QueryClientProvider>
  );
}

/**
 * Installs the offline shell.
 *
 * Enabled in production builds only: in `vite dev` a service worker would cache
 * module URLs and hide hot updates behind a stale cache.
 */
function PwaRegistrar() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    if (!import.meta.env.PROD) {
      // In dev a previously registered production service worker can keep
      // serving an old JS/CSS bundle after edits. Remove it and its caches so
      // the page always reflects the current source.
      void navigator.serviceWorker
        .getRegistrations()
        .then((registrations) =>
          Promise.all(registrations.map((registration) => registration.unregister())),
        )
        .catch(() => undefined);
      if ("caches" in window) {
        void caches
          .keys()
          .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
          .catch(() => undefined);
      }
      return;
    }
    const timer = window.setTimeout(() => {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Offline support is an enhancement - the app keeps working without it.
      });
    }, 2000);
    return () => window.clearTimeout(timer);
  }, []);
  return null;
}

/** Sends an unauthenticated visitor to /login, and a signed-in one to the CRM. */
function AuthRedirect() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const isSuperAdminPage = pathname.startsWith("/superadmin");
  const { status } = useAuth();
  const isSubdomain = getSubdomain() !== null;
  const isPublic =
    isSubdomain ||
    pathname === "/" ||
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname === "/landing" ||
    pathname === "/customer" ||
    pathname === "/customer-login" ||
    pathname === "/customer/login" ||
    pathname.startsWith("/f/") ||
    pathname.startsWith("/w/") ||
    pathname.startsWith("/superadmin") ||
    pathname.startsWith("/quote/") ||
    pathname.startsWith("/portal/") ||
    pathname.startsWith("/itinerary/") ||
    pathname === "/forgot-password" ||
    pathname === "/reset-password" ||
    pathname === "/verify-email";
  const isSuperAdminLogin = pathname === "/superadmin/login";
  if (status === "anonymous" && !isPublic) {
    return <Navigate to="/login" />;
  }
  if (status === "anonymous" && isSuperAdminPage && !isSuperAdminLogin) {
    return <Navigate to="/superadmin/login" />;
  }
  if (status === "authenticated" && (pathname === "/login" || pathname === "/signup" || pathname === "/landing")) {
    return <Navigate to="/dashboard" />;
  }
  // Removed the redirect that sent authenticated users away from /superadmin/login,
  // because they might have been bounced back there after a failed isPlatformAdmin check.
  // The superadmin login page itself will decide whether to show a "you're already logged in" state.
  return null;
}
