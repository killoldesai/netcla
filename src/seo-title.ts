import { DANGLING, WEAK_PART } from "./prompts/meta-title";

const BRAND = " | Netofficials";

/** The stored titles for these pages end in an unrelated technology or a stray word, so they are set here. */
const FIXED_TITLES: Record<string, string> = {
  "/software-development-company-usa": "Software Development Company USA | Netofficials",
  "/software-development-company-uk": "Software Development Company UK | Netofficials",
  "/software-development-company-london": "Software Development Company London | Netofficials",
  "/software-development-company-new-york": "Software Development Company New York | Netofficials",
  "/software-development-company-canada": "Software Development Company Canada | Netofficials",
  "/software-development-company-australia": "Software Development Company Australia | Netofficials",
  "/software-development-company-dubai": "Software Development Company Dubai, UAE | Netofficials",
  "/software-development-company-india": "Software Development Company in India | Netofficials",
};

// "js" is a suffix, not a topic: "Nuxt.js" does not repeat "Vue.js".
const tokens = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter((w) => w && w !== "js");
const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * The title shown in search results. Keyword titles ("Primary, Secondary, Secondary | Netofficials") sometimes carry a
 * supporting part that is cut off ("ML As"), repeats the primary ("GCP, GCP Consulting") or is filler ("Senior"); those
 * parts are dropped. A title with nothing to repair, or that is not a keyword list, comes back unchanged.
 */
export function publicTitle(path: string, title: string): string {
  const fixed = FIXED_TITLES[path];
  if (fixed) return fixed;
  if (!title.endsWith(BRAND)) return title;
  const body = title.slice(0, -BRAND.length);
  const [primary, ...rest] = body.split(", ").map((p) => p.trim());
  if (!primary || !rest.length) return title;
  const seen = new Set(tokens(primary));
  const kept: string[] = [];
  for (const part of rest) {
    const t = tokens(part);
    if (!t.length || DANGLING.has(t[t.length - 1]) || WEAK_PART.has(part.toLowerCase())) continue;
    const shared = t.filter((w) => seen.has(w)).length;
    const inside = squash(part).length >= 4 && [primary, ...kept].some((k) => squash(k).includes(squash(part)));
    if (inside || shared * 2 >= t.length) continue;
    kept.push(part);
    t.forEach((w) => seen.add(w));
  }
  if (kept.length === rest.length) return title;
  return [primary, ...kept].join(", ") + BRAND;
}
