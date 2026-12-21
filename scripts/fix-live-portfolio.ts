// One-off: shorten the slugs of four live mobile projects and clear the location that was set to India by default.
// Each new slug is a prefix of the old one, so the old address keeps working through the prefix redirect on the detail page.
import { query } from "../src/db";
const dry = !process.argv.includes("--apply");
const slugs: Record<string, string> = {
  "murmur-private-offline-speech-to-text-for-iphone-ipad-and": "murmur-private-offline-speech-to-text",
  "textable-notes-to-do-lists-expenses-and-warranties-in-one": "textable-notes-to-do-lists-expenses-and-warranties",
  "bhaktamar-katha-bhaktamar-stotra-with-meaning-stories-and": "bhaktamar-katha-bhaktamar-stotra-with-meaning",
};
for (const [from, to] of Object.entries(slugs)) {
  const clash = await query("SELECT 1 FROM portfolio_items WHERE slug=$1", [to]);
  const there = await query("SELECT 1 FROM portfolio_items WHERE slug=$1", [from]);
  if (clash.length || !there.length || !from.startsWith(to) || to.length < 20) { console.log("skip", from); continue; }
  console.log(dry ? "would rename" : "renamed", from, "->", to);
  if (!dry) await query("UPDATE portfolio_items SET slug=$1, updated_at=now() WHERE slug=$2", [to, from]);
}
const mobile = await query("SELECT id,title FROM portfolio_items WHERE origin='live' AND pillar='mobile' AND location<>''");
for (const m of mobile) {
  console.log(dry ? "would clear location" : "cleared location", m.title);
  if (!dry) await query("UPDATE portfolio_items SET location='', updated_at=now() WHERE id=$1", [m.id]);
}
process.exit(0);
