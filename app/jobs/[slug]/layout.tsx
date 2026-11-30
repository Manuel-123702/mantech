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
    const job = await prisma.job.findUnique({
      where: { slug },
      include: {
        organization: { select: { name: true, logoUrl: true } },
        field: { select: { name: true } },
        region: { select: { name: true } },
      },
    });

    if (!job) {
      return {
        title: "Job Opportunity | MANTECH Nexus",
        description: "Discover verified job opportunities in Cameroon on MANTECH Nexus.",
      };
    }

    const orgName = job.organization?.name ?? "Verified Employer";
    const city = job.city ?? job.region?.name ?? "Cameroon";
    const field = job.field?.name ?? "";
    const salary =
      job.salaryMinXAF && job.salaryMinXAF > 0
        ? ` · From ${job.salaryMinXAF.toLocaleString()} FCFA/mo`
        : "";

    const title = `${job.title} – ${orgName} | MANTECH Nexus`;
    const description = `${field ? `[${field}] ` : ""}Job at ${orgName} in ${city}${salary}. Find it on MANTECH Nexus – Cameroon's career discovery platform.`;
    const url = `${BASE}/jobs/${slug}`;
    const image = job.organization?.logoUrl ?? `${BASE}/og-default.png`;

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
      title: "Job Opportunity | MANTECH Nexus",
      description: "Discover verified job opportunities in Cameroon on MANTECH Nexus.",
    };
  }
}

export default function JobSlugLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
