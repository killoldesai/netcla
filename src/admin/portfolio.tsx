"use client";
import { useCallback, useEffect, useState } from "react";
import { adminFetch, Badge, Empty, Panel } from "../admin-console";
import { mediaPath } from "../media-path";

type Pillar = { id: string; label: string; services: string[] };
type Row = { origin?: string; id: string; slug: string; title: string; pillar: string; service: string; industry: string; location: string; status: string; images: number; cover: string | null };
type Content = { summary: string; client: string; problem: string; built: string; outcome: string; highlights: string[]; techStack: string[]; duration: string; look: string; disclosure: string; liveUrl?: string };
type Item = { origin?: string; id: string; slug: string; title: string; pillar: string; service: string; industry: string; location: string; status: string; content: Content };
type Img = { id: string; slot: string; prompt: string; alt: string; ratio: string; asset_id: string | null; error: string | null; width?: number; height?: number };

const post = (body: unknown) => adminFetch("/api/admin/portfolio", body);

function useNotice() {
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null);
  const [busy, setBusy] = useState("");
  async function run<T>(key: string, work: () => Promise<T>, done?: string): Promise<T | undefined> {
    setBusy(key);
    setMsg(null);
    try {
      const result = await work();
      if (done) setMsg({ text: done });
      return result;
    } catch (e) {
      setMsg({ text: e instanceof Error ? e.message : "Something went wrong", error: true });
    } finally {
      setBusy("");
    }
  }
  const notice = msg && (
    <p className="uc-notice" role={msg.error ? "alert" : "status"} style={msg.error ? { borderLeftColor: "var(--uc-red)" } : undefined}>
      {msg.text}
      <button aria-label="Dismiss" onClick={() => setMsg(null)}>×</button>
    </p>
  );
  return { run, busy, notice, setMsg };
}

/** Portfolio workspace: generate sample projects per category, review them, edit and publish. */
export function Portfolio() {
  const [openId, setOpenId] = useState<string | null>(null);
  useEffect(() => {
    const read = () => setOpenId(new URLSearchParams(location.search).get("item"));
    read();
    addEventListener("popstate", read);
    return () => removeEventListener("popstate", read);
  }, []);
  const open = (id: string | null) => {
    history.pushState(null, "", id ? "?item=" + id : location.pathname);
    setOpenId(id);
  };
  return openId ? <Editor id={openId} back={() => open(null)} /> : <Home open={open} />;
}

