import type { Metadata } from "next";
import { publishedListing } from "@/pages";
import { V2Shell } from "@/site/v2/shell";
import { V2Sitemap } from "@/site/v2-sitemap";
import { V2Icon } from "@/site/v2/ui";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Sitemap | Netofficials",
  description: "Every Netofficials service, technology, industry, location and guide page, grouped by section.",
  alternates: { canonical: "/sitemap" },
};

export default async function SitemapPage() {
  const listing = process.env.DATABASE_URL ? await publishedListing().catch(() => []) : [];
  const extra = ["/case-studies", "/portfolio"].filter((p) => !listing.some((l) => l.path === p)).map((path) => ({ path, title: path === "/portfolio" ? "Portfolio" : "Case studies" }));
  const all = [...listing, ...extra];
  const paths = all.length ? all.map((l) => l.path) : ["/"];
  return (
    <V2Shell page="404" paths={paths} cta={false}>
      <section className="hero--404" aria-labelledby="sm-h">
        <div className="wrap">
          <p className="eyebrow">Sitemap</p>
          <h1 id="sm-h">Every page on Netofficials</h1>
          <p className="lead">Services, technologies, industries, locations and guides, grouped by section. Machine readable versions are at /sitemap.xml and /llms.txt.</p>
          <div className="hero__acts">
            <a className="btn btn--grad" href="/contact">
              Tell us what you need <V2Icon name="arrow" />
            </a>
          </div>
        </div>
      </section>
      <V2Sitemap listing={all} />
    </V2Shell>
  );
}
