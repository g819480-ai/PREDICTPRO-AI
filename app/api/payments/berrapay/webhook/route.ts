
import {
  createHmac,
  timingSafeEqual,
} from "node:crypto";

import { NextResponse } from "next/server";
import { ensureDatabase, pool } from "@/lib/db";

export const runtime = "nodejs";

const ALLOWED_FEATURES = [
  "virtual_analyst",
  "betting_code_generator",
  "bet_slip_checker",
  "risk_analyzer",
];

function verifySignature(
  rawBody: string,
  signature: string | null,
  secret: string
) {
  if (!signature) return false;

  const parts: Record<string, string> = {};

  for (const part of signature.split(",")) {
    const index = part.indexOf("=");

    if (index === -1) continue;

    parts[part.slice(0, index).trim()] =
      part.slice(index + 1).trim();
  }

  const timestamp = parts.t;
  const received = parts.v1;

  if (
    !timestamp ||
    !received ||
    !/^\d+$/.test(timestamp) ||
    !/^[a-f0-9]{64}$/i.test(received)
  ) {
    return false;
  }

  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) {
    return false;
  }

  const expected = createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`)
    .digest();

  const actual = Buffer.from(received, "hex");

  return (
    actual.length === expected.length &&
    timingSafeEqual(actual, expected)
  );
}

export async function POST(request: Request) {
  const secret = process.env.BERRAPAY_WEBHOOK_SECRET;

  if (!secret) {
    return NextResponse.json(
      { error: "Webhook is not configured." },
      { status: 503 }
    );
  }

  const rawBody = await request.text();

  if (
    !verifySignature(
      rawBody,
      request.headers.get("Berrapay-Signature"),
      secret
    )
  ) {
    return NextResponse.json(
      { error: "Invalid webhook signature." },
      { status: 400 }
    );
  }

  let event: any;

  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON." },
      { status: 400 }
    );
  }

  if (event?.type !== "checkout.paid") {
    return NextResponse.json({ received: true });
  }

  const checkout = event?.data?.object;

  if (
    event?.mode !== "live" ||
    typeof event?.id !== "string" ||
    typeof checkout?.id !== "string" ||
    typeof checkout?.reference !== "string" ||
    checkout?.status !== "paid" ||
    checkout?.currency !== "GHS"
  ) {
    return NextResponse.json(
      { error: "Invalid payment details." },
      { status: 400 }
    );
  }

  await ensureDatabase();

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const orderResult = await client.query(
      `SELECT *
       FROM payment_orders
       WHERE reference = $1
       FOR UPDATE`,
      [checkout.reference]
    );

    const order = orderResult.rows[0];

    if (
      !order ||
      Number(order.amount) !== Number(checkout.amount) ||
      Number(order.amount) !== Number(checkout.amount_paid) ||
      order.currency !== checkout.currency ||
      (
        order.checkout_id &&
        order.checkout_id !== checkout.id
      )
    ) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { error: "Payment does not match an order." },
        { status: 400 }
      );
    }

    const isDashboardPayment =
      order.purpose === "dashboard" &&
      Number(order.amount) === 50;

    const isFeaturePayment =
      order.purpose === "feature" &&
      Number(order.amount) === 200 &&
      ALLOWED_FEATURES.includes(order.feature_key);

    if (!isDashboardPayment && !isFeaturePayment) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { error: "Unsupported payment order." },
        { status: 400 }
      );
    }

    const inserted = await client.query(
      `INSERT INTO berrapay_events (event_id, event_type)
       VALUES ($1, $2)
       ON CONFLICT DO NOTHING
       RETURNING event_id`,
      [event.id, event.type]
    );

    if (inserted.rowCount === 0) {
      await client.query("COMMIT");

      return NextResponse.json({
        received: true,
        duplicate: true,
      });
    }

    if (order.status !== "paid") {
      if (isDashboardPayment) {
        await client.query(
          `UPDATE users
           SET has_lifetime_access = TRUE
           WHERE id = $1`,
          [order.user_id]
        );
      }

      if (isFeaturePayment) {
        await client.query(
          `INSERT INTO feature_subscriptions
           (user_id, feature_key, starts_at, expires_at, payment_order_id)
           VALUES (
             $1,
             $2,
             NOW(),
             NOW() + INTERVAL '7 days',
             $3
           )
           ON CONFLICT (user_id, feature_key)
           DO UPDATE SET
             starts_at = CASE
               WHEN feature_subscriptions.expires_at > NOW()
               THEN feature_subscriptions.starts_at
               ELSE NOW()
             END,
             expires_at = GREATEST(
               feature_subscriptions.expires_at,
               NOW()
             ) + INTERVAL '7 days',
             payment_order_id = EXCLUDED.payment_order_id`,
          [order.user_id, order.feature_key, order.id]
        );
      }

      await client.query(
        `UPDATE payment_orders
         SET status = 'paid',
             paid_at = NOW(),
             updated_at = NOW()
         WHERE id = $1`,
        [order.id]
      );
    }

    await client.query("COMMIT");

    return NextResponse.json({ received: true });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("Webhook error:", error);

    return NextResponse.json(
      { error: "Webhook processing failed." },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
