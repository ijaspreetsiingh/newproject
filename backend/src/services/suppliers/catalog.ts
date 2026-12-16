/**
 * Catalogue of travel suppliers the workspace can connect.
 *
 * This is intentionally separate from the adapter registry: a supplier may be
 * listed (and its credentials collected) before its live adapter exists. The
 * UI marks those as "credentials only, live connector pending" rather than
 * pretending a test succeeded.
 */
import type { SupplierDefinition } from "./types";

const ENVIRONMENTS: SupplierDefinition["environments"] = ["sandbox", "production"];

export const SUPPLIER_CATALOG: SupplierDefinition[] = [
  {
    key: "tbo-flight",
    name: "TBO Flights",
    category: "flight",
    description:
      "TBO air API for domestic and international fares, PNR creation and ticketing.",
    products: ["FLIGHT"],
    environments: ENVIRONMENTS,
    credentialFields: [
      { key: "clientId", label: "Client ID", required: true, placeholder: "TBO client id" },
      { key: "username", label: "Username", required: true, placeholder: "TBO API username" },
      {
        key: "password",
        label: "Password",
        secret: true,
        required: true,
        type: "password",
        placeholder: "••••••••",
      },
      { key: "agencyCode", label: "Agency code / IATA", placeholder: "DEL123" },
      {
        key: "endUserIp",
        label: "End user IP",
        placeholder: "203.0.113.10",
        help: "TBO requires the public IP of the end user on authentication calls.",
      },
    ],
  },
  {
    key: "tbo-hotel",
    name: "TBO Hotels",
    category: "hotel",
    description: "TBO hotel search, pre-book, book and cancellation for Indian and overseas hotels.",
    products: ["HOTEL"],
    environments: ENVIRONMENTS,
    credentialFields: [
      { key: "clientId", label: "Client ID", required: true, placeholder: "TBO client id" },
      { key: "username", label: "Username", required: true, placeholder: "TBO API username" },
      {
        key: "password",
        label: "Password",
        secret: true,
        required: true,
        type: "password",
        placeholder: "••••••••",
      },
      { key: "agencyCode", label: "Agency code", placeholder: "Agency / branch code" },
    ],
  },
  {
    key: "amadeus",
    name: "Amadeus",
    category: "flight",
    description:
      "Amadeus Self-Service flight search and orders (ticketing needs an airline consolidator contract).",
    products: ["FLIGHT"],
    environments: ENVIRONMENTS,
    docsUrl: "https://developers.amadeus.com",
    credentialFields: [
      { key: "clientId", label: "API key", required: true, placeholder: "Amadeus API key" },
      {
        key: "clientSecret",
        label: "API secret",
        secret: true,
        required: true,
        type: "password",
        placeholder: "••••••••",
      },
      {
        key: "host",
        label: "Host",
        type: "select",
        options: ["https://test.api.amadeus.com", "https://api.amadeus.com"],
        help: "Leave as-is to use the host that matches the selected environment.",
      },
    ],
  },
  {
    key: "hotelbeds",
    name: "Hotelbeds",
    category: "hotel",
    description: "Hotelbeds hotel availability, checkrate, booking and cancellation.",
    products: ["HOTEL"],
    environments: ENVIRONMENTS,
    docsUrl: "https://developer.hotelbeds.com",
    credentialFields: [
      { key: "apiKey", label: "API key", required: true, placeholder: "Hotelbeds API key" },
      {
        key: "secret",
        label: "Secret",
        secret: true,
        required: true,
        type: "password",
        placeholder: "••••••••",
      },
      {
        key: "host",
        label: "Host",
        type: "select",
        options: ["https://api.test.hotelbeds.com", "https://api.hotelbeds.com"],
        help: "Leave as-is to use the host that matches the selected environment.",
      },
    ],
  },
];

const BY_KEY = new Map(SUPPLIER_CATALOG.map((definition) => [definition.key, definition]));

export function listSupplierDefinitions(): SupplierDefinition[] {
  return SUPPLIER_CATALOG;
}

export function getSupplierDefinition(key: string): SupplierDefinition | undefined {
  return BY_KEY.get(key);
}
