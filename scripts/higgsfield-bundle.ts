// Packs generated PNGs into WebP bundles (JSON, under 8 MB each) that can be uploaded to the signed-in admin page in one go.
//   npx tsx scripts/higgsfield-bundle.ts <out-dir> [per-bundle]
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const dir = path.resolve(process.argv[2] ?? "hf-out");
const per = Number(process.argv[3] ?? 10);
const jobs = JSON.parse(fs.readFileSync(path.join(dir, "jobs.json"), "utf8")) as { file: string; kind: string; imageId: string; alt: string; ratio: string }[];
const ready = jobs.filter((j) => fs.existsSync(path.join(dir, j.file)));
const bundles: typeof ready[] = [];
for (let i = 0; i < ready.length; i += per) bundles.push(ready.slice(i, i + per));
for (const [n, group] of bundles.entries()) {
  const items = [];
  for (const j of group) {
    const webp = await sharp(path.join(dir, j.file)).resize({ width: 1800, withoutEnlargement: true }).webp({ quality: 84 }).toBuffer();
    items.push({ kind: j.kind, imageId: j.imageId, alt: j.alt, ratio: j.ratio, data: webp.toString("base64") });
  }
  const file = path.join(dir, `bundle-${String(n + 1).padStart(2, "0")}.json`);
  fs.writeFileSync(file, JSON.stringify(items));
  console.log(file, (fs.statSync(file).size / 1e6).toFixed(1) + " MB", items.length + " images");
}
