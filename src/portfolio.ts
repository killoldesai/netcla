import { z } from "zod";
import { query } from "./db";
import { ask, defaults, fit, currencyFor, industryOptions, locationOptions, DISCLOSURE } from "./case-studies";
import { generateHero } from "./production-assets";
import { imageExif, storeFile } from "./asset-storage";
import { createHash, randomUUID } from "node:crypto";
import sharp from "sharp";
import { seoFilename } from "./prompts/images";
import { plainDashes } from "./prompts/punctuation";
import { serviceCatalog } from "./case-study-catalog";
import { mobileComposition } from "./screen-directions";
import { pickLook, type LookKind } from "./look-library";

// Portfolio: short, card-sized sample projects per service category. Every item is an illustrative scenario
// (no client names, sample data) and carries the same disclosure as the auto-built case studies.

export const pillarIds = ["software", "mobile", "ai", "cloud", "web", "marketing"] as const;
export type PillarId = (typeof pillarIds)[number];

export const pillars: { id: PillarId; label: string; groups: string[]; look: string }[] = [
  {
    id: "software",
    label: "Software",
    groups: ["Custom Software Development", "Specialist Software"],
    look: "A realistic web application screen: left sidebar navigation, top bar, KPI cards, a chart and a data table with several rows and status chips.",
  },
  {
    id: "mobile",
    label: "Mobile apps",
    groups: ["Mobile App Development"],
    look: "Portrait mobile app screens of one app, flat and front-on with no phone frames: a home screen, a detail screen and a form or checkout screen. Never a desktop or sidebar layout.",
  },
  {
    id: "ai",
    label: "AI",
    groups: ["AI & Machine Learning"],
    look: "A realistic AI product screen: an assistant or analysis workspace with a conversation or results panel, sources or confidence labels, and a side panel of history or settings.",
  },
  {
    id: "cloud",
    label: "Cloud and DevOps",
    groups: ["Cloud & DevOps"],
    look: "A realistic cloud operations dashboard: deployment pipeline stages, service health tiles, latency and cost charts and a table of recent releases.",
  },
  {
    id: "web",
    label: "Web and design",
    groups: ["Website Development", "eCommerce Development", "UI / UX Design"],
    look: "A realistic modern website or online store page shown flat and front-on: header navigation, a hero area with a product or service image block, a product or feature grid and a clear call to action.",
  },
  {
    id: "marketing",
    label: "Marketing",
    groups: ["Marketing"],
    look: "A realistic marketing analytics report screen: traffic and ranking line charts, a keyword or campaign table with changes, and conversion KPI cards.",
  },
];
export const pillarById = (id: string) => pillars.find((p) => p.id === id);

const baseRules = [
  "Rendered as a high-fidelity design screenshot, not an illustration or 3D render.",
  "No company, client, brand or product names anywhere in the image, no people or faces, no real logos, no watermarks, no phone or laptop frames, no browser chrome.",
  "Use short, legible English labels and plausible sample numbers in the local currency given. Keep every word correctly spelled.",
].join(" ");

export const IMAGE_QUALITY = "low";
const text = (max: number) => z.string().default("").transform((v) => plainDashes(fit(v, max)));
const list = (max: number, item = 80) =>
  z.array(z.string()).default([]).transform((a) => a.map((s) => plainDashes(s.trim().slice(0, item))).filter(Boolean).slice(0, max));

export const contentSchema = z.object({
  summary: text(240),
  client: text(140),
  problem: text(900),
  built: text(1200),
  outcome: text(700),
  highlights: list(4, 100),
  techStack: list(10, 40),
  duration: text(60),
  look: text(500),
  direction: z.string().max(60).optional(),
  disclosure: text(300),
  /** Live projects only: the address of the real site. */
  liveUrl: z.string().default("").transform((v) => v.trim().slice(0, 200)),
});
export type PortfolioContent = z.infer<typeof contentSchema>;

