alter table public.homepage_settings
  add column if not exists build_box_product_ids text[] not null default '{}'::text[];
