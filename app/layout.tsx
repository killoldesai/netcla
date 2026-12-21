import "./globals.css";
import "./service-family.css";
import "./public-theme.css";
import type { Metadata } from "next";
import { preload } from "react-dom";
import { Analytics } from "@/analytics";
import { isStaging } from "@/staging";
export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3000"),
  robots: isStaging() ? { index: false, follow: false } : undefined,
};
export default function Layout({ children }: { children: React.ReactNode }) {
  // The two Poppins weights are used on every page: fetch them with the HTML instead of after the CSS.
  for (const file of ["poppins-regular", "poppins-semibold"])
    preload(`/assets/${file}.woff2`, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  return (
    <html lang="en">
      <body>
        {children}
        <Analytics
          id={process.env.GA4_ID}
          enabled={!isStaging()}
        />
      </body>
    </html>
  );
}
