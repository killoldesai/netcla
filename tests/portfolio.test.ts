import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import pg from "pg";
import { PGlite } from "@electric-sql/pglite";

// The portfolio module talks to Postgres through src/db's pool. Route that pool to an in-process PGlite database
// that has every real migration applied, and stub the Anthropic API, so the whole generate-and-publish flow runs.
process.env.DATABASE_URL = "postgres://unused.test/db";
process.env.PROVIDER_ENCRYPTION_KEY = "a".repeat(64);

const scenario = {
  title: "Booking app for an independent dental clinic",
  summary: "A booking and reminders app that cut missed appointments for one clinic — example figures only.",
  client: "an independent dental clinic owner in Dubai",
  problem: "Paper diaries and phone calls caused double bookings.\n\nStaff spent hours confirming visits.",
  built: "A web app with online booking, SMS reminders and a staff calendar.",
  outcome: "Fewer missed visits and a calmer front desk.",
  highlights: ["Online booking", "SMS reminders — automatic", "Staff calendar"],
  techStack: ["Next.js", "PostgreSQL", "AWS"],
  duration: "4 months",
  look: "Teal accent #0f766e, white cards, 12px radius, rounded sans font.",
  images: [
    { slot: "cover", prompt: "A staff calendar screen with a week view, appointment blocks and a table of today's visits with status chips and short labels.", alt: "Staff calendar showing a week of dental appointments", ratio: "16:9" },
    { slot: "detail", prompt: "A booking form screen with service choice, time slots, patient details and a confirmation panel in the same teal look.", alt: "Online booking form with available time slots", ratio: "16:9" },
  ],
};

test("Portfolio items are generated as disclosed drafts, publish only when complete, and show publicly only when published", async () => {
  const db = new PGlite();
  for (const f of fs.readdirSync("db").filter((x) => x.endsWith(".sql")).sort())
    await db.exec(fs.readFileSync("db/" + f, "utf8").replace("CREATE EXTENSION IF NOT EXISTS pgcrypto;", ""));
  (pg.Pool.prototype as any).query = (sql: string, params?: unknown[]) => db.query(sql, params as any);

  const originalFetch = globalThis.fetch;
  let prompt: any;
  globalThis.fetch = async (_url, options) => {
    prompt = JSON.parse(options?.body as string);
    return Response.json({ id: "msg_1", model: "claude-test", stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(scenario) }], usage: {} });
  };
  try {
    const { saveProviderCredentials } = await import("../src/provider-credentials");
    const { generateItem, setStatus, saveItem, publicItems, publicItem, listItems, servicesFor, relatedItems, pillars } = await import("../src/portfolio");
    await saveProviderCredentials({ provider: "anthropic", apiKey: "sk-ant-mock-only-key" });
    await db.query("INSERT INTO settings(key,value) VALUES('generation_defaults',$1) ON CONFLICT(key) DO UPDATE SET value=excluded.value", [JSON.stringify({ provider: "anthropic", model: "claude-test", imageModel: "openai/gpt-image-2.5-flare", imageQuality: "medium" })]);

    assert.equal(pillars.length, 6);
    assert.ok(pillars.every((p) => servicesFor(p.id).length > 0), "every category has services to choose from");

    const item = await generateItem({ pillar: "software" });
    assert.equal(item.status, "draft");
    assert.equal(item.pillar, "software");
    assert.ok(item.service_path.startsWith("/"));
    const content = item.content as any;
    assert.match(content.disclosure, /Illustrative scenario/);
    assert.ok(!/[—–]/.test(JSON.stringify(content)), "dashes are replaced with plain punctuation");
    assert.equal(prompt.model, "claude-test");
    const images = (await db.query("SELECT slot,ratio,asset_id FROM portfolio_images WHERE item_id=$1 ORDER BY sort", [item.id])).rows as any[];
    assert.deepEqual(images.map((i) => i.slot), ["cover", "detail"]);
    assert.equal(images[1].ratio, "4:3");

    await assert.rejects(() => setStatus(item.id, "published"), /cover image/);
    assert.equal((await publicItems()).length, 0);
    assert.equal(await publicItem(item.slug, false), null);
    assert.equal((await publicItem(item.slug, true))?.item.title, scenario.title);

    const [asset] = (await db.query("INSERT INTO generated_assets(hash,filename,mime,width,height,alt,source_prompt,provider,model) VALUES('h','a.webp','image/webp',1536,864,'alt','p','openrouter','m') RETURNING id")).rows as any[];
    await db.query("UPDATE portfolio_images SET asset_id=$1 WHERE item_id=$2 AND slot='cover'", [asset.id, item.id]);
    await assert.rejects(() => saveItem(item.id, { content: { outcome: "" } }).then(() => setStatus(item.id, "published")), /before publishing/);
    await saveItem(item.id, { content: { outcome: "Fewer missed visits." } });
    const published = await setStatus(item.id, "published");
    assert.equal(published.status, "published");
    assert.ok(published.published_at);

    const live = await publicItems("software");
    assert.equal(live.length, 1);
    assert.equal(live[0].images.length, 1);
    assert.equal((await publicItems("ai")).length, 0);
    assert.ok(await publicItem(item.slug, false));
    assert.deepEqual(await relatedItems(live[0]), []);

    // Service pages and category hubs list the published sample projects that are about them.
    const { relatedItemsFor } = await import("../src/related-portfolio");
    assert.deepEqual((await relatedItemsFor(item.service_path)).map((i) => i.slug), [item.slug]);
    assert.deepEqual((await relatedItemsFor("/custom-software-development")).map((i) => i.slug), [item.slug]);
    assert.deepEqual(await relatedItemsFor("/mobile-app-development"), []);
    assert.deepEqual(await relatedItemsFor("/about"), []);

    // The detail page's redirect for older mid-word addresses: the corrected slug is a prefix of the old one.
    const moved = "SELECT slug FROM portfolio_items WHERE status='published' AND length(slug)>=20 AND $1 LIKE slug||'-%' ORDER BY length(slug) DESC LIMIT 1";
    assert.equal(((await db.query(moved, [item.slug + "-entr"])).rows[0] as any)?.slug, item.slug);
    assert.equal((await db.query(moved, ["something-else-entirely-unrelated"])).rows.length, 0);
    assert.equal((await listItems())[0].images, 1);

    // The media route's own query must report the cover as published (public) while the item is published.
    const mediaSql = /"(SELECT a\.\*,EXISTS[^"]*)"/.exec(fs.readFileSync("src/media-response.ts", "utf8"))![1];
    assert.equal(((await db.query(mediaSql, [asset.id])).rows[0] as any).published, true);

    await setStatus(item.id, "archived");
    assert.equal(((await db.query(mediaSql, [asset.id])).rows[0] as any).published, false);
    assert.equal(await publicItem(item.slug, true), null);
  } finally {
    globalThis.fetch = originalFetch;
    await db.close();
  }
});

