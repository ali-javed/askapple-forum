"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createReview } from "@/app/actions";
import { getBrowserSupabaseClient } from "@/utils/supabase/browser";
import {
  MAX_VIDEO_BYTES,
  PRODUCT_TYPES,
  REVIEW_VIDEO_BUCKET,
} from "@/utils/reviews";

export default function ReviewForm({
  signedIn,
  initialProductName = "",
  initialProductType = "iPhone",
}: {
  signedIn: boolean;
  initialProductName?: string;
  initialProductType?: string;
}) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);

  const [productName, setProductName] = useState(initialProductName);
  const [productType, setProductType] = useState<string>(
    PRODUCT_TYPES.includes(initialProductType as (typeof PRODUCT_TYPES)[number])
      ? initialProductType
      : "iPhone",
  );
  const [title, setTitle] = useState("");
  const [rating, setRating] = useState(5);
  const [pros, setPros] = useState("");
  const [cons, setCons] = useState("");
  const [body, setBody] = useState("");
  const [guestName, setGuestName] = useState("");
  const [video, setVideo] = useState<File | null>(null);
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pickVideo = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setError(null);
    if (!file) {
      setVideo(null);
      return;
    }
    if (!file.type.startsWith("video/")) {
      setError("Please choose a video file.");
      event.target.value = "";
      setVideo(null);
      return;
    }
    if (file.size > MAX_VIDEO_BYTES) {
      setError("Video must be 100 MB or smaller.");
      event.target.value = "";
      setVideo(null);
      return;
    }
    setVideo(file);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);
    setStatus("Preparing…");

    try {
      const supabase = getBrowserSupabaseClient();

      if (!signedIn) {
        const { data: authData } = await supabase.auth.getUser();
        if (!authData.user) {
          const displayName = guestName.trim() || "Guest";
          const { error: anonError } = await supabase.auth.signInAnonymously({
            options: { data: { full_name: displayName } },
          });
          if (anonError) {
            setError(
              anonError.message ||
                "Could not start a guest session. Anonymous sign-ins may need to be enabled in Supabase.",
            );
            setPending(false);
            setStatus(null);
            return;
          }
        }
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setError("Could not identify your session. Please try signing in again.");
        setPending(false);
        setStatus(null);
        return;
      }

      let videoPath: string | null = null;
      if (video) {
        setStatus("Uploading video…");
        const extension = (video.name.split(".").pop() || "mp4")
          .toLowerCase()
          .replace(/[^a-z0-9]/g, "")
          .slice(0, 8) || "mp4";
        const path = `${user.id}/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage
          .from(REVIEW_VIDEO_BUCKET)
          .upload(path, video, { contentType: video.type, upsert: false });
        if (uploadError) {
          setError(
            `Video upload failed: ${uploadError.message}. Check that the storage bucket exists.`,
          );
          setPending(false);
          setStatus(null);
          return;
        }
        videoPath = path;
      }

      setStatus("Publishing…");
      const result = await createReview({
        productName,
        productType,
        title,
        body,
        rating,
        pros,
        cons,
        videoPath,
      });

      if (result.ok && result.id) {
        router.push(`/reviews/${result.id}`);
        router.refresh();
        return;
      }

      setError(result.ok ? "Could not publish the review." : result.error);
      setPending(false);
      setStatus(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not publish your review.");
      setPending(false);
      setStatus(null);
    }
  };

  const inputClass =
    "mt-2 w-full rounded-xl border border-gray-200 bg-white p-3 text-sm outline-none focus:border-[#0071e3] dark:border-neutral-700 dark:bg-neutral-950";
  const labelClass = "block text-sm font-semibold text-gray-900 dark:text-white";

  return (
    <form
      onSubmit={submit}
      className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900"
    >
      {!signedIn && (
        <div className="mb-6 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900 dark:border-blue-900/40 dark:bg-blue-950/30 dark:text-blue-200">
          <p className="font-medium">Post without an account</p>
          <p className="mt-1 text-xs text-blue-700 dark:text-blue-300">
            Add a display name (optional) — a temporary guest session will be created. Or{" "}
            <a href="/signin" className="underline">
              sign in
            </a>{" "}
            /{" "}
            <a href="/signup" className="underline">
              create an account
            </a>
            .
          </p>
          <label className="mt-3 block text-xs font-medium" htmlFor="guest-name">
            Display name (optional)
          </label>
          <input
            id="guest-name"
            value={guestName}
            onChange={(event) => setGuestName(event.target.value)}
            maxLength={80}
            placeholder="Guest"
            className="mt-1 w-full rounded-lg border border-blue-200 bg-white p-2 text-sm outline-none focus:border-[#0071e3] dark:border-blue-900/40 dark:bg-neutral-950"
          />
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className={labelClass} htmlFor="product-name">
            Product name
          </label>
          <input
            id="product-name"
            value={productName}
            onChange={(event) => setProductName(event.target.value)}
            maxLength={120}
            required
            placeholder="e.g. iPhone 17 Pro"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="product-type">
            Product type
          </label>
          <select
            id="product-type"
            value={productType}
            onChange={(event) => setProductType(event.target.value)}
            className={inputClass}
          >
            {PRODUCT_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-5">
        <label className={labelClass} htmlFor="review-title">
          Review title
        </label>
        <input
          id="review-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          minLength={4}
          maxLength={200}
          required
          placeholder="e.g. Great battery life, disappointing camera"
          className={inputClass}
        />
      </div>

      <div className="mt-5">
        <span className={labelClass}>Your rating</span>
        <div className="mt-2 flex items-center gap-2">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setRating(value)}
              aria-label={`${value} star${value === 1 ? "" : "s"}`}
              className={`text-3xl leading-none transition-colors ${
                value <= rating
                  ? "text-amber-400"
                  : "text-gray-300 hover:text-amber-200 dark:text-neutral-700"
              }`}
            >
              ★
            </button>
          ))}
          <span className="ml-2 text-sm text-gray-500 dark:text-neutral-400">
            {rating} / 5
          </span>
        </div>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <div>
          <label className={labelClass} htmlFor="pros">
            What worked well
          </label>
          <textarea
            id="pros"
            value={pros}
            onChange={(event) => setPros(event.target.value)}
            rows={3}
            maxLength={2000}
            placeholder="Battery, display, build quality…"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="cons">
            What could be better
          </label>
          <textarea
            id="cons"
            value={cons}
            onChange={(event) => setCons(event.target.value)}
            rows={3}
            maxLength={2000}
            placeholder="Price, overheating, missing features…"
            className={inputClass}
          />
        </div>
      </div>

      <div className="mt-5">
        <label className={labelClass} htmlFor="review-body">
          Your review
        </label>
        <textarea
          id="review-body"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          rows={9}
          maxLength={20000}
          required
          placeholder="How long have you used it? What would you tell someone considering it?…"
          className={inputClass}
        />
      </div>

      <div className="mt-5">
        <label className={labelClass} htmlFor="review-video">
          Video review (optional, up to 100 MB)
        </label>
        <input
          ref={fileInput}
          id="review-video"
          type="file"
          accept="video/mp4,video/quicktime,video/webm,video/ogg,video/x-m4v"
          onChange={pickVideo}
          className="mt-2 block w-full text-sm text-gray-600 file:mr-3 file:rounded-full file:border-0 file:bg-[#0071e3] file:px-4 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-[#0077ed] dark:text-neutral-300"
        />
        {video && (
          <p className="mt-2 text-xs text-gray-500 dark:text-neutral-400">
            {video.name} — {(video.size / 1024 / 1024).toFixed(1)} MB
            <button
              type="button"
              onClick={() => {
                setVideo(null);
                if (fileInput.current) fileInput.current.value = "";
              }}
              className="ml-3 text-[#0071e3] hover:underline"
            >
              Remove
            </button>
          </p>
        )}
      </div>

      {error && <p className="mt-4 text-sm text-red-500">{error}</p>}
      {status && !error && (
        <p className="mt-4 text-sm text-gray-500 dark:text-neutral-400">{status}</p>
      )}

      <div className="mt-6 flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          disabled={pending}
          className="rounded-full px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-50 dark:text-neutral-300 dark:hover:bg-neutral-800"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={
            pending || !productName.trim() || !title.trim() || body.trim().length < 5
          }
          className="rounded-full bg-[#0071e3] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#0077ed] disabled:opacity-50"
        >
          {pending ? status || "Publishing…" : "Publish review"}
        </button>
      </div>
    </form>
  );
}
