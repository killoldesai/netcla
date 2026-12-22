import { test } from "node:test";
import assert from "node:assert/strict";
import { guidesForService, servicesForGuide } from "../src/guide-links";
import { sitePages } from "../src/site-structure";
import type { BlogPost } from "../src/blog-types";

const post = (path: string, title: string, tag = "Guide", description = ""): BlogPost => ({ path, title, tag, description, readMinutes: 5 });
const live = new Set(sitePages.map((p) => p.path));

test("a Shopify guide links to the Shopify service and a Shopify service page lists the guide", () => {
  const posts = [post("/blog/shopify-vs-woocommerce", "Shopify vs WooCommerce for a growing store", "eCommerce"), post("/blog/ai-roadmap", "An AI roadmap for operations", "AI")];
  const block = servicesForGuide(posts[0], live);
  assert.ok(block, "expected service links");
  assert.ok(block!.sections[0].links.some((l) => l.path === "/shopify-development-services" || l.path === "/woocommerce-development-services"));
  assert.deepEqual(guidesForService("/shopify-development-services", posts).map((g) => g.path), ["/blog/shopify-vs-woocommerce"]);
});

test("unrelated guides produce no links and non-service pages get no guides", () => {
  assert.equal(servicesForGuide(post("/blog/x", "Quarterly office party planning"), live), null);
  assert.deepEqual(guidesForService("/about", [post("/blog/a", "Shopify store tips")]), []);
});
