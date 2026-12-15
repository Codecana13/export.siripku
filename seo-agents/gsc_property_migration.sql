-- Migrasi SQL untuk memperbarui tabel gsc_credentials
-- Jalankan di Supabase SQL Editor

ALTER TABLE public.gsc_credentials 
ADD COLUMN IF NOT EXISTS google_email TEXT,
ADD COLUMN IF NOT EXISTS selected_property TEXT,
ADD COLUMN IF NOT EXISTS ga_property_id TEXT;

-- Perbarui property_url jika sebelumnya berisi email
UPDATE public.gsc_credentials 
SET google_email = property_url 
WHERE google_email IS NULL AND property_url LIKE '%@%';
