
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { pool, ensureDatabase } from "@/lib/db";
import { createSession } from "@/lib/auth";

export const runtime = "nodejs";

const APP_URL = "https://predictpro-ai.onrender.com";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const returnedError = url.searchParams.get("error");

  const cookieStore = await cookies();
  const cookieState = cookieStore.get("pp_google_state")?.value;

  const fail = () => {
    const response = NextResponse.redirect(
      new URL("/login?error=google_auth_failed", APP_URL)
    );
    response.cookies.delete("pp_google_state");
    return response;
  };

  if (
    returnedError ||
    !code ||
    !state ||
    !cookieState ||
    state !== cookieState
  ) {
    return fail();
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI;

  if (!clientId || !clientSecret || !redirectUri) {
    console.error("Google OAuth environment variables are missing.");
    return fail();
  }

  try {
    const tokenResponse = await fetch(
      "https://oauth2.googleapis.com/token",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: "authorization_code",
        }),
        cache: "no-store",
      }
    );

    if (!tokenResponse.ok) {
      console.error("Google token exchange failed:", await tokenResponse.text());
      return fail();
    }

    const tokenData = await tokenResponse.json();

    if (typeof tokenData.access_token !== "string") {
      return fail();
    }

    const profileResponse = await fetch(
      "https://www.googleapis.com/oauth2/v3/userinfo",
      {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
        },
        cache: "no-store",
      }
    );

    if (!profileResponse.ok) {
      console.error("Google profile request failed.");
      return fail();
    }

    const profile = await profileResponse.json();

    if (
      typeof profile.sub !== "string" ||
      typeof profile.email !== "string" ||
      profile.email_verified !== true
    ) {
      return fail();
    }

    const email = profile.email.trim().toLowerCase();

    await ensureDatabase();

    const result = await pool.query(
      `INSERT INTO users (email, google_sub)
       VALUES ($1, $2)
       ON CONFLICT (email)
       DO UPDATE SET google_sub =
         COALESCE(users.google_sub, EXCLUDED.google_sub)
       RETURNING id, email, google_sub`,
      [email, profile.sub]
    );

    const user = result.rows[0];

    if (user.google_sub !== profile.sub) {
      return fail();
    }

    await createSession(user.id);

    const response = NextResponse.redirect(
      new URL("/dashboard", APP_URL)
    );

    response.cookies.delete("pp_google_state");

    return response;
  } catch (error) {
    console.error("Google authentication error:", error);
    return fail();
  }
}
