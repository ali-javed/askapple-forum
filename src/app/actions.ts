"use server";

import { revalidatePath } from "next/cache";
import { createClient, getServerUser } from "@/utils/supabase/server";

export type ActionResult =
  | { ok: true; id?: string }
  | { ok: false; error: string };

function message(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong";
}

/** Create a thread plus its first post (the question). */
export async function createThread(input: {
  categoryId?: string | null;
  title: string;
  body: string;
}): Promise<ActionResult> {
  try {
    const title = input.title.trim();
    const body = input.body.trim();
    if (title.length < 4 || title.length > 200) {
      return { ok: false, error: "Title must be between 4 and 200 characters." };
    }
    if (body.length < 1 || body.length > 20000) {
      return { ok: false, error: "Question must be between 1 and 20000 characters." };
    }

    const user = await getServerUser();
    if (!user) return { ok: false, error: "Sign in to ask a question." };
    if (user.is_banned) return { ok: false, error: "Your account is suspended." };

    const supabase = await createClient();
    const { data: thread, error: threadError } = await supabase
      .from("askapple_threads")
      .insert({
        author_id: user.id,
        title,
        category_id: input.categoryId || null,
      } as any)
      .select("id")
      .single();

    if (threadError) return { ok: false, error: threadError.message };

    const { error: postError } = await supabase.from("askapple_posts").insert({
      thread_id: (thread as any).id,
      author_id: user.id,
      body,
      post_number: 1,
    } as any);

    if (postError) return { ok: false, error: postError.message };

    revalidatePath("/");
    revalidatePath("/new");
    return { ok: true, id: (thread as any).id };
  } catch (error) {
    return { ok: false, error: message(error) };
  }
}

/** Add a reply to a thread. */
export async function createPost(input: {
  threadId: string;
  body: string;
}): Promise<ActionResult> {
  try {
    const body = input.body.trim();
    if (body.length < 1 || body.length > 20000) {
      return { ok: false, error: "Reply must be between 1 and 20000 characters." };
    }

    const user = await getServerUser();
    if (!user) return { ok: false, error: "Sign in to reply." };
    if (user.is_banned) return { ok: false, error: "Your account is suspended." };

    const supabase = await createClient();
    const { data: thread, error: threadError } = await supabase
      .from("askapple_threads")
      .select("post_count, is_locked")
      .eq("id", input.threadId)
      .single();

    if (threadError) return { ok: false, error: threadError.message };
    if ((thread as any).is_locked) return { ok: false, error: "This thread is locked." };

    const { data: post, error: postError } = await supabase
      .from("askapple_posts")
      .insert({
        thread_id: input.threadId,
        author_id: user.id,
        body,
        post_number: (thread as any).post_count + 1,
      } as any)
      .select("id")
      .single();

    if (postError) return { ok: false, error: postError.message };

    revalidatePath(`/t/${input.threadId}`);
    revalidatePath("/");
    return { ok: true, id: (post as any).id };
  } catch (error) {
    return { ok: false, error: message(error) };
  }
}

/** Edit a reply body. Moderators and admins only. */
export async function editPost(input: {
  postId: string;
  threadId: string;
  body: string;
}): Promise<ActionResult> {
  try {
    const user = await getServerUser();
    if (!user || !["moderator", "admin"].includes(user.role)) {
      return { ok: false, error: "Only moderators can edit posts." };
    }
    const body = input.body.trim();
    if (body.length < 1 || body.length > 20000) {
      return { ok: false, error: "Reply must be between 1 and 20000 characters." };
    }

    const supabase = await createClient();
    const { error } = await (supabase.from("askapple_posts") as any)
      .update({ body })
      .eq("id", input.postId);

    if (error) return { ok: false, error: error.message };

    revalidatePath(`/t/${input.threadId}`);
    revalidatePath("/");
    return { ok: true };
  } catch (error) {
    return { ok: false, error: message(error) };
  }
}

