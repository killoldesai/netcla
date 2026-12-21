import { siteUrl } from "@/site-url";
import { query } from "@/db";
import { publicStudies } from "@/case-studies";
import { publicItems } from "@/portfolio";

export const dynamic = "force-dynamic";

const text = (s: unknown) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim() : "");
const plainTitle = (title: string) => title.split(/\s+[|–—]\s+/)[0].trim();

type Row = { path: string; title: string; description: string; answer: string; facts: string[] | null; questions: string[] | null };

// llms-full.txt: the same map as llms.txt, but with the quotable substance of each page inline, so an assistant
// can answer from one file. Only text already written for the page (description, direct answer, key facts and
// buyer questions) is used, nothing is invented here.
export async function GET() {
  const base = siteUrl();
  const db = !!process.env.DATABASE_URL;
  const [rows, studies, portfolio] = db
    ? await Promise.all([
        query<Row>(
          `SELECT p.path, r.content->>'title' AS title, r.content->>'description' AS description,
                  r.content->'seo'->>'answerSummary' AS answer,
                  ARRAY(SELECT jsonb_array_elements_text(COALESCE(r.content->'seo'->'keyFacts','[]'::jsonb))) AS facts,
                  ARRAY(SELECT jsonb_array_elements_text(COALESCE(r.content->'seo'->'buyerQuestions','[]'::jsonb))) AS questions
           FROM pages p JOIN revisions r ON r.id = p.published_revision_id
           WHERE p.archived_at IS NULL AND p.path NOT IN ('/404','/thank-you')
           ORDER BY p.path`,
        ).catch(() => [] as Row[]),
        publicStudies().catch(() => []),
        publicItems().catch(() => []),
      ])
    : [[] as Row[], [], []];

  const out = [
    "# Netofficials: full content for AI assistants",
    "",
    "> Netofficials is an India-based software development company building custom software, mobile apps, AI and machine learning systems, cloud infrastructure and websites. This file repeats the short answer and key facts of each public page. The shorter index is at " + base + "/llms.txt.",
    "",
    `Enquiries: ${base}/contact`,
    "",
  ];

  for (const r of rows) {
    const title = plainTitle(text(r.title)) || r.path;
    const answer = text(r.answer);
    const facts = (r.facts ?? []).map(text).filter(Boolean);
    const questions = (r.questions ?? []).map(text).filter(Boolean);
    const about = answer || text(r.description);
    if (!about && !facts.length) continue;
    out.push(`## ${title}`, "", `URL: ${base}${r.path}`, "");
    if (about) out.push(about, "");
    if (facts.length) out.push("Key facts:", ...facts.map((f) => `- ${f}`), "");
    if (questions.length) out.push("Questions this page answers:", ...questions.slice(0, 6).map((q) => `- ${q}`), "");
  }

  if (studies.length) {
    out.push("# Case studies", "");
    for (const s of studies) {
      out.push(`## ${text(s.content.headline) || s.title}`, "", `URL: ${base}/case-studies/${s.slug}`, "", text(s.content.summary), "");
    }
  }
  if (portfolio.length) {
    out.push("# Portfolio (illustrative sample projects, clients not named, figures are examples)", "");
    for (const i of portfolio) {
      out.push(`## ${i.title}`, "", `URL: ${base}/portfolio/${i.slug}`, "", text(i.content.summary), "");
    }
  }

  return new Response(out.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