const generated = z.object({
  title: z.string().trim().min(8).transform((v) => plainDashes(fit(v, 100))),
  summary: contentSchema.shape.summary,
  client: contentSchema.shape.client,
  problem: contentSchema.shape.problem,
  built: contentSchema.shape.built,
  outcome: contentSchema.shape.outcome,
  highlights: contentSchema.shape.highlights,
  techStack: contentSchema.shape.techStack,
  duration: contentSchema.shape.duration,
  look: contentSchema.shape.look,
  images: z
    .array(
      z.object({
        slot: z.enum(["cover", "detail"]).catch("detail"),
        prompt: z.string().trim().min(40).transform((v) => fit(v, 1200)),
        alt: z.string().trim().min(10).transform((v) => plainDashes(fit(v, 125))),
        ratio: z.enum(["16:9", "4:3", "1:1", "3:2"]).catch("16:9"),
      }),
    )
    .min(2)
    .transform((a) => a.slice(0, 2)),
});

/** Keyword slug of at most 60 characters, cut between words so it never ends mid-word. */
export function portfolioSlug(title: string) {
  const full = seoFilename(title);
  if (full.length <= 60) return full || "portfolio-item";
  const cut = full.slice(0, 60);
  return cut.slice(0, cut.lastIndexOf("-")) || cut;
}
const slugOf = portfolioSlug;

const DANGLING = /\s+(a|an|the|for|of|to|and|or|with|in|on|by|from|at|as|into|its|their)$/i;
/** Browser title: the project title with the brand when it fits in 65 characters, else the title cut at a word. */
export function portfolioMetaTitle(title: string) {
  const brand = " | Netofficials";
  if (title.length + brand.length <= 65) return title + brand;
  let body = fit(title, 65 - brand.length);
  while (DANGLING.test(body)) body = body.replace(DANGLING, "");
  return (body + brand).length <= 65 ? body + brand : fit(title, 65);
}
async function uniqueSlug(title: string) {
  const base = slugOf(title);
  for (let n = 0; n < 50; n++) {
    const slug = n ? `${base}-${n + 1}` : base;
    if (!(await query("SELECT 1 FROM portfolio_items WHERE slug=$1", [slug])).length) return slug;
  }
  throw new Error("Could not find a free slug");
}

/** The option used least so far wins, so a batch spreads across services, industries and places. */
function leastUsed(options: string[], used: string[]) {
  const counts = new Map(options.map((o) => [o, 0]));
  for (const u of used) if (counts.has(u)) counts.set(u, (counts.get(u) ?? 0) + 1);
  const min = Math.min(...counts.values());
  const pool = options.filter((o) => counts.get(o) === min);
  return pool[Math.floor(Math.random() * pool.length)];
}

export function servicesFor(pillar: PillarId) {
  const cfg = pillarById(pillar);
  return serviceCatalog.filter((s) => cfg?.groups.includes(s.group));
}

