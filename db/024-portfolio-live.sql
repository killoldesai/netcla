-- Portfolio items may be live projects (real sites the company owns), not only generated or hand-written samples.
ALTER TABLE portfolio_items DROP CONSTRAINT IF EXISTS portfolio_items_origin_check;
ALTER TABLE portfolio_items ADD CONSTRAINT portfolio_items_origin_check CHECK (origin IN ('auto','manual','live'));
