import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { APP_CONFIG } from "@/lib/config";

type Props = {
  params: Promise<{ slug: string }>;
  children: React.ReactNode;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const BASE = APP_CONFIG.url;

  try {
    const opp = await prisma.internshipOpportunity.findUnique({
      where: { slug },
      include: {
        organization: { select: { name: true, logoUrl: true } },
        field: { select: { name: true } },
        region: { select: { name: true } },
      },
    });

    if (!opp) {
      return {
        title: "Internship Opportunity | MANTECH Nexus",
        description: "Discover verified internship opportunities in Cameroon on MANTECH Nexus.",
      };
    }

    const orgName = opp.organization?.name ?? "Verified Employer";
    const city = opp.city ?? opp.region?.name ?? "Cameroon";
    const field = opp.field?.name ?? "";
    const stipend = opp.isPaid && opp.allowanceXAF && opp.allowanceXAF > 0
      ? ` · ${opp.allowanceXAF.toLocaleString()} FCFA/mo`
      : "";

    const title = `${opp.title} – ${orgName} | MANTECH Nexus`;
    const description = `${field ? `[${field}] ` : ""}Internship at ${orgName} in ${city}${stipend}. Apply via MANTECH Nexus – Cameroon's #1 internship discovery platform.`;
    const url = `${BASE}/internships/${slug}`;
    const image = opp.organization?.logoUrl ?? `${BASE}/og-default.png`;

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        url,
        siteName: "MANTECH Nexus",
        images: [{ url: image, width: 400, height: 400, alt: orgName }],
        type: "article",
        locale: "en_CM",
      },
      twitter: {
        card: "summary",
        title,
        description,
        images: [image],
      },
      alternates: { canonical: url },
    };
  } catch {
    return {
      title: "Internship Opportunity | MANTECH Nexus",
      description: "Discover verified internship opportunities in Cameroon on MANTECH Nexus.",
    };
  }
}

export default function InternshipSlugLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