export async function generateItem(input: { pillar: string; service?: string; industry?: string; location?: string }) {
  const cfg = pillarById(input.pillar);
  if (!cfg) throw new Error("Choose one of the six categories");
  const used = await query("SELECT service,industry,location,pillar,content->>'direction' direction FROM portfolio_items WHERE status<>'archived'");
  const services = servicesFor(cfg.id);
  const pick = leastUsed(services.map((x) => x.name), used.map((u) => u.service));
  const service = services.find((s) => s.name === input.service) ?? services.find((s) => s.name === pick);
  if (!service) throw new Error("No services found for this category");
  const industry = input.industry && industryOptions.includes(input.industry) ? input.industry : leastUsed(industryOptions, used.map((u) => u.industry));
  const location = input.location && locationOptions.includes(input.location) ? input.location : leastUsed(locationOptions, used.map((u) => u.location));
  const kind: LookKind = cfg.id === "mobile" ? "mobile" : cfg.id === "web" ? "web" : "app";
  const chosen = pickLook(kind, used.map((u) => u.direction as string));
  const existing = (await query("SELECT title FROM portfolio_items WHERE status<>'archived' UNION SELECT title FROM case_studies WHERE status<>'archived' LIMIT 60")).map((r) => r.title as string);
  const out = await ask(
    generated,
    {
      task: "Invent one short, plausible sample project for the Netofficials portfolio: one person or organization in the given location who had this service delivered, the problem, what was built and what changed.",
      service: service.name,
      category: cfg.label,
      industry,
      location,
      currency: currencyFor(location),
      alreadyCovered: existing,
      requirements: [
        "The scenario is fictional and will be shown as an illustrative sample. Never name the client, business, product or any person. 'client' describes who they are, for example 'an independent restaurant owner in Dubai'.",
        "title: a specific project title with no name in it, naming what was built and for whom, at most 70 characters. Different from alreadyCovered.",
        "summary: 1-2 complete sentences, at most 220 characters, for a card.",
        "problem: 1-2 short paragraphs. built: 1-2 short paragraphs on what Netofficials built and how the service was used. outcome: 1 short paragraph with modest, qualitative or lightly quantified results. No dramatic percentages, no quotes, no awards.",
        "highlights: 3-4 short feature or result phrases of at most 80 characters.",
        "techStack: 4-8 real technologies that suit the service and the project (for example 'Next.js', 'PostgreSQL', 'AWS'), with one coherent hosting or cloud choice and no duplicates, and only payment gateways that really operate in the client's country. duration: a short phrase such as '5 months'.",
        "look: 40-80 words fixing one shared visual identity for both images: accent hex colour, sidebar colour and width, background and card colours, corner radius, font style, chart style and the same entities and headline numbers. Both screens must use this identical sidebar and palette.",
        "images: exactly two. First slot 'cover', ratio 16:9. Second slot 'detail', ratio 4:3. Each prompt is 50-120 words describing the screen content: panels, chart types, table columns, a few example row values, status chips and short labels, using the industry's own vocabulary and the local currency. Do not repeat the look text; it is added automatically. Both screens belong to the same product. Never put any name in a screen: no business, property, client, brand or person names. Use ids, codes and roles instead (for example 'Order 1042', 'Tutor T-011', 'Unit 4B').",
        "alt: factual description for screen readers, 80-125 characters.",
        `What the images show for this category: ${cfg.look}`,
        `Visual identity for both images, which the shared look must follow and the image prompts must not contradict: ${chosen.text} Layout: ${chosen.layout}`,
        "Image prompts describe screen content only and never name colours or fonts, because the shared look sets them.",
        ...(cfg.id === "mobile" ? [`Composition for both images: ${mobileComposition(used.filter((u) => u.pillar === "mobile").length)} Portrait phone screens only, with a status bar, never a desktop layout.`] : []),
        ...(cfg.id === "web" ? ["The images show the PUBLIC FRONT END that visitors see (homepage, collection or category page, product page, landing page, checkout) with header navigation, a hero, a product or feature grid and a footer. Never an admin panel, dashboard, sidebar, KPI cards or data table."] : []),
        "Write plain, specific sentences. No em dashes, no slogans, no hype words, no rhetorical questions.",
      ],
      schema: { title: "string", summary: "string", client: "string", problem: "string", built: "string", outcome: "string", highlights: ["string"], techStack: ["string"], duration: "string", look: "string", images: [{ slot: "cover|detail", prompt: "string", alt: "string", ratio: "16:9|4:3" }] },
    },
    4500,
    0.8,
    [
      "You are building an ILLUSTRATIVE sample project for the Netofficials portfolio, a B2B software development company.",
      "Everything is fictional and will be disclosed as such. Never name a client, business, app or person. Metrics stay modest and realistic.",
      "Output exactly one JSON object and no markdown.",
    ].join("\n"),
  );
  const { images, ...rest } = out;
  const content = contentSchema.parse({ ...rest, look: `${chosen.text} ${chosen.layout}`, direction: chosen.id, disclosure: DISCLOSURE });
  const slug = await uniqueSlug(out.title);
  const [{ n }] = await query("SELECT COALESCE(max(sort),-1)+1 n FROM portfolio_items WHERE pillar=$1", [cfg.id]);
  const [row] = await query(
    "INSERT INTO portfolio_items(slug,title,pillar,service,service_path,industry,location,content,sort) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *",
    [slug, out.title, cfg.id, service.name, service.path, industry, location, JSON.stringify(content), n],
  );
  for (const [i, img] of images.entries())
    await query("INSERT INTO portfolio_images(item_id,slot,prompt,alt,ratio,sort) VALUES($1,$2,$3,$4,$5,$6)", [row.id, i === 0 ? "cover" : "detail", img.prompt, img.alt, i === 0 ? "16:9" : img.ratio === "16:9" ? "4:3" : img.ratio, i]);
  return row;
}

