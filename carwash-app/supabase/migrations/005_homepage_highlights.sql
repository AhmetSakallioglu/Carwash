-- ==============================================================================
-- Homepage highlight cards (3 boxes) and fleet photo category support
-- Safe to re-run on existing Ozer Auto Detailing databases.
-- ==============================================================================

ALTER TABLE public.business_settings
    ADD COLUMN IF NOT EXISTS show_highlights BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE public.business_settings
    ADD COLUMN IF NOT EXISTS highlight_1_title TEXT NOT NULL DEFAULT 'We Come To You';

ALTER TABLE public.business_settings
    ADD COLUMN IF NOT EXISTS highlight_1_body TEXT NOT NULL DEFAULT 'Mobile detailing at your driveway or workplace across Greater Austin.';

ALTER TABLE public.business_settings
    ADD COLUMN IF NOT EXISTS highlight_2_title TEXT NOT NULL DEFAULT 'Pay On-Site';

ALTER TABLE public.business_settings
    ADD COLUMN IF NOT EXISTS highlight_2_body TEXT NOT NULL DEFAULT 'No deposits. Inspect the finish, then pay when the work is done.';

ALTER TABLE public.business_settings
    ADD COLUMN IF NOT EXISTS highlight_3_title TEXT NOT NULL DEFAULT 'Pro Van, Every Job';

ALTER TABLE public.business_settings
    ADD COLUMN IF NOT EXISTS highlight_3_body TEXT NOT NULL DEFAULT 'Commercial tools, quality products, and a fully equipped mobile setup.';
