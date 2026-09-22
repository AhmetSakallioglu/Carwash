-- Customer email on bookings (SMTP confirmations)
ALTER TABLE public.appointments
    ADD COLUMN IF NOT EXISTS customer_email TEXT NOT NULL DEFAULT '';
