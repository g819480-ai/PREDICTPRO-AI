
import {
  createHmac,
  timingSafeEqual,
} from "node:crypto";

import { NextResponse } from "next/server";
import { ensureDatabase, pool } from "@/lib/db";

export const runtime = "nodejs";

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

    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();

    parts[key] = value;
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

  if (
    Math.abs(Date.now() / 1000 - Number(timestamp)) > 300
  ) {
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
    console.error("BERRAPAY_WEBHOOK_SECRET is missing.");

    return NextResponse.json(
      { error: "Webhook is not configured." },
      { status: 503 }
    );
  }

  // Read the untouched body before parsing JSON.
  const rawBody = await request.text();

  const validSignature = verifySignature(
    rawBody,
    request.headers.get("Berrapay-Signature"),
    secret
  );

  if (!validSignature) {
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
    checkout?.currency !== "GHS" ||
    Number(checkout?.amount) !== 50 ||
    Number(checkout?.amount_paid) !== 50
  ) {
    return NextResponse.json(
      { error: "Payment details did not match." },
      { status: 400 }
    );
  }

  await ensureDatabase();

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Prevent processing the same Berrapay event twice.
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

    const orderResult = await client.query(
      `SELECT id, user_id, amount, currency, status, checkout_id
       FROM payment_orders
       WHERE reference = $1
       FOR UPDATE`,
      [checkout.reference]
    );

    const order = orderResult.rows[0];

    if (
      !order ||
      Number(order.amount) !== 50 ||
      order.currency !== "GHS" ||
      (
        order.checkout_id &&
        order.checkout_id !== checkout.id
      )
    ) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { error: "Order not found or checkout mismatch." },
        { status: 404 }
      );
    }

    if (order.status !== "paid") {
      await client.query(
        `UPDATE payment_orders
         SET status = 'paid',
             paid_at = NOW(),
             updated_at = NOW()
         WHERE id = $1`,
        [order.id]
      );

      await client.query(
        `UPDATE users
         SET has_lifetime_access = TRUE
         WHERE id = $1`,
        [order.user_id]
      );
    }

    await client.query("COMMIT");

    return NextResponse.json({ received: true });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});

    console.error("Berrapay webhook processing error:", error);

    return NextResponse.json(
      { error: "Webhook processing failed." },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
