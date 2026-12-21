import test from "node:test";
import assert from "node:assert/strict";
import { caseStudyGraph } from "../src/case-study-schema";

const study = { title: "Rebuilding a Booking Platform for a Travel Operator", slug: "booking-platform", published_at: "2026-12-01T00:00:00Z", updated_at: "2026-12-05T00:00:00Z" };
const content = {
  metaDescription: "How a London travel operator replaced spreadsheets with one booking platform.",
  primaryKeyword: "saas booking platform development",
  secondaryKeywords: ["multi-tenant booking"],
  services: ["SaaS development", "Web applications"],
  client: { industry: "Travel" },
  disclosure: "Illustrative scenario with sample data.",
};
const images = [{ asset_id: "11111111-1111-1111-1111-111111111111", slot: "cover", alt: "Occupancy dashboard", width: 1536, height: 1024, seo_name: "booking-dashboard" }];

test("case study graph holds an article, breadcrumbs and the organization", () => {
  const g: any = caseStudyGraph({ site: "https://example.com/", study, content, images });
  const types = g["@graph"].map((n: any) => n["@type"]);
  assert.deepEqual(types, ["Organization", "Article", "BreadcrumbList"]);
  const a = g["@graph"][1];
  assert.equal(a.url, "https://example.com/case-studies/booking-platform");
  assert.equal(a.datePublished, "2026-12-01T00:00:00.000Z");
  assert.equal(a.dateModified, "2026-12-05T00:00:00.000Z");
  assert.equal(a.author["@id"], "https://example.com/#organization");
  assert.match(a.image.url, /^https:\/\/example\.com\/media\//);
  assert.equal(a.keywords, "saas booking platform development, multi-tenant booking");
  assert.equal(a.about.length, 2);
  assert.equal(a.disambiguatingDescription, "Illustrative scenario with sample data.");
  assert.equal(g["@graph"][2].itemListElement.length, 3);
});

test("case study graph skips fields the study does not hold", () => {
  const g: any = caseStudyGraph({ site: "https://example.com", study: { title: "T", slug: "t" }, content: {}, images: [] });
  const a = g["@graph"][1];
  assert.equal(a.image, undefined);
  assert.equal(a.datePublished, undefined);
  assert.equal(a.keywords, undefined);
  assert.equal(a.about, undefined);
});
