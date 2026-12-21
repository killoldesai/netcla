import { mediaPath } from "./media-path";

const clean = (value: string | undefined | null) => (value ?? "").replace(/\s+/g, " ").trim();
const iso = (value: string | Date | null | undefined) => (value ? new Date(value).toISOString() : undefined);

type Study = { title: string; slug: string; published_at?: string | Date | null; updated_at?: string | Date | null };
type Image = { asset_id: string; slot?: string; alt?: string | null; asset_alt?: string | null; seo_name?: string | null; width?: number | null; height?: number | null };

/**
 * Structured data for one published case study: an Article that names Netofficials as author and publisher, a breadcrumb trail
 * and the Organization node. Only fields the study actually holds are written, and an unpublished preview gets none.
 */
export function caseStudyGraph(input: { site: string; study: Study; content: any; images: Image[] }) {
  const base = input.site.replace(/\/$/, "");
  const { study, content: c } = input;
  const url = `${base}/case-studies/${study.slug}`;
  const org = { "@type": "Organization", "@id": base + "/#organization", name: "Netofficials", url: base };
  const cover = input.images.find((i) => i.slot === "cover") ?? input.images[0];
  const image = cover
    ? {
        "@type": "ImageObject",
        url: base + mediaPath({ id: cover.asset_id, name: cover.seo_name ?? undefined }),
        ...(cover.width && cover.height ? { width: cover.width, height: cover.height } : {}),
        ...(clean(cover.alt || cover.asset_alt) ? { caption: clean(cover.alt || cover.asset_alt) } : {}),
      }
    : undefined;
  const keywords = [c.primaryKeyword, ...(c.secondaryKeywords ?? [])].map(clean).filter(Boolean);
  const about = (c.services ?? []).map(clean).filter(Boolean).map((name: string) => ({ "@type": "Service", name, provider: { "@id": org["@id"] } }));
  const article = {
    "@type": "Article",
    "@id": url + "#article",
    headline: clean(study.title).slice(0, 110),
    description: clean(c.metaDescription || c.summary),
    url,
    mainEntityOfPage: url,
    inLanguage: "en",
    ...(iso(study.published_at) ? { datePublished: iso(study.published_at) } : {}),
    ...(iso(study.updated_at ?? study.published_at) ? { dateModified: iso(study.updated_at ?? study.published_at) } : {}),
    author: { "@id": org["@id"] },
    publisher: { "@id": org["@id"] },
    ...(image ? { image } : {}),
    ...(keywords.length ? { keywords: keywords.join(", ") } : {}),
    ...(about.length ? { about } : {}),
    ...(clean(c.client?.industry) ? { articleSection: clean(c.client.industry) } : {}),
    ...(clean(c.disclosure) ? { disambiguatingDescription: clean(c.disclosure) } : {}),
  };
  const crumbs = {
    "@type": "BreadcrumbList",
    "@id": url + "#breadcrumb",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: base + "/" },
      { "@type": "ListItem", position: 2, name: "Case studies", item: base + "/case-studies" },
      { "@type": "ListItem", position: 3, name: clean(study.title), item: url },
    ],
  };
  return { "@context": "https://schema.org", "@graph": [org, article, crumbs] };
}
