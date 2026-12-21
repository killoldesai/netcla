import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { query } from "@/db";
import { pillarById, publicItems } from "@/portfolio";
import { PortfolioIndex } from "@/portfolio-page";
import { caseStudyPaths } from "@/case-study-related";
import CmsPage, { generateMetadata as cmsMetadata } from "../[[...slug]]/page";

export const dynamic = "force-dynamic";

// The manually maintained /portfolio page stays in charge until at least one sample project is published (or while
// the portfolio tables do not exist yet), so this route never replaces live content with an empty page.
const cms = { params: Promise.resolve({ slug: ["portfolio"] }) };
const published = () => publicItems().catch(() => []);
const pageNumber = (value?: string) => (/^\d{1,3}$/.test(value ?? "") ? Math.max(1, Number(value)) : 1);

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ category?: string; page?: string }> }): Promise<Metadata> {
  const items = await published();
  if (!items.length) return cmsMetadata(cms);
  const live = items.some((i) => i.origin === "live");
  return {
    title: live ? "Portfolio: Live Projects and Samples | Netofficials" : "Portfolio of Sample Projects | Netofficials",
    description: live
      ? "Sites Netofficials owns and runs, plus sample projects for each service category. Samples do not name clients and their figures are examples."
      : "Sample projects for each service category: the problem, what was built and the outcome. Clients are not named and figures are examples.",
    alternates: { canonical: pageNumber((await searchParams).page) > 1 ? `/portfolio?page=${pageNumber((await searchParams).page)}` : "/portfolio" },
  };
}

export default async function Page({ searchParams }: { searchParams: Promise<{ category?: string; page?: string }> }) {
  const all = await published();
  if (!all.length) return CmsPage(cms);
  if (!process.env.DATABASE_URL) notFound();
  const { category, page } = await searchParams;
  const active = category && pillarById(category) ? category : undefined;
  const [pagePaths, extra] = await Promise.all([
    query("SELECT path FROM pages WHERE published_revision_id IS NOT NULL").then((r) => r.map((p) => p.path as string)),
    caseStudyPaths(),
  ]);
  return <PortfolioIndex items={active ? all.filter((i) => i.pillar === active) : all} active={active} page={pageNumber(page)} paths={[...pagePaths, ...extra]} />;
}