/** Turns one saved image prompt into a picture at low quality, with the item's shared look and its category style. */
export async function portfolioImagePrompt(imageId: string) {
  const [img] = await query(
    "SELECT i.*,p.title,p.slug,p.pillar,p.location,p.content FROM portfolio_images i JOIN portfolio_items p ON p.id=i.item_id WHERE i.id=$1",
    [imageId],
  );
  if (!img) throw new Error("Image not found");
  const content = contentSchema.parse(img.content);
  const cfg = pillarById(img.pillar);
  const prompt = [
    img.prompt,
    content.look ? `Shared look for every image of this project: ${content.look}` : "",
    `Style: ${cfg?.look ?? ""} ${baseRules}`,
    `Local currency: ${currencyFor(img.location)}.`,
    `Composition for a ${img.ratio} frame.`,
    "Never show colour codes such as #fef3c7, file names or instructions as visible text.",
  ].filter(Boolean).join("\n\n");
  return { img, prompt };
}

export async function generatePortfolioImage(imageId: string) {
  const { img, prompt } = await portfolioImagePrompt(imageId);
  const d = await defaults();
  if (!d.imageModel) throw new Error("Choose an image model in Settings first");
  try {
    const { reference } = await generateHero({
      model: d.imageModel,
      quality: IMAGE_QUALITY,
      prompt,
      ratio: img.ratio,
      alt: img.alt || img.prompt.slice(0, 120),
      name: seoFilename(`${img.slot} ${img.title}`, img.slug),
    });
    const [row] = await query("UPDATE portfolio_images SET asset_id=$2,error=NULL,updated_at=now() WHERE id=$1 RETURNING *", [imageId, reference.id]);
    return row;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Image generation failed";
    await query("UPDATE portfolio_images SET error=$2,updated_at=now() WHERE id=$1", [imageId, message.slice(0, 300)]);
    throw error;
  }
}

export async function saveImagePrompt(imageId: string, input: { prompt?: string; alt?: string }) {
  const [cur] = await query("SELECT * FROM portfolio_images WHERE id=$1", [imageId]);
  if (!cur) throw new Error("Image not found");
  const [row] = await query("UPDATE portfolio_images SET prompt=$2,alt=$3,updated_at=now() WHERE id=$1 RETURNING *", [
    imageId,
    z.string().trim().min(20).max(2000).parse(input.prompt ?? cur.prompt),
    (input.alt ?? cur.alt).slice(0, 300),
  ]);
  return row;
}

const editable = z.object({
  title: z.string().trim().min(3).max(160).optional(),
  content: contentSchema.partial().optional(),
});

export async function saveItem(id: string, input: unknown) {
  const body = editable.parse(input);
  const [cur] = await query("SELECT * FROM portfolio_items WHERE id=$1", [id]);
  if (!cur) throw new Error("Portfolio item not found");
  const content = contentSchema.parse({ ...(cur.content as object), ...(body.content ?? {}), disclosure: (cur.content as any).disclosure || DISCLOSURE });
  const [row] = await query("UPDATE portfolio_items SET title=$2,content=$3,updated_at=now() WHERE id=$1 RETURNING *", [id, body.title ?? cur.title, JSON.stringify(content)]);
  return row;
}

export const LIVE_NOTE = "A live site that Netofficials owns and runs. The description lists what the site offers today; it does not state results.";

