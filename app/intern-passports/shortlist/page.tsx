import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { CandidateAvatar } from "@/components/shared/candidate-avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Bookmark,
  ArrowLeft,
  GraduationCap,
  MapPin,
  Clock,
  Award,
  Search,
} from "lucide-react";
import { CandidateBookmarkButton } from "@/components/shared/candidate-bookmark-button";
import { CvViewButton } from "@/components/shared/cv-viewer-modal";

export const metadata = {
  title: "Talent Shortlist | MANTECH Nexus",
  description: "Review and manage your bookmarked candidates on MANTECH Nexus.",
  robots: { index: false, follow: false },
};

export default async function TalentShortlistPage() {
  const session = await auth();
  const userId = session.userId;
  if (!userId) redirect("/sign-in?redirect_url=/intern-passports/shortlist");

  const user = await prisma.user.findUnique({
    where: { clerkId: userId },
    include: {
      organizationMembers: { select: { organizationId: true } },
    },
  });

  if (!user) redirect("/dashboard");

  // Determine organization
  let orgId: string | null = user.organizationMembers?.[0]?.organizationId ?? null;
  if (!orgId && user.role === "ADMIN") {
    const firstOrg = await prisma.organization.findFirst({ select: { id: true } });
    orgId = firstOrg?.id ?? null;
  }

  let savedList: Array<any> = [];
  if (orgId) {
    const validOrgId = orgId;
    try {
      savedList = await prisma.savedCandidate.findMany({
        where: { organizationId: validOrgId },
        orderBy: { savedAt: "desc" },
        include: {
          internProfile: {
            include: {
              user: { select: { id: true, fullName: true, avatarUrl: true, email: true } },
              fieldOfStudy: { select: { name: true } },
              region: { select: { name: true } },
              passport: { select: { passportNumber: true, headline: true } },
              skills: { include: { skill: { select: { id: true, name: true } } } },
            },
          },
        },
      });
    } catch {
      savedList = [];
    }
  }

  return (
    <main
      className="min-h-screen bg-cover bg-center bg-fixed relative"
      style={{ backgroundImage: "url('/images/passports_dash_bg.svg')" }}
    >
      <div className="absolute inset-0 bg-slate-950/88" aria-hidden />

      <div className="relative z-10 container-mantech px-4 py-10">
        <div className="max-w-6xl mx-auto">
          {/* Back button */}
          <div className="mb-6">
            <Link href="/intern-passports" className="inline-block">
              <Button
                variant="outline"
                className="border-slate-600/60 text-slate-300 bg-slate-800/60 hover:bg-slate-700/80 hover:text-white backdrop-blur-sm gap-2"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Candidate Directory
              </Button>
            </Link>
          </div>

          {/* Header */}
          <div className="mb-8 rounded-2xl border border-amber-500/30 bg-slate-900/80 backdrop-blur-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Bookmark className="h-6 w-6 text-amber-400 fill-amber-400/20" />
                <h1 className="text-2xl sm:text-3xl font-bold text-white font-heading">
                  Talent Shortlist
                </h1>
                <Badge className="bg-amber-950/70 text-amber-300 border border-amber-500/40">
                  {savedList.length} candidate{savedList.length === 1 ? "" : "s"}
                </Badge>
              </div>
              <p className="text-sm text-slate-300 max-w-xl">
                Your bookmarked candidates for ongoing and future hiring. Review readiness, inspect verified passports, and access CVs directly.
              </p>
            </div>
            <Link href="/intern-passports">
              <Button className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md">
                <Search className="mr-2 h-4 w-4" />
                Find More Talent
              </Button>
            </Link>
          </div>

          {/* Candidates Grid / Empty State */}
          {savedList.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-700/60 bg-slate-900/60 backdrop-blur-xl py-16 px-4 text-center">
              <Bookmark className="mx-auto h-12 w-12 text-slate-600 mb-3" />
              <h2 className="text-lg font-bold text-white">Your shortlist is empty</h2>
              <p className="mt-2 text-sm text-slate-400 max-w-md mx-auto">
                As you browse the Candidate Directory, click the bookmark icon on any candidate to save them here for quick review.
              </p>
              <Link href="/intern-passports" className="mt-6 inline-block">
                <Button className="bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold">
                  Browse Intern Passports
                </Button>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {savedList.map((item) => {
                const intern = item.internProfile;
                if (!intern) return null;
                const profileUser = intern.user;
                const field = intern.fieldOfStudy?.name;
                const region = intern.region?.name;
                const avail = intern.availability;
                const qual = intern.qualification;
                const readiness = intern.readinessScore ?? 0;
                const skills = (intern.skills || []).map((s: any) => s.skill).filter(Boolean);

                return (
                  <article
                    key={item.id}
                    className="bg-slate-900/85 border border-slate-700/60 backdrop-blur-xl rounded-2xl p-5 flex flex-col justify-between hover:border-amber-500/40 transition-all hover:shadow-xl group"
                  >
                    <div>
                      {/* Top strip */}
                      <div className="flex items-start justify-between gap-3 mb-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <CandidateAvatar
                            src={profileUser?.avatarUrl}
                            name={profileUser?.fullName || "Candidate"}
                            size="md"
                          />
                          <div className="min-w-0">
                            <h3 className="font-bold text-white text-base truncate group-hover:text-amber-300 transition-colors">
                              {profileUser?.fullName || "Candidate"}
                            </h3>
                            <p className="text-xs text-slate-400 truncate">
                              {intern.passport?.headline || field || "Internship Candidate"}
                            </p>
                          </div>
                        </div>
                        <CandidateBookmarkButton
                          internProfileId={intern.id}
                          candidateName={profileUser?.fullName}
                          variant="icon"
                          initialSaved={true}
                        />
                      </div>

                      {/* Badges */}
                      <div className="flex flex-wrap items-center gap-1.5 mb-3">
                        {field && (
                          <Badge className="bg-blue-950/70 text-blue-300 border border-blue-500/30 text-[10px]">
                            {field}
                          </Badge>
                        )}
                        <Badge className="bg-emerald-950/70 text-emerald-300 border border-emerald-500/30 text-[10px]">
                          {readiness}% Readiness
                        </Badge>
                      </div>

                      {/* Details */}
                      <div className="space-y-1.5 text-xs text-slate-300 mb-4">
                        {(region || intern.city) && (
                          <div className="flex items-center gap-1.5 text-slate-400">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                            <span className="truncate">{intern.city || region}</span>
                          </div>
                        )}
                        {qual && (
                          <div className="flex items-center gap-1.5 text-slate-400">
                            <Award className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                            <span className="truncate">{qual}</span>
                          </div>
                        )}
                        {avail && (
                          <div className="flex items-center gap-1.5 text-slate-400">
                            <Clock className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                            <span className="truncate">{avail.replace(/_/g, " ")}</span>
                          </div>
                        )}
                      </div>

                      {/* Skills */}
                      {skills.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-4">
                          {skills.slice(0, 3).map((s: any) => (
                            <span
                              key={s.id}
                              className="px-2 py-0.5 rounded-lg bg-slate-800 border border-slate-700/60 text-[10px] text-slate-300"
                            >
                              {s.name}
                            </span>
                          ))}
                          {skills.length > 3 && (
                            <span className="px-1.5 py-0.5 text-[10px] text-slate-500">
                              +{skills.length - 3}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Bottom Actions */}
                    <div className="flex items-center gap-2 pt-3 border-t border-slate-800">
                      <Link
                        href={`/intern-passports/${intern.id}`}
                        className="flex-1 inline-flex items-center justify-center rounded-xl bg-slate-800 border border-slate-700 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-700 transition"
                      >
                        Passport
                      </Link>
                      {intern.cvUrl && (
                        <CvViewButton
                          cvUrl={intern.cvUrl}
                          candidateName={profileUser?.fullName}
                          fileName={intern.cvFileName || "Curriculum Vitae.pdf"}
                          label="View CV"
                          className="flex-1 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-3 py-2 rounded-xl"
                        />
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
