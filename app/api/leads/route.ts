import { pillarFor } from "@/site-structure";
import { NextResponse } from "next/server";
import { leadSchema } from "@/content";
import { query, transaction } from "@/db";
import { assertOrigin, clientKey, limit, proxyTrusted } from "@/auth";
import { sesSettings } from "@/ses-newsletter";

// A person needs a few seconds to fill in the form; bots post at once.
const MIN_FILL_MS = 3000;

// Bots caught by the honeypot or the timing check get the same answer as a
// real enquiry, so they learn nothing about what stopped them.
const quietlyIgnored = () =>
  NextResponse.json({ ok: true, duplicate: false }, { status: 201 });

function alertBody(data: Record<string, unknown>, id: string) {
  const lines = [
    ["Name", data.name],
    ["Email", data.email],
    ["Service", data.service],
    ["Budget", data.budget],
    ["Timeline", data.timeline],
    ["Country", data.country],
    ["Website", data.website],
    ["Page", data.landingPage],
  ]
    .filter(([, v]) => typeof v === "string" && v)
    .map(([k, v]) => `${k}: ${v}`);
  return [
    ...lines,
    "",
    "Message:",
    String(data.goal ?? ""),
    "",
    "Open the enquiry:",
    new URL("/admin/leads?id=" + id, process.env.SITE_URL ?? "http://localhost:3000").href,
  ].join("\n");
}

export async function POST(req: Request) {
  try {
    assertOrigin(req);
  } catch {
    return NextResponse.json({ error: "Request rejected" }, { status: 403 });
  }
  if (Number(req.headers.get("content-length") ?? 0) > 20000)
    return NextResponse.json({ error: "Request too large" }, { status: 413 });
  const text = await req.text();
  if (text.length > 20000)
    return NextResponse.json({ error: "Request too large" }, { status: 413 });
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  try {
    const parsed = leadSchema.safeParse(json);
    if (!parsed.success)
      return NextResponse.json(
        {
          error: "Check the highlighted information",
          fields: parsed.error.flatten().fieldErrors,
        },
        { status: 422 },
      );
    const data = parsed.data;
    if (data.company_url) return quietlyIgnored();
    if (data.elapsedMs !== undefined && data.elapsedMs < MIN_FILL_MS)
      return quietlyIgnored();
    // With a trusted proxy each visitor has their own bucket. Without one,
    // everyone shares a bucket, so it must be large enough that one sender
    // cannot use it up for real enquiries; the per-email cap limits repeats.
    const perClient = proxyTrusted() ? 5 : 30;
    if (
      !(await limit("lead:" + clientKey(req), perClient, 3600)) ||
      !(await limit("lead-email:" + data.email.toLowerCase(), 3, 3600))
    )
      return NextResponse.json(
        { error: "Too many attempts. Please try later." },
        { status: 429 },
      );
    const { elapsedMs: _elapsed, ...stored } = data;
    const notify = await sesSettings()
      .then((s) => s.notificationRecipient)
      .catch(() => null);
    const result = await transaction(async (c) => {
      const inserted = await c.query(
        "INSERT INTO leads(request_id,data) VALUES($1,$2) ON CONFLICT(request_id) DO NOTHING RETURNING id",
        [
          data.requestId,
          // Record the pillar the enquiry came from for lead reporting.
          JSON.stringify({ ...stored, pillar: pillarFor(data.landingPage.split(/[?#]/)[0])?.id ?? null }),
        ],
      );
      if (inserted.rows[0]) {
        const id = inserted.rows[0].id as string;
        // The worker delivers the outbox with retries, so a slow or failing
        // mail provider never loses the enquiry or delays the reply.
        if (notify)
          await c.query(
            "INSERT INTO email_outbox(recipient,subject,body,purpose,dedupe_key) VALUES($1,$2,$3,'lead-notification',$4) ON CONFLICT(dedupe_key) DO NOTHING",
            [
              notify,
              ("New enquiry: " + data.service + " from " + data.name).slice(0, 200),
              alertBody(stored, id),
              "lead-notification:" + id,
            ],
          );
        return { id, duplicate: false };
      }
      const existing = await c.query(
        "SELECT id FROM leads WHERE request_id=$1",
        [data.requestId],
      );
      return { id: existing.rows[0].id, duplicate: true };
    });
    return NextResponse.json(
      { ok: true, ...result },
      { status: result.duplicate ? 200 : 201 },
    );
  } catch {
    return NextResponse.json(
      { error: "Your enquiry could not be saved. Please try again." },
      { status: 503 },
    );
  }
}
