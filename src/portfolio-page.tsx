import { V2Shell } from "./site/v2/shell";
import { V2Crumbs, V2Icon, V2_VERSION } from "./site/v2/ui";
import { SceneHero } from "./site/v2/scene-hero";
import { HeroScene } from "./site/v2/hero-scenes";
import { mediaPath } from "./media-path";
import { absoluteUrl } from "./site-url";
import { pillars, pillarById, type PublicImage, type PublicItem } from "./portfolio";

const TINTS = ["var(--p-lavender)", "var(--p-sky)", "var(--p-lime)", "var(--p-peach)", "var(--p-pink)", "var(--p-peri)"];
const src = (i: PublicImage) => mediaPath({ id: i.asset_id, name: i.seo_name ?? undefined });
const paragraphs = (value: string) => value.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
const coverOf = (item: PublicItem) => item.images.find((i) => i.slot === "cover") ?? item.images[0];
const ld = (graph: unknown) => (
  <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replaceAll("<", "\\u003c") }} />
);

/** One card, used by the index and by the related block on a detail page. */
function Card({ item, i }: { item: PublicItem; i: number }) {
  const cover = coverOf(item);
  const meta = (item.origin === "live" ? ["Live project", item.industry] : [pillarById(item.pillar)?.label, item.industry]).filter(Boolean) as string[];
  return (
    <a className="cs-card rv" href={`/portfolio/${item.slug}`} style={{ transitionDelay: `${(i % 3) * 0.1}s` }}>
      {cover && (
        <span className="cs-card__img" style={{ background: TINTS[i % TINTS.length] }}>
          <img src={src(cover)} alt={cover.alt} width={cover.width} height={cover.height} loading="lazy" decoding="async" />
        </span>
      )}
      <span className="cs-card__body">
        <span className="cs-card__meta">
          {meta.map((m) => (
            <i key={m}>{m}</i>
          ))}
        </span>
        <h2>{item.title}</h2>
        {item.content.summary && <p>{item.content.summary}</p>}
        <span className="cs-card__go">
          {item.origin === "live" ? "About the site" : "View the project"} <V2Icon name="arrow" />
        </span>
      </span>
    </a>
  );
}

/** Sample projects shown per page: three rows of three. */
export const PAGE_SIZE = 9;

