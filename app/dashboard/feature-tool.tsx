
"use client";

import { useState } from "react";

type Props = {
  featureKey: string;
  title: string;
  description: string;
  hasSubscription: boolean;
};

export default function FeatureTool({
  featureKey,
  title,
  description,
  hasSubscription,
}: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [analysis, setAnalysis] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function selectImage(next?: File) {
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
      setError("Please upload a JPG, PNG or WebP image.");
      return;
    }

    if (next.size <= 0 || next.size > 6 * 1024 * 1024) {
      setFile(null);
      setPreview("");
      setError("Image must be smaller than 6 MB.");
      return;
    }

    setFile(next);
    setPreview(URL.createObjectURL(next));
  }

  async function analyse() {
    if (!file || !hasSubscription || loading) return;

    setLoading(true);
    setError("");
    setAnalysis("");

    try {
      const body = new FormData();
      body.append("image", file);
      body.append("featureKey", featureKey);

      const response = await fetch("/api/feature-analyze", {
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
          : "Unable to analyse image."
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
      <span style={{ color: "#69aaff", fontSize: 12, fontWeight: 800 }}>
        YOUR SUBSCRIBED TOOL
      </span>

      <h2>{title}</h2>

      <p style={{ color: "#a9bad0", lineHeight: 1.7 }}>
        {description}
      </p>

      {!hasSubscription ? (
        <p style={{ color: "#f0c36b" }}>
          Subscribe for GH₵200 per 7 days to use this feature.
        </p>
      ) : (
        <>
          <div
            style={{
              margin: "18px 0",
              padding: 18,
              border: "1px dashed #42618b",
              borderRadius: 12,
              background: "#0b1527",
            }}
          >
            <label
              htmlFor={`upload-${featureKey}`}
              style={{
                display: "block",
                marginBottom: 12,
                color: "#dce8f8",
                fontWeight: 600,
              }}
            >
              Upload your betting slip picture
            </label>

            <input
              id={`upload-${featureKey}`}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(event) =>
                selectImage(event.target.files?.[0])
              }
              style={{ color: "#dce8f8", maxWidth: "100%" }}
            />
          </div>

          {preview && (
            <img
              src={preview}
              alt="Selected betting slip"
              style={{
                display: "block",
                maxWidth: "100%",
                maxHeight: 400,
                objectFit: "contain",
                borderRadius: 10,
                marginBottom: 18,
              }}
            />
          )}

          <button
            type="button"
            disabled={!file || loading}
            onClick={analyse}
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
            {loading ? "Checking your slip..." : "Check my betting slip"}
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
          <h3 style={{ color: "#79baff" }}>Slip checking results</h3>
          <div style={{ whiteSpace: "pre-wrap", lineHeight: 1.8 }}>
            {analysis}
          </div>
        </div>
      )}

      <p style={{ marginTop: 18, color: "#8298b4", fontSize: 12 }}>
        Uploaded images are processed for analysis, not saved by
        this feature. AI results may contain errors.
      </p>
    </section>
  );
}
