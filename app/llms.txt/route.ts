import { siteUrl } from "@/site-url";
import { publishedListing, publishedPaths } from "@/pages";
import { publicStudies } from "@/case-studies";
import { publicItems } from "@/portfolio";
import { pillars, sitePage, sitePages } from "@/site-structure";

export const dynamic = "force-dynamic";

const clip = (text: string, max = 160) => {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length <= max ? t : t.slice(0, t.lastIndexOf(" ", max - 1)).replace(/[,;:]$/, "") + "…";
};
// Meta titles carry the brand and keyword suffixes; llms.txt wants the plain name.
const plainTitle = (title: string) => title.split(/\s+[|–—]\s+/)[0].trim();

// llms.txt (llmstxt.org): a map of the site for AI assistants and crawlers.
// Every page published in the admin appears under its section with its own
// title and description, so the file stays current without hand editing.
export async function GET() {
  const base = siteUrl();
  const db = !!process.env.DATABASE_URL;
  const [paths, listing, studies, portfolio] = db
    ? await Promise.all([
        publishedPaths(),
        publishedListing(),
        publicStudies().catch(() => []),
        publicItems().catch(() => []),
      ])
    : [[], [], [], []];
  const live = new Set(paths.map((p) => p.path));
  const meta = new Map(listing.map((p) => [p.path, p]));
  const listed = new Set<string>();

  const line = (path: string, fallback?: { title: string; description?: string }) => {
    listed.add(path);
    const page = sitePage(path);
    const row = meta.get(path);
    const title = page?.label ?? (row?.title ? plainTitle(row.title) : fallback?.title ?? path);
    const about = row?.description || page?.blurb || fallback?.description;
    return `- [${title}](${base}${path})${about ? ": " + clip(about) : ""}`;
  };
  const section = (name: string, list: string[]) =>
    list.length ? [`## ${name}`, "", ...list, ""] : [];

  const out = [
    "# Netofficials",
    "",
    "> Netofficials is an India-based software development company building custom software, mobile apps, AI and machine learning systems, cloud infrastructure and websites for businesses in the US, UK, Australia and beyond. Clients can also hire dedicated developers.",
    "",
    `Enquiries go through ${base}/contact. Each service page describes scope, process, technologies and what affects cost and timeline.`,
    "",
    `A longer version with each page's short answer and key facts is at ${base}/llms-full.txt.`,
    "",
  ];
  if (live.has("/")) out.push(...section("Start here", [line("/"), ...(live.has("/services") ? [line("/services")] : [])]));

  for (const pillar of pillars) {
    const pages = [
      pillar.hub,
      ...sitePages.filter((p) => p.pillar === pillar.id && p.type !== "pillar").map((p) => p.path),
    ].filter((p) => live.has(p) && !listed.has(p));
    out.push(...section(pillar.label, pages.map((p) => line(p))));
  }

  const locations = [...live].filter((p) => p.startsWith("/software-development-company-")).sort();
  out.push(...section("Locations served", locations.map((p) => line(p))));

  out.push(
    ...section("Case studies", [
      ...(studies.length ? [line("/case-studies", { title: "Case studies", description: "Projects delivered, with the challenge, approach and results." })] : []),
      ...studies.map((s) =>
        line(`/case-studies/${s.slug}`, {
          title: s.content.headline || s.title,
          description: s.content.summary,
        }),
      ),
    ]),
  );

  out.push(
    ...section("Portfolio (illustrative sample projects)", [
      ...(portfolio.length ? [line("/portfolio", { title: "Portfolio", description: "Sample projects by service category: the problem, what was built and the outcome." })] : []),
      ...portfolio.map((i) => line(`/portfolio/${i.slug}`, { title: i.title, description: i.content.summary })),
    ]),
  );

  const guides = [...live].filter((p) => p.startsWith("/blog/")).sort();
  out.push(
    ...section("Guides", [
      ...(live.has("/blog") ? [line("/blog", { title: "Blog" })] : []),
      ...guides.map((p) => line(p)),
    ]),
  );

  const company = [
    "/about",
    "/about/killol-desai",
    "/how-we-work",
    "/engagement-models",
    "/why-choose-netofficials",
    "/faq",
    "/careers",
    "/contact",
  ].filter((p) => live.has(p) || p === "/about/killol-desai");
  out.push(
    ...section(
      "Company",
      company.map((p) =>
        line(p, p === "/about/killol-desai" ? { title: "Killol Desai, founder", description: "Profile of the founder of Netofficials." } : undefined),
      ),
    ),
  );

  // Anything else published (new hubs, one-off pages) is still listed.
  const legal = ["/privacy-policy", "/terms"];
  const rest = [...live]
    .filter((p) => !listed.has(p) && !legal.includes(p) && !["/404", "/thank-you"].includes(p))
    .sort();
  out.push(...section("More pages", rest.map((p) => line(p))));
  out.push(...section("Optional", legal.filter((p) => live.has(p)).map((p) => line(p))));

  return new Response(out.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
