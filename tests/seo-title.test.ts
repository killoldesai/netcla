import assert from "node:assert/strict";
import test from "node:test";
import { publicTitle } from "../src/seo-title";

test("cut-off, repeated and filler supporting parts are dropped", () => {
  assert.equal(publicTitle("/machine-learning-development", "Machine Learning Development Services, ML As | Netofficials"), "Machine Learning Development Services | Netofficials");
  assert.equal(publicTitle("/technical-seo-services", "Technical SEO Services, Technical SEO Audit | Netofficials"), "Technical SEO Services | Netofficials");
  assert.equal(publicTitle("/google-cloud-services", "Google Cloud Services, GCP, GCP Consulting | Netofficials"), "Google Cloud Services, GCP | Netofficials");
  assert.equal(publicTitle("/hire-react-developer", "Hire React Developer, Senior | Netofficials"), "Hire React Developer | Netofficials");
});

test("useful supporting keywords survive, including a .js framework next to another", () => {
  assert.equal(publicTitle("/hire-vuejs-developer", "Hire Vue.js Developer, Vue 3, Nuxt.js | Netofficials"), "Hire Vue.js Developer, Nuxt.js | Netofficials");
  assert.equal(publicTitle("/seo-services", "SEO Services, Search Engine Optimisation, GA4 | Netofficials"), "SEO Services, Search Engine Optimisation, GA4 | Netofficials");
});

test("location pages get a plain title and other titles pass through unchanged", () => {
  assert.equal(publicTitle("/software-development-company-uk", "Software Development Company UK, Businesses | Netofficials"), "Software Development Company UK | Netofficials");
  assert.equal(publicTitle("/terms", "Terms and Conditions | Netofficials"), "Terms and Conditions | Netofficials");
  assert.equal(publicTitle("/", "Software, AI, Cloud & Mobile App Development | Netofficials"), "Software, AI, Cloud & Mobile App Development | Netofficials");
  assert.equal(publicTitle("/careers", "Software Development Jobs India | Netofficials Careers"), "Software Development Jobs India | Netofficials Careers");
});
