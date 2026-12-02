/**
 * First-paint placeholder for the signed-in workspace.
 *
 * The session is confirmed by a server round trip, so on a cold load there is
 * a moment where the app knows nothing yet. Rendering this instead of a blank
 * screen with a spinner keeps the layout stable and stops the app looking
 * broken for however long that round trip takes.
 */
export function WorkspaceSkeleton({ label = "Loading your workspace…" }: { label?: string }) {
  return (
    <div className="min-h-screen bg-background" role="status" aria-live="polite" aria-busy="true">
      <div className="flex min-h-screen">
        <aside className="hidden w-60 shrink-0 border-r border-border bg-card/40 p-4 lg:block">
          <div className="mb-6 h-6 w-24 animate-pulse rounded bg-muted" />
          <div className="space-y-2.5">
            {Array.from({ length: 9 }, (_, index) => (
              <div
                key={index}
                className="h-7 animate-pulse rounded bg-muted"
                style={{
                  animationDelay: `${index * 60}ms`,
                  width: index % 3 === 0 ? "85%" : "70%",
                }}
              />
            ))}
          </div>
        </aside>
        <main className="flex-1 p-4 sm:p-6">
          <div className="mb-6 flex items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="h-7 w-56 animate-pulse rounded bg-muted" />
              <div className="h-4 w-80 animate-pulse rounded bg-muted" />
            </div>
            <div className="h-9 w-32 animate-pulse rounded bg-muted" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => (
              <div
                key={index}
                className="h-24 animate-pulse rounded-lg border border-border bg-card"
              />
            ))}
          </div>
          <div className="mt-5 h-72 animate-pulse rounded-lg border border-border bg-card" />
          <span className="sr-only">{label}</span>
        </main>
      </div>
    </div>
  );
}