function Home({ open }: { open: (id: string) => void }) {
  const [data, setData] = useState<{ items: Row[]; options: { pillars: Pillar[]; industries: string[]; locations: string[] } } | null>(null);
  const [pillar, setPillar] = useState("software");
  const [service, setService] = useState("");
  const [industry, setIndustry] = useState("");
  const [location, setLocation] = useState("");
  const [count, setCount] = useState(1);
  const [progress, setProgress] = useState("");
  const { run, busy, notice } = useNotice();
  const load = useCallback(() => adminFetch("/api/admin/portfolio").then(setData).catch(() => setData({ items: [], options: { pillars: [], industries: [], locations: [] } })), []);
  useEffect(() => { load(); }, [load]);
  const services = data?.options.pillars.find((p) => p.id === pillar)?.services ?? [];

  /** One item: write it, then render its two images at low quality. Images that fail can be retried in the editor. */
  async function buildOne(spec: { pillar: string; service?: string; industry?: string; location?: string }, label: string) {
    setProgress(`${label}: writing the project`);
    const { item } = await post({ action: "generate", ...spec });
    const detail = await adminFetch("/api/admin/portfolio?id=" + item.id);
    for (const [n, img] of (detail.images as Img[]).entries()) {
      setProgress(`${label}: image ${n + 1} of ${detail.images.length}`);
      try { await post({ action: "generate-image", id: img.id }); } catch { /* shown on the item; retry there */ }
    }
    return item as Item;
  }
  async function build(specs: { pillar: string; service?: string; industry?: string; location?: string }[]) {
    const ok = await run("build", async () => {
      for (const [i, s] of specs.entries()) await buildOne(s, `Project ${i + 1} of ${specs.length}`);
      return true;
    }, `Done. ${specs.length} draft ${specs.length === 1 ? "project" : "projects"} ready to review. Nothing is published.`);
    setProgress("");
    void ok;
    load();
  }

  const liveRows = (data?.items ?? []).filter((i) => i.origin === "live");
  const grouped = (data?.options.pillars ?? []).map((p) => ({ ...p, items: (data?.items ?? []).filter((i) => i.pillar === p.id && i.origin !== "live") }));
  const [live, setLive] = useState({ title: "", url: "https://", summary: "", about: "", offers: "", features: "", industry: "" });
  const createLive = async () => {
    const r = await run("live", () => post({ action: "create-live", input: { ...live, features: live.features.split("\n").map((x) => x.trim()).filter(Boolean) } }), "Added as a draft. Upload a cover screenshot, then publish.");
    if (r) open(r.item.id);
  };
  return (
    <>
      {notice}
      <Panel title="Generate sample projects">
        <p className="uc-muted">Each project is an illustrative scenario: no client names, example figures and a disclosure on the page. It is written by your chosen text model, then two images are drawn at low quality. Everything starts as a draft.</p>
        <div className="uc-row-actions">
          <button className="uc-button uc-primary" disabled={!!busy} onClick={() => build([{ pillar: "software" }, { pillar: "ai" }])}>
            {busy === "build" ? "Generating…" : "Generate 2 samples to review (Software and AI)"}
          </button>
        </div>
        {progress && <p role="status" className="uc-muted">{progress}</p>}
        <fieldset className="uc-field-group">
          <legend>Or choose</legend>
          <div className="cs-pair" style={{ gridTemplateColumns: "repeat(4, 1fr)" }}>
            <label>Category<select value={pillar} onChange={(e) => { setPillar(e.target.value); setService(""); }}>{(data?.options.pillars ?? []).map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select></label>
            <label>Service<select value={service} onChange={(e) => setService(e.target.value)}><option value="">Any in this category</option>{services.map((s) => <option key={s}>{s}</option>)}</select></label>
            <label>Industry<select value={industry} onChange={(e) => setIndustry(e.target.value)}><option value="">Any</option>{(data?.options.industries ?? []).map((s) => <option key={s}>{s}</option>)}</select></label>
            <label>Location<select value={location} onChange={(e) => setLocation(e.target.value)}><option value="">Any</option>{(data?.options.locations ?? []).map((s) => <option key={s}>{s}</option>)}</select></label>
          </div>
          <div className="uc-row-actions">
            <label className="cs-inline">Projects<select value={count} onChange={(e) => setCount(Number(e.target.value))}>{[1, 2, 3].map((n) => <option key={n}>{n}</option>)}</select></label>
            <button className="uc-button" disabled={!!busy} onClick={() => build(Array.from({ length: count }, () => ({ pillar, service: service || undefined, industry: industry || undefined, location: location || undefined })))}>Generate</button>
          </div>
        </fieldset>
        <small className="uc-muted">Keep this page open while it runs; each project takes one to two minutes.</small>
      </Panel>

      <Panel title="Add a live project">
        <p className="uc-muted">For real sites you own or run. You write the text and upload screenshots; nothing is generated and no sample disclaimer is shown. Only state what the site offers today.</p>
        <div className="cs-form">
          <label>Name and short description<input value={live.title} maxLength={120} placeholder="Tripstor: custom holidays from India" onChange={(e) => setLive({ ...live, title: e.target.value })} /></label>
          <label>Website address (https)<input value={live.url} onChange={(e) => setLive({ ...live, url: e.target.value })} /></label>
          <label>Card summary <span className="uc-muted">(one or two sentences)</span><textarea rows={2} maxLength={240} value={live.summary} onChange={(e) => setLive({ ...live, summary: e.target.value })} /></label>
          <label>About the site<textarea rows={4} value={live.about} onChange={(e) => setLive({ ...live, about: e.target.value })} /></label>
          <label>What it offers<textarea rows={5} value={live.offers} onChange={(e) => setLive({ ...live, offers: e.target.value })} /></label>
          <label>Features <span className="uc-muted">(up to 4, one per line)</span><textarea rows={4} value={live.features} onChange={(e) => setLive({ ...live, features: e.target.value })} /></label>
          <label>Industry<input value={live.industry} placeholder="Travel" onChange={(e) => setLive({ ...live, industry: e.target.value })} /></label>
          <div className="uc-row-actions"><button className="uc-button uc-primary" disabled={!!busy} onClick={createLive}>{busy === "live" ? "Adding…" : "Add live project"}</button></div>
        </div>
      </Panel>
      {liveRows.length > 0 && (
        <Panel title={`Live projects (${liveRows.length})`}>
          <div className="cs-list">
            {liveRows.map((r) => (
              <button key={r.id} className="cs-row" onClick={() => open(r.id)} style={{ display: "flex", gap: 14, alignItems: "center", width: "100%", textAlign: "left" }}>
                {r.cover ? <img src={mediaPath({ id: r.cover })} alt="" width={96} height={60} style={{ objectFit: "cover", borderRadius: 8 }} /> : <span style={{ width: 96, height: 60, background: "var(--uc-line, #eee)", borderRadius: 8 }} />}
                <span style={{ flex: 1 }}><strong>{r.title}</strong><br /><span className="uc-muted">{r.industry} · {r.images} {r.images === 1 ? "image" : "images"}</span></span>
                <Badge value={r.status} />
              </button>
            ))}
          </div>
        </Panel>
      )}

      {!data ? <p className="uc-muted">Loading…</p> : data.items.length === 0 ? (
        <Empty title="No projects yet" body="Generate two samples to review the look first." />
      ) : grouped.filter((g) => g.items.length).map((g) => (
        <Panel key={g.id} title={`${g.label} (${g.items.length})`}>
          <div className="cs-list">
            {g.items.map((r) => (
              <button key={r.id} className="cs-row" onClick={() => open(r.id)} style={{ display: "flex", gap: 14, alignItems: "center", width: "100%", textAlign: "left" }}>
                {r.cover ? <img src={mediaPath({ id: r.cover })} alt="" width={96} height={60} style={{ objectFit: "cover", borderRadius: 8 }} /> : <span style={{ width: 96, height: 60, background: "var(--uc-line, #eee)", borderRadius: 8 }} />}
                <span style={{ flex: 1 }}><strong>{r.title}</strong><br /><span className="uc-muted">{r.service} · {r.industry} · {r.location} · {r.images} {r.images === 1 ? "image" : "images"}</span></span>
                <Badge value={r.status} />
              </button>
            ))}
          </div>
        </Panel>
      ))}
    </>
  );
}

const liveFields: { key: "summary" | "client" | "problem" | "built" | "outcome" | "duration"; label: string; rows: number }[] = [
  { key: "summary", label: "Card summary", rows: 3 },
  { key: "client", label: "Owner", rows: 1 },
  { key: "problem", label: "About the site", rows: 5 },
  { key: "built", label: "What it offers", rows: 6 },
];

const fields: { key: "summary" | "client" | "problem" | "built" | "outcome" | "duration"; label: string; rows: number }[] = [
  { key: "summary", label: "Card summary", rows: 3 },
  { key: "client", label: "Who the client is (no name)", rows: 2 },
  { key: "problem", label: "The problem", rows: 6 },
  { key: "built", label: "What we built", rows: 7 },
  { key: "outcome", label: "The outcome", rows: 5 },
  { key: "duration", label: "Duration", rows: 1 },
];

function Editor({ id, back }: { id: string; back: () => void }) {
  const [item, setItem] = useState<Item | null>(null);
  const [images, setImages] = useState<Img[]>([]);
  const [dirty, setDirty] = useState(false);
  const [uploadAlts, setUploadAlts] = useState<Record<string, string>>({});
  const { run, busy, notice } = useNotice();
  const load = useCallback(async () => {
    const r = await adminFetch("/api/admin/portfolio?id=" + id);
    setItem(r.item);
    setImages(r.images);
    setDirty(false);
  }, [id]);
  useEffect(() => { load().catch(() => setItem(null)); }, [load]);
  if (!item) return <p className="uc-muted">Loading…</p>;
  const c = item.content;
  const setContent = (patch: Partial<Content>) => { setItem({ ...item, content: { ...c, ...patch } }); setDirty(true); };
  const save = () => run("save", async () => { const r = await post({ action: "save", id, input: { title: item.title, content: item.content } }); setItem({ ...item, ...r.item, content: r.item.content }); setDirty(false); return true; }, "Saved");
  const setStatus = async (status: string, confirmText?: string) => {
    if (confirmText && !confirm(confirmText)) return;
    if (dirty && !(await save())) return;
    const r = await run("status", () => post({ action: "status", id, status }), status === "published" ? "Published" : "Updated");
    if (r) setItem({ ...item, status: r.item.status });
  };
  const regen = (img: Img) => run("img-" + img.id, async () => { await post({ action: "generate-image", id: img.id }); await load(); }, "Image generated");
  const savePrompt = (img: Img) => run("p-" + img.id, async () => { await post({ action: "save-image", id: img.id, input: { prompt: img.prompt, alt: img.alt } }); }, "Prompt saved. Generate the image to apply it.");
  const upload = (slot: string, alt: string, file: File | undefined) => {
    if (!file) return;
    if (file.size > 4_000_000) return run("up", async () => { throw new Error("Use an image under 4 MB"); });
    return run("up-" + slot, async () => {
      const data = await new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(new Error("Could not read the file")); r.readAsDataURL(file); });
      await post({ action: "upload-image", id, slot, alt, data });
      await load();
    }, "Screenshot saved");
  };
  const isLive = item.origin === "live";
  const [alts, setAlts] = [uploadAlts, setUploadAlts];
  const setImg = (iid: string, patch: Partial<Img>) => setImages(images.map((i) => (i.id === iid ? { ...i, ...patch } : i)));

  return (
    <>
      {notice}
      <div className="uc-row-actions cs-bar">
        <button className="uc-button" onClick={() => (!dirty || confirm("Discard unsaved changes?")) && back()}>← All projects</button>
        <Badge value={item.status} />
        <span style={{ flex: 1 }} />
        <button className="uc-button" disabled={!!busy || !dirty} onClick={() => save()}>{busy === "save" ? "Saving…" : dirty ? "Save changes" : "Saved"}</button>
        <a className="uc-button" href={"/portfolio/" + item.slug} target="_blank" rel="noreferrer">{item.status === "published" ? "View on site ↗" : "Preview on site ↗"}</a>
        {item.status === "draft" && <button className="uc-button" disabled={!!busy} onClick={() => setStatus("ready")}>Mark ready</button>}
        {item.status === "ready" && <button className="uc-button" disabled={!!busy} onClick={() => setStatus("draft")}>Back to draft</button>}
        {item.status !== "published"
          ? <button className="uc-button uc-primary" disabled={!!busy} onClick={() => setStatus("published", "Publish this at /portfolio/" + item.slug + "? It becomes visible to everyone and appears in the sitemap.")}>Publish to site</button>
          : <button className="uc-button" disabled={!!busy} onClick={() => setStatus("draft", "Unpublish? The page will return a 404 for visitors.")}>Unpublish</button>}
        <button className="uc-button" disabled={!!busy} onClick={async () => { if (confirm("Delete this project and its images?") && await run("del", () => post({ action: "delete", id }))) back(); }}>Delete</button>
      </div>

      {isLive && (
        <Panel title="Screenshots">
          <p className="uc-muted">Upload a PNG, JPEG or WebP under 4 MB. Describe what it shows in the alt text. A new upload replaces the earlier one for that slot.</p>
          {(["cover", "detail"] as const).map((slot) => {
            const cur = images.find((i) => i.slot === slot);
            return (
              <div key={slot} style={{ display: "grid", gridTemplateColumns: "minmax(0,240px) 1fr", gap: 16, marginTop: 12 }}>
                <div>{cur?.asset_id ? <img src={mediaPath({ id: cur.asset_id })} alt={cur.alt} style={{ width: "100%", height: "auto", borderRadius: 8 }} /> : <Empty title={`No ${slot} screenshot`} />}</div>
                <div className="cs-form">
                  <strong>{slot === "cover" ? "Cover (home page of the site)" : "Detail (a second view)"}</strong>
                  <label>Alt text<input value={alts[slot] ?? cur?.alt ?? ""} onChange={(e) => setAlts({ ...alts, [slot]: e.target.value })} placeholder="Home page of the site showing…" /></label>
                  <label>Image file<input type="file" accept="image/png,image/jpeg,image/webp" disabled={!!busy} onChange={(e) => { void upload(slot, alts[slot] ?? cur?.alt ?? "", e.target.files?.[0]); e.target.value = ""; }} /></label>
                </div>
              </div>
            );
          })}
        </Panel>
      )}
      {!isLive && <Panel title="Images (generated at low quality)">
        <div style={{ display: "grid", gap: 20 }}>
          {images.map((img) => (
            <div key={img.id} style={{ display: "grid", gridTemplateColumns: "minmax(0,280px) 1fr", gap: 16 }}>
              <div>
                {img.asset_id ? <img src={mediaPath({ id: img.asset_id })} alt={img.alt} style={{ width: "100%", height: "auto", borderRadius: 8 }} /> : <Empty title="Not generated" body={img.error ?? undefined} />}
              </div>
              <div className="cs-form">
                <strong>{img.slot} · {img.ratio}</strong>
                <label>Prompt<textarea rows={5} value={img.prompt} onChange={(e) => setImg(img.id, { prompt: e.target.value })} /></label>
                <label>Alt text<input value={img.alt} onChange={(e) => setImg(img.id, { alt: e.target.value })} /></label>
                {img.error && img.asset_id && <small role="alert">Last attempt failed: {img.error}</small>}
                <div className="uc-row-actions">
                  <button className="uc-button" disabled={!!busy} onClick={() => savePrompt(img)}>Save prompt</button>
                  <button className="uc-button uc-primary" disabled={!!busy} onClick={() => regen(img)}>{busy === "img-" + img.id ? "Generating…" : img.asset_id ? "Generate again" : "Generate image"}</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Panel>}

      <Panel title="Text">
        <div className="cs-form">
          <label>Title<input value={item.title} maxLength={160} onChange={(e) => { setItem({ ...item, title: e.target.value }); setDirty(true); }} /></label>
          {isLive && <label>Website address<input value={c.liveUrl ?? ""} onChange={(e) => setContent({ liveUrl: e.target.value })} /></label>}
          {(isLive ? liveFields : fields).map((f) => (
            <label key={f.key}>{f.label}<textarea rows={f.rows} value={c[f.key] ?? ""} onChange={(e) => setContent({ [f.key]: e.target.value })} /></label>
          ))}
          <label>Highlights <span className="uc-muted">(one per line)</span><textarea rows={4} value={(c.highlights ?? []).join("\n")} onChange={(e) => setContent({ highlights: e.target.value.split("\n").map((x) => x.trim()).filter(Boolean) })} /></label>
          <label>Technology <span className="uc-muted">(comma separated)</span><input value={(c.techStack ?? []).join(", ")} onChange={(e) => setContent({ techStack: e.target.value.split(",").map((x) => x.trim()).filter(Boolean) })} /></label>
          {!isLive && <label>Shared look for both images<textarea rows={3} value={c.look ?? ""} onChange={(e) => setContent({ look: e.target.value })} /></label>}
          <label>Disclosure <span className="uc-muted">(shown on the page, required to publish)</span><textarea rows={2} value={c.disclosure ?? ""} onChange={(e) => setContent({ disclosure: e.target.value })} /></label>
          <small className="uc-muted">{item.service} · {item.industry} · {item.location}</small>
        </div>
      </Panel>
    </>
  );
}
