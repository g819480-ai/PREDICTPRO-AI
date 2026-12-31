
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { isAdminEmail } from "@/lib/access";
import { ensureDatabase, pool } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_SIZE = 6 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

const PROMPT = `
You are PREDICTPRO AI, an AI FOOTBALL PREDICTION EXPERT.

YOUR JOB IS TO PREDICT THE MATCHES.

Study the uploaded sportsbook screenshot and identify every
football fixture that is clearly visible.

For each match, independently decide the betting outcome
you think is most likely.

You can choose any useful betting market:
- Home Win
- Away Win
- Draw
- Double Chance (1X, X2, 12)
- Over 1.5 Goals
- Over 2.5 Goals
- Under 2.5 Goals
- Both Teams To Score (Yes or No)
- Other suitable markets.

IMPORTANT:
- Choose whichever market you consider most suitable.
- Do not force every match into a Home or Away win.
- Use Double Chance where appropriate.
- Skip matches you consider too unpredictable.
- Give a clear prediction for every assessable match.
- Use visible odds as supporting information.
- Do not simply copy the lowest odds as your prediction.
- Do not invent statistics or claim to have checked live data.
- Confidence percentages are estimates, not guarantees.

OUTPUT:

# PREDICTPRO AI PREDICTIONS

For every match show:

**Match:**
**AI Pick:**
**Odds:** Exact visible odds, if available.
**Confidence:** Estimated percentage.
**Reason:** Short explanation.

## TOP PICKS
Rank the strongest predictions.

## AI COMBINATION
Build a suggested combination from the strongest picks.
Show combined odds only when all selected odds are visible.

## FINAL VERDICT
Name your strongest prediction.

Be direct, decisive and prediction-focused.
Never promise guaranteed wins.
`;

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

    if (!isAdminEmail(user.email)) {
      const membership = await pool.query(
        `SELECT has_lifetime_access FROM users WHERE id = $1`,
        [user.id]
      );

      if (membership.rows[0]?.has_lifetime_access !== true) {
        return NextResponse.json(
          { error: "Activate your GH₵50 dashboard access first." },
          { status: 403 }
        );
      }

      const subscription = await pool.query(
        `SELECT id FROM feature_subscriptions
         WHERE user_id = $1
           AND feature_key = 'virtual_analyst'
           AND expires_at > NOW()
         LIMIT 1`,
        [user.id]
      );

      if (subscription.rows.length === 0) {
        return NextResponse.json(
          { error: "Subscribe to AI Virtual Analyst for GH₵200 per 7 days." },
          { status: 403 }
        );
      }
    }

    const form = await request.formData();
    const file = form.get("image");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please select a screenshot." },
        { status: 400 }
      );
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: "Use JPG, PNG or WebP." },
        { status: 415 }
      );
    }

    if (file.size <= 0 || file.size > MAX_SIZE) {
      return NextResponse.json(
        { error: "Screenshot must be smaller than 6 MB." },
        { status: 413 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "AI service is not configured." },
        { status: 503 }
      );
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                { text: PROMPT },
                {
                  inline_data: {
                    mime_type: file.type,
                    data: bytes.toString("base64"),
                  },
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 3000,
          },
        }),
        cache: "no-store",
      }
    );

    const result = await response.json();

    if (!response.ok) {
      console.error(
        "Gemini error:",
        result?.error?.code,
        result?.error?.message
      );

      return NextResponse.json(
        {
          error:
            response.status === 429
              ? "AI usage limit reached. Try again later."
              : "Gemini could not generate predictions. Please try again.",
        },
        { status: response.status === 429 ? 429 : 502 }
      );
    }

    const analysis = (
      result?.candidates?.[0]?.content?.parts ?? []
    )
      .map((part: { text?: string }) => part.text ?? "")
      .join("\n")
      .trim();

    if (!analysis) {
      return NextResponse.json(
        { error: "Gemini returned no predictions. Try another screenshot." },
        { status: 502 }
      );
    }

    return NextResponse.json({ analysis });
  } catch (error) {
    console.error("Prediction analysis error:", error);

    return NextResponse.json(
      { error: "Unable to generate predictions right now." },
      { status: 500 }
    );
  }
}
