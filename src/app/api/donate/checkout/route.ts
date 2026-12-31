import { NextResponse } from "next/server";
import Stripe from "stripe";
import { SITE_URL } from "@/utils/site";

export const runtime = "nodejs";

const MIN_CENTS = 100;
const MAX_CENTS = 100_000;

export async function POST(request: Request) {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    return NextResponse.json(
      { error: "Donations are not enabled yet. Please try again later." },
      { status: 503 },
    );
  }

  let amountCents: number;
  try {
    const body = await request.json();
    amountCents = typeof body?.amountCents === "number" ? body.amountCents : Number.NaN;
  } catch {
    return NextResponse.json({ error: "Invalid donation amount." }, { status: 400 });
  }

  if (!Number.isInteger(amountCents) || amountCents < MIN_CENTS || amountCents > MAX_CENTS) {
    return NextResponse.json(
      { error: "Enter a donation amount between $1 and $1,000." },
      { status: 400 },
    );
  }

  try {
    const stripe = new Stripe(secretKey);
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          price_data: {
            currency: "usd",
            unit_amount: amountCents,
            product_data: {
              name: "Donation to iDiscussion",
              description: "Support the independent Apple device community.",
            },
          },
          quantity: 1,
        },
      ],
      success_url: `${SITE_URL}/donate?donated=1`,
      cancel_url: `${SITE_URL}/donate?cancelled=1`,
      metadata: { source: "idiscussions-donate" },
    });

    if (!session.url) {
      return NextResponse.json(
        { error: "Could not start checkout. Please try again." },
        { status: 502 },
      );
    }

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error(
      "Stripe checkout session failed",
      error instanceof Error ? error.message : "unknown error",
    );
    return NextResponse.json(
      { error: "Could not start checkout. Please try again." },
      { status: 502 },
    );
  }
}
