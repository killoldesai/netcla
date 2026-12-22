import { sitemapBlocks } from "../section-sitemap";
import { V2Icon } from "./v2/ui";

/** Section-wise sitemap in the v2 markup. Same blocks as SectionSitemap, built from the published listing. */
export function V2Sitemap({ listing }: { listing: { path: string; title?: string | null }[] }) {
  const blocks = sitemapBlocks(listing);
  if (!blocks.length) return null;
  return (
    <section id="sitemap" className="sec sec--cloud nf-sitemap" aria-labelledby="sitemap-heading">
      <div className="wrap">
        <div className="sec__head rv">
          <p className="eyebrow">Sitemap</p>
          <h2 className="h2" id="sitemap-heading">Every live page, grouped by section</h2>
        </div>
        {blocks.map((b) => (
          <div key={b.id} className="nf-sm rv">
            <div className="nf-sm__head">
              <div>
                <h3 className="h3">{b.title}</h3>
                {b.blurb && <p className="muted">{b.blurb}</p>}
              </div>
              {b.hub && (
                <a className="tlink" href={b.hub.path}>
                  <span>Explore {b.title}</span>
                  <V2Icon name="arrow" />
                </a>
              )}
            </div>
            <div className="nf-sm__grid">
              {b.groups.map((g) => (
                <nav key={g.heading ?? "all"} className="nf-sm__box" aria-label={`${b.title}${g.heading ? " - " + g.heading : ""}`}>
                  <h4>{g.heading ?? b.title}</h4>
                  <ul>
                    {g.links.map((l) => (
                      <li key={l.path}>
                        <a href={l.path}>{l.label}</a>
                      </li>
                    ))}
                  </ul>
                </nav>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