/** Edit a thread's title and question body. Moderators and admins only. */
export async function editQuestion(input: {
  threadId: string;
  title: string;
  body: string;
}): Promise<ActionResult> {
  try {
    const user = await getServerUser();
    if (!user || !["moderator", "admin"].includes(user.role)) {
      return { ok: false, error: "Only moderators can edit questions." };
    }
    const title = input.title.trim();
    const body = input.body.trim();
    if (title.length < 4 || title.length > 200) {
      return { ok: false, error: "Title must be between 4 and 200 characters." };
    }
    if (body.length < 1 || body.length > 20000) {
      return { ok: false, error: "Question must be between 1 and 20000 characters." };
    }

    const supabase = await createClient();
    const { error: threadError } = await (supabase.from("askapple_threads") as any)
      .update({ title })
      .eq("id", input.threadId);
    if (threadError) return { ok: false, error: threadError.message };

    const { error: postError } = await (supabase.from("askapple_posts") as any)
      .update({ body })
      .eq("thread_id", input.threadId)
      .eq("post_number", 1);
    if (postError) return { ok: false, error: postError.message };

    revalidatePath(`/t/${input.threadId}`);
    revalidatePath("/");
    return { ok: true };
  } catch (error) {
    return { ok: false, error: message(error) };
  }
}

/** Soft-delete a reply. Moderators and admins only. */
export async function deletePost(input: {
  postId: string;
  threadId: string;
}): Promise<ActionResult> {
  try {
    const user = await getServerUser();
    if (!user || !["moderator", "admin"].includes(user.role)) {
      return { ok: false, error: "Only moderators can delete posts." };
    }

    const supabase = await createClient();
    const { error } = await (supabase.from("askapple_posts") as any)
      .update({ is_deleted: true })
      .eq("id", input.postId);

    if (error) return { ok: false, error: error.message };

    revalidatePath(`/t/${input.threadId}`);
    revalidatePath("/");
    return { ok: true };
  } catch (error) {
    return { ok: false, error: message(error) };
  }
}

/** Delete a whole thread. Moderators and admins only. */
export async function deleteThread(input: {
  threadId: string;
}): Promise<ActionResult> {
  try {
    const user = await getServerUser();
    if (!user || !["moderator", "admin"].includes(user.role)) {
      return { ok: false, error: "Only moderators can delete threads." };
    }

    const supabase = await createClient();
    const { error } = await supabase
      .from("askapple_threads")
      .delete()
      .eq("id", input.threadId);

    if (error) return { ok: false, error: error.message };

    revalidatePath("/");
    revalidatePath("/search");
    return { ok: true };
  } catch (error) {
    return { ok: false, error: message(error) };
  }
}

/** Upvote, downvote, or remove the user's existing vote. */
export async function toggleVote(input: {
  postId: string;
  threadId: string;
  value: 1 | -1;
}): Promise<ActionResult> {
  try {
    const user = await getServerUser();
    if (!user) return { ok: false, error: "Sign in to vote." };

    const supabase = await createClient();
    const { data: existing } = await supabase
      .from("askapple_votes")
      .select("id, value")
      .eq("post_id", input.postId)
      .eq("user_id", user.id)
      .maybeSingle();

    if ((existing as any)?.value === input.value) {
      const { error } = await supabase
        .from("askapple_votes")
        .delete()
        .eq("id", (existing as any).id);
      if (error) return { ok: false, error: error.message };
    } else if (existing) {
      const { error } = await (supabase.from("askapple_votes") as any)
        .update({ value: input.value })
        .eq("id", (existing as any).id);
      if (error) return { ok: false, error: error.message };
    } else {
      const { error } = await supabase.from("askapple_votes").insert({
        post_id: input.postId,
        user_id: user.id,
        value: input.value,
      } as any);
      if (error) return { ok: false, error: error.message };
    }

    revalidatePath(`/t/${input.threadId}`);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: message(error) };
  }
}

/** Mark or unmark the accepted answer. Only the thread author or a moderator. */
export async function acceptAnswer(input: {
  postId: string;
  threadId: string;
  current: boolean;
}): Promise<ActionResult> {
  try {
    const user = await getServerUser();
    if (!user) return { ok: false, error: "Sign in to mark an answer." };

    const supabase = await createClient();
    const { data: thread, error: threadError } = await supabase
      .from("askapple_threads")
      .select("author_id")
      .eq("id", input.threadId)
      .single();

    if (threadError) return { ok: false, error: threadError.message };
    if ((thread as any).author_id !== user.id && !["moderator", "admin"].includes(user.role)) {
      return { ok: false, error: "Only the author can mark an accepted answer." };
    }

    const { error } = await (supabase.from("askapple_posts") as any)
      .update({ is_accepted: !input.current })
      .eq("id", input.postId);

    if (error) return { ok: false, error: error.message };

    revalidatePath(`/t/${input.threadId}`);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: message(error) };
  }
}

