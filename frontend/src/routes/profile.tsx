import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Camera, KeyRound, Mail, MapPin, Phone, Save, Shield, ShieldCheck, User } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api/client";
import { useChangeMyPassword, useMe, useUpdateMyProfile } from "@/lib/api/hooks";
import {
  AutosaveIndicator,
  Card,
  DescriptionList,
  meta,
  NativeSelect,
  PageHeader,
  Pill,
  Stat,
  Stats,
  TabBar,
  useAutosave,
} from "@/components/crm/kit";

export const Route = createFileRoute("/profile")({
  head: () => meta("My Profile", "View and edit your profile, password and preferences."),
  component: Profile,
});

type ProfileData = {
  name: string;
  email: string;
  phone: string;
  role: string;
  department: string;
  location: string;
  bio: string;
  avatar: string;
  language: string;
  timezone: string;
  theme: string;
  twoFactor: boolean;
};

const INITIAL: ProfileData = {
  name: "BD Admin 3",
  email: "admin@treviontravels.com",
  phone: "+91 98765 00000",
  role: "Company Admin",
  department: "Administration",
  location: "New Delhi, India",
  bio: "Company administrator managing sales, operations and finance.",
  avatar: "BD",
  language: "English",
  timezone: "Asia/Kolkata (IST)",
  theme: "System",
  twoFactor: true,
};

