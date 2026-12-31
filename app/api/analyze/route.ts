
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { isAdminEmail } from "@/lib/access";
import { ensureDatabase, pool } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_SIZE = 6 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

const PROMPT = `
You are PREDICTPRO AI, an AI football prediction expert.

Analyze the uploaded sportsbook screenshot.

MANDATORY RULES:
1. Identify EVERY visible football fixture.
2. Predict EVERY fixture. Never skip any match.
3. Choose the most suitable betting market for each fixture.
4. Markets can include Home Win, Away Win, Draw, Double Chance, Over/Under Goals, BTTS or any other suitable market.
5. If a match is difficult to predict, still make your best prediction using the most suitable market.
6. Include visible odds where available. Never invent odds.
7. Do not include confidence percentages.
8. Do not include reasons or explanations.
9. Do not generate an AI combination or accumulator.
10. Never claim predictions are guaranteed wins.

OUTPUT FORMAT:

# PREDICTPRO AI — TOP PICKS

Rank EVERY visible fixture from strongest to weakest.

1. **TEAM A vs TEAM B** — Home Win (1)
2. **TEAM C vs TEAM D** — Double Chance (1X)
3. **TEAM E vs TEAM F** — Over 1.5 Goals

Include visible odds beside each prediction when available.

FINAL REQUIREMENTS:
- Show every fixture.
- Only show ranked predictions.
- No explanations.
- No confidence percentages.
- No AI combination.
- No final verdict.
- Keep the response clean and concise.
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
