-- Community-submitted top rivals. Moderators pick the one shown on product cards.
-- Members submit only a rival NAME. Prices are maintained in src/utils/reviews.ts.
-- Run in Supabase SQL Editor (SQL Editor -> New query -> Run). Idempotent.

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

CREATE INDEX IF NOT EXISTS askapple_rival_submissions_status_idx
  ON public.askapple_rival_submissions (status, created_at DESC);
CREATE INDEX IF NOT EXISTS askapple_rival_submissions_product_idx
  ON public.askapple_rival_submissions (lower(product_name));

DROP TRIGGER IF EXISTS askapple_touch_rival_submissions ON public.askapple_rival_submissions;
CREATE TRIGGER askapple_touch_rival_submissions
  BEFORE UPDATE ON public.askapple_rival_submissions
  FOR EACH ROW EXECUTE FUNCTION public.askapple_touch_updated_at();

ALTER TABLE public.askapple_rival_submissions ENABLE ROW LEVEL SECURITY;

-- Visitors see only rivals a moderator selected. Moderators see everything.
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
