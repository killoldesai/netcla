import type { BlogPost } from "./blog-types";
import { sitePage, sitePages } from "./site-structure";
import type { Block } from "./related-pages";

// Links between guides and the pages that sell the thing a guide is about. Both directions are computed from the
// guide titles and the site structure when a page renders, so a new guide or page is picked up with no editing.

const stop = new Set(["the", "and", "for", "how", "what", "your", "with", "vs", "guide", "checklist", "cost", "costs", "software", "development", "services", "service", "company", "app", "apps", "hire", "developer", "developers", "best", "when", "why", "you", "are", "our", "from", "into", "that", "this", "build", "building"]);
const words = (t: string) => new Set(t.toLowerCase().match(/[a-z0-9.+#]{3,}/g)?.filter((w) => !stop.has(w)) ?? []);

const sellable = sitePages.filter((p) => p.type === "service" || p.type === "technology" || p.type === "hire");

const overlap = (a: Set<string>, b: Set<string>) => [...a].filter((w) => b.has(w)).length;

/** Topics the word match cannot read reliably. A rule fires when the guide title matches; its pages come first. */
const topicRules: [RegExp, string[]][] = [
  [/\b(ppc|google ads|sem)\b/i, ["/ppc-services"]],
  [/custom software|software development (project|timeline|cost)/i, ["/custom-software-development"]],
  [/off-the-shelf/i, ["/custom-software-development"]],
  [/website conversion|landing page/i, ["/ui-ux-design"]],
];

/** Service, technology and hire pages a guide is about, strongest title match first. */
export function servicesForGuide(post: BlogPost | undefined, live: Set<string>, limit = 3): Block | null {
  if (!post) return null;
  const mine = words(`${post.title} ${post.tag} ${post.description}`);
  const forced = topicRules.filter(([re]) => re.test(post.title)).flatMap(([, paths]) => paths);
  const links = [...forced.map((f) => sitePage(f)).filter((p): p is NonNullable<typeof p> => !!p && live.has(p.path)).map((p) => ({ p, score: 99, hit: 1, share: 1 })), ...sellable
    .filter((p) => live.has(p.path))
    .map((p) => {
      const label = words(p.label);
      const hit = overlap(label, mine);
      return { p, score: label.size ? (hit / label.size) * 4 + hit : 0, hit, share: label.size ? hit / label.size : 0 };
    })
    .filter((x) => x.hit >= 1 && x.share >= 0.6)]
    .filter((x, i, all) => all.findIndex((y) => y.p.path === x.p.path) === i)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => ({ path: x.p.path, text: x.p.label, blurb: x.p.blurb }));
  return links.length ? { heading: "Services behind this guide", sections: [{ links }] } : null;
}

/** Guides about one service, technology or hire page. */
export function guidesForService(path: string, posts: BlogPost[], limit = 3): BlogPost[] {
  const page = sitePage(path);
  if (!page || !["service", "technology", "hire"].includes(page.type)) return [];
  const label = words(page.label);
  return posts
    .map((p) => {
      const theirs = words(`${p.title} ${p.tag} ${p.description}`);
      const hit = overlap(label, theirs);
      return { p, score: label.size ? (hit / label.size) * 4 + hit : 0, share: label.size ? hit / label.size : 0 };
    })
    .filter((x) => x.share >= 0.6)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.p);
}

export function guidesBlock(path: string, posts: BlogPost[]): Block | null {
  const guides = guidesForService(path, posts);
  return guides.length
    ? { heading: "Guides about this service", sections: [{ links: guides.map((g) => ({ path: g.path, text: g.title, blurb: g.description })) }] }
    : null;
}
