
import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getCurrentUser } from "@/lib/auth";
import { ensureDatabase, pool } from "@/lib/db";
import { isAdminEmail } from "@/lib/access";
export const runtime = "nodejs";

const APP_URL = "https://predictpro-ai.onrender.com";
const MEMBERSHIP_PRICE = 50;

export async function POST() {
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
      "SELECT has_lifetime_access FROM users WHERE id = $1",
      [user.id]
    );

    if (account.rows[0]?.has_lifetime_access) {
      return NextResponse.json(
        { error: "Your lifetime membership is already active." },
        { status: 409 }
      );
    }

    const apiKey = process.env.BERRAPAY_KEY;

    if (!apiKey || !apiKey.startsWith("bp_live_")) {
      console.error("Berrapay live API key is missing.");
      return NextResponse.json(
        { error: "Payments are temporarily unavailable." },
        { status: 503 }
      );
    }

    // Reuse an existing pending checkout rather than creating duplicates.
    const existing = await pool.query(
      `SELECT checkout_url
       FROM payment_orders
       WHERE user_id = $1
         AND status = 'pending'
         AND checkout_url IS NOT NULL
       ORDER BY created_at DESC
       LIMIT 1`,
      [user.id]
    );

    if (existing.rows[0]?.checkout_url) {
      return NextResponse.json({
        url: existing.rows[0].checkout_url,
      });
    }

    const orderId = randomUUID();
    const reference = `PP-${orderId}`;

    await pool.query(
      `INSERT INTO payment_orders
       (id, user_id, reference, amount, currency)
       VALUES ($1, $2, $3, $4, 'GHS')`,
      [orderId, user.id, reference, MEMBERSHIP_PRICE]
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
          amount: MEMBERSHIP_PRICE,
          description: "PREDICTPRO AI lifetime membership",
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
      console.error("Berrapay checkout creation failed:", payload);

      await pool.query(
        `UPDATE payment_orders
         SET status = 'failed', updated_at = NOW()
         WHERE id = $1`,
        [orderId]
      );

      return NextResponse.json(
        { error: "We could not start your payment. Please try again." },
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
    console.error("Create Berrapay checkout error:", error);

    return NextResponse.json(
      { error: "Unable to start payment right now." },
      { status: 500 }
    );
  }
}
