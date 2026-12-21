import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { owner } from "@/auth";
import { query } from "@/db";
import { publicItem, relatedItems, pillarById } from "@/portfolio";
import { PortfolioView } from "@/portfolio-page";
import { caseStudyPaths } from "@/case-study-related";
import { mediaPath } from "@/media-path";
import { defaultShareImage } from "@/seo-policy";
import { absoluteUrl } from "@/site-url";

// Public sample project. Published items are visible to everyone; the owner can also preview drafts.
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

// A missing portfolio table (migration not applied yet) reads as "no such project".
const load = async (slug: string) => publicItem(slug, !!(await owner())).catch(() => null);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  if (!process.env.DATABASE_URL) return { robots: { index: false, follow: false } };
  const found = await load((await params).slug);
  if (!found) return { robots: { index: false, follow: false } };
  const { item, status } = found;
  const cover = item.images.find((i) => i.slot === "cover") ?? item.images[0];
  const image = cover
    ? { url: absoluteUrl(mediaPath({ id: cover.asset_id, name: cover.seo_name ?? undefined })), width: cover.width, height: cover.height, alt: cover.alt }
    : { ...defaultShareImage, url: absoluteUrl(defaultShareImage.url) };
  const category = pillarById(item.pillar)?.label ?? "Portfolio";
  const title = `${item.title} | ${category} | Netofficials`.slice(0, 70);
  const description = item.content.summary.slice(0, 160);
  const path = "/portfolio/" + item.slug;
  return {
    title,
    description,
    alternates: { canonical: path },
    ...(status === "published" ? {} : { robots: { index: false, follow: false } }),
    openGraph: { title, description, url: path, siteName: "Netofficials", type: "article", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

export default async function Page({ params }: Props) {
  if (!process.env.DATABASE_URL) notFound();
  const found = await load((await params).slug);
  if (!found) notFound();
  const [pagePaths, extra, related] = await Promise.all([
    query("SELECT path FROM pages WHERE published_revision_id IS NOT NULL").then((r) => r.map((p) => p.path as string)),
    caseStudyPaths(),
    relatedItems(found.item),
  ]);
  return <PortfolioView item={found.item} preview={found.status !== "published"} related={related} paths={[...pagePaths, ...extra]} />;
}
