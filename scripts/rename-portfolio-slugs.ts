// One-off: give the two review samples clean slugs. Each new slug is a prefix of the old one, so the old
// (mid-word cut) address keeps working through the prefix redirect on the detail page.
import { query } from "../src/db";
const dry = !process.argv.includes("--apply");
const clean: Record<string, string> = {
  "online-tutoring-marketplace-mvp-built-for-a-doha-edtech-entr": "online-tutoring-marketplace-mvp",
  "computer-vision-property-inspection-tool-for-a-mumbai-real-e": "computer-vision-property-inspection-tool",
};
for (const [from, to] of Object.entries(clean)) {
  const clash = await query("SELECT 1 FROM portfolio_items WHERE slug=$1", [to]);
  const there = await query("SELECT 1 FROM portfolio_items WHERE slug=$1", [from]);
  if (clash.length || !there.length || !from.startsWith(to)) { console.log("skip", from); continue; }
  console.log(dry ? "would rename" : "renamed", from, "->", to);
  if (!dry) await query("UPDATE portfolio_items SET slug=$1, updated_at=now() WHERE slug=$2", [to, from]);
}
process.exit(0);