/** Add or remove a thread bookmark. */
export async function toggleBookmark(input: {
  threadId: string;
  current: boolean;
}): Promise<ActionResult> {
  try {
    const user = await getServerUser();
    if (!user) return { ok: false, error: "Sign in to bookmark threads." };

    const supabase = await createClient();
    const { error } = input.current
      ? await supabase
          .from("askapple_bookmarks")
          .delete()
          .eq("user_id", user.id)
          .eq("thread_id", input.threadId)
      : await supabase.from("askapple_bookmarks").insert({
          user_id: user.id,
          thread_id: input.threadId,
        } as any);

    if (error) return { ok: false, error: error.message };

    revalidatePath(`/t/${input.threadId}`);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: message(error) };
  }
}

/** Report a thread or a post for moderator review. */
export async function reportContent(input: {
  threadId?: string;
  postId?: string;
  reason: "spam" | "harassment" | "off_topic" | "misinformation" | "other";
  details?: string;
}): Promise<ActionResult> {
  try {
    const user = await getServerUser();
    if (!user) return { ok: false, error: "Sign in to report content." };

    const supabase = await createClient();
    const { error } = await supabase.from("askapple_reports").insert({
      reporter_id: user.id,
      thread_id: input.threadId ?? null,
      post_id: input.postId ?? null,
      reason: input.reason,
      details: input.details?.trim() || null,
    } as any);

    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (error) {
    return { ok: false, error: message(error) };
  }
}

/** Publish a product review. Video is uploaded separately by the client first. */
export async function createReview(input: {
  productName: string;
  productType: string;
  title: string;
  body: string;
  rating: number;
  pros?: string;
  cons?: string;
  videoPath?: string | null;
}): Promise<ActionResult> {
  try {
    const productName = input.productName.trim();
    const productType = input.productType.trim() || "Other";
    const title = input.title.trim();
    const body = input.body.trim();

    if (productName.length < 1 || productName.length > 120) {
      return { ok: false, error: "Product name must be between 1 and 120 characters." };
    }
    if (title.length < 4 || title.length > 200) {
      return { ok: false, error: "Review title must be between 4 and 200 characters." };
    }
    if (body.length < 5 || body.length > 20000) {
      return { ok: false, error: "Review must be between 5 and 20000 characters." };
    }
    if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
      return { ok: false, error: "Choose a rating between 1 and 5 stars." };
    }

    const user = await getServerUser();
    if (!user) return { ok: false, error: "Sign in or use a guest session to post a review." };
    if (user.is_banned) return { ok: false, error: "Your account is suspended." };

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("askapple_reviews")
      .insert({
        author_id: user.id,
        product_name: productName,
        product_type: productType,
        title,
        body,
        rating: input.rating,
        pros: input.pros?.trim() || null,
        cons: input.cons?.trim() || null,
        video_path: input.videoPath || null,
      } as any)
      .select("id")
      .single();

    if (error) return { ok: false, error: error.message };

    revalidatePath("/");
    revalidatePath("/reviews");
    return { ok: true, id: (data as any).id };
  } catch (error) {
    return { ok: false, error: message(error) };
  }
}

/**
 * Submit a 1-5 usability rating. Anonymous by design: nothing about the
 * submitter is stored, and no sign-in is required.
 */
export async function submitUsabilityRating(input: {
  productName: string;
  rating: number;
  company?: string;
}): Promise<ActionResult> {
  try {
    // Honeypot: bots fill every field, people never see this one.
    if (input.company?.trim()) return { ok: true };

    const productName = input.productName.trim();
    if (productName.length < 1 || productName.length > 120) {
      return { ok: false, error: "Choose a product first." };
    }
    if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
      return { ok: false, error: "Choose a rating between 1 and 5 stars." };
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("askapple_usability_ratings")
      .insert({
        product_name: productName,
        rating: input.rating,
      } as any)
      .select("id")
      .single();

    if (error) {
      return {
        ok: false,
        error: error.message.toLowerCase().includes("schema cache")
          ? "Usability ratings are not set up yet. Ask the moderator to run migration 18."
          : error.message,
      };
    }

    revalidatePath("/");
    revalidatePath("/reviews");
    return { ok: true, id: (data as any).id };
  } catch (error) {
    return { ok: false, error: message(error) };
  }
}

