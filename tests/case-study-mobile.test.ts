import test from "node:test";
import assert from "node:assert/strict";
import { isMobileStudy, mobileUiStyle, uiStyle } from "../src/case-studies";

test("Studies for phone apps are detected from their services", () => {
  for (const s of ["iOS apps", "Android apps", "Flutter", "React Native", "Mobile App Development", "On-demand apps"]) assert.equal(isMobileStudy(["SaaS development", s]), true, s);
  assert.equal(isMobileStudy(["SaaS development", "Web applications"]), false);
  assert.equal(isMobileStudy([]), false);
  assert.equal(isMobileStudy(undefined), false);
});

test("The mobile image style asks for phone screens and rules out the web layout", () => {
  assert.match(mobileUiStyle, /portrait phone screens/);
  assert.match(mobileUiStyle, /bottom tab bar/);
  assert.match(mobileUiStyle, /Do NOT draw a left sidebar/);
  assert.doesNotMatch(mobileUiStyle, /Believable layout: left sidebar/);
  assert.match(uiStyle, /KPI cards/, "web studies keep the dashboard style");
});

import { isWebsiteStudy, websiteUiStyle } from "../src/case-studies";
import { mobileDirection, mobileComposition, mobileDirections, hashOf } from "../src/screen-directions";

test("Website and shop studies get a public front end style, business apps and mobile apps do not", () => {
  assert.equal(isWebsiteStudy(["Shopify", "eCommerce Development"]), true);
  assert.equal(isWebsiteStudy(["Website redesign", "UI / UX Design"]), true);
  assert.equal(isWebsiteStudy(["Website Development", "SaaS development"]), false);
  assert.equal(isWebsiteStudy(["eCommerce Development", "Flutter"]), false);
  assert.equal(isWebsiteStudy(["SEO Services"]), false);
  assert.match(websiteUiStyle, /Do NOT draw an admin panel/);
  assert.match(websiteUiStyle, /public website/);
});

test("Mobile design directions and compositions vary across studies", () => {
  const picks = new Set(Array.from({ length: 24 }, (_, i) => mobileDirection(hashOf("study-" + i))));
  assert.ok(picks.size >= 4, "directions spread across studies");
  assert.ok(mobileDirections.length >= 6);
  assert.notEqual(mobileComposition(0), mobileComposition(1));
  assert.equal(hashOf("a"), hashOf("a"));
});

import { mobileAccent, mobileAccents } from "../src/screen-directions";
test("Mobile apps get different accent colours per study", () => {
  assert.equal(new Set(mobileAccents).size, mobileAccents.length);
  assert.ok(new Set(Array.from({ length: 24 }, (_, i) => mobileAccent(hashOf("s" + i)))).size >= 4);
  for (const a of mobileAccents) assert.match(a, /^#[0-9a-f]{6}$/);
});

import { looks, looksOfKind, pickLook } from "../src/look-library";
test("Look library gives every kind enough distinct looks and picks the least used", () => {
  assert.equal(new Set(looks.map((l) => l.id)).size, looks.length);
  assert.ok(looksOfKind("web").length >= 8 && looksOfKind("app").length >= 10 && looksOfKind("mobile").length >= 6);
  for (const l of looks) { assert.match(l.accent, /^#[0-9a-f]{6}$/i); assert.ok(l.text.length > 60 && l.text.length < 400, l.id); }
  const first = pickLook("web", []);
  const second = pickLook("web", [first.id]);
  assert.notEqual(first.id, second.id);
  const all = looksOfKind("app").map((l) => l.id);
  assert.equal(new Set(all.map((_, i) => pickLook("app", all.slice(0, i)).id)).size, all.length, "no repeats until the kind runs out");
});
