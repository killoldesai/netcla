import { absoluteUrl } from "@/site-url";
import { isStaging } from "@/staging";
export const dynamic = "force-dynamic";
export default function robots() {
  const staging = isStaging();
  return {
    rules: {
      userAgent: "*",
      allow: staging ? undefined : "/",
      disallow: staging ? "/" : ["/admin/", "/api/", "/design-preview/"],
    },
    sitemap: staging
      ? undefined
      : absoluteUrl("/sitemap.xml"),
  };
}
