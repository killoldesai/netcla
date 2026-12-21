import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import fs from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { PortfolioIndex, PortfolioView } from "../src/portfolio-page";
import type { PublicItem } from "../src/portfolio";

const image = (slot: string, id: string) => ({ id, slot, alt: `${slot} screen of a booking app`, ratio: "16:9", asset_id: id, width: 1536, height: 864, seo_name: `${slot}-booking-app` });
const item = (slug: string, pillar: PublicItem["pillar"]): PublicItem => ({
  origin: "auto", slug, title: `Booking app ${slug}`, pillar, service: "Web applications", servicePath: "/web-application-development", industry: "Healthcare", location: "Dubai, UAE",
  content: {
    summary: "A booking app for a clinic.", client: "a dental clinic owner in Dubai", problem: "Paper diaries.\n\nDouble bookings.", built: "Online booking and reminders.", outcome: "Fewer missed visits.",
    highlights: ["Online booking", "Reminders"], techStack: ["Next.js", "PostgreSQL"], duration: "4 months", look: "Teal", disclosure: "Illustrative scenario with sample data.", liveUrl: "",
  },
  publishedAt: "2026-12-22T00:00:00.000Z",
  images: [image("cover", "11111111-1111-4111-8111-111111111111"), image("detail", "22222222-2222-4222-8222-222222222222")],
});
const paths = ["/", "/contact", "/web-application-development"];

test("Portfolio index lists cards, category filters and ItemList data, and tells visitors the projects are samples", () => {
  const html = renderToStaticMarkup(<PortfolioIndex items={[item("a", "software"), item("b", "ai")]} paths={paths} />);
  assert.match(html, /href="\/portfolio\/a"/);
  assert.match(html, /href="\/portfolio\?category=ai"/);
  assert.ok(html.includes("Sample projects across our"));
  assert.match(html, /illustrative, with example data/);
  const ld = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)![1].replaceAll("\\u003c", "<"));
  assert.equal(ld["@graph"][0]["@type"], "CollectionPage");
  assert.equal(ld["@graph"][0].mainEntity.itemListElement.length, 2);
  const empty = renderToStaticMarkup(<PortfolioIndex items={[]} active="ai" paths={paths} />);
  assert.match(empty, /being added/);
  assert.match(empty, /aria-current="page"[^>]*>AI</);
});

test("Portfolio detail shows the story, links the service page, carries the disclosure and CreativeWork data", () => {
  const html = renderToStaticMarkup(<PortfolioView item={item("a", "software")} preview={false} related={[item("b", "ai")]} paths={paths} />);
  assert.match(html, /<h1[^>]*>Booking app a/);
  for (const h of ["The problem", "What we built", "The outcome"]) assert.ok(html.includes(h), h);
  assert.match(html, /href="\/web-application-development"/);
  assert.match(html, /Illustrative scenario with sample data\./);
  assert.match(html, /More sample projects/);
  assert.ok(!/Preview\. This project is not published/.test(html));
  const ld = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)![1].replaceAll("\\u003c", "<"));
  assert.equal(ld["@graph"][0]["@type"], "CreativeWork");
  assert.equal(ld["@graph"][1].itemListElement.length, 3);
  const draft = renderToStaticMarkup(<PortfolioView item={item("a", "software")} preview related={[]} paths={[]} />);
  assert.match(draft, /not published/);
  assert.ok(!/href="\/web-application-development"/.test(draft), "an unpublished service page is not linked");
});

