
import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getCurrentUser } from "@/lib/auth";
import { ensureDatabase, pool } from "@/lib/db";
import { isAdminEmail } from "@/lib/access";
export const runtime = "nodejs";

const APP_URL = "https://predictpro-ai.onrender.com";
const FEATURE_PRICE = 200;

const FEATURES = [
  "virtual_analyst",
  "betting_code_generator",
  "bet_slip_checker",
  "risk_analyzer",
] as const;

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { error: "Please sign in first." },
        { status: 401 }
      );
    }

    await ensureDatabase();

    const account = await pool.query(
      `SELECT has_lifetime_access
       FROM users
       WHERE id = $1`,
      [user.id]
    );

    if (account.rows[0]?.has_lifetime_access !== true) {
      return NextResponse.json(
        { error: "Pay GH₵50 for dashboard access first." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const featureKey = body?.featureKey;

    if (
      typeof featureKey !== "string" ||
      !FEATURES.includes(featureKey as typeof FEATURES[number])
    ) {
      return NextResponse.json(
        { error: "Invalid feature selected." },
        { status: 400 }
      );
    }

    const active = await pool.query(
      `SELECT expires_at
       FROM feature_subscriptions
       WHERE user_id = $1
         AND feature_key = $2
         AND expires_at > NOW()`,
      [user.id, featureKey]
    );

    if (active.rows.length > 0) {
      return NextResponse.json(
        { error: "This feature is already active." },
        { status: 409 }
      );
    }

    const apiKey = process.env.BERRAPAY_KEY;

    if (!apiKey || !apiKey.startsWith("bp_live_")) {
      return NextResponse.json(
        { error: "Live payments are temporarily unavailable." },
        { status: 503 }
      );
    }

    const orderId = randomUUID();
    const reference = `PP-FEATURE-${orderId}`;

    await pool.query(
      `INSERT INTO payment_orders
       (id, user_id, reference, amount, currency, purpose, feature_key)
       VALUES ($1, $2, $3, $4, 'GHS', 'feature', $5)`,
      [orderId, user.id, reference, FEATURE_PRICE, featureKey]
    );

    const response = await fetch(
      "https://berrapay.com/api/v1/checkouts",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "Idempotency-Key": `predictpro-${orderId}`,
        },
        body: JSON.stringify({
          amount: FEATURE_PRICE,
          description: `PREDICTPRO AI weekly feature: ${featureKey}`,
          reference,
          customer: {
            email: user.email,
          },
          return_url: `${APP_URL}/dashboard?payment=returned`,
          expires_in_minutes: 60,
        }),
        cache: "no-store",
      }
    );

    const payload = await response.json().catch(() => ({}));

    if (!response.ok || typeof payload.url !== "string") {
      await pool.query(
        `UPDATE payment_orders
         SET status = 'failed', updated_at = NOW()
         WHERE id = $1`,
        [orderId]
      );

      return NextResponse.json(
        { error: "Could not start feature payment." },
        { status: 502 }
      );
    }

    await pool.query(
      `UPDATE payment_orders
       SET checkout_id = $2,
           checkout_url = $3,
           updated_at = NOW()
       WHERE id = $1`,
      [orderId, payload.id ?? null, payload.url]
    );

    return NextResponse.json({ url: payload.url });
  } catch (error) {
    console.error("Feature checkout error:", error);

    return NextResponse.json(
      { error: "Unable to start payment." },
      { status: 500 }
    );
  }
}
