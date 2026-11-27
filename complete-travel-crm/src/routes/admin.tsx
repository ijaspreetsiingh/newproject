import { Navigate, createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/admin")({
  component: AdminRedirect,
});

function AdminRedirect() {
  return <Navigate to="/superadmin" replace />;
}