test("Live projects are hand-written, need a screenshot and the live address, and carry no sample disclaimer", async () => {
  process.env.PERSISTENT_ASSET_DIR = fs.mkdtempSync((await import("node:os")).tmpdir() + "/pf-assets-");
  const db = new PGlite();
  for (const f of fs.readdirSync("db").filter((x) => x.endsWith(".sql")).sort())
    await db.exec(fs.readFileSync("db/" + f, "utf8").replace("CREATE EXTENSION IF NOT EXISTS pgcrypto;", ""));
  (pg.Pool.prototype as any).query = (sql: string, params?: unknown[]) => db.query(sql, params as any);
  try {
    const sharp = (await import("sharp")).default;
    const { createLiveItem, uploadItemImage, setStatus, publicItems, relatedItems, LIVE_NOTE } = await import("../src/portfolio");
    await assert.rejects(() => createLiveItem({ title: "Tripstor", url: "http://insecure.example", summary: "x".repeat(30), about: "y".repeat(30), offers: "z".repeat(30) }), /https/);
    const row = await createLiveItem({
      title: "Tripstor: custom holidays from India", url: "https://tripstor.com", industry: "Travel",
      summary: "A holiday planning site with flexible itineraries and visa guides.", about: "A holiday planner for travellers in India.", offers: "Itineraries with prices, filters and a way to ask for changes.",
      features: ["Itineraries by budget", "Visa guides"],
    });
    assert.equal(row.origin, "live");
    assert.equal(row.location, "", "a live project has no location unless one is given");
    assert.equal(row.status, "draft");
    assert.equal((row.content as any).disclosure, LIVE_NOTE);
    assert.ok(!/Illustrative/.test((row.content as any).disclosure));
    await assert.rejects(() => setStatus(row.id, "published"), /cover screenshot/);

    const png = await sharp({ create: { width: 1200, height: 700, channels: 3, background: "#4338ca" } }).png().toBuffer();
    await assert.rejects(() => uploadItemImage(row.id, "cover", png.toString("base64"), "short"), /alt text/);
    await assert.rejects(() => uploadItemImage(row.id, "cover", Buffer.from("not an image").toString("base64"), "Home page of the site"), /PNG, JPEG or WebP/);
    const img = await uploadItemImage(row.id, "cover", "data:image/png;base64," + png.toString("base64"), "Home page of the site with a holiday search");
    assert.equal(img.slot, "cover");
    await uploadItemImage(row.id, "cover", png.toString("base64"), "Home page of the site, second upload");
    assert.equal(((await db.query("SELECT count(*)::int n FROM portfolio_images WHERE item_id=$1", [row.id])).rows[0] as any).n, 1, "a new upload replaces the slot");

    await setStatus(row.id, "published");
    const live = await publicItems();
    assert.equal(live.length, 1);
    assert.equal(live[0].origin, "live");
    assert.equal(live[0].content.liveUrl, "https://tripstor.com");
    assert.deepEqual(await relatedItems(live[0]), []);
  } finally {
    await db.close();
  }
});
