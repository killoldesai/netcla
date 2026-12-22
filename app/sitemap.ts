import { isStaging } from "@/staging";
import { absoluteUrl } from "@/site-url";
import { publishedPaths } from "@/pages";
import { isIndexable } from "@/seo-policy";
import { company } from "@/company";
import { publicStudies } from "@/case-studies";
import { publicItems } from "@/portfolio";
export const dynamic = "force-dynamic";
export default async function sitemap() {
  if (!process.env.DATABASE_URL || isStaging()) return [];
  const pages = (await publishedPaths()).filter((p) => isIndexable(p.path)).map((p) => ({
    url: absoluteUrl(p.path),
    lastModified: p.updated_at,
  }));
  const studies = await publicStudies();
  const caseStudies = studies.length ? [{ url: absoluteUrl("/case-studies") }, ...studies.map((c) => ({ url: absoluteUrl("/case-studies/" + c.slug), lastModified: c.publishedAt ?? undefined }))] : [];
  const items = await publicItems().catch(() => []);
  const portfolio = items.length ? [...(pages.some((p) => p.url === absoluteUrl("/portfolio")) ? [] : [{ url: absoluteUrl("/portfolio") }]), ...items.map((i) => ({ url: absoluteUrl("/portfolio/" + i.slug), lastModified: i.publishedAt ?? undefined }))] : [];
  return [...pages, ...caseStudies, ...portfolio, { url: absoluteUrl(company.founder.path) }, { url: absoluteUrl("/sitemap") }];
}
