import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { query } from "@/db";
import { publicStudies } from "@/case-studies";
import { CaseStudyIndex } from "@/case-study-page";
import { caseStudyPaths } from "@/case-study-related";

export const dynamic = "force-dynamic";

const pageNumber = (value?: string) => (/^\d{1,3}$/.test(value ?? "") ? Math.max(1, Number(value)) : 1);

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ page?: string }> }): Promise<Metadata> {
  const page = pageNumber((await searchParams).page);
  return {
    title: "Case Studies | Netofficials",
    description: "How software projects were scoped and delivered: the problem, what Netofficials built and what changed for the business.",
    alternates: { canonical: page > 1 ? `/case-studies?page=${page}` : "/case-studies" },
  };
}

export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = pageNumber((await searchParams).page);
  if (!process.env.DATABASE_URL) notFound();
  const [studies, pagePaths, extra] = await Promise.all([
    publicStudies(),
    query("SELECT path FROM pages WHERE published_revision_id IS NOT NULL").then((r) => r.map((p) => p.path as string)),
    caseStudyPaths(),
  ]);
  const paths = [...pagePaths, ...extra];
  return <CaseStudyIndex studies={studies} paths={paths} page={page} />;
}
