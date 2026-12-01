import { prisma } from "../lib/prisma";
import { MODULES } from "../domain/modules";
import { nextReference } from "../services/records";
import { writeFormsCollection, writeInventoryCollection } from "../services/table-datasets";
import { parseJson } from "../lib/utils";

/**
 * One-shot migration from the legacy `Organization.settings` JSON datasets to
 * the real tables introduced by this hardening pass:
 *
 *   crmItineraries  -> Record rows (moduleId = "itineraries")
 *   crmDeadlines    -> Record rows (moduleId = "deadlines")
 *   crmForms        -> FormDefinition rows
 *   crmInventory    -> InventoryItem rows (one collection per key)
 *
 * Run with:
 *   npm run migrate:legacy-datasets            # import everything, skip orgs already migrated
 *   npm run migrate:legacy-datasets -- --clean # wipe the target tables first for each org
 *   npm run migrate:legacy-datasets -- --org=<id>
 *
 * Idempotent: an organisation that already has itinerary/deadline records (or
 * form/inventory rows) is skipped unless --clean is given.
 */

const args = process.argv.slice(2);
const clean = args.includes("--clean");
const orgFilter = args.find((a) => a.startsWith("--org="))?.slice("--org=".length);

function settingsOf(org: { settings: string }): Record<string, unknown> {
  return parseJson<Record<string, unknown>>(org.settings ?? "{}", {});
}

async function migrateItineraries(organizationId: string, items: unknown[], cleanFlag: boolean) {
  const module = MODULES.find((m) => m.id === "itineraries")!;
  if (cleanFlag) {
    await prisma.record.deleteMany({ where: { organizationId, moduleId: "itineraries" } });
  } else {
    const existing = await prisma.record.count({ where: { organizationId, moduleId: "itineraries" } });
    if (existing > 0) {
      console.log(`  itineraries: ${existing} rows already present, skipping`);
      return;
    }
  }
  let created = 0;
  for (const raw of items) {
    if (!raw || typeof raw !== "object") continue;
    const item = raw as Record<string, unknown>;
    const reference =
      typeof item["ref"] === "string" && item["ref"].trim()
        ? String(item["ref"])
        : await nextReference(organizationId, module);
    await prisma.record.create({
      data: {
        organizationId,
        moduleId: "itineraries",
        reference,
        name: String(item["client"] ?? item["name"] ?? "Itinerary"),
        detail: String(item["subject"] ?? item["detail"] ?? ""),
        destination: String(item["dest"] ?? item["destination"] ?? ""),
        ownerName: String(item["createdBy"] ?? item["owner"] ?? ""),
        date: String(item["startDate"] ?? item["date"] ?? new Date().toISOString().slice(0, 10)),
        amount: Number(item["price"] ?? item["amount"] ?? 0),
        currency: "INR",
        status: String(item["status"] ?? "Draft"),
        pax: Number.isFinite(Number(item["pax"])) ? Number(item["pax"]) : null,
        email: String(item["email"] ?? ""),
        phone: String(item["phone"] ?? ""),
        notes: "",
        extra: JSON.stringify(item),
        meta: "{}",
      },
    });
    created += 1;
  }
  console.log(`  itineraries: imported ${created} of ${items.length}`);
}

async function migrateDeadlines(organizationId: string, items: unknown[], cleanFlag: boolean) {
  if (cleanFlag) {
    await prisma.record.deleteMany({ where: { organizationId, moduleId: "deadlines" } });
  } else {
    const existing = await prisma.record.count({ where: { organizationId, moduleId: "deadlines" } });
    if (existing > 0) {
      console.log(`  deadlines: ${existing} rows already present, skipping`);
      return;
    }
  }
  let created = 0;
  for (const raw of items) {
    if (!raw || typeof raw !== "object") continue;
    const item = raw as Record<string, unknown>;
    const due = String(item["due"] ?? item["date"] ?? new Date().toISOString().slice(0, 10));
    await prisma.record.create({
      data: {
        organizationId,
        moduleId: "deadlines",
        reference: String(item["id"] ?? ""),
        name: String(item["lead"] ?? item["name"] ?? "Deadline"),
        detail: String(item["title"] ?? item["detail"] ?? "Deadline"),
        destination: "",
        ownerName: String(item["assigned"] ?? item["owner"] ?? "Unassigned"),
        date: due.slice(0, 10),
        amount: 0,
        currency: "",
        status: String(item["status"] ?? "Pending"),
        notes: String(item["notes"] ?? ""),
        source: String(item["reason"] ?? item["source"] ?? ""),
        extra: JSON.stringify({ due, reason: item["reason"], notes: item["notes"] }),
        meta: "{}",
      },
    });
    created += 1;
  }
  console.log(`  deadlines: imported ${created} of ${items.length}`);
}

