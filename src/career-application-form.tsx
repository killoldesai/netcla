"use client";
import { track } from "./track";
import { useState } from "react";
export function CareerApplicationForm({
  id,
  title,
}: {
  id: string;
  title: string;
}) {
  const [status, setStatus] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <form
      className="form"
      onSubmit={async (event) => {
        event.preventDefault();
        if (busy) return;
        const form = new FormData(event.currentTarget);
        const cv = form.get("cv");
        if (cv instanceof File && cv.size > 5 * 1024 * 1024) {
          setStatus("Maximum CV size is 5 MB.");
          return;
        }
        setBusy(true);
        try {
          const response = await fetch("/api/careers/apply", {
            method: "POST",
            body: form,
          });
          const result = await response.json();
          setStatus(result.message || result.error);
          if (response.ok) track("job_application", { job_title: title, page_path: location.pathname });
        } catch {
          setStatus("Unable to submit. Please try again.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <fieldset disabled={busy}>
        <legend>Apply for {title}</legend>
        <input type="hidden" name="vacancyId" value={id} />
        <div className="fgrid">
          <label className="field">
            Name
            <input name="name" required autoComplete="name" maxLength={120} />
          </label>
          <label className="field">
            Email
            <input name="email" type="email" required autoComplete="email" />
          </label>
          <label className="field field--full">
            Phone (optional)
            <input name="phone" type="tel" autoComplete="tel" />
          </label>
          <label className="field field--full">
            Cover message (optional)
            <textarea name="coverMessage" maxLength={5000} />
          </label>
          <label className="field field--full">
            CV: PDF or DOCX, up to 5 MB
            <input name="cv" type="file" accept=".pdf,.docx" required />
          </label>
        </div>
        <label className="consent">
          <input name="consent" type="checkbox" required />I consent to
          Netofficials reviewing and storing my application for recruitment.
          Applications are retained for up to the configured recruitment period.
        </label>
        <label className="honeypot" aria-hidden="true">
          Company URL
          <input name="company_url" tabIndex={-1} autoComplete="off" />
        </label>
        <button className="btn btn--grad" type="submit">
          {busy ? "Submitting…" : "Submit application"}
        </button>
      </fieldset>
      <p role="status" aria-live="polite">
        {status}
      </p>
    </form>
  );
}
