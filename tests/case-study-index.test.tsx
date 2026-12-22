import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CaseStudyIndex } from "../src/case-study-page";

const study = (n: number) => ({
  slug: `study-${n}`, title: `Study ${n}`, cover: null,
  content: { headline: `Headline ${n}`, summary: "A summary.", client: { industry: "Retail", location: "London" } },
}) as unknown as Parameters<typeof CaseStudyIndex>[0]["studies"][number];
const all = Array.from({ length: 11 }, (_, i) => study(i + 1));

test("Case study index uses compact cards and pages nine at a time", () => {
  const one = renderToStaticMarkup(<CaseStudyIndex studies={all} paths={["/"]} />);
  assert.match(one, /cs-cards cs-cards--three/);
  assert.equal((one.match(/href="\/case-studies\/study-/g) ?? []).length, 9);
  assert.match(one, /rel="next"/);
  assert.doesNotMatch(one, /rel="prev"/);
  const two = renderToStaticMarkup(<CaseStudyIndex studies={all} paths={["/"]} page={2} />);
  assert.equal((two.match(/href="\/case-studies\/study-/g) ?? []).length, 2);
  assert.match(two, /rel="prev"/);
  const clamped = renderToStaticMarkup(<CaseStudyIndex studies={all} paths={["/"]} page={99} />);
  assert.match(clamped, /study-11/);
  const few = renderToStaticMarkup(<CaseStudyIndex studies={all.slice(0, 5)} paths={["/"]} />);
  assert.doesNotMatch(few, /pf-pager/);
});
