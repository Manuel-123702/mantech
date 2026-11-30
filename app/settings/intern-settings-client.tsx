"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Loader2, Save, CheckCircle2, User as UserIcon, Download, Bell, MapPin, Briefcase, MessageSquare } from "lucide-react";
import { toast } from "sonner";

export type InternSettingsMode = "profile" | "notifications";
export type InternSettingsUser = {
  id: string;
  fullName: string | null;
  email: string;
  avatarUrl: string | null;
};
export type InternSettingsProfile = {
  id: string;
  avatarUrl: string | null;
  cvUrl: string | null;
  cvFileName: string | null;
  cvFileSize: number | null;
  phone: string | null;
  bio: string | null;
  availability: string | null;
  workMode: string | null;
  isPhonePublic: boolean;
  isCvSearchable: boolean;
  city: string | null;
  regionId: string | null;
  regionName: string | null;
  fieldName: string | null;
  qualification: string | null;
  readinessScore: number;
  targetRole: string | null;
  targetIndustries: string | null;
  careerGoals: string | null;
  skillsToImprove: string | null;
} | null;

export function InternSettingsClient({
  mode,
  user,
  profile,
}: {
  mode: InternSettingsMode;
  user: InternSettingsUser;
  profile: InternSettingsProfile;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (mode === "profile") {
    return (
      <InternProfileForm
        user={user}
        profile={profile}
        saving={saving}
        setSaving={setSaving}
        saved={saved}
        setSaved={setSaved}
        error={error}
        setError={setError}
        refresh={() => router.refresh()}
      />
    );
  }

  return <InternNotificationsSection user={user} />;
}

function InternProfileForm({
  user,
  profile,
  saving,
  setSaving,
  saved,
  setSaved,
  error,
  setError,
  refresh,
}: {
  user: InternSettingsUser;
  profile: InternSettingsProfile;
  saving: boolean;
  setSaving: (v: boolean) => void;
  saved: boolean;
  setSaved: (v: boolean) => void;
  error: string | null;
  setError: (v: string | null) => void;
  refresh: () => void;
}) {
  const [form, setForm] = useState({
    phone: profile?.phone ?? "",
    bio: profile?.bio ?? "",
    availability: profile?.availability ?? "",
    workMode: profile?.workMode ?? "",
    city: profile?.city ?? "",
    isPhonePublic: profile?.isPhonePublic ?? true,
    isCvSearchable: profile?.isCvSearchable ?? true,
    avatarUrl: profile?.avatarUrl ?? "",
    cvUrl: profile?.cvUrl ?? "",
    cvFileKey: "",
    cvFileName: profile?.cvFileName ?? "",
    cvFileSize: profile?.cvFileSize ?? 0,
    targetRole: profile?.targetRole ?? "",
    targetIndustries: profile?.targetIndustries ?? "",
    careerGoals: profile?.careerGoals ?? "",
    skillsToImprove: profile?.skillsToImprove ?? "",
  });

  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [cvFile, setCvFile] = useState<File | null>(null);

  async function uploadFile(file: File, type: "cv" | "photo") {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("type", type);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      throw new Error(d.error || "Upload failed");
    }
    return res.json();
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const res = await fetch("/api/interns/register", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "Could not save profile");
      }
      setSaved(true);
      refresh();
      setTimeout(() => setSaved(false), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={saveProfile} className="space-y-5">
      {saved && (
        <div className="mb-6 flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-700">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          Profile saved successfully.
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 min-w-0">
        <div className="sm:col-span-2 min-w-0">
          <Label htmlFor="fullName">Full legal name</Label>
          <div className="mt-1.5 flex flex-col sm:flex-row sm:items-center gap-2 min-w-0">
            <Input
              id="fullName"
              value={user.fullName || ""}
              disabled
              className="w-full min-w-0 flex-1 bg-slate-50 text-slate-500 cursor-not-allowed"
            />
            <Badge
              variant="secondary"
              className="w-fit shrink-0 bg-emerald-100 text-emerald-700 border-emerald-200"
            >
              <UserIcon className="w-3 h-3 mr-1 shrink-0" />
              Managed by Clerk
            </Badge>
          </div>
        </div>

        <div className="sm:col-span-2 min-w-0">
          <Label htmlFor="email">Email address</Label>
          <div className="mt-1.5 flex flex-col sm:flex-row sm:items-center gap-2 min-w-0">
            <Input
              id="email"
              value={user.email}
              type="email"
              disabled
              className="w-full min-w-0 flex-1 bg-slate-50 text-slate-500 cursor-not-allowed"
            />
            <Badge
              variant="secondary"
              className="w-fit shrink-0 bg-emerald-100 text-emerald-700 border-emerald-200"
            >
              Verified
            </Badge>
          </div>
        </div>

        <div>
          <Label htmlFor="phone">Phone number *</Label>
          <Input
            id="phone"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="mt-1.5"
            placeholder="+237 6XX XXX XXX"
            required
          />
          <p className="text-[11px] text-slate-500 mt-1">
            Mandatory on MANTECH — organizations may call you directly.
          </p>
        </div>

        <div>
          <Label htmlFor="city">City / town</Label>
          <Input
            id="city"
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            className="mt-1.5"
            placeholder="Yaoundé, Douala, Buea…"
          />
        </div>

        <div>
          <Label htmlFor="availability">Availability</Label>
          <Input
            id="availability"
            value={form.availability}
            onChange={(e) => setForm({ ...form, availability: e.target.value })}
            className="mt-1.5"
            placeholder="Immediately, From June 2026…"
          />
        </div>

        <div>
          <Label htmlFor="workMode">Preferred work mode</Label>
          <Input
            id="workMode"
            value={form.workMode}
            onChange={(e) => setForm({ ...form, workMode: e.target.value })}
            className="mt-1.5"
            placeholder="On-site, Hybrid, Remote…"
          />
        </div>

        <div className="sm:col-span-2">
          <Label htmlFor="bio">Professional summary / bio</Label>
          <Textarea
            id="bio"
            rows={4}
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            className="mt-1.5 text-sm"
            placeholder="Short paragraph that recruiters will see on your Intern Passport: your goals, strengths, and what you're looking for."
          />
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 min-w-0">
        <div className="sm:col-span-2 min-w-0">
          <Label htmlFor="photo">Profile photo</Label>
          <div className="mt-1.5 flex flex-col sm:flex-row sm:items-center gap-3 min-w-0">
            {form.avatarUrl ? (
              <Image
                src={form.avatarUrl}
                alt="Profile"
                width={48}
                height={48}
                className="h-12 w-12 shrink-0 rounded-full object-cover border border-slate-200"
              />
            ) : (
              <div className="h-12 w-12 shrink-0 rounded-full bg-slate-100 border border-dashed border-slate-300 flex items-center justify-center text-slate-400">
                <UserIcon className="h-5 w-5" />
              </div>
            )}
            <Input
              id="photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setError(null);
                setAvatarFile(f);
                try {
                  const u = await uploadFile(f, 'photo');
                  // Persist the photo on the user record so the Intern
                  // Passport directory shows it (replaces the initial letter).
                  const saved = await fetch('/api/me/avatar', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ avatarUrl: u.url }),
                  });
                  if (!saved.ok) throw new Error('Could not save your photo');
                  setForm((prev) => ({ ...prev, avatarUrl: u.url }));
                } catch (err) {
                  setError(err instanceof Error ? err.message : 'Could not upload your photo');
                } finally {
                  setAvatarFile(null);
                }
              }}
              className="w-full min-w-0 max-w-full flex-1 text-xs file:mr-2 file:rounded-md file:border-0 file:bg-blue-50 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-blue-700"
            />
          </div>
          {form.avatarUrl && (
            <p className="mt-1 text-xs text-slate-500 break-words">
              Photo saved. Remove the file above to select a new one.
            </p>
          )}
        </div>
        <div className="sm:col-span-2 min-w-0">
          <Label htmlFor="cv">Resume / CV (PDF)</Label>
          <div className="mt-1.5 flex flex-wrap items-center gap-3 min-w-0">
            {form.cvUrl ? (
              <a
                href={form.cvUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-sm text-blue-700 hover:underline min-w-0 max-w-full break-all"
              >
                <Download className="h-4 w-4 shrink-0" />
                <span className="break-all">{form.cvFileName || form.cvUrl.split("/").pop()}</span>
              </a>
            ) : (
              <span className="text-sm text-slate-500">No CV uploaded yet.</span>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!!cvFile}
              onClick={() => document.getElementById("cv")?.click()}
            >
              <Download className="h-4 w-4 mr-1" />
              {cvFile ? "Uploading…" : form.cvUrl ? "Replace CV" : "Upload CV"}
            </Button>
            <Input
              id="cv"
              type="file"
              accept="application/pdf"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setError(null);
                setCvFile(f);
                try {
                  const u = await uploadFile(f, "cv");
                  setForm((prev) => ({
                    ...prev,
                    cvUrl: u.url,
                    cvFileKey: u.fileKey ?? "",
                    cvFileName: u.fileName ?? prev.cvFileName,
                    cvFileSize: u.fileSize ?? prev.cvFileSize,
                  }));
                } catch (err) {
                  setError(
                    err instanceof Error ? err.message : "Could not upload your CV",
                  );
                } finally {
                  setCvFile(null);
                  // Reset the input so selecting the same file again still fires.
                  e.target.value = "";
                }
              }}
              className="hidden"
            />
            {cvFile && (
              <span className="text-xs text-slate-500">Uploading {cvFile.name}…</span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Your CV is only shared through verified organizations. Set
            &ldquo;Show my Passport in recruiter search&rdquo; below to control
            discoverability.
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:p-4 min-w-0">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Privacy controls
        </h4>
        <div className="flex items-start justify-between gap-3 min-w-0">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-slate-900 break-words">
              Phone visible to verified organizations
            </p>
            <p className="text-xs text-slate-500 break-words">
              When disabled, organizations must use the contact flow first.
            </p>
          </div>
          <Switch
            className="shrink-0"
            checked={!!form.isPhonePublic}
            onCheckedChange={(v) => setForm({ ...form, isPhonePublic: v })}
          />
        </div>
        <div className="flex items-start justify-between gap-3 min-w-0">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-slate-900 break-words">
              Show my Passport in recruiter search
            </p>
            <p className="text-xs text-slate-500 break-words">
              When disabled, your profile won&apos;t appear in Intern Passport
              discovery.
            </p>
          </div>
          <Switch
            className="shrink-0"
            checked={!!form.isCvSearchable}
            onCheckedChange={(v) => setForm({ ...form, isCvSearchable: v })}
          />
        </div>
      </div>

      {/* Career acquisition signals — improve readiness over time. */}
      <div className="mt-4 space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:p-4 min-w-0">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Career signals
        </h4>
        <div className="grid gap-4 sm:grid-cols-2 min-w-0">
          <div>
            <Label htmlFor="targetRole">Target role</Label>
            <Input
              id="targetRole"
              value={form.targetRole}
              onChange={(e) => setForm({ ...form, targetRole: e.target.value })}
              placeholder="e.g. Software Engineer, Data Analyst"
            />
          </div>
          <div>
            <Label htmlFor="targetIndustries">Target industries</Label>
            <Input
              id="targetIndustries"
              value={form.targetIndustries}
              onChange={(e) =>
                setForm({ ...form, targetIndustries: e.target.value })
              }
              placeholder="e.g. Fintech, HealthTech, E-commerce"
            />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="careerGoals">Career goals</Label>
            <Textarea
              id="careerGoals"
              rows={2}
              value={form.careerGoals}
              onChange={(e) =>
                setForm({ ...form, careerGoals: e.target.value })
              }
              placeholder="Where you want to be in 2-3 years"
            />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="skillsToImprove">Skills to improve</Label>
            <Textarea
              id="skillsToImprove"
              rows={2}
              value={form.skillsToImprove}
              onChange={(e) =>
                setForm({ ...form, skillsToImprove: e.target.value })
              }
              placeholder="What to work on next"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 min-w-0">
        <div className="text-xs text-slate-500 min-w-0 break-words">
          {profile ? (
            <>
              Readiness score:{" "}
              <span className="font-semibold text-blue-700">
                {profile.readinessScore}%
              </span>
              {profile.fieldName && (
                <>
                  {" "}
                  · Field:{" "}
                  <span className="font-semibold text-slate-700">
                    {profile.fieldName}
                  </span>
                </>
              )}
              {profile.qualification && (
                <>
                  {" "}
                  · Qualification:{" "}
                  <span className="font-semibold text-slate-700">
                    {profile.qualification}
                  </span>
                </>
              )}
            </>
          ) : (
            "Complete your intern profile to unlock readiness scoring."
          )}
        </div>
        <Button
          type="submit"
          disabled={saving}
          className="w-full sm:w-auto shrink-0 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
        >
          {saving ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Save className="mr-2 h-4 w-4" />
          )}
          Save changes
        </Button>
      </div>
    </form>
  );
}

