import { purgePublicPages } from "@/public-cache";
import { z } from "zod";
import { assertOrigin, requireOwner } from "@/auth";
import { query } from "@/db";
import { boundedJSON } from "@/request-limits";
import { industryOptions, locationOptions } from "@/case-studies";
import { createLiveItem, uploadItemImage, generateItem, generatePortfolioImage, getItem, listItems, pillars, removeItem, saveImagePrompt, saveItem, servicesFor, setStatus } from "@/portfolio";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// One item is one text request plus two images; each call stays open until it is stored.
export const maxDuration = 300;

const json = (value: unknown, status = 200) => Response.json(value, { status, headers: { "Cache-Control": "private, no-store" } });
const id = z.string().uuid();

export async function GET(request: Request) {
  try {
    await requireOwner();
  } catch {
    return json({ error: "Sign in to continue" }, 401);
  }
  try {
    const itemId = new URL(request.url).searchParams.get("id");
    if (itemId) return json(await getItem(id.parse(itemId)));
    return json({
      items: await listItems(),
      options: {
        pillars: pillars.map((p) => ({ id: p.id, label: p.label, services: servicesFor(p.id).map((s) => s.name) })),
        industries: industryOptions,
        locations: locationOptions,
      },
    });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Request failed" }, 400);
  }
}

async function handlePOST(request: Request) {
  let owner;
  try {
    owner = await requireOwner();
    assertOrigin(request);
  } catch {
    return json({ error: "Sign in to continue" }, 401);
  }
  try {
    const body = (await boundedJSON(request, 6_500_000)) as any;
    const audit = (action: string, entity: string) =>
      query("INSERT INTO audit_events(owner_id,action,entity_id) VALUES($1,$2,$3)", [owner.id, "portfolio:" + action, entity]);
    switch (body.action) {
      case "generate": {
        const input = z
          .object({ pillar: z.string().max(20), service: z.string().max(80).optional(), industry: z.string().max(80).optional(), location: z.string().max(80).optional() })
          .parse(body);
        const item = await generateItem(input);
        await audit("generate", item.id);
        return json({ item });
      }
      case "create-live": {
        const item = await createLiveItem(body.input);
        await audit("create-live", item.id);
        return json({ item });
      }
      case "upload-image": {
        const image = await uploadItemImage(id.parse(body.id), z.string().parse(body.slot), z.string().max(6_000_000).parse(body.data), z.string().parse(body.alt ?? ""));
        await audit("upload", image.id);
        return json({ image });
      }
      case "generate-image": {
        const image = await generatePortfolioImage(id.parse(body.id));
        await audit("image", image.id);
        return json({ image });
      }
      case "save":
        return json({ item: await saveItem(id.parse(body.id), body.input) });
      case "save-image":
        return json({ image: await saveImagePrompt(id.parse(body.id), z.object({ prompt: z.string().optional(), alt: z.string().optional() }).parse(body.input)) });
      case "status": {
        const item = await setStatus(id.parse(body.id), z.string().parse(body.status));
        await audit("status:" + item.status, item.id);
        return json({ item });
      }
      case "delete":
        await removeItem(id.parse(body.id));
        await audit("delete", body.id);
        return json({ ok: true });
      default:
        return json({ error: "Unknown action" }, 400);
    }
  } catch (error) {
    return json({ error: error instanceof z.ZodError ? "Check the fields and try again (" + error.issues.slice(0, 3).map((i) => i.path.join(".") + ": " + i.message).join("; ") + ")" : error instanceof Error ? error.message : "Request failed" }, 400);
  }
}
// Admin changes can alter public pages, so a successful one purges the cache.
export async function POST(request: Request) {
  const res = await handlePOST(request);
  if (res.status < 400) purgePublicPages();
  return res;
}