export function PortfolioIndex({ items, active, paths, page = 1 }: { items: PublicItem[]; active?: string; paths: string[]; page?: number }) {
  const live = items.filter((i) => i.origin === "live");
  const samples = items.filter((i) => i.origin !== "live");
  const pages = Math.max(1, Math.ceil(samples.length / PAGE_SIZE));
  const current = Math.min(Math.max(1, page), pages);
  const shown = samples.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const pageHref = (n: number) => {
    const q = new URLSearchParams();
    if (active) q.set("category", active);
    if (n > 1) q.set("page", String(n));
    return "/portfolio" + (q.size ? "?" + q : "") + "#projects";
  };
  const base = absoluteUrl("/portfolio");
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": base + "#page",
        url: base,
        name: live.length ? "Portfolio: live projects and samples" : "Portfolio of sample projects",
        description: live.length ? "Sites Netofficials owns and runs, and sample projects by service category." : "Sample projects by service category: the problem, what was built and the outcome.",
        isPartOf: { "@id": absoluteUrl("/") + "#website" },
        publisher: { "@id": absoluteUrl("/") + "#organization" },
        mainEntity: {
          "@type": "ItemList",
          itemListElement: items.map((it, n) => ({ "@type": "ListItem", position: n + 1, url: absoluteUrl("/portfolio/" + it.slug), name: it.title })),
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Portfolio", item: base },
        ],
      },
    ],
  };
  return (
    <V2Shell page="case-studies" paths={paths}>
      <SceneHero
        labelId="pf-h1"
        trail={[{ label: "Home", href: "/" }, { label: "Portfolio" }]}
        eyebrow="Portfolio"
        h1={live.length ? "Our work: live projects and samples" : "Sample projects across our services"}
        sub={live.length ? "Sites we own and run, plus illustrative sample projects for each service category. Samples do not name clients and their figures are examples." : "Illustrative projects for each service category: the problem, what we built and what changed. Clients are not named and figures are examples."}
        actions={
          <a className="btn btn--grad" href="#projects">
            Browse the projects <V2Icon name="arrow" />
          </a>
        }
        scene={<HeroScene kind="gallery" title="Portfolio" items={[]} stack={["All", "Software", "Mobile", "AI"]} bubble="Problem, build, outcome" />}
      />
      <section className="sec" id="projects">
        <div className="wrap">
          <nav className="cs-filter" aria-label="Portfolio categories">
            <a className="cs-filter__link" href="/portfolio" aria-current={active ? undefined : "page"}>All</a>
            {pillars.map((p) => (
              <a key={p.id} className="cs-filter__link" href={`/portfolio?category=${p.id}`} aria-current={active === p.id ? "page" : undefined}>
                {p.label}
              </a>
            ))}
          </nav>
          {items.length === 0 ? (
            <p className="lead muted">Projects in this category are being added. Check back soon.</p>
          ) : (
            <>
              {live.length > 0 && current === 1 && (
                <>
                  <h2 className="h3 pf-group">Our live projects</h2>
                  <div className="cs-cards cs-cards--three">
                    {live.map((it, i) => (
                      <Card key={it.slug} item={it} i={i} />
                    ))}
                  </div>
                </>
              )}
              {samples.length > 0 && (
                <>
                  {live.length > 0 && <h2 className="h3 pf-group">Sample projects by category</h2>}
                  <div className="cs-cards cs-cards--three">
                    {shown.map((it, i) => (
                      <Card key={it.slug} item={it} i={i} />
                    ))}
                  </div>
                  {pages > 1 && (
                    <nav className="pf-pager" aria-label="Sample project pages">
                      {current > 1 && <a href={pageHref(current - 1)} rel="prev">Previous</a>}
                      {Array.from({ length: pages }, (_, n) => (
                        <a key={n} href={pageHref(n + 1)} aria-current={n + 1 === current ? "page" : undefined}>{n + 1}</a>
                      ))}
                      {current < pages && <a href={pageHref(current + 1)} rel="next">Next</a>}
                    </nav>
                  )}
                </>
              )}
            </>
          )}
          {samples.length > 0 && <p className="muted cs-disclosure-note">The sample projects are illustrative, with example data. None names a real client.</p>}
        </div>
      </section>
      {ld(graph)}
    </V2Shell>
  );
}

