
"use client";

import { useRef, useState } from "react";

type Props = {
  hasAccess: boolean;
  hasSubscription: boolean;
};

export default function ScreenshotAnalyzer({
  hasAccess,
  hasSubscription,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [analysis, setAnalysis] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function chooseFile(next?: File) {
    setError("");
    setAnalysis("");

    if (preview) URL.revokeObjectURL(preview);

    if (!next) {
      setFile(null);
      setPreview("");
      return;
    }

    if (!["image/jpeg", "image/png", "image/webp"].includes(next.type)) {
      setFile(null);
      setPreview("");
      setError("Please select a JPG, PNG or WebP image.");
      return;
    }

    if (next.size > 6 * 1024 * 1024) {
      setFile(null);
      setPreview("");
      setError("Screenshot must be smaller than 6 MB.");
      return;
    }

    setFile(next);
    setPreview(URL.createObjectURL(next));
  }

  async function analyse() {
    if (!file || !hasAccess || !hasSubscription || loading) return;

    setLoading(true);
    setError("");
    setAnalysis("");

    try {
      const body = new FormData();
      body.append("image", file);

      const response = await fetch("/api/analyze", {
        method: "POST",
        body,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Analysis failed.");
      }

      setAnalysis(data.analysis);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to analyse screenshot."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      style={{
        marginTop: 28,
        padding: 24,
        borderRadius: 16,
        background: "#111b30",
        border: "1px solid #263d5a",
      }}
    >
      <h2>AI Virtual Analyst</h2>

      <p style={{ color: "#a9bad0", lineHeight: 1.7 }}>
        Upload your betting slip screenshot for detailed AI analysis
        of visible fixtures, markets, selections and odds.
      </p>

      {!hasAccess ? (
        <p style={{ color: "#f0c36b" }}>
          Activate your GH₵50 lifetime dashboard membership first.
        </p>
      ) : !hasSubscription ? (
        <p style={{ color: "#f0c36b" }}>
          Subscribe to AI Virtual Analyst for GH₵200 per 7 days
          to unlock screenshot analysis.
        </p>
      ) : (
        <>
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(event) =>
              chooseFile(event.target.files?.[0])
            }
            style={{
              display: "block",
              width: "100%",
              margin: "18px 0",
              color: "#dce8f8",
            }}
          />

          {preview && (
            <div style={{ margin: "16px 0" }}>
              <img
                src={preview}
                alt="Selected betting slip"
                style={{
                  display: "block",
                  maxWidth: "100%",
                  maxHeight: 420,
                  objectFit: "contain",
                  borderRadius: 10,
                }}
              />
            </div>
          )}

          <button
            type="button"
            onClick={analyse}
            disabled={!file || loading}
            style={{
              background: !file || loading ? "#40536e" : "#287df1",
              color: "white",
              border: 0,
              borderRadius: 9,
              padding: "13px 20px",
              fontWeight: 700,
              cursor: !file || loading ? "not-allowed" : "pointer",
            }}
          >
            {loading ? "Analysing screenshot..." : "Analyse screenshot"}
          </button>
        </>
      )}

      {error && (
        <p role="alert" style={{ color: "#ff9b9b" }}>
          {error}
        </p>
      )}

      {analysis && (
        <div
          style={{
            marginTop: 24,
            padding: 20,
            borderRadius: 12,
            background: "#09182a",
            border: "1px solid #344b67",
          }}
        >
          <h3 style={{ color: "#79baff" }}>Your AI analysis</h3>

          <div
            style={{
              whiteSpace: "pre-wrap",
              lineHeight: 1.8,
              color: "#e3ecf8",
            }}
          >
            {analysis}
          </div>
        </div>
      )}

      <p
        style={{
          marginTop: 18,
          color: "#8298b4",
          fontSize: 12,
          lineHeight: 1.6,
        }}
      >
        Screenshots are processed for analysis and are not saved
        by this feature. AI readings can be wrong. No prediction
        is guaranteed.
      </p>
    </section>
  );
}
