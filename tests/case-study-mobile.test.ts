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
  assert.match(uiStyle, /left sidebar navigation/, "web studies keep the dashboard style");
});
