import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Building2,
  Pencil,
  Plus,
  Trash2,
  Landmark,
  Percent,
  Image as ImageIcon,
  GitBranch,
  Users,
  UserCheck,
  CalendarClock,
} from "lucide-react";
import { toast } from "sonner";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useBranches, useCurrentOrganization, useModuleStats, useMembers, useUpdateOrganization } from "@/lib/api/hooks";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/auth";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Card,
  FormDrawer,
  IconBtn,
  PageHeader,
  Pill,
  Stat,
  Stats,
  meta,
} from "@/components/crm/kit";

export const Route = createFileRoute("/about-company")({
  head: () =>
    meta("Company Profile", "Company profile, bank accounts, tax details and branding settings."),
  component: AboutCompany,
});

const ic =
  "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";

type Bank = { id: string; name: string; accountNumber: string; ifsc: string; branch: string };

function AboutCompany() {
  const organizationQuery = useCurrentOrganization();
  const branchesQuery = useBranches();
  const membersQuery = useMembers();
  const customersStats = useModuleStats("customers");
  const updateOrganization = useUpdateOrganization();
  const organization = organizationQuery.data ?? {};
  const settings = (organization["settings"] && typeof organization["settings"] === "object" ? organization["settings"] : {}) as Record<string, unknown>;
  const details = (settings["aboutCompany"] && typeof settings["aboutCompany"] === "object" ? settings["aboutCompany"] : {}) as Record<string, unknown>;
  const company = {
    name: String(organization["name"] || organization["legalName"] || ""),
    legalName: String(organization["legalName"] || organization["name"] || ""),
    industry: String(details["industry"] ?? ""), gstin: String(organization["gstin"] ?? ""),
    pan: String(details["pan"] ?? ""), cin: String(details["cin"] ?? ""),
    website: String(details["website"] ?? ""), phone: String(organization["phone"] ?? ""),
    email: String(organization["supportEmail"] ?? ""), address: String(organization["address"] ?? ""),
    city: String(details["city"] ?? ""), state: String(details["state"] ?? ""),
    pincode: String(details["pincode"] ?? ""), country: String(details["country"] ?? "India"),
    currency: String(organization["currency"] ?? "INR"),
    financialYear: String(organization["financialYear"] ?? "April – March"),
    timezone: String(organization["timezone"] ?? "Asia/Kolkata"),
    logoUrl: String(organization["logoUrl"] ?? ""),
    brandColor: String(organization["brandColor"] ?? ""),
  };
  const saveCompany = (values: Record<string, string>) => {
    updateOrganization.mutate({
      name: values["Company Name"], legalName: values["Legal Name"] || values["Company Name"], gstin: values["GSTIN"],
      phone: values["Phone"], supportEmail: values["Email"], address: values["Address"],
      currency: values["Currency"], financialYear: values["Financial Year"], timezone: values["Time Zone"],
      logoUrl: values["Logo URL"], brandColor: values["Brand colour"],
      settings: { aboutCompany: { ...details, industry: values["Industry"], pan: values["PAN"], cin: values["CIN"], website: values["Website"], city: values["City"], state: values["State"], pincode: values["Pincode"], country: values["Country"] } },
    }, { onSuccess: () => toast.success("Company profile saved to the workspace"), onError: (error) => toast.error(errorMessage(error)) });
  };
  return (
    <div>
      {organizationQuery.isLoading && <p className="mb-3 text-sm text-muted-foreground">Loading company profile from the workspace…</p>}
      {organizationQuery.isError && <p role="alert" className="mb-3 text-sm text-destructive">Could not load company profile: {errorMessage(organizationQuery.error)}</p>}
      <PageHeader
        title="Company Profile"
        subtitle="Canonical workspace profile: company details, regional defaults, branding, bank accounts and tax settings."
      />

      <div className="mb-5 rounded-[18px] border border-border/80 bg-card p-5 shadow-card">
        <div className="flex flex-wrap items-start gap-4">
          <div
            className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-brand text-white"
            style={/^#[0-9a-f]{6}$/i.test(company.brandColor) ? { backgroundColor: company.brandColor } : undefined}
          >
            {company.logoUrl ? (
              <img className="h-full w-full object-contain" src={company.logoUrl} alt="Company logo" />
            ) : (
              <Building2 className="h-8 w-8" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-foreground">{company.name || "Company profile not set"}</h2>
              {company.industry && <Pill tone="blue">{company.industry}</Pill>}
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{company.address}</p>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
              <span>{company.phone}</span>
              <span>{company.email}</span>
              <span>{company.website}</span>
            </div>
          </div>
          <FormDrawer
            title="Edit Company"
            submit="Save Company"
            trigger={
              <Button size="sm" variant="outline">
                <Pencil className="h-3.5 w-3.5" />
                Edit Company
              </Button>
            }
            sections={[
              {
                title: "Company Details",
                fields: [
                  { label: "Company Name", value: company.name },
                  { label: "Legal Name", value: company.legalName },
                  { label: "Industry", value: company.industry },
                  { label: "GSTIN", value: company.gstin },
                  { label: "PAN", value: company.pan },
                  { label: "CIN", value: company.cin, full: true },
                  { label: "Website", value: company.website },
                  { label: "Phone", value: company.phone },
                  { label: "Email", type: "email", value: company.email },
                ],
              },
              {
                title: "Registered Address",
                fields: [
                  { label: "Address", type: "textarea", value: company.address, full: true },
                  { label: "City", value: company.city },
                  { label: "State", value: company.state },
                  { label: "Pincode", value: company.pincode },
                  {
                    label: "Country",
                    type: "select",
                    value: company.country, options: ["India", "United Arab Emirates", "Singapore"],
                  },
                ],
              },
              {
                title: "Regional & Branding",
                fields: [
                  {
                    label: "Currency",
                    type: "select",
                    value: company.currency, options: ["INR", "USD", "AED", "EUR"],
                  },
                  { label: "Financial Year", value: company.financialYear },
                  {
                    label: "Time Zone",
                    type: "select",
                    value: company.timezone, options: ["Asia/Kolkata", "Asia/Dubai", "Asia/Singapore", "UTC"],
                  },
                  { label: "Logo URL", value: company.logoUrl, placeholder: "https://…/logo.png", full: true },
                  { label: "Brand colour", value: company.brandColor, placeholder: "#2f5c50", full: true },
                ],
              },
            ]}
            onSubmit={saveCompany}
          />
        </div>
        <div className="mt-4 grid gap-3 border-t pt-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["GSTIN", company.gstin],
            ["Currency", company.currency],
            ["Financial Year", company.financialYear],
            ["Time Zone", company.timezone],
          ].map(([k, v]) => (
            <div key={k}>
              <p className="text-xs text-muted-foreground">{k}</p>
              <p className="text-sm font-medium text-foreground">{v}</p>
            </div>
          ))}
        </div>
      </div>

      <Stats>
        <Stat label="Branches" value={branchesQuery.data?.length ?? 0} icon={<GitBranch className="h-5 w-5" />} />
        <Stat label="Total Staff" value={membersQuery.data?.length ?? 0} icon={<Users className="h-5 w-5" />} tone="violet" />
        <Stat
          label="Total Customers"
          value={customersStats.data?.total ?? 0}
          icon={<UserCheck className="h-5 w-5" />}
          tone="green"
        />
        <Stat
          label="Years in Business"
          value={organization["createdAt"] ? Math.max(0, new Date().getFullYear() - new Date(String(organization["createdAt"])).getFullYear()) : 0}
          icon={<CalendarClock className="h-5 w-5" />}
          tone="orange"
        />
      </Stats>

      <div className="grid gap-4 lg:grid-cols-2">
        <BankAccounts />
        <TaxGST />
        <Branding />
      </div>
    </div>
  );
}

function BankAccounts() {
  const queryClient = useQueryClient();
  const banksQuery = useQuery({ queryKey: ["organization", "bank-accounts"], queryFn: () => api.get<Bank[]>("/organizations/current/bank-accounts") });
  const banks = banksQuery.data ?? [];
  const remove = async (bank: Bank) => {
    try { await api.delete(`/organizations/current/bank-accounts/${bank.id}`); await queryClient.invalidateQueries({ queryKey: ["organization", "bank-accounts"] }); toast.success(`${bank.name} account removed`); }
    catch (error) { toast.error(errorMessage(error)); }
  };
  return (
    <Card
      title="Bank Accounts"
      actions={
        <AddBankDialog
          onAdd={async (b) => {
            try { await api.post("/organizations/current/bank-accounts", b); await queryClient.invalidateQueries({ queryKey: ["organization", "bank-accounts"] }); toast.success("Bank account added"); return true; }
            catch (error) { toast.error(errorMessage(error)); return false; }
          }}
        />
      }
    >
      <div className="space-y-2">
        {banksQuery.isLoading && <p className="py-4 text-center text-sm text-muted-foreground">Loading saved bank accounts…</p>}
        {banksQuery.isError && <p role="alert" className="py-4 text-center text-sm text-destructive">Could not load bank accounts: {errorMessage(banksQuery.error)}</p>}
        {banks.map((b) => (
          <div key={b.id} className="flex items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-success-soft text-success">
              <Landmark className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-foreground">{b.name}</p>
              <p className="text-xs text-muted-foreground">
                A/C {b.accountNumber} · IFSC {b.ifsc}
              </p>
              <p className="text-xs text-muted-foreground">{b.branch}</p>
            </div>
            <IconBtn title="Remove account" onClick={() => void remove(b)}>
              <Trash2 className="h-3.5 w-3.5" />
            </IconBtn>
          </div>
        ))}
        {banks.length === 0 && (
          <p className="py-6 text-center text-sm text-muted-foreground">No bank accounts added.</p>
        )}
      </div>
    </Card>
  );
}

function AddBankDialog({ onAdd }: { onAdd: (b: Omit<Bank, "id">) => Promise<boolean> }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [acc, setAcc] = useState("");
  const [ifsc, setIfsc] = useState("");
  const [branch, setBranch] = useState("");
  const [saving, setSaving] = useState(false);
  const reset = () => {
    setName("");
    setAcc("");
    setIfsc("");
    setBranch("");
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="h-4 w-4" />
          Add Bank
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add Bank Account</DialogTitle>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">Bank Name</span>
            <input
              className={ic}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Bank Name"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">
              Account Number
            </span>
            <input
              className={ic}
              value={acc}
              onChange={(e) => setAcc(e.target.value)}
              placeholder="Account Number"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">IFSC Code</span>
            <input
              className={ic}
              value={ifsc}
              onChange={(e) => setIfsc(e.target.value)}
              placeholder="IFSC Code"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">Branch</span>
            <input
              className={ic}
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              placeholder="Branch"
            />
          </label>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            disabled={saving || !name || !acc}
            onClick={async () => {
              setSaving(true);
              try {
                const saved = await onAdd({ name, accountNumber: acc, ifsc, branch });
                if (!saved) return;
                reset();
                setOpen(false);
              } finally { setSaving(false); }
            }}
          >
            {saving ? "Saving…" : "Save"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function TaxGST() {
  const organizationQuery = useCurrentOrganization();
  const updateOrganization = useUpdateOrganization();
  const settings = (organizationQuery.data?.["settings"] && typeof organizationQuery.data["settings"] === "object" ? organizationQuery.data["settings"] : {}) as Record<string, unknown>;
  const tax = (settings["tax"] && typeof settings["tax"] === "object" ? settings["tax"] : {}) as Record<string, unknown>;
  const [mode, setMode] = useState(String(tax["mode"] ?? "CGST + SGST"));
  const [placeOfSupply, setPlaceOfSupply] = useState(String(tax["placeOfSupply"] ?? ""));
  const [hsn, setHsn] = useState(String(tax["hsn"] ?? ""));
  useEffect(() => { setMode(String(tax["mode"] ?? "CGST + SGST")); setPlaceOfSupply(String(tax["placeOfSupply"] ?? "")); setHsn(String(tax["hsn"] ?? "")); }, [tax["mode"], tax["placeOfSupply"], tax["hsn"]]);
  return (
    <Card title="Tax & GST Summary">
      <div className="space-y-3">
        <div className="flex justify-between border-b py-2 text-sm">
          <span className="text-muted-foreground">GSTIN</span>
          <span className="font-medium">{String(organizationQuery.data?.["gstin"] ?? "—")}</span>
        </div>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">
            Default Tax Mode
          </span>
          <select className={ic} value={mode} onChange={(e) => setMode(e.target.value)}>
            {["CGST + SGST", "IGST"].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">
            Place of Supply
          </span>
          <input className={ic} value={placeOfSupply} onChange={(event) => setPlaceOfSupply(event.target.value)} placeholder="State name or GST state code" />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">
            Default HSN / SAC
          </span>
          <input className={ic} value={hsn} onChange={(event) => setHsn(event.target.value)} placeholder="HSN / SAC code" />
        </label>
        <div className="flex items-center gap-2 rounded-lg bg-info-soft p-3 text-xs text-primary">
          <Percent className="h-4 w-4" />
          Invoices are taxed as {mode === "IGST" ? "IGST 5%" : "CGST 2.5% + SGST 2.5%"} by default.
        </div>
        <Button className="w-full" disabled={updateOrganization.isPending} onClick={() => updateOrganization.mutate({ settings: { tax: { mode, placeOfSupply, hsn } } }, { onSuccess: () => toast.success("Tax & GST settings saved to the workspace"), onError: (error) => toast.error(errorMessage(error)) })}>
          Save
        </Button>
      </div>
    </Card>
  );
}

function Branding() {
  const organizationQuery = useCurrentOrganization();
  const updateOrganization = useUpdateOrganization();
  const orgSettings = (organizationQuery.data?.["settings"] && typeof organizationQuery.data["settings"] === "object" ? organizationQuery.data["settings"] : {}) as Record<string, unknown>;
  const branding = (orgSettings["branding"] && typeof orgSettings["branding"] === "object" ? orgSettings["branding"] : {}) as Record<string, unknown>;
  const [terms, setTerms] = useState(String(branding["terms"] ?? ""));
  const [signature, setSignature] = useState(String(branding["emailSignature"] ?? ""));
  const logoUrl = String(organizationQuery.data?.["logoUrl"] ?? "");
  useEffect(() => { setTerms(String(branding["terms"] ?? "")); setSignature(String(branding["emailSignature"] ?? "")); }, [branding["terms"], branding["emailSignature"]]);
  return (
    <Card title="Branding">
      <div className="space-y-3">
        <div className="flex items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3">
          <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-brand text-white">
            {logoUrl ? <img className="h-full w-full object-contain" src={logoUrl} alt="Company logo" /> : <ImageIcon className="h-6 w-6" />}
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-foreground">Company Logo</p>
            <p className="text-xs text-muted-foreground">PNG or SVG, recommended 256 × 256px</p>
          </div>
          <FormDrawer
            title="Change Company Logo"
            submit="Save Logo"
            trigger={
              <Button size="sm" variant="outline">
                Change Logo
              </Button>
            }
            sections={[
              {
                title: "Logo URL",
                fields: [
                  {
                    label: "HTTPS Logo URL",
                    type: "text",
                    placeholder: "https://example.com/logo.png",
                    required: true,
                    value: logoUrl,
                  },
                ],
              },
            ]}
            onSubmit={(values) => {
              const url = (values["HTTPS Logo URL"] ?? "").trim();
              if (!url) throw new Error("Logo URL is required");
              if (!/^https:\/\//i.test(url)) throw new Error("Logo URL must start with https://");
              return new Promise<void>((resolve, reject) => {
                updateOrganization.mutate(
                  { logoUrl: url },
                  {
                    onSuccess: () => { resolve(); },
                    onError: (error) => reject(error),
                  },
                );
              });
            }}
          />
        </div>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">
            Email Signature
          </span>
          <textarea
            rows={3}
            className="w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
            value={signature}
            onChange={(event) => setSignature(event.target.value)}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">
            Invoice / Voucher Footer Terms
          </span>
          <textarea
            rows={3}
            className="w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
            value={terms}
            onChange={(e) => setTerms(e.target.value)}
          />
        </label>
        <Button className="w-full" disabled={updateOrganization.isPending} onClick={() => updateOrganization.mutate({ settings: { branding: { ...branding, terms, emailSignature: signature } } }, { onSuccess: () => toast.success("Branding settings saved to the workspace"), onError: (error) => toast.error(errorMessage(error)) })}>
          Save
        </Button>
      </div>
    </Card>
  );
}