test("Slugs and browser titles are cut between words, never mid-word", async () => {
  const { portfolioSlug, portfolioMetaTitle } = await import("../src/portfolio");
  const long = "Online Tutoring Marketplace MVP Built for a Doha EdTech Entrepreneur";
  const slug = portfolioSlug(long);
  assert.ok(slug.length <= 60);
  assert.equal(slug, "online-tutoring-marketplace-mvp-built-for-a-doha-edtech");
  assert.equal(portfolioSlug("Computer Vision Property Inspection Tool for a Mumbai Real Estate Agency"), "computer-vision-property-inspection-tool-for-a-mumbai-real");
  assert.equal(portfolioSlug("Short title here"), "short-title-here");
  assert.equal(portfolioMetaTitle("Booking app for a dental clinic"), "Booking app for a dental clinic | Netofficials");
  const title = portfolioMetaTitle(long);
  assert.ok(title.length <= 65, title);
  assert.ok(!/\s(for|a|of)( \| Netofficials)?$/i.test(title), title);
  for (const word of title.replace(" | Netofficials", "").split(" ")) assert.ok(long.split(" ").includes(word), word);
});

test("The portfolio hero shows the whole screenshot instead of cropping it", () => {
  const html = renderToStaticMarkup(<PortfolioView item={item("a", "software")} preview={false} related={[]} paths={paths} />);
  assert.match(html, /class="cs-cover cs-cover--fit"/);
  const css = fs.readFileSync("public/assets/v2/pages/case-studies.css", "utf8");
  assert.match(css, /\.cs-cover--fit img \{[^}]*object-fit: contain/);
});

test("Live projects render a visit link and no sample wording; the index groups them above the samples", () => {
  const live: PublicItem = {
    ...item("tripstor", "web"),
    origin: "live",
    title: "Tripstor: custom holidays from India",
    content: { ...item("tripstor", "web").content, outcome: "", problem: "A holiday planner.", built: "Itineraries and filters.", client: "Netofficials, our own venture", disclosure: "A live site that Netofficials owns and runs.", liveUrl: "https://tripstor.com" },
  };
  const view = renderToStaticMarkup(<PortfolioView item={live} preview={false} related={[]} paths={paths} />);
  assert.match(view, /Live project/);
  assert.match(view, /href="https:\/\/tripstor\.com"[^>]*rel="noopener"/);
  assert.match(view, /About the site/);
  assert.match(view, /What it offers/);
  assert.ok(!/sample project/i.test(view.replace(/<script[\s\S]*?<\/script>/g, "")), "no sample wording on a live project");
  assert.ok(!/The outcome/.test(view));
  assert.match(view, /"sameAs":"https:\/\/tripstor\.com"/);

  const index = renderToStaticMarkup(<PortfolioIndex items={[live, item("a", "software")]} paths={paths} />);
  assert.ok(index.indexOf("Our live projects") > -1 && index.indexOf("Our live projects") < index.indexOf("Sample projects by category"));
});

test("Samples are paged nine at a time with a compact three-column grid, and page links keep the category", () => {
  const items = Array.from({ length: 11 }, (_, n) => item("s" + n, "software"));
  const first = renderToStaticMarkup(<PortfolioIndex items={items} paths={paths} />);
  assert.equal((first.match(/class="cs-card rv"/g) ?? []).length, 9);
  assert.match(first, /cs-cards cs-cards--three/);
  assert.match(first, /<nav class="pf-pager"/);
  assert.match(first, /href="\/portfolio\?page=2#projects" rel="next"/);
  assert.doesNotMatch(first, /rel="prev"/);
  const second = renderToStaticMarkup(<PortfolioIndex items={items} paths={paths} page={2} />);
  assert.equal((second.match(/class="cs-card rv"/g) ?? []).length, 2);
  assert.match(second, /rel="prev"/);
  assert.match(second, /aria-current="page"[^>]*>2</);
  const filtered = renderToStaticMarkup(<PortfolioIndex items={items} active="software" paths={paths} />);
  assert.match(filtered, /href="\/portfolio\?category=software&amp;page=2#projects"/);
  const clamped = renderToStaticMarkup(<PortfolioIndex items={items} paths={paths} page={99} />);
  assert.equal((clamped.match(/class="cs-card rv"/g) ?? []).length, 2);
  const few = renderToStaticMarkup(<PortfolioIndex items={items.slice(0, 3)} paths={paths} />);
  assert.doesNotMatch(few, /pf-pager/);
});
