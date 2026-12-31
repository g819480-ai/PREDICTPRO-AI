
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureDatabase, pool } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_SIZE = 6 * 1024 * 1024;
const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

const PROMPT = `
You are PREDICTPRO AI, a careful betting-slip screenshot reader.

Analyse ONLY the supplied image. Do not use outside knowledge,
live scores, web searches or assumptions.

If the image is not a readable betting slip, explain that
and ask for a clearer SportyBet screenshot.

For a valid slip:
1. Extract every visible fixture and team name.
2. Extract each visible betting market and selected outcome.
3. Extract odds exactly as displayed.
4. Include total odds, stake and potential return only
   when clearly visible.
5. Mark unreadable information as "Unclear".
6. Explain each selection and identify risks.
7. Never invent odds, fixtures, probabilities, injuries
   or match statistics.
8. Never describe a selection as guaranteed or certain.

Use these headings:
Slip details
Selection-by-selection review
Main risks
Overall assessment

End with:
This is an AI reading of the screenshot, not a guarantee
of an outcome. Bet responsibly.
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

    const membership = await pool.query(
      `SELECT has_lifetime_access
       FROM users
       WHERE id = $1`,
      [user.id]
    );

    if (membership.rows[0]?.has_lifetime_access !== true) {
      return NextResponse.json(
        { error: "Activate your GH₵50 dashboard access first." },
        { status: 403 }
      );
    }

    const subscription = await pool.query(
      `SELECT expires_at
       FROM feature_subscriptions
       WHERE user_id = $1
         AND feature_key = 'virtual_analyst'
         AND expires_at > NOW()
       LIMIT 1`,
      [user.id]
    );

    if (subscription.rows.length === 0) {
      return NextResponse.json(
        {
          error:
            "Your AI Virtual Analyst subscription is inactive. Subscribe for GH₵200 per 7 days."
        },
        { status: 403 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "AI service is not configured." },
        { status: 503 }
      );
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

    const bytes = Buffer.from(await file.arrayBuffer());
    const model =
      process.env.GEMINI_MODEL || "gemini-2.5-flash";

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
            temperature: 0.2,
            maxOutputTokens: 2500,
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

      if (response.status === 429) {
        return NextResponse.json(
          {
            error:
              "Free AI usage limit reached. Try again later.",
          },
          { status: 429 }
        );
      }

      return NextResponse.json(
        {
          error:
            "Gemini could not analyse this screenshot.",
        },
        { status: 502 }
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
        {
          error:
            "No readable analysis returned. Try another screenshot.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({ analysis });
  } catch (error) {
    console.error("Screenshot analysis error:", error);

    return NextResponse.json(
      {
        error:
          "Unable to analyse screenshot right now.",
      },
      { status: 500 }
    );
  }
}
