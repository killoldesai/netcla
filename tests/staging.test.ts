import assert from "node:assert/strict";
import test from "node:test";
import { isStaging } from "../src/staging";
import { launchProblems } from "../src/launch-check";

const live = "https://example.com";

test("an explicit STAGING value always wins", () => {
  assert.equal(isStaging({ STAGING: "true", SITE_URL: live }), true);
  assert.equal(isStaging({ STAGING: "false", SITE_URL: "http://localhost:3000" }), false);
  assert.equal(isStaging({ STAGING: " FALSE ", SITE_URL: live }), false);
});

test("a live deploy that forgets STAGING is not hidden from search", () => {
  assert.equal(isStaging({ SITE_URL: live }), false);
  assert.equal(isStaging({ STAGING: "", SITE_URL: `${live}/` }), false);
});

test("an unset STAGING stays hidden for local, non-https or missing SITE_URL", () => {
  for (const site of [undefined, "", "http://localhost:3000", "http://127.0.0.1:3000", "https://localhost", "http://example.com", "not a url"])
    assert.equal(isStaging({ SITE_URL: site }), true, String(site));
});

test("an unrecognised STAGING value is treated as staging", () => {
  for (const value of ["ture", "0", "no", "off"]) assert.equal(isStaging({ STAGING: value, SITE_URL: live }), true, value);
});

test("launch checks run for a live site even when STAGING is unset", () => {
  assert.ok(launchProblems({ SITE_URL: live }).some((p) => p.includes("GA4_ID")));
  assert.deepEqual(launchProblems({ STAGING: "true" }), []);
});
