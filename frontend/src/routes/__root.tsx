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

import { Shell } from "@/components/crm/Shell";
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
      { title: "Trevion CRM — Travel Agency CRM" },
      { name: "description", content: "Complete travel agency CRM: leads, follow-ups, itineraries, quotations, invoices, vouchers and bookings." },
      { name: "author", content: "Lovable" },
      { property: "og:title", content: "Trevion CRM — Travel Agency CRM" },
      { property: "og:description", content: "Complete travel agency CRM: leads, follow-ups, itineraries, quotations, invoices, vouchers and bookings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function AuthGate({ children }: { children: ReactNode }) {
  const { status } = useAuth();

  if (status === "loading") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-muted border-t-primary" />
        <p className="text-sm text-muted-foreground">Connecting to your workspace…</p>
      </div>
    );
  }

  return <>{children}</>;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  // Public/marketing pages render standalone — no CRM shell (sidebar/topbar) around them.
  const isPublicPage =
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname === "/landing" ||
    pathname.startsWith("/f/") ||
    pathname.startsWith("/w/") ||
    pathname.startsWith("/superadmin");

  const isSuperAdminPage = pathname.startsWith("/superadmin");

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RealtimeProvider>
          {/* Handles logout → /landing, login → / redirect, and super admin routing */}
          <AuthRedirect pathname={pathname} isSuperAdminPage={isSuperAdminPage} />
          <AuthGate>
            {isPublicPage ? <Outlet /> : <Shell><Outlet /></Shell>}
          </AuthGate>
        </RealtimeProvider>
        <Toaster />
      </AuthProvider>
    </QueryClientProvider>
  );
}

/** Sends an unauthenticated visitor to /landing, and a signed-in one away from it. */
function AuthRedirect({ pathname, isSuperAdminPage }: { pathname: string; isSuperAdminPage: boolean }) {
  const { status } = useAuth();
  const isPublic =
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname === "/landing" ||
    pathname.startsWith("/f/") ||
    pathname.startsWith("/w/") ||
    pathname.startsWith("/superadmin");
  const isSuperAdminLogin = pathname === "/superadmin/login";
  if (status === "anonymous" && !isPublic) {
    return <Navigate to="/login" />;
  }
  if (status === "anonymous" && isSuperAdminPage && !isSuperAdminLogin) {
    return <Navigate to="/superadmin/login" />;
  }
  if (status === "authenticated" && (pathname === "/login" || pathname === "/signup")) {
    return <Navigate to="/" />;
  }
  if (status === "authenticated" && isSuperAdminLogin) {
    return <Navigate to="/superadmin" />;
  }
  return null;
}
