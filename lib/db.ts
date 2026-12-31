
import { Pool } from "pg";

const globalForDb = globalThis as unknown as {
  predictProPool?: Pool;
  predictProDbReady?: Promise<void>;
};

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is missing.");
}

export const pool =
  globalForDb.predictProPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.predictProPool = pool;
}

export async function ensureDatabase() {
  if (!globalForDb.predictProDbReady) {
    globalForDb.predictProDbReady = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          email TEXT NOT NULL UNIQUE,
          password_hash TEXT,
          google_sub TEXT UNIQUE,
          has_lifetime_access BOOLEAN NOT NULL DEFAULT FALSE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        ALTER TABLE users
          ADD COLUMN IF NOT EXISTS has_lifetime_access
          BOOLEAN NOT NULL DEFAULT FALSE;

        CREATE TABLE IF NOT EXISTS sessions (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          token_hash TEXT NOT NULL UNIQUE,
          expires_at TIMESTAMPTZ NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS sessions_user_id_idx
          ON sessions(user_id);

        CREATE INDEX IF NOT EXISTS sessions_expires_at_idx
          ON sessions(expires_at);

        CREATE TABLE IF NOT EXISTS payment_orders (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          reference TEXT NOT NULL UNIQUE,
          checkout_id TEXT UNIQUE,
          checkout_url TEXT,
          amount NUMERIC(10,2) NOT NULL DEFAULT 50.00,
          currency TEXT NOT NULL DEFAULT 'GHS',
          purpose TEXT NOT NULL DEFAULT 'dashboard',
          feature_key TEXT,
          status TEXT NOT NULL DEFAULT 'pending'
            CHECK (
              status IN (
                'pending',
                'paid',
                'failed',
                'cancelled'
              )
            ),
          paid_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        ALTER TABLE payment_orders
          ADD COLUMN IF NOT EXISTS purpose TEXT NOT NULL DEFAULT 'dashboard';

        ALTER TABLE payment_orders
          ADD COLUMN IF NOT EXISTS feature_key TEXT;

        CREATE INDEX IF NOT EXISTS payment_orders_user_id_idx
          ON payment_orders(user_id, created_at DESC);

        CREATE TABLE IF NOT EXISTS feature_subscriptions (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          feature_key TEXT NOT NULL,
          starts_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          expires_at TIMESTAMPTZ NOT NULL,
          payment_order_id UUID REFERENCES payment_orders(id),
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          UNIQUE(user_id, feature_key)
        );

        CREATE INDEX IF NOT EXISTS feature_subscriptions_active_idx
          ON feature_subscriptions(user_id, expires_at DESC);

        CREATE TABLE IF NOT EXISTS berrapay_events (
          event_id TEXT PRIMARY KEY,
          event_type TEXT NOT NULL,
          received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
    })().catch((error) => {
      globalForDb.predictProDbReady = undefined;
      throw error;
    });
  }

  await globalForDb.predictProDbReady;
}