export function PortfolioView({ item, preview, related, paths }: { item: PublicItem; preview: boolean; related: PublicItem[]; paths: string[] }) {
  const c = item.content;
  const cover = coverOf(item);
  const rest = item.images.filter((i) => i.id !== cover?.id);
  const url = absoluteUrl("/portfolio/" + item.slug);
  const category = pillarById(item.pillar)?.label ?? "";
  const isLive = item.origin === "live";
  const blocks = isLive
    ? ([["About the site", c.problem], ["What it offers", c.built]] as const)
    : ([["The problem", c.problem], ["What we built", c.built], ["The outcome", c.outcome]] as const);
  const facts: [string, string, string?][] = [
    ["Category", category, `/portfolio?category=${item.pillar}`],
    ["Service", item.service, paths.includes(item.servicePath) ? item.servicePath : undefined],
    ["Industry", item.industry],
    ["Owner", isLive ? c.client : ""],
    ["Client", isLive ? "" : c.client],
    ["Location", item.location],
    ["Duration", c.duration],
    ["Website", isLive ? c.liveUrl.replace(/^https:\/\//, "").replace(/\/$/, "") : "", isLive ? c.liveUrl : undefined],
  ].filter((f): f is [string, string, string?] => !!f[1]);
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CreativeWork",
        "@id": url + "#work",
        url,
        name: item.title,
        description: c.summary,
        abstract: c.disclosure,
        genre: category,
        about: item.service || category,
        ...(isLive && c.liveUrl ? { sameAs: c.liveUrl } : {}),
        creator: { "@id": absoluteUrl("/") + "#organization" },
        publisher: { "@id": absoluteUrl("/") + "#organization" },
        isPartOf: { "@id": absoluteUrl("/portfolio") + "#page" },
        ...(item.publishedAt ? { datePublished: new Date(item.publishedAt).toISOString() } : {}),
        ...(cover ? { image: absoluteUrl(src(cover)) } : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Portfolio", item: absoluteUrl("/portfolio") },
          { "@type": "ListItem", position: 3, name: item.title, item: url },
        ],
      },
    ],
  };
  return (
    <V2Shell page="case-studies" paths={paths} cta={false}>
      <link rel="stylesheet" href={`/assets/v2/home.css?v=${V2_VERSION}`} />
      <link rel="stylesheet" href={`/assets/v2/pages/showcase.css?v=${V2_VERSION}`} />
      <section className="hero sc-hero cs-hero">
        <div className="wrap hero__grid">
          <div className="hero__copy">
            <V2Crumbs trail={[{ label: "Home", href: "/" }, { label: "Portfolio", href: "/portfolio" }, { label: item.title }]} />
            {preview && <p className="cs-preview" role="status">Preview. This project is not published, so only you can see this page.</p>}
            <p className="eyebrow">{isLive ? "Live project" : `${category} sample project`}</p>
            <h1>{item.title}</h1>
            {c.summary && <p className="hero__sub">{c.summary}</p>}
            <ul className="cs-meta">
              {[item.industry, item.location, c.duration].filter(Boolean).map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </div>
          {cover && (
            <div className="cs-visual rv">
              <figure className="cs-cover cs-cover--fit">
                <img src={src(cover)} alt={cover.alt} width={cover.width} height={cover.height} />
              </figure>
            </div>
          )}
        </div>
      </section>

      <section className="sec">
        <div className="wrap cs-layout">
          <article className="prose cs-main">
            {blocks
              .filter(([, text]) => text)
              .map(([heading, text], n) => (
                <div key={heading} className="cs-block rv">
                  <div className="cs-block__head">
                    <h2>{heading}</h2>
                  </div>
                  {paragraphs(text).map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                  {n === 1 && rest[0] && (
                    <figure className="cs-figure">
                      <img src={src(rest[0])} alt={rest[0].alt} width={rest[0].width} height={rest[0].height} loading="lazy" />
                    </figure>
                  )}
                </div>
              ))}
            {c.highlights.length > 0 && (
              <div className="cs-block rv">
                <div className="cs-block__head">
                  <h2>{isLive ? "Features" : "Highlights"}</h2>
                </div>
                <ul>
                  {c.highlights.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ul>
              </div>
            )}
          </article>
          <aside className="cs-side" aria-label="Project summary">
            <div className="frame cs-card">
              <h2 className="h3">At a glance</h2>
              <dl className="cs-facts">
                {facts.map(([k, v, href]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{href ? <a href={href}>{v}</a> : v}</dd>
                  </div>
                ))}
              </dl>
              {c.techStack.length > 0 && (
                <>
                  <h3 className="h3 cs-facts__sub">Technology</h3>
                  <div className="skills cs-tech">
                    {c.techStack.map((t) => (
                      <span key={t}>{t}</span>
                    ))}
                  </div>
                </>
              )}
              {isLive && c.liveUrl ? (
                <a className="btn btn--grad cs-side__cta" href={c.liveUrl} target="_blank" rel="noopener">
                  Visit the live site <V2Icon name="arrow" />
                </a>
              ) : (
                <a className="btn btn--grad cs-side__cta" href="/contact">
                  Discuss a similar project <V2Icon name="arrow" />
                </a>
              )}
            </div>
          </aside>
        </div>
      </section>

      {related.length > 0 && (
        <section className="sec sec--cloud cs-related">
          <div className="wrap">
            <div className="sec__head rv">
              <h2 className="h2">{isLive ? "More of our work" : "More sample projects"}</h2>
            </div>
            <div className="cs-cards">
              {related.map((r, i) => (
                <Card key={r.slug} item={r} i={i} />
              ))}
            </div>
          </div>
        </section>
      )}

      {c.disclosure && (
        <section className="sec cs-disclosure">
          <div className="wrap">
            <p className="muted">{c.disclosure}</p>
          </div>
        </section>
      )}

      <section className="sec cs-end">
        <div className="wrap">
          <div className="cs-end__box rv">
            <h2 className="h2">Planning something similar?</h2>
            <p className="lead">Tell us what you need built and we will scope it with you.</p>
            <div className="hero__acts">
              <a className="btn btn--grad" href="/contact">
                Start a project <V2Icon name="arrow" />
              </a>
              {item.servicePath && paths.includes(item.servicePath) && (
                <a className="tlink" href={item.servicePath}>
                  <span>{item.service}</span>
                  <V2Icon name="arrow" />
                </a>
              )}
            </div>
          </div>
        </div>
      </section>
      {ld(graph)}
    </V2Shell>
  );
}
