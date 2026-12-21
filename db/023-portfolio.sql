CREATE TABLE portfolio_items(
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  pillar text NOT NULL CHECK(pillar IN ('software','mobile','ai','cloud','web','marketing')),
  service text NOT NULL DEFAULT '',
  service_path text NOT NULL DEFAULT '',
  industry text NOT NULL DEFAULT '',
  location text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','ready','published','archived')),
  origin text NOT NULL DEFAULT 'auto' CHECK(origin IN ('auto','manual')),
  content jsonb NOT NULL DEFAULT '{}'::jsonb,
  sort integer NOT NULL DEFAULT 0,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX portfolio_items_status ON portfolio_items(status,pillar,sort);
CREATE TABLE portfolio_images(
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id uuid NOT NULL REFERENCES portfolio_items(id) ON DELETE CASCADE,
  slot text NOT NULL DEFAULT 'cover',
  prompt text NOT NULL,
  alt text NOT NULL DEFAULT '',
  ratio text NOT NULL DEFAULT '16:9' CHECK(ratio IN ('16:9','4:3','1:1','3:2')),
  asset_id uuid REFERENCES generated_assets(id),
  error text,
  sort integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX portfolio_images_item ON portfolio_images(item_id,sort);
