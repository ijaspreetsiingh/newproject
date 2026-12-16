import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Eye, EyeOff, LoaderCircle, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { errorMessage, useAuth } from "@/lib/api/auth";

export const Route = createFileRoute("/superadmin_/login")({
  head: () => ({
    title: "Super Admin Sign in — travl.js Platform",
    meta: [{ name: "description", content: "Sign in to the Travel CRM platform super admin console." }],
  }),
  component: SuperAdminLogin,
});

function SuperAdminLogin() {
  const navigate = useNavigate();
  const { login, logout } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const me = await login(email.trim(), password);
      if (!me?.user?.isPlatformAdmin) {
        // The person signed in successfully but isn't a platform admin.
        // Sign them out immediately so the stale session cookie doesn't
        // persist and confuse the app — then surface a clear error.
        await logout().catch(() => undefined);
        setError("This account is not a platform super admin. Use the workspace login instead.");
        return;
      }
      toast.success("Welcome back, Super Admin.");
      await navigate({ to: "/superadmin" });
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6">
      <div className="w-full max-w-md">
        <div className="mb-8 flex items-center gap-2">
          <ShieldCheck className="h-6 w-6 text-primary" />
          <h1 className="text-xl font-semibold tracking-tight">travl.js Platform</h1>
        </div>
        <h2 className="mb-1 text-2xl font-bold">Super Admin</h2>
        <p className="mb-6 text-sm text-muted-foreground">
          Manage customer workspaces, plans and billing.
        </p>
        <form className="space-y-5" onSubmit={submit}>
          <div>
            <label htmlFor="email" className="mb-2 block text-sm font-medium text-foreground">
              Email
            </label>
            <Input
              id="email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="superadmin@traveldesk.io"
              className="w-full"
              disabled={busy}
            />
          </div>
          <div className="relative">
            <label htmlFor="password" className="mb-2 block text-sm font-medium text-foreground">
              Password
            </label>
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
              className="w-full pr-12"
              disabled={busy}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute inset-y-0 right-0 pr-3 flex items-center"
            >
              {showPassword ? <EyeOff className="h-4 w-4 text-muted-foreground" /> : <Eye className="h-4 w-4 text-muted-foreground" />}
            </button>
          </div>
          {error && (
            <p className="mb-4 text-sm text-destructive">{error}</p>
          )}
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? <LoaderCircle className="h-4 w-4 animate-spin mr-2" /> : null} Sign in
          </Button>
        </form>
        <p className="mt-6 text-xs text-center text-muted-foreground">
          Not a super admin?{" "}
          <Link
            to="/login"
            className="text-primary underline hover:text-primary/80"
          >
            Sign in to your workspace
          </Link>
        </p>
      </div>
    </div>
  );
}
