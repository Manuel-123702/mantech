"use client";

import { useState, useEffect } from "react";
import { Bookmark, BookmarkCheck, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface Props {
  internProfileId: string;
  candidateName?: string;
  variant?: "icon" | "button";
  initialSaved?: boolean;
  className?: string;
}

export function CandidateBookmarkButton({
  internProfileId,
  candidateName = "Candidate",
  variant = "button",
  initialSaved = false,
  className = "",
}: Props) {
  const [isSaved, setIsSaved] = useState(initialSaved);
  const [loading, setLoading] = useState(false);

  // Check saved status on mount if not provided
  useEffect(() => {
    let cancelled = false;
    async function checkStatus() {
      try {
        const res = await fetch(`/api/talent-shortlist?internProfileId=${internProfileId}`);
        if (!cancelled && res.ok) {
          const data = await res.json();
          if (typeof data.isSaved === "boolean") {
            setIsSaved(data.isSaved);
          }
        }
      } catch {
        // Silently ignore if unauthenticated or guest
      }
    }
    checkStatus();
    return () => {
      cancelled = true;
    };
  }, [internProfileId]);

  async function toggle() {
    setLoading(true);
    const prev = isSaved;
    setIsSaved(!prev); // Optimistic

    try {
      if (prev) {
        // Remove from shortlist
        const res = await fetch(`/api/talent-shortlist?internProfileId=${internProfileId}`, {
          method: "DELETE",
        });
        if (res.ok) {
          toast.success(`Removed ${candidateName} from shortlist`);
        } else {
          setIsSaved(prev); // Revert
          const data = await res.json().catch(() => ({}));
          toast.error(data.error || "Could not remove candidate");
        }
      } else {
        // Add to shortlist
        const res = await fetch("/api/talent-shortlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ internProfileId }),
        });
        if (res.ok) {
          toast.success(`Saved ${candidateName} to talent shortlist`);
        } else {
          setIsSaved(prev); // Revert
          const data = await res.json().catch(() => ({}));
          toast.error(data.error || "Could not save candidate. Employer profile required.");
        }
      }
    } catch {
      setIsSaved(prev);
      toast.error("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (variant === "icon") {
    return (
      <button
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          toggle();
        }}
        disabled={loading}
        title={isSaved ? "Saved to shortlist" : "Save to shortlist"}
        aria-label={isSaved ? "Saved to shortlist" : "Save to shortlist"}
        className={`p-1.5 rounded-lg border transition-all ${
          isSaved
            ? "bg-amber-500/20 border-amber-500/40 text-amber-300"
            : "bg-slate-800/60 border-slate-700/60 text-slate-400 hover:text-white hover:border-slate-500"
        } ${className}`}
      >
        {loading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : isSaved ? (
          <BookmarkCheck className="w-4 h-4 text-amber-400 fill-amber-400/20" />
        ) : (
          <Bookmark className="w-4 h-4" />
        )}
      </button>
    );
  }

  return (
    <Button
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle();
      }}
      disabled={loading}
      variant="outline"
      size="sm"
      className={`rounded-xl text-xs font-semibold gap-1.5 transition-all ${
        isSaved
          ? "border-amber-500/50 bg-amber-950/40 text-amber-300 hover:bg-amber-900/50 hover:text-amber-200"
          : "border-slate-600 bg-slate-800/80 text-slate-300 hover:bg-slate-700 hover:text-white"
      } ${className}`}
    >
      {loading ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
      ) : isSaved ? (
        <>
          <BookmarkCheck className="w-3.5 h-3.5 text-amber-400 fill-amber-400/30" />
          <span>Shortlisted</span>
        </>
      ) : (
        <>
          <Bookmark className="w-3.5 h-3.5 text-slate-400" />
          <span>Shortlist</span>
        </>
      )}
    </Button>
  );
}
