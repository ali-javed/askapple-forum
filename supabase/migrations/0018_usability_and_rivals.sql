-- Migration 18: rival submissions + community usability ratings.
-- Idempotent: safe to run once in Supabase SQL Editor after migrations 1-17.
-- No public identity is stored with either submission type.

-- ---------------------------------------------------------------------------
-- Rival submissions (supersedes the earlier 0008 draft).
-- Members submit only a rival NAME. Prices are maintained in src/utils/reviews.ts.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.askapple_rival_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id UUID NOT NULL REFERENCES public.askapple_profiles(id) ON DELETE CASCADE,
  product_name TEXT NOT NULL,
  product_type TEXT NOT NULL DEFAULT 'iPhone',
  rival_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- If an earlier draft with review/rating fields was run, drop those columns.
ALTER TABLE public.askapple_rival_submissions DROP COLUMN IF EXISTS review;
ALTER TABLE public.askapple_rival_submissions DROP COLUMN IF EXISTS rating;

CREATE INDEX IF NOT EXISTS askapple_rival_submissions_status_idx
  ON public.askapple_rival_submissions (status, created_at DESC);
CREATE INDEX IF NOT EXISTS askapple_rival_submissions_product_idx
  ON public.askapple_rival_submissions (lower(product_name));

DROP TRIGGER IF EXISTS askapple_touch_rival_submissions ON public.askapple_rival_submissions;
CREATE TRIGGER askapple_touch_rival_submissions
  BEFORE UPDATE ON public.askapple_rival_submissions
  FOR EACH ROW EXECUTE FUNCTION public.askapple_touch_updated_at();

ALTER TABLE public.askapple_rival_submissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "askapple_rivals_public_read" ON public.askapple_rival_submissions;
CREATE POLICY "askapple_rivals_public_read"
  ON public.askapple_rival_submissions FOR SELECT TO anon, authenticated
  USING (status = 'approved' OR public.askapple_is_moderator());

DROP POLICY IF EXISTS "askapple_rivals_submit" ON public.askapple_rival_submissions;
CREATE POLICY "askapple_rivals_submit"
  ON public.askapple_rival_submissions FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = author_id
    AND EXISTS (
      SELECT 1 FROM public.askapple_profiles p
      WHERE p.id = auth.uid() AND NOT p.is_banned
    )
  );

DROP POLICY IF EXISTS "askapple_rivals_moderator_update" ON public.askapple_rival_submissions;
CREATE POLICY "askapple_rivals_moderator_update"
  ON public.askapple_rival_submissions FOR UPDATE TO authenticated
  USING (public.askapple_is_moderator())
  WITH CHECK (public.askapple_is_moderator());

DROP POLICY IF EXISTS "askapple_rivals_moderator_delete" ON public.askapple_rival_submissions;
CREATE POLICY "askapple_rivals_moderator_delete"
  ON public.askapple_rival_submissions FOR DELETE TO authenticated
  USING (public.askapple_is_moderator());

GRANT SELECT ON public.askapple_rival_submissions TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.askapple_rival_submissions TO authenticated;

-- ---------------------------------------------------------------------------
-- Usability ratings (1-5 stars). Anonymous by design: only product name,
-- rating, and timestamp are stored. Average + total count are shown publicly.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.askapple_usability_ratings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_name TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS askapple_usability_ratings_product_idx
  ON public.askapple_usability_ratings (lower(product_name));
CREATE INDEX IF NOT EXISTS askapple_usability_ratings_created_idx
  ON public.askapple_usability_ratings (created_at DESC);

DROP TRIGGER IF EXISTS askapple_touch_usability_ratings ON public.askapple_usability_ratings;
CREATE TRIGGER askapple_touch_usability_ratings
  BEFORE UPDATE ON public.askapple_usability_ratings
  FOR EACH ROW EXECUTE FUNCTION public.askapple_touch_updated_at();

ALTER TABLE public.askapple_usability_ratings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "askapple_usability_public_read" ON public.askapple_usability_ratings;
CREATE POLICY "askapple_usability_public_read"
  ON public.askapple_usability_ratings FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "askapple_usability_submit" ON public.askapple_usability_ratings;
CREATE POLICY "askapple_usability_submit"
  ON public.askapple_usability_ratings FOR INSERT TO anon, authenticated
  WITH CHECK (char_length(product_name) BETWEEN 1 AND 120 AND rating BETWEEN 1 AND 5);

GRANT SELECT, INSERT ON public.askapple_usability_ratings TO anon, authenticated;
