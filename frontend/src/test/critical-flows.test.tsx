/**
 * The revenue path, driven through the hooks the screens actually use.
 *
 * A travel agency earns money one way: a lead becomes a quotation, the
 * quotation becomes a booking, and the booking produces an invoice. Each step
 * is stored as a workspace record, so these tests pin the module ids and the
 * `POST /workspace/:moduleId/records` wiring for all four — the exact thing the
 * audit found missing on half the screens.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Mock } from "vitest";

import { API_BASE_URL } from "@/lib/api/client";
import { useCreateRecord, useUpdateRecord } from "@/lib/api/hooks";

type FetchFn = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

function storedRecord(moduleId: string, id: string): Response {
  return new Response(
    JSON.stringify({
      success: true,
      data: { id, moduleId, name: "Ravi Sharma", reference: "L-1001" },
    }),
    { status: 200, headers: { "content-type": "application/json" } },
  );
}

function sentUrl(mock: Mock<FetchFn>, index: number): string {
  return String(mock.mock.calls[index]?.[0] ?? "");
}

function sentMethod(mock: Mock<FetchFn>, index: number): string {
  return String(mock.mock.calls[index]?.[1]?.method ?? "GET");
}

function sentBody(mock: Mock<FetchFn>, index: number): unknown {
  const init = mock.mock.calls[index]?.[1];
  return init?.body ? JSON.parse(String(init.body)) : undefined;
}

function renderWithQueryClient<T>(hook: () => T) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(hook, { wrapper });
}

describe("critical revenue flows", () => {
  beforeEach(() => {
    // Writes echo the CSRF cookie; give the client one so it does not have to
    // fetch a token first (that path is covered by api-client.test.ts).
    document.cookie = "csrf_token=test-csrf";
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("creates a lead", async () => {
    const fetchMock = vi.fn<FetchFn>().mockResolvedValue(storedRecord("leads", "lead_1"));
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderWithQueryClient(() => useCreateRecord("leads"));
    const created = await result.current.mutateAsync({ name: "Ravi Sharma", destination: "Bali" });

    expect(created).toMatchObject({ id: "lead_1", moduleId: "leads" });
    expect(sentMethod(fetchMock, 0)).toBe("POST");
    expect(sentUrl(fetchMock, 0)).toBe(`${API_BASE_URL}/workspace/leads/records`);
    expect(sentBody(fetchMock, 0)).toEqual({ name: "Ravi Sharma", destination: "Bali" });
  });

  it("creates a quotation for that lead", async () => {
    const fetchMock = vi.fn<FetchFn>().mockResolvedValue(storedRecord("quotations", "quote_1"));
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderWithQueryClient(() => useCreateRecord("quotations"));
    const created = await result.current.mutateAsync({ name: "Bali 5N/6D", amount: 120000 });

    expect(created).toMatchObject({ id: "quote_1", moduleId: "quotations" });
    expect(sentMethod(fetchMock, 0)).toBe("POST");
    expect(sentUrl(fetchMock, 0)).toBe(`${API_BASE_URL}/workspace/quotations/records`);
  });

  it("creates a booking with its amount", async () => {
    const fetchMock = vi.fn<FetchFn>().mockResolvedValue(storedRecord("bookings", "booking_1"));
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderWithQueryClient(() => useCreateRecord("bookings"));
    const created = await result.current.mutateAsync({ name: "Sharma — Bali", amount: 120000 });

    expect(created).toMatchObject({ id: "booking_1", moduleId: "bookings" });
    expect(sentUrl(fetchMock, 0)).toBe(`${API_BASE_URL}/workspace/bookings/records`);
  });

  it("updates a booking", async () => {
    const fetchMock = vi.fn<FetchFn>().mockResolvedValue(storedRecord("bookings", "booking_1"));
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderWithQueryClient(() => useUpdateRecord("bookings"));
    await result.current.mutateAsync({ id: "booking_1", input: { status: "Confirmed" } });

    expect(sentMethod(fetchMock, 0)).toBe("PATCH");
    expect(sentUrl(fetchMock, 0)).toBe(`${API_BASE_URL}/workspace/bookings/records/booking_1`);
    expect(sentBody(fetchMock, 0)).toEqual({ status: "Confirmed" });
  });

  it("creates the invoice from the booking", async () => {
    const fetchMock = vi.fn<FetchFn>().mockResolvedValue(storedRecord("finance", "invoice_1"));
    vi.stubGlobal("fetch", fetchMock);

    // Invoices live in the finance module, under its Invoices tab.
    const { result } = renderWithQueryClient(() => useCreateRecord("finance"));
    const created = await result.current.mutateAsync({
      name: "INV — Sharma",
      amount: 120000,
      tab: "Invoices",
    });

    expect(created).toMatchObject({ id: "invoice_1", moduleId: "finance" });
    expect(sentUrl(fetchMock, 0)).toBe(`${API_BASE_URL}/workspace/finance/records`);
    expect(sentBody(fetchMock, 0)).toEqual({
      name: "INV — Sharma",
      amount: 120000,
      tab: "Invoices",
    });
  });
});
