import { requireUser } from '@/lib/authz';
import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  ExternalLink,
  Bookmark,
  Search,
  MapPin,
  Briefcase,
  Clock,
  Building2,
  Calendar,
} from 'lucide-react';
import { OpportunityStatusSelector } from '@/components/intern/opportunity-status-selector';

export const metadata = {
  title: 'Opportunity Tracker | MANTECH',
  robots: { index: false, follow: false },
};

export default async function OpportunityTrackerPage() {
  const user = await requireUser();

  let saved: Array<{ id: string; savedAt: Date; userStatus: string; opportunity: any }> = [];
  try {
    const savedRows = await prisma.savedOpportunity.findMany({
      where: { userId: user.id },
      orderBy: { savedAt: 'desc' },
    });
    const oppIds = savedRows.map((r) => r.opportunityId);
    const opps = oppIds.length
      ? await prisma.internshipOpportunity.findMany({
        where: { id: { in: oppIds } },
        include: {
          organization: { select: { name: true, slug: true, website: true } },
          field: { select: { name: true } },
          region: { select: { name: true } },
        },
      })
      : [];
    const oppMap = new Map(opps.map((o) => [o.id, o]));
    saved = savedRows
      .map((r) => ({
        id: r.id,
        savedAt: r.savedAt,
        userStatus: (r as any).userStatus ?? 'SAVED',
        opportunity: oppMap.get(r.opportunityId),
      }))
      .filter((r) => Boolean(r.opportunity));
  } catch {
    saved = [];
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold text-white font-heading">
            Opportunity Tracker
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-300 break-words">
            Opportunities you&apos;ve saved. When ready, apply directly on the employer&apos;s website or in person.
          </p>
        </div>
        <Link href="/internships" className="shrink-0">
          <Button className="bg-blue-600 text-white hover:bg-blue-500 hover:text-white rounded-xl text-xs font-bold shadow-md">
            <Search className="mr-2 h-4 w-4" />
            Browse Opportunities
          </Button>
        </Link>
      </div>

      {saved.length === 0 ? (
        <div className="rounded-2xl border border-slate-700/70 bg-slate-900/70 flex flex-col items-center py-16 px-4 text-center">
          <Bookmark className="mb-4 h-12 w-12 text-slate-500" />
          <h3 className="text-lg font-bold text-white">No saved opportunities yet</h3>
          <p className="mt-2 max-w-sm text-sm text-slate-400">
            Browse internships and jobs, then save the ones you&apos;re interested in. Apply directly on the employer&apos;s website or in person when you&apos;re ready.
          </p>
          <Link href="/internships" className="mt-6">
            <Button className="bg-blue-600 text-white hover:bg-blue-500 hover:text-white rounded-xl text-xs font-bold">
              Discover Opportunities
            </Button>
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {saved.map((s) => {
            const opp = s.opportunity;
            if (!opp) return null;
            const externalHref = opp.applicationUrl || opp.organization?.website || null;
            const savedRowId = s.id;
            const userStatus = s.userStatus as "SAVED" | "APPLIED_ONLINE" | "APPLIED_IN_PERSON";
            return (
              <div
                key={opp.id}
                className="rounded-2xl border border-slate-700/70 bg-slate-900/75 p-4 sm:p-5 hover:border-blue-500/40 transition-all"
              >
                <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
                  <div className="flex-1 min-w-0">
                    {opp.field && (
                      <Badge className="bg-blue-950/70 text-blue-300 border border-blue-500/30 text-[11px] mb-2">
                        {opp.field.name}
                      </Badge>
                    )}
                    <h3 className="text-base font-bold text-white leading-snug break-words">
                      {opp.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-300 flex items-center gap-1.5">
                      <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span className="break-words">{opp.organization?.name || 'Verified Employer'}</span>
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-slate-300 mb-4">
                  {(opp.region?.name || opp.city) && (
                    <div className="rounded-xl bg-slate-800/70 border border-slate-700/50 px-3 py-2 flex items-center gap-1.5 min-w-0">
                      <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
                      <span className="truncate">{opp.city || opp.region?.name}</span>
                    </div>
                  )}
                  {opp.workMode && (
                    <div className="rounded-xl bg-slate-800/70 border border-slate-700/50 px-3 py-2 flex items-center gap-1.5 min-w-0">
                      <Briefcase className="h-3 w-3 shrink-0 text-slate-400" />
                      <span className="truncate">{String(opp.workMode).replace('_', ' ')}</span>
                    </div>
                  )}
                  {opp.durationWeeks && (
                    <div className="rounded-xl bg-slate-800/70 border border-slate-700/50 px-3 py-2 flex items-center gap-1.5 min-w-0">
                      <Clock className="h-3 w-3 shrink-0 text-slate-400" />
                      <span>{opp.durationWeeks}w</span>
                    </div>
                  )}
                  {opp.deadline && (
                    <div className="rounded-xl bg-slate-800/70 border border-slate-700/50 px-3 py-2 flex items-center gap-1.5 min-w-0">
                      <Calendar className="h-3 w-3 shrink-0 text-slate-400" />
                      <span className="truncate">{new Date(opp.deadline).toLocaleDateString()}</span>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-800">
                  <Link href={`/internships/${opp.slug || ''}`} className="flex-1 min-w-[120px]">
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full border-slate-600 bg-slate-800 text-white hover:bg-slate-700 hover:text-white rounded-xl text-xs font-semibold"
                    >
                      View Details
                    </Button>
                  </Link>
                  {externalHref && (
                    <a
                      href={externalHref.startsWith('http') ? externalHref : `https://${externalHref}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 min-w-[120px]"
                    >
                      <Button
                        size="sm"
                        className="w-full bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold"
                      >
                        <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                        Apply Externally
                      </Button>
                    </a>
                  )}
                </div>
                <p className="mt-2 text-[10px] text-slate-500">
                  Saved {new Date(s.savedAt).toLocaleDateString()}
                </p>
                <div className="mt-2">
                  <OpportunityStatusSelector savedRowId={savedRowId} initial={userStatus} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="rounded-2xl border border-amber-500/20 bg-amber-950/20 p-4 sm:p-5">
        <h3 className="text-sm font-bold text-amber-300 mb-1">How to apply</h3>
        <p className="text-xs text-slate-300 leading-relaxed">
          MANTECH helps you <strong className="text-white">discover</strong> verified opportunities and stay notified — when you&apos;re ready to apply,
          use <strong className="text-white">Apply Externally</strong> to visit the employer&apos;s official website,
          or apply <strong className="text-white">in person</strong> using the employer&apos;s location and contact details.
          Your <strong className="text-white">Candidate Passport QR code</strong> is ideal for walk-in interviews.
        </p>
      </div>
    </div>
  );
}
