import test from "node:test";
import assert from "node:assert/strict";
import { buildGuideSpec, guideInputSchema } from "../src/guide-create";

test("a new guide gets the full guide layout and its research row", () => {
  const g = guideInputSchema.parse({
    slug: "mobile-app-development-cost",
    title: "How Much Does Mobile App Development Cost",
    keyword: "mobile app development cost",
    secondaryKeywords: ["app development pricing"],
    scope: "What drives the price of a mobile app and how to scope a first release.",
  });
  const spec = buildGuideSpec("/blog/mobile-app-development-cost", "11111111-1111-1111-1111-111111111111", g);
  assert.deepEqual(
    spec.sections.map((s) => s.id),
    ["hero", "key-takeaways", "editorial-1", "editorial-2", "editorial-3", "editorial-4", "editorial-5", "faq", "related-services", "cta-banner"],
  );
  assert.match(spec.source, /^canonical-templates/);
  assert.equal(spec.originalRows[0].target_keyword_candidates, "mobile app development cost, app development pricing");
  assert.ok(spec.sections[0].imagePrompt.includes("no text"));
  assert.ok(spec.sections.every((s) => s.originalPrompt.length > 40));
});
test("guide slugs must be simple hyphenated words", () => {
  const base = { title: "A valid guide title", keyword: "keyword", scope: "A scope that is long enough to pass." };
  assert.throws(() => guideInputSchema.parse({ ...base, slug: "Bad Slug" }));
  assert.throws(() => guideInputSchema.parse({ ...base, slug: "a/b" }));
  assert.ok(guideInputSchema.parse({ ...base, slug: "good-slug" }));
});
