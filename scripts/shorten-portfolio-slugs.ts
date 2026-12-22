// One-off: shorten long slugs of sample portfolio items to at most 40 characters, cut at a word boundary.
// The new slug is a prefix of the old one, so the old address keeps working through the prefix redirect on the detail page.
// Dry run by default; pass --apply to write.
import { query } from "../src/db";
const dry = !process.argv.includes("--apply");
const rows = await query("SELECT slug FROM portfolio_items WHERE origin<>'live' AND length(slug)>40 ORDER BY slug");
const taken = new Set((await query("SELECT slug FROM portfolio_items")).map((r) => r.slug as string));
for (const { slug } of rows as { slug: string }[]) {
  // Prefer the part before the client description ("built for a ...", "for a ...", "of a ..."), else cut at a word boundary.
  const cut = ["-built-for", "-for-a-", "-for-an-", "-of-a-", "-of-an-"].map((m) => slug.indexOf(m)).filter((i) => i >= 20 && i <= 40).sort((a, b) => a - b)[0];
  let to = cut ? slug.slice(0, cut) : slug.slice(0, 41);
  if (!cut) to = to.slice(0, to.lastIndexOf("-"));
  to = to.replace(/(-(a|an|the|for|of|and|to|in|on|with|built))+$/, "");
  if (to.length < 20 || !slug.startsWith(to + "-") || taken.has(to)) { console.log("skip", slug); continue; }
  console.log(dry ? "would rename" : "renamed", slug, "->", to);
  taken.add(to);
  if (!dry) await query("UPDATE portfolio_items SET slug=$1, updated_at=now() WHERE slug=$2", [to, slug]);
}
process.exit(0);
