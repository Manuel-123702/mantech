import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/authz";
import { prisma } from "@/lib/prisma";

const VALID_STATUSES = ["SAVED", "APPLIED_ONLINE", "APPLIED_IN_PERSON"] as const;
type TrackStatus = (typeof VALID_STATUSES)[number];

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const body = await req.json();
    const status = body?.status as string;

    if (!VALID_STATUSES.includes(status as TrackStatus)) {
      return NextResponse.json(
        { error: `Invalid status. Valid values: ${VALID_STATUSES.join(", ")}` },
        { status: 400 }
      );
    }

    // Verify ownership before update
    const existing = await prisma.savedOpportunity.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: "Saved opportunity not found." }, { status: 404 });
    }

    const updated = await prisma.savedOpportunity.update({
      where: { id },
      data: { userStatus: status },
    });

    return NextResponse.json({ id: updated.id, userStatus: updated.userStatus });
  } catch (err: unknown) {
    console.error("[saved-opportunities/status]", err);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}