const CAMEROON_REGIONS = [
  "Centre",
  "Littoral",
  "West",
  "South-West",
  "North-West",
  "North",
  "Far North",
  "Adamawa",
  "East",
  "South",
];

const WORK_MODE_OPTIONS = [
  { value: "onsite", label: "On-site" },
  { value: "hybrid", label: "Hybrid" },
  { value: "remote", label: "Remote" },
];

function InternNotificationsSection({ user }: { user: InternSettingsUser }) {
  const [loadingAlerts, setLoadingAlerts] = useState(true);
  const [whatsappOptIn, setWhatsappOptIn] = useState(true);
  const [selectedRegions, setSelectedRegions] = useState<string[]>([]);
  const [selectedModes, setSelectedModes] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Load candidate alert preferences from API
  useState(() => {
    let cancelled = false;
    async function loadAlerts() {
      try {
        const res = await fetch("/api/candidates/alerts");
        if (!cancelled && res.ok) {
          const data = await res.json();
          const first = data.items?.[0];
          if (first) {
            setWhatsappOptIn(first.whatsappOptIn !== false);
            setSelectedRegions(Array.isArray(first.regions) ? first.regions : []);
            setSelectedModes(Array.isArray(first.workModes) ? first.workModes : []);
          }
        }
      } catch {
        // Fall back to defaults
      } finally {
        if (!cancelled) setLoadingAlerts(false);
      }
    }
    loadAlerts();
    return () => {
      cancelled = true;
    };
  });

  const toggleRegion = (region: string) => {
    setSelectedRegions((prev) =>
      prev.includes(region) ? prev.filter((r) => r !== region) : [...prev, region]
    );
  };

  const toggleMode = (mode: string) => {
    setSelectedModes((prev) =>
      prev.includes(mode) ? prev.filter((m) => m !== mode) : [...prev, mode]
    );
  };

  async function savePrefs() {
    setSaving(true);
    try {
      const res = await fetch("/api/candidates/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "subscribe",
          data: {
            categories: ["system", "contact", "shortlist"],
            regions: selectedRegions,
            cities: [],
            workModes: selectedModes,
            whatsappOptIn,
          },
        }),
      });

      if (res.ok) {
        setSaved(true);
        toast.success("Opportunity alert preferences saved!");
        setTimeout(() => setSaved(false), 3000);
      } else {
        toast.error("Could not save preferences. Please try again.");
      }
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {saved && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-sm text-emerald-300">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
          Alert preferences saved successfully!
        </div>
      )}

      {/* Instant Matching Alerts Card */}
      <div className="rounded-2xl border border-slate-700/80 bg-slate-900/80 p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-400">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Instant Matching Alerts</h3>
            <p className="text-xs text-slate-400">
              Get notified immediately when new verified opportunities are published that match your preferences.
            </p>
          </div>
        </div>

        {/* WhatsApp Instant Ping Toggle */}
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-950/20 p-4 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-emerald-400" />
              <span className="text-sm font-bold text-white">WhatsApp Instant Alerts</span>
              <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-[10px]">
                Recommended
              </Badge>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Receive a direct WhatsApp ping with the link whenever an internship or job matching your criteria is published in Cameroon.
            </p>
          </div>
          <Switch
            checked={whatsappOptIn}
            onCheckedChange={setWhatsappOptIn}
            className="shrink-0"
          />
        </div>

        {/* Preferred Regions Filter */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-blue-400" />
              Alert Regions {selectedRegions.length > 0 ? `(${selectedRegions.length} selected)` : "(All Cameroon)"}
            </label>
            {selectedRegions.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedRegions([])}
                className="text-[11px] text-blue-400 hover:text-blue-300 underline"
              >
                Clear (match all)
              </button>
            )}
          </div>
          <p className="text-xs text-slate-400">
            Select regions you want alerts for. If none are selected, you will be notified for any region in Cameroon.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            {CAMEROON_REGIONS.map((reg) => {
              const active = selectedRegions.includes(reg);
              return (
                <button
                  key={reg}
                  type="button"
                  onClick={() => toggleRegion(reg)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                    active
                      ? "bg-blue-600 text-white border-blue-500 shadow-sm"
                      : "bg-slate-800/80 text-slate-300 border-slate-700/60 hover:bg-slate-700"
                  }`}
                >
                  {reg}
                </button>
              );
            })}
          </div>
        </div>

        {/* Preferred Work Modes Filter */}
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Briefcase className="w-3.5 h-3.5 text-blue-400" />
            Work Modes {selectedModes.length > 0 ? `(${selectedModes.length} selected)` : "(Any mode)"}
          </label>
          <div className="flex flex-wrap gap-2 pt-1">
            {WORK_MODE_OPTIONS.map((m) => {
              const active = selectedModes.includes(m.value);
              return (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => toggleMode(m.value)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                    active
                      ? "bg-blue-600 text-white border-blue-500 shadow-sm"
                      : "bg-slate-800/80 text-slate-300 border-slate-700/60 hover:bg-slate-700"
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Save button */}
        <div className="pt-2 flex justify-end">
          <Button
            onClick={savePrefs}
            disabled={saving}
            className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl px-5 py-2"
          >
            {saving ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            Save Alert Preferences
          </Button>
        </div>
      </div>
    </div>
  );
}
