import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/authz";

const bodySchema = z.object({
  internProfileId: z.string().min(1),
  notes: z.string().max(2000).optional(),
});

async function getRecruiterOrgId(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      organizationMembers: { select: { organizationId: true } },
    },
  });

  if (!user) return null;

  // If user belongs to an organization, use that org
  if (user.organizationMembers && user.organizationMembers.length > 0) {
    return user.organizationMembers[0].organizationId;
  }

  // If admin, find the first verified company or fallback org
  if (user.role === "ADMIN") {
    const adminOrg = await prisma.organization.findFirst({
      select: { id: true },
      orderBy: { createdAt: "asc" },
    });
    return adminOrg?.id ?? null;
  }

  return null;
}

export async function GET(req: NextRequest) {
  try {
    const user = await requireUser();
    const orgId = await getRecruiterOrgId(user.id);

    if (!orgId) {
      return NextResponse.json({
        items: [],
        savedProfileIds: [],
        total: 0,
        canShortlist: false,
      });
    }

    const { searchParams } = new URL(req.url);
    const internProfileId = searchParams.get("internProfileId");

    // Quick single-candidate check
    if (internProfileId) {
      const saved = await prisma.savedCandidate.findUnique({
        where: {
          organizationId_internProfileId: {
            organizationId: orgId,
            internProfileId,
          },
        },
        select: { id: true, savedAt: true, notes: true },
      });
      return NextResponse.json({
        isSaved: Boolean(saved),
        item: saved,
        canShortlist: true,
      });
    }

    const savedCandidates = await prisma.savedCandidate.findMany({
      where: { organizationId: orgId },
      orderBy: { savedAt: "desc" },
      include: {
        internProfile: {
          include: {
            user: { select: { id: true, fullName: true, avatarUrl: true, email: true } },
            fieldOfStudy: { select: { name: true } },
            region: { select: { name: true } },
          },
        },
      },
    });

    const savedProfileIds = savedCandidates.map((s) => s.internProfileId);

    return NextResponse.json({
      items: savedCandidates,
      savedProfileIds,
      total: savedCandidates.length,
      canShortlist: true,
    });
  } catch (err: unknown) {
    console.error("[talent-shortlist] GET error:", err);
    return NextResponse.json({ error: "Failed to fetch shortlist." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const orgId = await getRecruiterOrgId(user.id);

    if (!orgId) {
      return NextResponse.json(
        { error: "Organization account required to bookmark candidates." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid internProfileId." }, { status: 400 });
    }

    const { internProfileId, notes } = parsed.data;

    // Check intern exists
    const candidate = await prisma.internProfile.findUnique({
      where: { id: internProfileId },
      select: { id: true },
    });
    if (!candidate) {
      return NextResponse.json({ error: "Candidate not found." }, { status: 404 });
    }

    const existing = await prisma.savedCandidate.findUnique({
      where: {
        organizationId_internProfileId: {
          organizationId: orgId,
          internProfileId,
        },
      },
    });

    if (existing) {
      return NextResponse.json({ item: existing, isSaved: true, message: "Already in shortlist." });
    }

    const item = await prisma.savedCandidate.create({
      data: {
        organizationId: orgId,
        internProfileId,
        notes: notes ?? null,
      },
    });

    return NextResponse.json({ item, isSaved: true, message: "Added to shortlist." }, { status: 201 });
  } catch (err: unknown) {
    console.error("[talent-shortlist] POST error:", err);
    return NextResponse.json({ error: "Failed to save candidate." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await requireUser();
    const orgId = await getRecruiterOrgId(user.id);

    if (!orgId) {
      return NextResponse.json(
        { error: "Organization account required." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const internProfileId = searchParams.get("internProfileId");

    if (!internProfileId) {
      return NextResponse.json({ error: "internProfileId is required." }, { status: 400 });
    }

    await prisma.savedCandidate.deleteMany({
      where: {
        organizationId: orgId,
        internProfileId,
      },
    });

    return NextResponse.json({ ok: true, isSaved: false, message: "Removed from shortlist." });
  } catch (err: unknown) {
    console.error("[talent-shortlist] DELETE error:", err);
    return NextResponse.json({ error: "Failed to remove candidate." }, { status: 500 });
  }
}
