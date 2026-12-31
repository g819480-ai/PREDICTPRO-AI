
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureDatabase, pool } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_SIZE = 6 * 1024 * 1024;

const FEATURES = {
  virtual_analyst: {
    name: "AI Virtual Analyst",
    prompt: `
Analyse this betting slip screenshot carefully.
Extract visible fixtures, markets, selected outcomes and odds.
Explain each selection and its potential risks.
Do not invent missing information.
`,
  },

  betting_code_generator: {
    name: "Betting Combination Assistant",
    prompt: `
Read the visible fixtures and selections in this screenshot.
Suggest a betting combination using only information visible
in the image. Explain why each suggested selection was chosen.
Never invent fixtures or odds. Do not claim to generate an
official SportyBet booking code.
`,
  },

  bet_slip_checker: {
    name: "Bet Slip Checker",
    prompt: `
Inspect this betting slip screenshot.
Extract visible fixtures, markets, selected outcomes, odds,
total odds, stake and potential returns where visible.
Identify unclear details, possible inconsistencies and
information that may need checking.
Never invent missing values.
`,
  },

  risk_analyzer: {
    name: "Bet Risk Analyzer",
    prompt: `
Analyse the potential risks in this betting slip screenshot.
Identify selections that may introduce uncertainty,
explain the reasons using only visible information,
and highlight combinations with multiple selections.
Do not invent statistics, probabilities or match information.
Do not guarantee outcomes.
`,
  },
};

type FeatureKey = keyof typeof FEATURES;

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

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

    const form = await request.formData();
    const file = form.get("image");
    const featureKey = form.get("featureKey");

    if (
      typeof featureKey !== "string" ||
      !Object.prototype.hasOwnProperty.call(FEATURES, featureKey)
    ) {
      return NextResponse.json(
        { error: "Invalid AI feature." },
        { status: 400 }
      );
    }

    const feature = FEATURES[featureKey as FeatureKey];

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
      `SELECT id
       FROM feature_subscriptions
       WHERE user_id = $1
         AND feature_key = $2
         AND expires_at > NOW()
       LIMIT 1`,
      [user.id, featureKey]
    );

    if (subscription.rows.length === 0) {
      return NextResponse.json(
        {
          error: `Your ${feature.name} subscription is inactive.`,
        },
        { status: 403 }
      );
    }

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please upload a screenshot." },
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
        { error: "Image must be smaller than 6 MB." },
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
                {
                  text: `
You are PREDICTPRO AI.

Feature: ${feature.name}

${feature.prompt}

Analyse ONLY the uploaded image.
If it is not a readable betting screenshot, say so.
Clearly distinguish visible information from uncertainty.
Never guarantee a betting outcome.

End with a reminder that AI analysis is not financial
or betting certainty and users should bet responsibly.
`,
                },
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
        "Gemini feature error:",
        result?.error?.code,
        result?.error?.message
      );

      return NextResponse.json(
        {
          error:
            response.status === 429
              ? "AI usage limit reached. Try again later."
              : "AI could not analyse this image.",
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
        { error: "No analysis was returned." },
        { status: 502 }
      );
    }

    return NextResponse.json({ analysis });
  } catch (error) {
    console.error("Feature analysis error:", error);

    return NextResponse.json(
      { error: "Unable to analyse this image right now." },
      { status: 500 }
    );
  }
}
