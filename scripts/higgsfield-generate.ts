// Generates case study and portfolio screenshots on this machine through the Higgsfield API and saves them as PNG files.
// The key comes from the process environment (HF_API_KEY, or HF_API_KEY_ID and HF_API_KEY_SECRET), never from a file in this repo, and is never printed.
//   $env:HF_API_KEY_ID="..."; $env:HF_API_KEY_SECRET="..."
//   npx tsx --env-file-if-exists=.env scripts/higgsfield-generate.ts <out-dir> [--model muse|ideogram] [--limit N] [--portfolio slug1,slug2|auto|all] [--dry]
// --portfolio auto = every sample except the mobile ones, all = including mobile. Case study images without a picture (just planned in admin) are always included. The database is only read.
import fs from "node:fs";
import path from "node:path";
import { query } from "../src/db";
import { studyImagePrompt } from "../src/case-studies";
import { portfolioImagePrompt } from "../src/portfolio";

const args = process.argv.slice(2);
const flag = (n: string) => { const i = args.indexOf("--" + n); return i >= 0 ? args[i + 1] : undefined; };
const outDir = path.resolve(args[0] && !args[0].startsWith("--") ? args[0] : "hf-out");
const model = flag("model") ?? "muse";
const limit = Number(flag("limit") ?? 1000);
const dry = args.includes("--dry");
const portfolio = flag("portfolio");
fs.mkdirSync(outDir, { recursive: true });

const key = process.env.HF_API_KEY?.trim() || (process.env.HF_API_KEY_ID && process.env.HF_API_KEY_SECRET ? `${process.env.HF_API_KEY_ID}:${process.env.HF_API_KEY_SECRET}` : "");
if (!dry && !key) { console.error("Set HF_API_KEY (or HF_API_KEY_ID and HF_API_KEY_SECRET) in this terminal first."); process.exit(1); }
const headers = { Authorization: `Key ${key}`, "Content-Type": "application/json" };
const base = (process.env.HF_API_BASE_URL || "https://api.higgsfield.ai").replace(/\/$/, "");
const ratios = new Set(["1:1", "16:9", "4:3", "3:2"]);

type Job = { file: string; kind: "study" | "portfolio"; imageId: string; ratio: string; alt: string; prompt: string };
const jobs: Job[] = [];
for (const r of await query("SELECT i.id FROM case_study_images i JOIN case_studies s ON s.id=i.study_id WHERE i.asset_id IS NULL AND s.status<>'archived' ORDER BY s.created_at,i.sort")) {
  const { img, prompt } = await studyImagePrompt(r.id as string);
  jobs.push({ file: `study-${img.id}.png`, kind: "study", imageId: img.id, ratio: img.ratio, alt: img.alt || String(img.prompt).slice(0, 120), prompt });
}
if (portfolio) {
  const where = portfolio === "auto" ? "p.origin<>'live' AND p.pillar<>'mobile'" : portfolio === "all" ? "p.origin<>'live'" : "p.slug = ANY($1)";
  for (const r of await query(`SELECT i.id FROM portfolio_images i JOIN portfolio_items p ON p.id=i.item_id WHERE ${where} ORDER BY p.pillar,p.sort,i.sort`, portfolio === "auto" || portfolio === "all" ? [] : [portfolio.split(",")])) {
    const { img, prompt } = await portfolioImagePrompt(r.id as string);
    jobs.push({ file: `portfolio-${img.id}.png`, kind: "portfolio", imageId: img.id, ratio: img.ratio, alt: img.alt, prompt });
  }
}
const todo = jobs.filter((j) => !fs.existsSync(path.join(outDir, j.file))).slice(0, limit);
fs.writeFileSync(path.join(outDir, "jobs.json"), JSON.stringify(jobs, null, 1));
console.log(`${jobs.length} jobs, ${todo.length} to generate with ${model}`);
if (dry) { for (const j of todo.slice(0, 3)) console.log("\n---", j.file, j.ratio, "\n" + j.prompt); process.exit(0); }

async function generate(j: Job) {
  const ratio = ratios.has(j.ratio) ? j.ratio : "16:9";
  const [path_, body] = model === "ideogram"
    ? ["/ideogram/v4.0", { prompt: j.prompt.slice(0, 2048), aspect_ratio: ratio, rendering_speed: "QUALITY" }]
    : ["/meta/muse-image-2.0/text-to-image", { prompt: j.prompt, aspect_ratio: ratio, resolution: "2k" }];
  const sub = await fetch(base + path_, { method: "POST", headers: { ...headers, "Idempotency-Key": j.file + "-" + Date.now() }, body: JSON.stringify(body) });
  if (!sub.ok) throw new Error(`submit ${sub.status} ${(await sub.text()).slice(0, 200)}`);
  const { status_url } = (await sub.json()) as { status_url: string };
  let wait = 2000;
  for (let n = 0; n < 60; n++) {
    await new Promise((r) => setTimeout(r, wait));
    wait = Math.min(wait * 1.5, 10000);
    const st = await fetch(status_url, { headers });
    const d = (await st.json()) as { status: string; images?: { url: string }[]; response?: { images?: { url: string }[] } };
    if (d.status === "completed") {
      const url = (d.images ?? d.response?.images)?.[0]?.url;
      if (!url) throw new Error("completed without an image");
      fs.writeFileSync(path.join(outDir, j.file), Buffer.from(await (await fetch(url)).arrayBuffer()));
      return;
    }
    if (["failed", "nsfw", "canceled"].includes(d.status)) throw new Error("status " + d.status);
  }
  throw new Error("timed out");
}

let done = 0, failed = 0;
const queue = [...todo];
await Promise.all(Array.from({ length: 3 }, async () => {
  for (let j = queue.shift(); j; j = queue.shift()) {
    try { await generate(j); done++; console.log(`ok ${done + failed}/${todo.length} ${j.file}`); }
    catch (e) { failed++; console.log(`FAILED ${j.file}: ${(e as Error).message}`); }
  }
}));
console.log(`finished: ${done} generated, ${failed} failed. Re-run the same command to retry failures.`);
process.exit(0);