/** Suggest a top rival for a product. Moderators decide what gets displayed. */
export async function submitRival(input: {
  productName: string;
  productType: string;
  rivalName: string;
}): Promise<ActionResult> {
  try {
    const productName = input.productName.trim();
    const productType = input.productType.trim() || "Other";
    const rivalName = input.rivalName.trim();

    if (productName.length < 1 || productName.length > 120) {
      return { ok: false, error: "Choose a product first." };
    }
    if (rivalName.length < 2 || rivalName.length > 120) {
      return { ok: false, error: "Rival name must be between 2 and 120 characters." };
    }

    const user = await getServerUser();
    if (!user) return { ok: false, error: "Sign in or use a guest session to suggest a rival." };
    if (user.is_banned) return { ok: false, error: "Your account is suspended." };

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("askapple_rival_submissions")
      .insert({
        author_id: user.id,
        product_name: productName,
        product_type: productType,
        rival_name: rivalName,
      } as any)
      .select("id")
      .single();

    if (error) {
      return {
        ok: false,
        error: error.message.toLowerCase().includes("schema cache")
          ? "Rival submissions are not set up yet. Ask the moderator to run migration 18."
          : error.message,
      };
    }

    revalidatePath("/");
    revalidatePath("/reviews");
    revalidatePath("/rivals/moderation");
    return { ok: true, id: (data as any).id };
  } catch (error) {
    return { ok: false, error: message(error) };
  }
}

/** Moderator: choose or reject a submitted rival. Only one approved rival shows per product. */
export async function decideRivalSubmission(
  id: string,
  decision: "approved" | "rejected" | "pending",
): Promise<ActionResult> {
  try {
    const user = await getServerUser();
    if (!user || !["moderator", "admin"].includes(user.role)) {
      return { ok: false, error: "Moderators only." };
    }

    const supabase = await createClient();
    const { data: row } = await supabase
      .from("askapple_rival_submissions")
      .select("product_name")
      .eq("id", id)
      .maybeSingle();

    if (!row) return { ok: false, error: "Submission not found." };

    if (decision === "approved") {
      await (supabase.from("askapple_rival_submissions") as any)
        .update({ status: "rejected" })
        .ilike("product_name", (row as any).product_name)
        .neq("id", id);
    }

    const { error } = await (supabase.from("askapple_rival_submissions") as any)
      .update({ status: decision })
      .eq("id", id);

    if (error) return { ok: false, error: error.message };

    revalidatePath("/");
    revalidatePath("/reviews");
    revalidatePath("/rivals/moderation");
    return { ok: true };
  } catch (error) {
    return { ok: false, error: message(error) };
  }
}

/** Moderator: remove a rival submission entirely. */
export async function deleteRivalSubmission(id: string): Promise<ActionResult> {
  try {
    const user = await getServerUser();
    if (!user || !["moderator", "admin"].includes(user.role)) {
      return { ok: false, error: "Moderators only." };
    }

    const supabase = await createClient();
    const { error } = await (supabase.from("askapple_rival_submissions") as any)
      .delete()
      .eq("id", id);

    if (error) return { ok: false, error: error.message };

    revalidatePath("/");
    revalidatePath("/reviews");
    revalidatePath("/rivals/moderation");
    return { ok: true };
  } catch (error) {
    return { ok: false, error: message(error) };
  }
}

/** Update the signed-in user's display name and bio. */
export async function updateProfile(input: {
  fullName: string;
  bio: string;
}): Promise<ActionResult> {
  try {
    const user = await getServerUser();
    if (!user) return { ok: false, error: "Sign in to edit your profile." };

    const fullName = input.fullName.trim().slice(0, 80);
    if (!fullName) return { ok: false, error: "Display name is required." };

    const supabase = await createClient();
    const { error } = await (supabase.from("askapple_profiles") as any)
      .update({ full_name: fullName, bio: input.bio.trim().slice(0, 500) })
      .eq("id", user.id);

    if (error) return { ok: false, error: error.message };

    revalidatePath(`/u/${user.id}`);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: message(error) };
  }
}
