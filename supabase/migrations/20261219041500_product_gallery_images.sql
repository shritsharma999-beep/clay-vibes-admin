alter table public.products
  add column if not exists gallery_images jsonb not null default '[]'::jsonb;