async function migrateForms(organizationId: string, forms: unknown[], cleanFlag: boolean) {
  if (cleanFlag) {
    await prisma.formDefinition.deleteMany({ where: { organizationId } });
  }
  const existing = await prisma.formDefinition.count({ where: { organizationId } });
  if (!cleanFlag && existing > 0) {
    console.log(`  forms: ${existing} rows already present, skipping`);
    return;
  }
  const version = await writeFormsCollection(organizationId, forms, null);
  console.log(`  forms: imported ${forms.length} (version ${version})`);
}

async function migrateInventory(organizationId: string, inventory: Record<string, unknown>, cleanFlag: boolean) {
  const collections = Object.keys(inventory).filter(
    (key) =>
      Array.isArray(inventory[key]) &&
      !key.startsWith("_") &&
      !key.endsWith("_trash"),
  );
  for (const collection of collections) {
    const items = inventory[collection] as unknown[];
    if (cleanFlag) {
      await prisma.inventoryItem.deleteMany({ where: { organizationId, collection } });
    } else {
      const existing = await prisma.inventoryItem.count({ where: { organizationId, collection } });
      if (existing > 0) {
        console.log(`  inventory.${collection}: ${existing} rows already present, skipping`);
        continue;
      }
    }
    const version = await writeInventoryCollection(organizationId, collection, items, null);
    console.log(`  inventory.${collection}: imported ${items.length} (version ${version})`);
  }
}

async function main() {
  const orgs = await prisma.organization.findMany({
    where: orgFilter ? { id: orgFilter } : {},
    select: { id: true, name: true, settings: true },
  });
  console.log(`Migrating legacy datasets for ${orgs.length} organisation(s)…`);
  for (const org of orgs) {
    console.log(`\n[${org.id}] ${org.name}`);
    const settings = settingsOf(org);
    // crmItineraries may be stored as an array or as { itineraries: [...] }.
    const itinItems = Array.isArray(settings["crmItineraries"])
      ? (settings["crmItineraries"] as unknown[])
      : Array.isArray((settings["crmItineraries"] as { itineraries?: unknown[] })?.itineraries)
        ? ((settings["crmItineraries"] as { itineraries: unknown[] }).itineraries)
        : [];

    const deadlinesRaw = settings["crmDeadlines"];
    const deadlineItems = Array.isArray(deadlinesRaw)
      ? deadlinesRaw
      : Array.isArray((deadlinesRaw as { deadlines?: unknown[] })?.deadlines)
        ? ((deadlinesRaw as { deadlines: unknown[] }).deadlines)
        : [];

    const formsRaw = settings["crmForms"];
    const forms = Array.isArray(formsRaw)
      ? formsRaw
      : Array.isArray((formsRaw as { forms?: unknown[] })?.forms)
        ? ((formsRaw as { forms: unknown[] }).forms)
        : [];

    const inventoryRaw = settings["crmInventory"];
    const inventory =
      inventoryRaw && typeof inventoryRaw === "object" && !Array.isArray(inventoryRaw)
        ? (inventoryRaw as Record<string, unknown>)
        : {};

    if (itinItems.length) await migrateItineraries(org.id, itinItems, clean);
    else console.log("  itineraries: nothing to migrate");

    if (deadlineItems.length) await migrateDeadlines(org.id, deadlineItems, clean);
    else console.log("  deadlines: nothing to migrate");

    if (forms.length) await migrateForms(org.id, forms, clean);
    else console.log("  forms: nothing to migrate");

    if (Object.keys(inventory).length) await migrateInventory(org.id, inventory, clean);
    else console.log("  inventory: nothing to migrate");
  }
  console.log("\nDone.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
