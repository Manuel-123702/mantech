import Link from 'next/link';
import {
  Briefcase,
  Search,
  Eye,
  Award,
  ChevronRight,
  CheckCircle2,
  Circle,
  History as HistoryIcon,
  Bell,
  Sparkles,
  UserPlus,
  MessageCircle,
  LayoutDashboard,
  Bookmark,
  ExternalLink,
} from 'lucide-react';

import { syncDbUser } from '@/lib/authz';
import { prisma } from '@/lib/prisma';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ShareButton } from '@/components/shared/share-button';
import { waReferralLink } from '@/lib/whatsapp';
import { getReferralStats } from '@/lib/referrals';
import { buildReadinessChecklist, readinessPercent, nextActions } from '@/lib/readiness';
import { loadInternHistory } from '@/lib/intern-history-data';
import { calculateMatch, matchLabel, type MatchProfile } from '@/lib/matching';
import { UrgentAcademicMatchCard } from '@/components/intern/urgent-academic-match-card';

export const metadata = {
  title: 'Candidate Dashboard | MANTECH Nexus',
  robots: { index: false, follow: false },
};

export default async function InternDashboardPage() {
  const user = await syncDbUser();

  // Public preview: unauthenticated visitors can view the dashboard page
  // without a hard 401 wall. They see a feature overview + CTAs to sign in.
  if (!user) {
    return (
      <div className="py-10 px-4 sm:px-6 lg:px-8 text-white">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-10">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-blue-950/80 border border-blue-500/30 text-blue-400 mb-4 shadow-lg shadow-blue-900/30">
              <LayoutDashboard className="w-8 h-8" />
            </div>
            <h1 className="text-3xl font-extrabold text-white mb-2 font-heading">Intern Career Workspace</h1>
            <p className="text-slate-300 text-sm">
              Track your internship applications, build your profile, and get
              matched with verified opportunities in Cameroon.
            </p>
          </div>

          <div className="rounded-3xl border border-slate-700/80 bg-slate-900/90 backdrop-blur-xl p-8 shadow-2xl">
            <h2 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-blue-400" />
              What you can do here
            </h2>
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-4 rounded-2xl bg-slate-800/80 border border-slate-700/60">
                <Briefcase className="w-5 h-5 text-blue-400 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-white">
                    Browse internships &amp; jobs
                  </p>
                  <p className="text-xs text-slate-300">
                    Discover verified opportunities from companies and
                    universities across Cameroon.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-4 rounded-2xl bg-slate-800/80 border border-slate-700/60">
                <Award className="w-5 h-5 text-amber-400 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-white">
                    Build your profile &amp; passport
                  </p>
                  <p className="text-xs text-slate-300">
                    Showcase your skills, education, and availability to
                    recruiters.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-4 rounded-2xl bg-slate-800/80 border border-slate-700/60">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-white">
                    Save &amp; track opportunities
                  </p>
                  <p className="text-xs text-slate-300">
                    Bookmark matching roles and apply directly on the company&apos;s website or in person.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-col sm:flex-row gap-3 pt-6 border-t border-slate-800">
              <Link href="/sign-in" className="flex-1">
                <Button className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold h-11 rounded-xl shadow-lg shadow-blue-600/25">
                  Sign In to Your Workspace
                </Button>
              </Link>
              <Link href="/register/intern" className="flex-1">
                <Button variant="outline" className="w-full border-slate-700 bg-slate-800/80 text-white hover:bg-slate-700 h-11 rounded-xl">
                  Register as Candidate
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const profile = await prisma.internProfile.findUnique({
    where: { userId: user.id },
    select: {
      id: true,
      phone: true,
      qualification: true,
      fieldOfStudyId: true,
      city: true,
      regionId: true,
      availability: true,
      cvUrl: true,
      profileCompleted: true,
      user: { select: { fullName: true, avatarUrl: true } },
      passport: { select: { viewCount: true, summary: true, headline: true } },
      skills: { select: { id: true }, take: 1 },
      educations: { select: { id: true }, take: 1 },
    },
  });

  const [savedRows, savedCount, unreadCount] = await Promise.all([
    prisma.savedOpportunity.findMany({
      where: { userId: user.id },
      orderBy: { savedAt: 'desc' },
      take: 5,
    }),
    prisma.savedOpportunity.count({ where: { userId: user.id } }),
    prisma.notification.count({ where: { userId: user.id, isRead: false } }),
  ]);
  const savedOppIds = savedRows.map((r) => r.opportunityId);
  const savedOpps = savedOppIds.length
    ? await prisma.internshipOpportunity.findMany({
        where: { id: { in: savedOppIds } },
        select: {
          id: true,
          title: true,
          slug: true,
          city: true,
          applicationUrl: true,
          organization: { select: { name: true, website: true } },
        },
      })
    : [];
  const savedOppMap = new Map(savedOpps.map((o) => [o.id, o]));
  const savedItems = savedRows
    .map((r) => ({ id: r.id, opportunity: savedOppMap.get(r.opportunityId) }))
    .filter((r) => Boolean(r.opportunity));

  // PLACEHOLDER_BODY

  // Everyone must finish signing up before they can use the intern area.
  if (!profile || !profile.profileCompleted) {
    // A member without an intern profile (an admin, company or university
    // account browsing this workspace) cannot register as an intern, so the
    // normal "Complete Registration" call-to-action would be a dead end for
    // them. Show a neutral notice instead.
    if (user.role !== 'INTERN') {
      return (
        <Card>
          <CardContent className="flex flex-col items-center px-6 py-16 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100">
              <Briefcase className="h-8 w-8 text-slate-400" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">No Intern Profile on This Account</h1>
            <p className="mt-2 max-w-md text-sm text-slate-600">
              This workspace shows applications, saved internships and readiness for
              an intern profile. Your account does not have one yet, so there is
              nothing to display here.
            </p>
            <Link href="/dashboard" className="mt-6">
              <Button size="lg" className="bg-blue-600 text-white hover:bg-blue-700">
                Back to Your Dashboards
                <ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      );
    }
    return (
      <Card>
        <CardContent className="flex flex-col items-center px-6 py-16 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-100">
            <Award className="h-8 w-8 text-blue-600" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Complete Your Intern Profile</h1>
          <p className="mt-2 max-w-md text-sm text-slate-600">
            Your phone number, diploma and CV are required before you can apply to
            internships and appear in Intern Passport search.
          </p>
          <Link href="/register/intern" className="mt-6">
            <Button size="lg" className="bg-blue-600 text-white hover:bg-blue-700">
              Complete Registration
              <ChevronRight className="ml-2 h-4 w-4" aria-hidden="true" />
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  // Every number below comes from the real saved records — nothing is made up.
  const checklist = buildReadinessChecklist({
    hasCv: Boolean(profile.cvUrl),
    hasPhoto: Boolean(profile.user.avatarUrl),
    hasPhone: Boolean(profile.phone),
    hasQualification: Boolean(profile.qualification),
    hasField: Boolean(profile.fieldOfStudyId),
    hasSkills: profile.skills.length > 0,
    hasEducation: profile.educations.length > 0,
    hasLocation: Boolean(profile.regionId && profile.city),
    hasAvailability: Boolean(profile.availability),
    // The Passport headline doubles as the professional summary (SRS §7), so
    // either one satisfies this item. Derived from real saved data — never
    // hardcoded — so finishing registration with a headline reaches 100%.
    hasSummary: Boolean(profile.passport?.summary || profile.passport?.headline),
  });
  const computedReadiness = readinessPercent(checklist);
  const todo = nextActions(checklist);

  const history = await loadInternHistory(user.id);

  // Growth loop: the intern's personal referral code + live counters.
  const referralStats = await getReferralStats(user.id);

  // ───── RANKED RECOMMENDATIONS ─────
  // "Recommended for you" — scored with the same matching engine that powers
  // the Best-match sort on /internships.
  const matchSource = await prisma.internProfile.findUnique({
    where: { userId: user.id },
    select: {
      city: true,
      preferredWorkMode: true,
      fieldOfStudy: { select: { name: true, slug: true } },
      region: { select: { name: true } },
      skills: { select: { skill: { select: { name: true } } } },
    },
  });
  const matchProfile: MatchProfile = {
    skills: matchSource?.skills.map((entry) => entry.skill.name) ?? [],
    fieldSlug: matchSource?.fieldOfStudy?.slug ?? null,
    fieldName: matchSource?.fieldOfStudy?.name ?? null,
    city: matchSource?.city ?? null,
    regionName: matchSource?.region?.name ?? null,
    preferredWorkMode: matchSource?.preferredWorkMode ?? null,
    wantsPaid: null,
  };
  const openOpportunities = await prisma.internshipOpportunity.findMany({
    where: {
      moderationStatus: 'PUBLISHED',
      deadline: { gte: new Date() },
    },
    select: {
      id: true,
      title: true,
      slug: true,
      city: true,
      workMode: true,
      isPaid: true,
      requiredSkills: true,
      preferredSkills: true,
      field: { select: { name: true, slug: true } },
      region: { select: { name: true } },
      organization: { select: { name: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 60,
  });
  const recommended = openOpportunities
    .map((opportunity) => ({
      opportunity,
      ...calculateMatch(matchProfile, {
        requiredSkills: opportunity.requiredSkills,
        preferredSkills: opportunity.preferredSkills,
        fieldSlug: opportunity.field?.slug ?? null,
        fieldName: opportunity.field?.name ?? null,
        city: opportunity.city,
        regionName: opportunity.region?.name ?? null,
        workMode: opportunity.workMode,
        isPaid: opportunity.isPaid,
      }),
    }))
    .filter((entry) => entry.score >= 30)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const stats = [
    { label: 'Tracked', value: String(savedCount), icon: Bookmark, tone: 'text-blue-500' },
    { label: 'Matches', value: String(recommended.length), icon: Sparkles, tone: 'text-emerald-500' },
    { label: 'Passport views', value: String(profile.passport?.viewCount ?? 0), icon: Eye, tone: 'text-amber-500' },
    { label: 'Profile readiness', value: `${computedReadiness}%`, icon: Award, tone: 'text-violet-500' },
  ];

  return (
    <div className="space-y-6 text-white">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white font-heading">
          Welcome back, {profile.user.fullName.split(' ')[0]}
        </h1>
        <p className="mt-1 text-sm text-slate-300">
          Discover verified opportunities, get notified of matches, and apply directly to employers across Cameroon.
        </p>
      </div>

      <UrgentAcademicMatchCard currentAvailability={profile.availability} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-slate-700/80 bg-slate-900/85 backdrop-blur-xl p-5 shadow-xl hover:border-slate-600 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-3xl font-extrabold text-white font-heading">{stat.value}</span>
              <stat.icon className={`h-6 w-6 ${stat.tone}`} aria-hidden="true" />
            </div>
            <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-slate-400">{stat.label}</p>
          </div>
        ))}
      </div>

      {(todo.length > 0 || unreadCount > 0) && (
          <div className="rounded-3xl border border-blue-500/30 bg-blue-950/40 backdrop-blur-xl p-6 shadow-xl text-white">
            <h2 className="flex items-center gap-2 text-base font-bold text-blue-300 font-heading">
              <Sparkles className="h-4 w-4 text-blue-400" aria-hidden="true" />
              Next actions
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {todo.length > 0 && (
                <li className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl bg-slate-900/70 border border-slate-700/60">
                  <Circle className="h-4 w-4 text-amber-400" aria-hidden="true" />
                  <span className="font-bold text-white">Strengthen your profile:</span>
                  <span className="text-slate-300">
                    {todo.length} checklist item{todo.length === 1 ? '' : 's'} to improve employer visibility
                  </span>
                </li>
              )}
              {unreadCount > 0 && (
                <li className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl bg-slate-900/70 border border-slate-700/60">
                  <Bell className="h-4 w-4 text-blue-400" aria-hidden="true" />
                  <span className="font-bold text-white">
                    {unreadCount} unread opportunity alert{unreadCount === 1 ? '' : 's'}
                  </span>
                </li>
              )}
            </ul>
          </div>
        )}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="rounded-3xl border border-slate-700/80 bg-slate-900/85 backdrop-blur-xl p-6 shadow-xl lg:col-span-2 text-white">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-white font-heading">Profile readiness</h2>
            <Badge
              className={
                computedReadiness === 100
                  ? 'bg-emerald-600 text-white font-bold'
                  : 'bg-amber-500/20 text-amber-300 border-amber-500/30 font-bold'
              }
            >
              {computedReadiness}% complete
            </Badge>
          </div>
          <p className="mt-1 text-xs text-slate-300">
            A complete profile gets shortlisted faster. Select an item to fix it.
          </p>
          <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {checklist.map((item) => (
              <li key={item.id}>
                <Link
                  href={item.href}
                  className="flex items-start gap-2.5 rounded-xl border border-slate-700/60 bg-slate-800/60 p-3 transition-colors hover:border-blue-400 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  {item.done ? (
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5"
                      aria-hidden="true"
                    />
                  ) : (
                    <Circle className="h-4 w-4 shrink-0 text-slate-500 mt-0.5" aria-hidden="true" />
                  )}
                  <span className="min-w-0">
                    <span
                      className={`block text-xs font-semibold ${item.done ? 'text-slate-400 line-through' : 'text-white'
                        }`}
                    >
                      {item.label}
                    </span>
                    <span className="block text-[11px] text-slate-400 mt-0.5">{item.detail}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-3xl border border-slate-700/80 bg-slate-900/85 backdrop-blur-xl p-6 shadow-xl text-white">
          <h2 className="text-base font-bold text-white font-heading">How MANTECH Works</h2>
          <div className="mt-4 space-y-3 text-xs text-slate-300">
            <div className="rounded-xl bg-slate-800/60 border border-slate-700/40 p-3">
              <p className="font-bold text-white">1. Discover &amp; Get Notified</p>
              <p className="mt-1 text-slate-400">Browse verified postings or receive alerts when matching opportunities appear.</p>
            </div>
            <div className="rounded-xl bg-slate-800/60 border border-slate-700/40 p-3">
              <p className="font-bold text-white">2. Apply Directly Yourself</p>
              <p className="mt-1 text-slate-400">Visit the employer&apos;s official website or apply in person with your Passport QR code.</p>
            </div>
            <Link href="/internships" className="block pt-1">
              <Button size="sm" className="w-full bg-blue-600 text-white hover:bg-blue-500 rounded-xl text-xs font-bold">
                <Search className="mr-1.5 h-3.5 w-3.5" />
                Explore Opportunities
              </Button>
            </Link>
          </div>
        </div>
      </div>
      {recommended.length > 0 && (
        <div className="rounded-3xl border border-slate-700/80 bg-slate-900/85 backdrop-blur-xl p-6 shadow-xl text-white">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-bold text-white font-heading">
              <Sparkles className="h-4 w-4 text-blue-400" aria-hidden="true" />
              Recommended for you
            </h2>
            <Link
              href="/internships"
              className="text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors"
            >
              Browse all internships →
            </Link>
          </div>
          <p className="mt-1 text-xs text-slate-300">
            Ranked by how well each live opening matches your skills, field and location.
          </p>
          <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {recommended.map(({ opportunity, score, reasons }) => {
              const color =
                score >= 70
                  ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/30'
                  : score >= 45
                    ? 'bg-amber-950/80 text-amber-300 border border-amber-500/30'
                    : 'bg-slate-800 text-slate-300 border border-slate-700';
              return (
                <li key={opportunity.id}>
                  <Link
                    href={`/internships/${opportunity.slug}`}
                    className="flex h-full flex-col rounded-2xl border border-slate-700/60 bg-slate-800/60 p-4 transition-all hover:border-blue-400 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-bold text-white line-clamp-1">
                        {opportunity.title}
                      </p>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-mono font-bold ${color}`}
                      >
                        {score}%
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      {opportunity.organization.name} · {opportunity.city}
                    </p>
                    <p className="mt-2 text-[11px] text-slate-400">
                      {matchLabel(score)}
                      {reasons.length > 0 ? ` · ${reasons.slice(0, 2).join(' · ')}` : ''}
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="rounded-3xl border border-slate-700/80 bg-slate-900/85 backdrop-blur-xl shadow-xl overflow-hidden text-white">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <h2 className="text-base font-bold text-white font-heading">Tracked Opportunities</h2>
          <Link
            href="/dashboard/intern/applications"
            className="text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors"
          >
            View all →
          </Link>
        </div>
        {savedItems.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <Bookmark className="mx-auto h-8 w-8 text-slate-500" aria-hidden="true" />
            <p className="mt-3 text-xs text-slate-400">
              You have not saved any opportunities yet.
            </p>
            <Link href="/internships" className="mt-4 inline-block">
              <Button size="sm" className="bg-blue-600 text-white hover:bg-blue-500 rounded-xl text-xs">
                Browse opportunities
              </Button>
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-slate-800">
            {savedItems.map((item) => {
              const opp = item.opportunity;
              if (!opp) return null;
              const ext = opp.applicationUrl || opp.organization?.website || null;
              return (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 hover:bg-slate-800/40 transition-colors"
                >
                  <div className="min-w-0">
                    <Link href={`/internships/${opp.slug}`} className="truncate text-sm font-bold text-white hover:text-blue-400 block">
                      {opp.title}
                    </Link>
                    <p className="truncate text-xs text-slate-400">
                      {opp.organization?.name ?? 'Verified Employer'}{opp.city ? ` · ${opp.city}` : ''}
                    </p>
                  </div>
                  {ext ? (
                    <a
                      href={ext.startsWith('http') ? ext : `https://${ext}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 inline-flex items-center gap-1 rounded-full bg-emerald-600/20 border border-emerald-500/30 px-3 py-1 text-xs font-bold text-emerald-300 hover:bg-emerald-600/30"
                    >
                      Apply Externally <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <Link
                      href={`/internships/${opp.slug}`}
                      className="shrink-0 rounded-full bg-blue-600/20 border border-blue-500/30 px-3 py-1 text-xs font-bold text-blue-300 hover:bg-blue-600/30"
                    >
                      View Details
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="rounded-3xl border border-slate-700/80 bg-slate-900/85 backdrop-blur-xl p-6 shadow-xl text-white flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <HistoryIcon className="mt-0.5 h-5 w-5 text-blue-400" aria-hidden="true" />
          <div>
            <h2 className="text-base font-bold text-white font-heading">Your journey</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              {history.length} milestone{history.length === 1 ? '' : 's'} recorded from your
              real activity on MANTECH.
            </p>
          </div>
        </div>
        <Link href="/dashboard/intern/history">
          <Button variant="outline" size="sm" className="border-slate-700 bg-slate-800 text-white hover:bg-slate-700 rounded-xl text-xs">
            View full journey
            <ChevronRight className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </Link>
      </div>

      <div className="rounded-3xl border border-slate-700/80 bg-slate-900/85 backdrop-blur-xl p-6 shadow-xl text-white flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <UserPlus className="mt-0.5 h-5 w-5 text-blue-400" aria-hidden="true" />
          <div>
            <h2 className="text-base font-bold text-white font-heading">Invite friends</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Your code{' '}
              <span className="font-mono font-bold text-amber-300">{referralStats.code}</span>
              {' — '}
              {referralStats.invited} joined
              {referralStats.qualified > 0
                ? `, ${referralStats.qualified} completed onboarding`
                : ''}
              .
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <ShareButton
            path={`/sign-up?ref=${referralStats.code}`}
            title="Join me on MANTECH Nexus"
            text="Create your free account and discover verified internships in Cameroon."
            label="Copy invite link"
          />
          <a
            href={waReferralLink(referralStats.code)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-950/60 px-3.5 py-2 text-xs font-bold text-emerald-300 transition-colors hover:bg-emerald-900/60"
          >
            <MessageCircle className="h-3.5 w-3.5 text-emerald-400" />
            Share on WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
}
