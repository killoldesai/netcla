import { V2Icon } from "./site/v2/ui";
import { mediaPath } from "./media-path";
import { publicItems, type PublicItem } from "./portfolio";
import { sitePage } from "./site-structure";
import { RelatedCaseStudies } from "./related-case-studies";

/** Published sample projects that are about this page: same service first, then, on a category hub, the rest of its category. */
export async function relatedItemsFor(path: string, limit = 3): Promise<PublicItem[]> {
  const page = sitePage(path);
  const items = await publicItems();
  return items
    .map((i) => ({ i, score: (i.servicePath === path ? 3 : 0) + (page?.type === "pillar" && page.pillar === i.pillar ? 1 : 0) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.i);
}

/** "Sample projects" block for service and category hub pages, beside the case studies. Renders nothing when none match. */
export async function RelatedPortfolio({ path, v2 = false }: { path: string; v2?: boolean }) {
  if (!v2) return null;
  const items = await relatedItemsFor(path, 3).catch(() => []);
  if (!items.length) return null;
  return (
    <section className="sec v3-related-portfolio csr" aria-labelledby="related-portfolio-title">
      <div className="wrap">
        <div className="csr__head rv">
          <div>
            <span className="eyebrow">Sample projects</span>
            <h2 className="h2" id="related-portfolio-title">Portfolio</h2>
          </div>
          <a className="btn btn--ghost" href="/portfolio">
            All sample projects <V2Icon name="arrow" />
          </a>
        </div>
        <div className="csr__more csr__more--three">
          {items.map((i, n) => {
            const cover = i.images.find((m) => m.slot === "cover") ?? i.images[0];
            return (
              <a key={i.slug} className="csr__card rv" href={`/portfolio/${i.slug}`} style={{ transitionDelay: `${n * 0.1}s` }}>
                {cover && (
                  <span className="csr__thumb">
                    <img src={mediaPath({ id: cover.asset_id, name: cover.seo_name ?? undefined })} alt={cover.alt} width={cover.width} height={cover.height} loading="lazy" decoding="async" />
                  </span>
                )}
                <span className="csr__txt">
                  <small>{i.service}</small>
                  <h3>{i.title}</h3>
                </span>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/** The slot beside the page body: case studies and sample projects. */
export async function RelatedWork({ path, v2 = false }: { path: string; v2?: boolean }) {
  return (
    <>
      <RelatedCaseStudies path={path} v2={v2} />
      <RelatedPortfolio path={path} v2={v2} />
    </>
  );
}
