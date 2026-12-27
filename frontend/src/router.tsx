import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  // One client per request: a module-level QueryClient leaks cached data between SSR requests.
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        // Reuse recently loaded screens when switching back so the page paints
        // from cache instead of flashing a loading state and refetching every time.
        staleTime: 30_000,
        gcTime: 5 * 60_000,
      },
    },
  });

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    // Preload the destination route (including its code-split component chunk)
    // as soon as the pointer/focus lands on a link, so the click itself only
    // has to swap the screen instead of waiting on a network round-trip.
    defaultPreload: "intent",
    defaultPreloadDelay: 0,
    // Lets Query own freshness; set caching defaults on the QueryClient, not the router.
    defaultPreloadStaleTime: 0,
  });

  return router;
};
