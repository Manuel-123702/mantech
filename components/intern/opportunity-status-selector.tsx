"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Globe, UserCheck, ChevronDown, Loader2 } from "lucide-react";
import { toast } from "sonner";

const STATUS_OPTIONS = [
  {
    value: "SAVED",
    label: "Saved",
    fr: "Enregistré",
    color: "bg-slate-800/80 text-slate-300 border-slate-600",
    icon: null,
  },
  {
    value: "APPLIED_ONLINE",
    label: "Applied Online",
    fr: "Candidaté en ligne",
    color: "bg-blue-950/70 text-blue-300 border-blue-500/40",
    icon: Globe,
  },
  {
    value: "APPLIED_IN_PERSON",
    label: "Applied in Person",
    fr: "Candidaté en personne",
    color: "bg-emerald-950/70 text-emerald-300 border-emerald-500/40",
    icon: UserCheck,
  },
] as const;

type TrackStatus = "SAVED" | "APPLIED_ONLINE" | "APPLIED_IN_PERSON";

interface Props {
  savedRowId: string;
  initial: TrackStatus;
}

export function OpportunityStatusSelector({ savedRowId, initial }: Props) {
  const [status, setStatus] = useState<TrackStatus>(initial as TrackStatus);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const current = STATUS_OPTIONS.find((o) => o.value === status) ?? STATUS_OPTIONS[0];
  const Icon = current.icon;

  async function pick(next: TrackStatus) {
    if (next === status) { setOpen(false); return; }
    setLoading(true);
    setOpen(false);
    try {
      const res = await fetch(`/api/saved-opportunities/${savedRowId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      if (res.ok) {
        setStatus(next);
        const label = STATUS_OPTIONS.find((o) => o.value === next)?.label ?? next;
        toast.success(`Marked as "${label}"`);
      } else {
        toast.error("Could not update status");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        disabled={loading}
        aria-label="Update application status"
        className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-semibold transition-all hover:opacity-80 ${current.color}`}
      >
        {loading ? (
          <Loader2 className="h-3 w-3 animate-spin" />
        ) : Icon ? (
          <Icon className="h-3 w-3" />
        ) : null}
        {current.label}
        <ChevronDown className="h-3 w-3 opacity-60" />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-1 w-48 rounded-xl border border-slate-700 bg-slate-900 shadow-2xl overflow-hidden">
          {STATUS_OPTIONS.map((opt) => {
            const OptionIcon = opt.icon;
            const isSelected = opt.value === status;
            return (
              <button
                key={opt.value}
                onClick={() => pick(opt.value as TrackStatus)}
                className={`flex w-full items-center gap-2 px-3 py-2 text-xs font-medium transition-colors hover:bg-slate-800 ${isSelected ? "text-white" : "text-slate-300"}`}
              >
                {OptionIcon ? <OptionIcon className="h-3.5 w-3.5" /> : <div className="h-3.5 w-3.5" />}
                {opt.label}
                {isSelected && <CheckCircle2 className="ml-auto h-3.5 w-3.5 text-blue-400" />}
              </button>
            );
          })}
          <div className="border-t border-slate-800 px-3 py-2 text-[10px] text-slate-500">
            Personal tracker — not shared with employers
          </div>
        </div>
      )}

      {/* Click-outside overlay */}
      {open && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setOpen(false)}
          aria-hidden
        />
      )}
    </div>
  );
}
