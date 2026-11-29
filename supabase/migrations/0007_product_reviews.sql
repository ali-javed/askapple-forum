-- Product reviews, comparisons, and optional video uploads.
-- Run in Supabase SQL Editor (SQL Editor -> New query -> Run). Idempotent.

CREATE TABLE IF NOT EXISTS public.askapple_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id UUID NOT NULL REFERENCES public.askapple_profiles(id) ON DELETE CASCADE,
  product_name TEXT NOT NULL,
  product_type TEXT NOT NULL DEFAULT 'Other',
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  pros TEXT,
  cons TEXT,
  video_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS askapple_reviews_created_at_idx
  ON public.askapple_reviews (created_at DESC);
CREATE INDEX IF NOT EXISTS askapple_reviews_product_name_idx
  ON public.askapple_reviews (product_name);
CREATE INDEX IF NOT EXISTS askapple_reviews_product_type_idx
  ON public.askapple_reviews (product_type);

DROP TRIGGER IF EXISTS askapple_touch_reviews ON public.askapple_reviews;
CREATE TRIGGER askapple_touch_reviews
  BEFORE UPDATE ON public.askapple_reviews
  FOR EACH ROW EXECUTE FUNCTION public.askapple_touch_updated_at();

ALTER TABLE public.askapple_reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "askapple_reviews_public_read" ON public.askapple_reviews;
CREATE POLICY "askapple_reviews_public_read"
  ON public.askapple_reviews FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "askapple_reviews_author_insert" ON public.askapple_reviews;
CREATE POLICY "askapple_reviews_author_insert"
  ON public.askapple_reviews FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = author_id
    AND EXISTS (SELECT 1 FROM public.askapple_profiles p WHERE p.id = auth.uid() AND NOT p.is_banned)
  );

DROP POLICY IF EXISTS "askapple_reviews_author_update" ON public.askapple_reviews;
CREATE POLICY "askapple_reviews_author_update"
  ON public.askapple_reviews FOR UPDATE TO authenticated
  USING (auth.uid() = author_id OR public.askapple_is_moderator())
  WITH CHECK (auth.uid() = author_id OR public.askapple_is_moderator());

DROP POLICY IF EXISTS "askapple_reviews_author_delete" ON public.askapple_reviews;
CREATE POLICY "askapple_reviews_author_delete"
  ON public.askapple_reviews FOR DELETE TO authenticated
  USING (auth.uid() = author_id OR public.askapple_is_moderator());

-- Public bucket for review videos. Max 100 MB.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'askapple-review-videos',
  'askapple-review-videos',
  true,
  104857600,
  ARRAY['video/mp4', 'video/quicktime', 'video/webm', 'video/ogg', 'video/x-m4v']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "askapple_review_video_read" ON storage.objects;
CREATE POLICY "askapple_review_video_read"
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'askapple-review-videos');

DROP POLICY IF EXISTS "askapple_review_video_insert" ON storage.objects;
CREATE POLICY "askapple_review_video_insert"
  ON storage.objects FOR INSERT TO anon, authenticated
  WITH CHECK (bucket_id = 'askapple-review-videos' AND auth.uid() IS NOT NULL);
