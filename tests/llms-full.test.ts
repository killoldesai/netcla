import test from "node:test";
import assert from "node:assert/strict";
import { GET } from "../app/llms-full.txt/route";
import { GET as index } from "../app/llms.txt/route";

test("llms-full.txt serves plain text even without a database, and llms.txt points to it", async () => {
  const saved = process.env.DATABASE_URL;
  delete process.env.DATABASE_URL;
  try {
    const res = await GET();
    assert.match(res.headers.get("content-type") ?? "", /text\/plain/);
    const body = await res.text();
    assert.match(body, /^# Netofficials/);
    assert.match(body, /\/llms\.txt/);
    assert.match(await (await index()).text(), /\/llms-full\.txt/);
  } finally {
    if (saved !== undefined) process.env.DATABASE_URL = saved;
  }
});
