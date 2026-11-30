-- Migration 19: top rivals go live immediately, with no moderator queue.
-- Run once in Supabase SQL Editor. Safe to re-run.

CREATE TABLE IF NOT EXISTS public.askapple_rival_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id UUID REFERENCES public.askapple_profiles(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  product_type TEXT NOT NULL DEFAULT 'iPhone',
  rival_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'approved',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Guests can submit, so an author is optional.
ALTER TABLE public.askapple_rival_submissions
  ALTER COLUMN author_id DROP NOT NULL;

-- Retire the old "pending" state.
ALTER TABLE public.askapple_rival_submissions
  DROP CONSTRAINT IF EXISTS askapple_rival_submissions_status_check;

UPDATE public.askapple_rival_submissions
  SET status = 'approved', updated_at = now()
  WHERE status = 'pending';

ALTER TABLE public.askapple_rival_submissions
  ADD CONSTRAINT askapple_rival_submissions_status_check
  CHECK (status IN ('approved', 'rejected'));

ALTER TABLE public.askapple_rival_submissions
  ALTER COLUMN status SET DEFAULT 'approved';

CREATE INDEX IF NOT EXISTS askapple_rival_submissions_latest_idx
  ON public.askapple_rival_submissions (lower(product_name), status, created_at DESC);

DROP TRIGGER IF EXISTS askapple_touch_rival_submissions ON public.askapple_rival_submissions;
CREATE TRIGGER askapple_touch_rival_submissions
  BEFORE UPDATE ON public.askapple_rival_submissions
  FOR EACH ROW EXECUTE FUNCTION public.askapple_touch_updated_at();

ALTER TABLE public.askapple_rival_submissions ENABLE ROW LEVEL SECURITY;

-- Everyone can see every live rival suggestion.
DROP POLICY IF EXISTS "askapple_rivals_public_read" ON public.askapple_rival_submissions;
CREATE POLICY "askapple_rivals_public_read"
  ON public.askapple_rival_submissions FOR SELECT TO anon, authenticated
  USING (true);

-- Anyone can submit a rival name and it is approved on arrival.
DROP POLICY IF EXISTS "askapple_rivals_submit" ON public.askapple_rival_submissions;
DROP POLICY IF EXISTS "askapple_rivals_insert" ON public.askapple_rival_submissions;
CREATE POLICY "askapple_rivals_submit"
  ON public.askapple_rival_submissions FOR INSERT TO anon, authenticated
  WITH CHECK (
    char_length(btrim(product_name)) BETWEEN 1 AND 120
    AND char_length(btrim(rival_name)) BETWEEN 2 AND 120
    AND (author_id IS NULL OR author_id = auth.uid())
    AND status = 'approved'
  );

-- No moderation queue: remove the moderator-only review policies.
DROP POLICY IF EXISTS "askapple_rivals_moderator_update" ON public.askapple_rival_submissions;
DROP POLICY IF EXISTS "askapple_rivals_moderator_delete" ON public.askapple_rival_submissions;

GRANT SELECT, INSERT ON public.askapple_rival_submissions TO anon, authenticated;
REVOKE UPDATE, DELETE ON public.askapple_rival_submissions FROM anon, authenticated;