function Profile() {
  const [tab, setTab] = useState<"Overview" | "Edit Profile" | "Security" | "Preferences">("Overview");
  const me = useMe();
  const updateMyProfile = useUpdateMyProfile();
  const changeMyPassword = useChangeMyPassword();
  const EMPTY_PROFILE: ProfileData = {
    name: "", email: "", phone: "", role: "", department: "", location: "", bio: "", avatar: "", language: "English", timezone: "Asia/Kolkata (IST)", theme: "System", twoFactor: false,
  };
  const [profile, setProfile] = useState<ProfileData>(EMPTY_PROFILE);
  const [draft, setDraft] = useState<ProfileData>(EMPTY_PROFILE);
  const [passwords, setPasswords] = useState({ current: "", next: "", confirm: "" });
  const [twoFaStatus, setTwoFaStatus] = useState<{ enabled: boolean; required: boolean } | null>(null);
  const [twoFaCode, setTwoFaCode] = useState("");
  const [twoFaSecret, setTwoFaSecret] = useState("");
  const [disablePassword, setDisablePassword] = useState("");

  useEffect(() => {
    if (!me.data) return;
    const user = me.data.user;
    const value: ProfileData = {
      ...EMPTY_PROFILE,
      name: user.name,
      email: user.email,
      phone: user.phone ?? "",
      role: me.data.membership.roleKey.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase()),
      avatar: user.name.split(/\s+/).map((part) => part[0] ?? "").join("").slice(0, 2).toUpperCase(),
      twoFactor: Boolean(user.twoFactorEnabled),
    };
    setProfile(value);
    setDraft((current) => ({ ...current, ...value }));
  }, [me.data]);

  useEffect(() => {
    void api.get<{ enabled: boolean; required: boolean }>("/auth/2fa/status")
      .then(setTwoFaStatus)
      .catch(() => setTwoFaStatus(null));
  }, []);

  const saveProfile = async () => {
    try {
      const user = await updateMyProfile.mutateAsync({ name: draft.name.trim(), phone: draft.phone.trim() });
      const saved = { ...profile, name: user.name, phone: user.phone ?? "", avatar: user.name.split(/\s+/).map((part) => part[0] ?? "").join("").slice(0, 2).toUpperCase() };
      setProfile(saved);
      setDraft(saved);
      toast.success("Profile updated on your account");
      setTab("Overview");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update profile");
    }
  };

  const autosaveValue = useMemo(
    () => ({ name: draft.name.trim(), phone: draft.phone.trim() }),
    [draft.name, draft.phone],
  );
  const persistedValue = useMemo(
    () => ({ name: profile.name.trim(), phone: profile.phone.trim() }),
    [profile.name, profile.phone],
  );
  const autosaveStatus = useAutosave(autosaveValue, persistedValue, async (values) => {
    if (values.name.length < 2) throw new Error("Name must be at least 2 characters");
    const user = await updateMyProfile.mutateAsync({ name: values.name, phone: values.phone });
    setProfile((current) => ({
      ...current,
      name: user.name,
      phone: user.phone ?? "",
      avatar: user.name.split(/\s+/).map((part) => part[0] ?? "").join("").slice(0, 2).toUpperCase(),
    }));
  });

  const changePassword = async () => {
    if (!passwords.current || !passwords.next) { toast.error("All fields required"); return; }
    if (passwords.next !== passwords.confirm) { toast.error("Passwords do not match"); return; }
    if (passwords.next.length < 8) { toast.error("Password must be at least 8 characters"); return; }
    try {
      await changeMyPassword.mutateAsync({ currentPassword: passwords.current, newPassword: passwords.next });
      toast.success("Password changed successfully");
      setPasswords({ current: "", next: "", confirm: "" });
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not change password"); }
  };

  const toggleTwoFactor = async () => {
    try {
      if (twoFaStatus?.enabled) {
        if (!disablePassword) { toast.error("Enter your password to turn off two-factor authentication"); return; }
        await api.post("/auth/2fa/disable", { password: disablePassword });
        setDisablePassword("");
        setTwoFaStatus({ enabled: false, required: twoFaStatus.required });
        setProfile((current) => ({ ...current, twoFactor: false }));
        toast.success("Two-factor authentication turned off");
      } else if (!twoFaSecret) {
        const setup = await api.post<{ secret: string }>("/auth/2fa/setup", {});
        setTwoFaSecret(setup.secret);
        toast("Scan the authenticator setup secret, then enter its current code below.");
      } else {
        if (!twoFaCode.trim()) { toast.error("Enter the authenticator code"); return; }
        await api.post("/auth/2fa/enable", { code: twoFaCode.trim() });
        setTwoFaSecret("");
        setTwoFaCode("");
        setTwoFaStatus({ enabled: true, required: twoFaStatus?.required ?? false });
        setProfile((current) => ({ ...current, twoFactor: true }));
        toast.success("Two-factor authentication enabled");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update two-factor authentication");
    }
  };

  return (
    <div>
      <PageHeader
        title="My Profile"
        subtitle={`${profile.name} · ${profile.role} · ${profile.department}`}
        actions={
          <Button size="sm" onClick={() => { setDraft({ ...profile }); setTab("Edit Profile"); }}>
            <User className="h-4 w-4" />Edit Profile
          </Button>
        }
      />

      {me.isLoading && <p className="mb-4 text-sm text-muted-foreground">Loading your signed-in account…</p>}
      {me.isError && <p role="alert" className="mb-4 rounded-[14px] border border-destructive/25 bg-danger-soft px-4 py-3 text-sm text-destructive">Could not load your account profile: {me.error instanceof Error ? me.error.message : "Please try again."}</p>}

      <Stats>
        <Stat label="Role" value={profile.role} sub={profile.department} icon={<Shield className="h-5 w-5" />} tone="blue" />
        <Stat label="Email" value={profile.email} sub="Primary" icon={<Mail className="h-5 w-5" />} tone="green" />
        <Stat label="Phone" value={profile.phone || "—"} sub="Mobile" icon={<Phone className="h-5 w-5" />} tone="violet" />
        <Stat label="2FA" value={profile.twoFactor ? "Enabled" : "Disabled"} sub="Security" icon={<KeyRound className="h-5 w-5" />} tone={profile.twoFactor ? "green" : "red"} />
      </Stats>

      <TabBar tabs={["Overview", "Edit Profile", "Security", "Preferences"]} value={tab} onChange={(v) => setTab(v as typeof tab)} />

      {tab === "Overview" && (
        <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
          <Card className="overflow-hidden [&>div]:p-0">
            <div className="bg-gradient-to-b from-primary/[0.10] to-transparent px-5 pb-5 pt-7">
              <div className="flex flex-col items-center gap-3">
                <div className="rounded-full bg-card p-1 shadow-[0_6px_20px_rgba(0,0,0,0.08)] ring-1 ring-border/60">
                  <div className="grid h-24 w-24 place-items-center rounded-full bg-primary text-[26px] font-semibold tracking-[-0.02em] text-primary-foreground">
                    {profile.avatar}
                  </div>
                </div>
                <div className="text-center">
                  <p className="text-[17px] font-semibold tracking-[-0.02em]">{profile.name || "—"}</p>
                  <p className="mt-0.5 text-[13px] text-muted-foreground">{profile.role}</p>
                  <div className="mt-2 flex justify-center"><Pill tone="green">Active</Pill></div>
                </div>
              </div>
            </div>
            <div className="border-t border-border/70 px-5 py-4">
              <div className="space-y-3">
                {[
                  { icon: <Mail className="h-4 w-4" />, label: "Email", value: profile.email || "—" },
                  { icon: <Phone className="h-4 w-4" />, label: "Phone", value: profile.phone || "—" },
                  { icon: <MapPin className="h-4 w-4" />, label: "Location", value: profile.location },
                ].map((row) => (
                  <div key={row.label} className="flex items-start gap-3">
                    <span className="mt-0.5 text-muted-foreground">{row.icon}</span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">{row.label}</p>
                      <p className="truncate text-[13px] text-foreground">{row.value}</p>
                    </div>
                  </div>
                ))}
              </div>
              <Button variant="outline" size="sm" className="mt-4 w-full"><Camera className="h-4 w-4" />Change Photo</Button>
            </div>
          </Card>
          <Card title="Profile Details">
            <DescriptionList items={[
              { label: "Full Name", value: profile.name },
              { label: "Email", value: profile.email },
              { label: "Phone", value: profile.phone || "—" },
              { label: "Role", value: profile.role },
              { label: "Department", value: profile.department },
              { label: "Location", value: profile.location },
              { label: "Language", value: profile.language },
              { label: "Timezone", value: profile.timezone },
              { label: "Theme", value: profile.theme },
              { label: "Two-Factor", value: profile.twoFactor ? "Enabled" : "Disabled" },
            ]} cols={2} />
            <div className="mt-5 rounded-[14px] border border-border/70 bg-muted/25 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">Bio</p>
              <p className="mt-1 text-[13px] leading-relaxed text-foreground">{profile.bio}</p>
            </div>
          </Card>
        </div>
      )}

      {tab === "Edit Profile" && (
        <Card className="[&>div]:p-0">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 px-5 py-4">
            <div>
              <h3 className="text-[15px] font-semibold tracking-[-0.02em]">Edit Profile</h3>
              <p className="mt-0.5 text-[12.5px] text-muted-foreground">Name and phone update your workspace account. Email is managed by your administrator.</p>
            </div>
            <AutosaveIndicator status={autosaveStatus} />
          </div>
          <div className="space-y-5 p-5">
            <Group title="Personal Information">
              <Field label="Full Name"><input className={inputCls} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></Field>
              <Field label="Email"><input className={inputCls} value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} /></Field>
              <Field label="Phone"><input className={inputCls} value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} /></Field>
              <Field label="Location"><input className={inputCls} value={draft.location} onChange={(e) => setDraft({ ...draft, location: e.target.value })} /></Field>
            </Group>
            <Group title="Role & Department">
              <Field label="Department"><input className={inputCls} value={draft.department} onChange={(e) => setDraft({ ...draft, department: e.target.value })} /></Field>
              <Field label="Role"><input className={inputCls} value={draft.role} onChange={(e) => setDraft({ ...draft, role: e.target.value })} /></Field>
              <Field label="Bio" full><textarea className={inputCls + " min-h-[88px] py-2"} value={draft.bio} onChange={(e) => setDraft({ ...draft, bio: e.target.value })} /></Field>
            </Group>
          </div>
          <div className="flex justify-end gap-2 border-t border-border/70 px-5 py-3.5">
            <Button variant="outline" onClick={() => setTab("Overview")}>Cancel</Button>
            <Button onClick={saveProfile}><Save className="h-4 w-4" />Save Changes</Button>
          </div>
        </Card>
      )}

      {tab === "Security" && (
        <Card className="[&>div]:p-0">
          <div className="border-b border-border/70 px-5 py-4">
            <h3 className="text-[15px] font-semibold tracking-[-0.02em]">Security Settings</h3>
            <p className="mt-0.5 text-[12.5px] text-muted-foreground">Keep your account protected with a strong password and two-factor authentication.</p>
          </div>
          <div className="space-y-5 p-5">
            <Group title="Password">
              <Field label="Current Password"><input type="password" autoComplete="current-password" className={inputCls} value={passwords.current} onChange={(e) => setPasswords({ ...passwords, current: e.target.value })} /></Field>
              <Field label="New Password"><input type="password" autoComplete="new-password" className={inputCls} value={passwords.next} onChange={(e) => setPasswords({ ...passwords, next: e.target.value })} /></Field>
              <Field label="Confirm New Password"><input type="password" autoComplete="new-password" className={inputCls} value={passwords.confirm} onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })} /></Field>
              <div className="flex items-end">
                <Button onClick={changePassword}><KeyRound className="h-4 w-4" />Change Password</Button>
              </div>
            </Group>

            <div className="rounded-[16px] border border-border/70 bg-card">
              <div className="flex flex-wrap items-center gap-3 px-4 py-4">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-success-soft text-success">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-semibold">Two-Factor Authentication</p>
                  <p className="text-[12.5px] text-muted-foreground">
                    {profile.twoFactor ? "Enabled — a verification code is required at sign-in." : "Disabled — add an authenticator app for extra protection."}
                  </p>
                </div>
                <Button variant="outline" size="sm" disabled={Boolean(twoFaStatus?.required && twoFaStatus.enabled)} onClick={() => void toggleTwoFactor()}>
                  {twoFaStatus?.enabled ? "Disable" : twoFaSecret ? "Verify & Enable" : "Set up"}
                </Button>
              </div>
              {twoFaSecret && (
                <div className="space-y-2 border-t border-border/70 bg-muted/25 px-4 py-4">
                  <p className="text-xs text-muted-foreground">Add this secret to your authenticator app, then verify the current code.</p>
                  <code className="block break-all rounded-[10px] border border-border/70 bg-card px-3 py-2 font-mono text-sm">{twoFaSecret}</code>
                  <input className={inputCls} inputMode="numeric" autoComplete="one-time-code" value={twoFaCode} onChange={(event) => setTwoFaCode(event.target.value)} placeholder="6-digit authenticator code" />
                </div>
              )}
              {twoFaStatus?.enabled && !twoFaStatus.required && (
                <div className="border-t border-border/70 bg-muted/25 px-4 py-4">
                  <Field label="Password confirmation to disable"><input type="password" className={inputCls} value={disablePassword} onChange={(event) => setDisablePassword(event.target.value)} /></Field>
                </div>
              )}
              {twoFaStatus?.required && <p className="border-t border-border/70 px-4 py-3 text-xs text-muted-foreground">Your role requires two-factor authentication. Ask an administrator to change your role before disabling it.</p>}
            </div>
          </div>
        </Card>
      )}

      {tab === "Preferences" && (
        <Card className="[&>div]:p-0">
          <div className="border-b border-border/70 px-5 py-4">
            <h3 className="text-[15px] font-semibold tracking-[-0.02em]">Preferences</h3>
            <p className="mt-0.5 text-[12.5px] text-muted-foreground">Choose how your workspace looks and reads.</p>
          </div>
          <div className="divide-y divide-border/70">
            <PrefRow label="Language" hint="Interface and notification language">
              <NativeSelect className="h-9 w-[190px]" value={profile.language} onChange={(v) => { const language = v.toLowerCase(); void api.put(`/preferences/language`, { value: language === "english" ? "en" : language }).then(() => { setProfile({ ...profile, language: v }); toast.success("Language preference saved"); }).catch((error: unknown) => toast.error(error instanceof Error ? error.message : "Could not save language preference")); }} options={["English", "Hindi", "Marathi", "Tamil"]} />
            </PrefRow>
            <PrefRow label="Timezone" hint="Managed in Company Settings by an administrator">
              <NativeSelect className="h-9 w-[190px]" value={profile.timezone} onChange={() => toast.error("Timezone is managed in Company Settings by an administrator.")} options={["Asia/Kolkata (IST)", "Asia/Dubai (GST)", "Asia/Singapore (SGT)", "UTC"]} />
            </PrefRow>
            <PrefRow label="Theme" hint="Appearance of the CRM on this device">
              <NativeSelect className="h-9 w-[190px]" value={profile.theme} onChange={(v) => { const theme = v.toLowerCase(); void api.put(`/preferences/theme`, { value: theme }).then(() => { setProfile({ ...profile, theme: v }); toast.success("Theme preference saved"); }).catch((error: unknown) => toast.error(error instanceof Error ? error.message : "Could not save theme preference")); }} options={["Light", "Dark", "System"]} />
            </PrefRow>
          </div>
        </Card>
      )}
    </div>
  );
}

const inputCls =
  "h-10 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-[16px] border border-border/70 bg-muted/25 p-4 dark:bg-white/[0.03]">
      <h4 className="mb-3 text-[13px] font-semibold tracking-[-0.01em] text-foreground">{title}</h4>
      <div className="grid gap-3 sm:grid-cols-2">{children}</div>
    </div>
  );
}

function PrefRow({ label, hint, children }: { label: string; hint: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
      <div>
        <p className="text-[13.5px] font-medium">{label}</p>
        <p className="text-[12.5px] text-muted-foreground">{hint}</p>
      </div>
      {children}
    </div>
  );
}

function Field({ label, full, children }: { label: string; full?: boolean; children: ReactNode }) {
  return (
    <label className={"block" + (full ? " sm:col-span-2" : "")}>
      <span className="mb-1 block text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}
