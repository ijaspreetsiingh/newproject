/**
 * Supplier adapter registry.
 *
 * Adapters self-describe (key, schema, capabilities) and are looked up by the
 * key stored on `SupplierConnection`. Adding a supplier means writing an
 * adapter that implements `SupplierAdapter` and registering it here — no route
 * or UI change.
 */
import type { SupplierAdapter, SupplierProduct } from "./types";

const adapters = new Map<string, SupplierAdapter>();

export function registerAdapter(adapter: SupplierAdapter): void {
  const key = adapter.key.trim();
  if (!key) throw new Error("A supplier adapter must have a key");
  if (adapters.has(key)) {
    throw new Error(`A supplier adapter is already registered for "${key}"`);
  }
  adapters.set(key, adapter);
}

export function getAdapter(key: string): SupplierAdapter | undefined {
  return adapters.get(key);
}

export function hasAdapter(key: string): boolean {
  return adapters.has(key);
}

export function listAdapters(): SupplierAdapter[] {
  return [...adapters.values()];
}

export function adaptersForProduct(product: SupplierProduct): SupplierAdapter[] {
  return listAdapters().filter((adapter) =>
    adapter.capabilities.some((capability) => capability.product === product),
  );
}

// ─── Built-in adapters ───────────────────────────────────────────────────────
// Imported last so the modules above never depend on a concrete adapter.
import { amadeusFlightAdapter } from "./amadeus";
import { hotelbedsAdapter } from "./hotelbeds";
import { tboFlightAdapter } from "./tbo-flight";
import { tboHotelAdapter } from "./tbo-hotel";

registerAdapter(amadeusFlightAdapter);
registerAdapter(hotelbedsAdapter);
registerAdapter(tboFlightAdapter);
registerAdapter(tboHotelAdapter);
