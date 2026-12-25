-- Adds admin-configurable WhatsApp ordering number to homepage_settings
ALTER TABLE public.homepage_settings
ADD COLUMN IF NOT EXISTS whatsapp_number text;