const liveInput = z.object({
  title: z.string().trim().min(5).max(120),
  url: z.string().trim().url().max(200).refine((u) => /^https:\/\//.test(u), "Use the https address of the site"),
  summary: z.string().trim().min(20).max(240),
  about: z.string().trim().min(20).max(900),
  offers: z.string().trim().min(20).max(1200),
  features: z.array(z.string().trim().min(2).max(100)).max(4).default([]),
  industry: z.string().trim().max(60).default(""),
  /** Left empty when the project is not tied to one place; the page then shows no location. */
  location: z.string().trim().max(60).default(""),
  pillar: z.enum(pillarIds).default("web"),
});

/** A real site Netofficials owns, added by hand: no AI text, no sample disclaimer, a link to the live site. Starts as a draft. */
export async function createLiveItem(input: unknown) {
  const v = liveInput.parse(input);
  const content = contentSchema.parse({
    summary: v.summary, client: "Netofficials, our own venture", problem: v.about, built: v.offers, outcome: "", highlights: v.features,
    techStack: [], duration: "", look: "", disclosure: LIVE_NOTE, liveUrl: v.url,
  });
  let base = portfolioSlug(v.title), slug = base;
  for (let n = 2; (await query("SELECT 1 FROM portfolio_items WHERE slug=$1", [slug])).length; n++) slug = `${base}-${n}`;
  const [{ n: sort }] = await query("SELECT count(*)::int n FROM portfolio_items WHERE origin='live'");
  const [row] = await query(
    "INSERT INTO portfolio_items(slug,title,pillar,service,service_path,industry,location,origin,content,sort) VALUES($1,$2,$3,'','',$4,$5,'live',$6,$7) RETURNING *",
    [slug, plainDashes(v.title), v.pillar, v.industry, plainDashes(v.location), JSON.stringify(content), sort],
  );
  return row;
}

/** Stores an uploaded screenshot (PNG, JPEG or WebP) as the item's cover or detail image, replacing any earlier one in that slot. */
export async function uploadItemImage(itemId: string, slot: string, dataBase64: string, alt: string) {
  const s = z.enum(["cover", "detail"]).parse(slot);
  const [item] = await query("SELECT * FROM portfolio_items WHERE id=$1", [itemId]);
  if (!item) throw new Error("Portfolio item not found");
  const cleanAlt = plainDashes(z.string().trim().min(10, "Describe the screenshot in the alt text").max(125).parse(alt));
  const bytes = Buffer.from(dataBase64.replace(/^data:[^,]*,/, ""), "base64");
  if (!bytes.length || bytes.length > 8_000_000) throw new Error("The image must be under 8 MB");
  const meta = await sharp(bytes, { limitInputPixels: 8192 * 8192 }).metadata().catch(() => null);
  if (!meta) throw new Error("Use a PNG, JPEG or WebP image");
  if (!meta.width || !meta.height || !["png", "jpeg", "webp"].includes(meta.format ?? "")) throw new Error("Use a PNG, JPEG or WebP image");
  const optimized = await sharp(bytes, { limitInputPixels: 8192 * 8192 }).rotate().withExif(imageExif(cleanAlt)).webp({ quality: 86 }).toBuffer();
  const out = await sharp(optimized).metadata();
  const hash = createHash("sha256").update(optimized).digest("hex");
  const filename = hash + ".webp";
  const stored = await storeFile(filename, optimized, "image/webp", { author: "Netofficials" });
  const id = randomUUID();
  const name = seoFilename(`${s} ${item.title}`, item.slug);
  await query(
    "INSERT INTO generated_assets(id,hash,filename,mime,width,height,alt,source_prompt,provider,model,source_filename,source_hash,source_mime,seo_name,storage,storage_key) VALUES($1,$2,$3,'image/webp',$4,$5,$6,'Uploaded screenshot','upload','upload',$3,$2,'image/webp',$7,$8,$9)",
    [id, hash, filename, out.width, out.height, cleanAlt, name, stored.storage, stored.key],
  );
  const ratio = (out.width ?? 16) / (out.height ?? 9) > 1.5 ? "16:9" : "4:3";
  await query("DELETE FROM portfolio_images WHERE item_id=$1 AND slot=$2", [itemId, s]);
  const [row] = await query(
    "INSERT INTO portfolio_images(item_id,slot,prompt,alt,ratio,asset_id,sort) VALUES($1,$2,'Uploaded screenshot',$3,$4,$5,$6) RETURNING *",
    [itemId, s, cleanAlt, ratio, id, s === "cover" ? 0 : 1],
  );
  return row;
}

/** draft, ready, published or archived. Publishing needs the full text, the disclosure and a generated cover. */
export async function setStatus(id: string, status: string) {
  const next = z.enum(["draft", "ready", "published", "archived"]).parse(status);
  const [cur] = await query("SELECT * FROM portfolio_items WHERE id=$1", [id]);
  if (!cur) throw new Error("Portfolio item not found");
  if (next === "published") {
    const c = contentSchema.parse(cur.content);
    if (cur.origin === "live") {
      if (!c.summary || !c.problem || !c.built || !c.liveUrl) throw new Error("Fill the summary, about, what it offers and the live address before publishing");
    } else if (!c.summary || !c.problem || !c.built || !c.outcome) throw new Error("Fill the summary, problem, what was built and outcome before publishing");
    if (!c.disclosure.trim()) throw new Error("The disclosure note is required before publishing");
    const [{ n }] = await query("SELECT count(*)::int n FROM portfolio_images WHERE item_id=$1 AND asset_id IS NOT NULL", [id]);
    if (!n) throw new Error(cur.origin === "live" ? "Upload at least the cover screenshot before publishing" : "Generate at least the cover image before publishing");
  }
  const [row] = await query(
    "UPDATE portfolio_items SET status=$2,published_at=CASE WHEN $2='published' THEN COALESCE(published_at,now()) ELSE published_at END,updated_at=now() WHERE id=$1 RETURNING *",
    [id, next],
  );
  return row;
}

export async function removeItem(id: string) {
  await query("DELETE FROM portfolio_items WHERE id=$1", [id]);
}

export async function listItems() {
  return query(
    "SELECT p.id,p.slug,p.title,p.pillar,p.service,p.industry,p.location,p.status,p.origin,p.updated_at,(SELECT count(*)::int FROM portfolio_images i WHERE i.item_id=p.id AND i.asset_id IS NOT NULL) images,(SELECT i.asset_id FROM portfolio_images i WHERE i.item_id=p.id AND i.asset_id IS NOT NULL ORDER BY i.sort LIMIT 1) cover FROM portfolio_items p ORDER BY p.pillar,p.sort,p.created_at",
  );
}

export async function getItem(id: string) {
  const [item] = await query("SELECT * FROM portfolio_items WHERE id=$1", [id]);
  if (!item) throw new Error("Portfolio item not found");
  const images = await query(
    "SELECT i.*,a.width,a.height FROM portfolio_images i LEFT JOIN generated_assets a ON a.id=i.asset_id WHERE i.item_id=$1 ORDER BY i.sort,i.created_at",
    [id],
  );
  return { item, images };
}

export type PublicImage = { id: string; slot: string; alt: string; ratio: string; asset_id: string; width: number; height: number; seo_name: string | null };
export type PublicItem = { origin: string; slug: string; title: string; pillar: PillarId; service: string; servicePath: string; industry: string; location: string; content: PortfolioContent; publishedAt: string | null; images: PublicImage[] };

const imageSql = "SELECT i.id,i.slot,i.alt,i.ratio,i.asset_id,a.width,a.height,a.seo_name FROM portfolio_images i JOIN generated_assets a ON a.id=i.asset_id WHERE i.item_id=$1 ORDER BY i.sort,i.created_at";
const shape = (r: any, images: PublicImage[]): PublicItem => ({
  origin: r.origin, slug: r.slug, title: r.title, pillar: r.pillar, service: r.service, servicePath: r.service_path, industry: r.industry, location: r.location,
  content: contentSchema.parse(r.content), publishedAt: r.published_at, images,
});

export async function publicItems(pillar?: string) {
  const rows = await query(
    "SELECT * FROM portfolio_items WHERE status='published' AND ($1::text IS NULL OR pillar=$1) ORDER BY pillar,sort,published_at DESC NULLS LAST",
    [pillar && pillarById(pillar) ? pillar : null],
  );
  return Promise.all(rows.map(async (r) => shape(r, await query(imageSql, [r.id]))));
}

/** Published items for everyone; any non-archived item only when previewing as the owner. */
export async function publicItem(slug: string, preview: boolean) {
  const [r] = await query("SELECT * FROM portfolio_items WHERE slug=$1 AND (status='published' OR $2::boolean) AND status<>'archived'", [slug, preview]);
  if (!r) return null;
  return { item: shape(r, await query(imageSql, [r.id])), status: r.status as string };
}

/** The other items in the same category, then the same service, for the detail page. */
export async function relatedItems(item: PublicItem, limit = 3) {
  const all = await publicItems();
  return all
    .filter((o) => o.slug !== item.slug && (o.origin === "live") === (item.origin === "live"))
    .sort((a, b) => Number(b.pillar === item.pillar) * 2 + Number(b.service === item.service) - (Number(a.pillar === item.pillar) * 2 + Number(a.service === item.service)))
    .slice(0, limit);
}
