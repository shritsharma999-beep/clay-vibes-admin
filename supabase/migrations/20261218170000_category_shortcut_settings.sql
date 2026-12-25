alter table public.homepage_settings
  add column if not exists visible_category_shortcut_ids text[] not null default '{}'::text[],
  add column if not exists build_box_badge_text text not null default '3@₹2,999';
