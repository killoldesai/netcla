import { createHash } from "node:crypto";
import { z } from "zod";
import { transaction } from "./db";
import type { PageSpecification, SectionSpecification } from "./page-spec-schema";
import { canonicalSpecification } from "./prompts/spec-text";
import { PROMPT_VERSION } from "./prompts/system";
import { emptyPlanContent, planBrief, type PlanEntry } from "./site-plan";

export const guideInputSchema = z.object({
  slug: z
    .string()
    .regex(/^[a-z0-9]+(-[a-z0-9]+){1,9}$/, "Use lowercase words joined by hyphens")
    .max(80),
  title: z.string().trim().min(10).max(120),
  keyword: z.string().trim().min(3).max(100),
  secondaryKeywords: z.array(z.string().trim().min(2).max(100)).max(8).default([]),
  scope: z.string().trim().min(20).max(1200),
  cluster: z.string().trim().min(2).max(60).default("Software"),
});
export type GuideInput = z.infer<typeof guideInputSchema>;

const heroImagePrompt = (title: string) =>
  `Original conceptual flat interface illustration for ${title}, editorial context. White canvas, indigo navy and restrained lime, no text, photography, gradients, shadows, client claims or numbers.`;

/** The page-spec import row a guide would have had in the supplemental CSV. */
function sourceRow(path: string, id: string, g: GuideInput) {
  return {
    url: path,
    page_type: "Buyer guide",
    cluster: g.cluster,
    proposed_title: g.title,
    target_keyword_candidates: [g.keyword, ...g.secondaryKeywords].join(", "),
    content_scope: g.scope,
    publish_gate: "Expert review; original examples; validate SERP and target-country demand",
    database_page_id: id,
  } as Record<string, string>;
}

function entryFor(path: string, g: GuideInput): PlanEntry {
  return {
    url: path,
    title: g.title,
    h1: g.title,
    cluster: g.cluster,
    phase: "",
    priority: "",
    pageType: "Buyer guide",
    keywords: [g.keyword, ...g.secondaryKeywords],
    headings: [],
    structure: "Guide: answer-first introduction, key takeaways, five question-led sections, FAQ, related services, closing call to action",
    scope: g.scope,
    prompt: "",
    provenance: [],
    generationAllowed: true,
    risks: [],
    metrics: {},
  };
}

export function buildGuideSpec(path: string, id: string, g: GuideInput) {
  const row = sourceRow(path, id, g);
  const hero: SectionSpecification = {
    id: "hero",
    order: 1,
    name: "Guide introduction",
    layout: "",
    fields: ["tag_pill", "h1", "subheadline", "cta_primary_label", "cta_primary_url"],
    originalPrompt: "",
    hero: true,
    imagePrompt: heroImagePrompt(g.title),
    ratio: "16:9",
    originalRow: row,
  };
  const base = {
    path,
    title: g.title,
    databaseId: id,
    source: "create-guide",
    blueprintPrompt: "",
    originalRows: [row],
    sections: [hero],
  } as PageSpecification;
  return canonicalSpecification(base).spec;
}

/**
 * Creates guide pages that have no row yet: the page, an empty draft revision and the
 * canonical guide spec. Nothing is generated or published. Existing paths are skipped.
 */
export async function createGuides(inputs: GuideInput[]) {
  const created: { path: string; id: string }[] = [];
  const skipped: string[] = [];
  await transaction(async (c) => {
    for (const g of inputs) {
      const path = "/blog/" + g.slug;
      if ((await c.query("SELECT 1 FROM pages WHERE path=$1", [path])).rows[0]) {
        skipped.push(path);
        continue;
      }
      const e = entryFor(path, g);
      const brief = { ...planBrief(e), content_scope: g.scope, proposed_title: g.title, target_keyword_candidates: e.keywords.join(", ") };
      // Template "site-plan" like every other planned page; the structured layout does not need a bundled design.
      const page = (
        await c.query("INSERT INTO pages(path,template,title,kind,brief) VALUES($1,'site-plan',$2,'article',$3) RETURNING *", [path, g.title, JSON.stringify(brief)])
      ).rows[0];
      await c.query("INSERT INTO page_brief_versions(page_id,brief) VALUES($1,$2)", [page.id, JSON.stringify(brief)]);
      const rev = await c.query("INSERT INTO revisions(page_id,content,validation,origin) VALUES($1,$2,$3,'site-plan:empty') RETURNING id", [
        page.id,
        JSON.stringify(emptyPlanContent(e)),
        JSON.stringify({ errors: ["Generate or write and review the content before publishing"], warnings: [] }),
      ]);
      await c.query("UPDATE pages SET draft_revision_id=$1 WHERE id=$2", [rev.rows[0].id, page.id]);
      const spec = buildGuideSpec(path, page.id, g);
      const checksum = createHash("sha256").update(JSON.stringify({ guide: path, version: PROMPT_VERSION })).digest("hex");
      const imp = await c.query(
        "INSERT INTO page_spec_imports(checksum,sources,summary) VALUES($1,$2,$3) ON CONFLICT(checksum) DO UPDATE SET checksum=excluded.checksum RETURNING id",
        [checksum, JSON.stringify({ createGuide: path }), JSON.stringify({ pages: 1, promptVersion: PROMPT_VERSION })],
      );
      await c.query("INSERT INTO page_specs(import_id,page_id,path,specification) VALUES($1,$2,$3,$4)", [imp.rows[0].id, page.id, path, JSON.stringify(spec)]);
      created.push({ path, id: page.id });
    }
  });
  return { created, skipped };
}
