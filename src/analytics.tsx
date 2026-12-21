"use client";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { gtag, track } from "./track";

const excluded = /^\/(admin|design-preview|api)(\/|$)/;
// Links that lead to the enquiry form or a quote.
const enquiryLink = /(^|\/)contact(\/|$|\?|#)|#contact$|#enquiry|quote/i;

function formName(form: HTMLFormElement) {
  if (form.querySelector('[name="vacancyId"]')) return "job_application";
  if (form.querySelector('[name="goal"]')) return "enquiry";
  if (form.classList.contains("news__form")) return "newsletter";
  return form.getAttribute("aria-label") || form.id || "form";
}

// Google Analytics 4. Loads only on the public site when GA4_ID is set, sends
// a page view on every navigation (including in-app route changes, which
// gtag.js cannot see on its own) and tags the actions that lead to an enquiry.
export function Analytics({ id, enabled }: { id?: string; enabled: boolean }) {
  const path = usePathname();
  const active =
    enabled && !!id && /^G-[A-Z0-9]+$/.test(id) && !excluded.test(path);
  const configured = useRef(false);

  useEffect(() => {
    if (!active) return;
    if (!configured.current) {
      configured.current = true;
      gtag("js", new Date());
      // Page views are sent below so client-side navigations are counted once.
      gtag("config", id, { send_page_view: false });
    }
    // Let the new route set its <title> before it is read.
    const timer = setTimeout(() => {
      track("page_view", {
        page_location: location.origin + location.pathname,
        page_path: location.pathname,
        page_title: document.title,
      });
    }, 0);
    return () => clearTimeout(timer);
  }, [active, id, path]);

  useEffect(() => {
    if (!active) return;
    const startedForms = new WeakSet<HTMLFormElement>();
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.("a");
      if (!link) return;
      const href = link.getAttribute("href") ?? "";
      const label = (link.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 100);
      if (href.startsWith("mailto:"))
        return track("contact_click", { method: "email", page_path: location.pathname });
      if (href.startsWith("tel:"))
        return track("contact_click", { method: "phone", page_path: location.pathname });
      // Links that already send their own event are not counted twice.
      if (link.closest("[data-track]")) return;
      if (enquiryLink.test(href))
        track("cta_click", {
          cta_text: label,
          cta_destination: href.split("?")[0],
          page_path: location.pathname,
        });
    };
    // The first interaction with a form that has the spam-trap field marks
    // the start of an enquiry or application.
    const onFocus = (e: FocusEvent) => {
      const form = (e.target as Element | null)?.closest?.("form");
      if (!form || startedForms.has(form)) return;
      if (!form.querySelector('[name="company_url"], [name="email"]')) return;
      startedForms.add(form);
      track("form_start", { form_name: formName(form), page_path: location.pathname });
    };
    document.addEventListener("click", onClick, { capture: true });
    document.addEventListener("focusin", onFocus);
    return () => {
      document.removeEventListener("click", onClick, { capture: true });
      document.removeEventListener("focusin", onFocus);
    };
  }, [active]);

  if (!active) return null;
  return (
    <Script
      src={`https://www.googletagmanager.com/gtag/js?id=${id}`}
      strategy="afterInteractive"
    />
  );
}
