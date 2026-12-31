
"use client";

import { useRef, useState } from "react";

type Props = {
  hasAccess: boolean;
  hasSubscription: boolean;
};

type Pick = {
  rank: number;
  match: string;
  prediction: string;
  odds: string;
};

function parsePicks(text: string): Pick[] {
  return text.split("\n").flatMap((line) => {
    const match = line.match(
      /^\s*(\d+)\.\s*\*\*(.+?)\*\*\s*[—-]\s*(.+?)(?:\s*@\s*([\d.]+))?\s*$/
    );

    if (!match) return [];

    return [{
      rank: Number(match[1]),
      match: match[2].trim(),
      prediction: match[3].trim(),
      odds: match[4] || "",
    }];
  });
}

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

  const picks = analysis ? parsePicks(analysis) : [];

  return (
    <section style={{
      marginTop: 30,
      padding: 0,
      overflow: "hidden",
      borderRadius: 22,
      border: "1px solid #263b58",
      background: "#091525",
      boxShadow: "0 24px 65px rgba(0,0,0,.3)",
    }}>
      <div style={{
        padding: "23px 22px",
        background: "linear-gradient(115deg,#102b49,#0b192b)",
        borderBottom: "1px solid #263b58",
      }}>
        <div style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}>
          <div>
            <div style={{
              color: "#68b7ff",
              fontSize: 10,
              fontWeight: 900,
              letterSpacing: 2,
            }}>
              PREDICTPRO INTELLIGENCE
            </div>

            <h2 style={{
              color: "#fff",
              fontSize: 23,
              margin: "9px 0 5px",
              letterSpacing: "-.7px",
            }}>
              AI Virtual Analyst
            </h2>

            <p style={{
              color: "#a4bad3",
              fontSize: 12,
              lineHeight: 1.7,
              margin: 0,
            }}>
              Upload a football screenshot. Get ranked AI match picks.
            </p>
          </div>

          <div style={{
            width: 47,
            height: 47,
            flexShrink: 0,
            display: "grid",
            placeItems: "center",
            borderRadius: 15,
            background: "#173b60",
            border: "1px solid #32638e",
            color: "#75c0ff",
            fontSize: 23,
          }}>
            ✦
          </div>
        </div>
      </div>

      {!hasAccess ? (
        <div style={{ padding: 22, color: "#f3c76b" }}>
          Activate your GH₵50 lifetime dashboard membership first.
        </div>
      ) : !hasSubscription ? (
        <div style={{ padding: 22, color: "#f3c76b" }}>
          Subscribe to AI Virtual Analyst for GH₵200 per 7 days.
        </div>
      ) : (
        <div style={{ padding: 21 }}>
          {!analysis && (
            <>
              <div
                onClick={() => inputRef.current?.click()}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    inputRef.current?.click();
                  }
                }}
                role="button"
                tabIndex={0}
                style={{
                  padding: "31px 15px",
                  textAlign: "center",
                  border: "1px dashed #3d6892",
                  borderRadius: 17,
                  background: "#0d2035",
                  cursor: "pointer",
                }}
              >
                <div style={{
                  fontSize: 34,
                  marginBottom: 12,
                }}>
                  📸
                </div>

                <strong style={{
                  color: "#f3f7ff",
                  fontSize: 15,
                }}>
                  Upload match screenshot
                </strong>

                <p style={{
                  color: "#91a9c4",
                  fontSize: 12,
                  margin: "9px 0 0",
                }}>
                  Tap here to select a JPG, PNG or WebP image
                </p>

                <div style={{
                  display: "inline-block",
                  marginTop: 15,
                  padding: "7px 12px",
                  borderRadius: 7,
                  background: "#183b60",
                  color: "#8ac8ff",
                  fontSize: 10,
                  fontWeight: 800,
                }}>
                  MAXIMUM 6 MB
                </div>
              </div>

              <input
                ref={inputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(event) =>
                  chooseFile(event.target.files?.[0])
                }
                style={{ display: "none" }}
              />

              {preview && (
                <div style={{
                  marginTop: 18,
                  padding: 10,
                  borderRadius: 13,
                  background: "#10243b",
                  border: "1px solid #294663",
                }}>
                  <img
                    src={preview}
                    alt="Selected football screenshot"
                    style={{
                      display: "block",
                      width: "100%",
                      maxHeight: 350,
                      objectFit: "contain",
                      borderRadius: 9,
                    }}
                  />

                  <button
                    onClick={() => chooseFile()}
                    style={{
                      marginTop: 10,
                      padding: 9,
                      border: 0,
                      background: "transparent",
                      color: "#ff9d9d",
                      cursor: "pointer",
                    }}
                  >
                    Remove image
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={analyse}
                disabled={!file || loading}
                style={{
                  width: "100%",
                  marginTop: 17,
                  padding: 16,
                  border: 0,
                  borderRadius: 12,
                  background: !file || loading
                    ? "#344860"
                    : "linear-gradient(100deg,#1686ee,#2564d8)",
                  color: "#fff",
                  fontSize: 14,
                  fontWeight: 900,
                  cursor: !file || loading ? "not-allowed" : "pointer",
                  boxShadow: file && !loading
                    ? "0 8px 25px #1479df35"
                    : "none",
                }}
              >
                {loading ? "✦ Analysing your matches..." : "✦ GENERATE AI PREDICTIONS"}
              </button>
            </>
          )}

          {loading && (
            <div style={{
              marginTop: 18,
              padding: 18,
              borderRadius: 12,
              background: "#10243b",
              color: "#a9c7e8",
              textAlign: "center",
              fontSize: 12,
            }}>
              AI is studying your fixtures and selecting predictions...
            </div>
          )}

          {analysis && (
            <div>
              <div style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 10,
                marginBottom: 19,
              }}>
                <div>
                  <div style={{
                    color: "#62b5ff",
                    fontSize: 10,
                    fontWeight: 900,
                    letterSpacing: 1.5,
                  }}>
                    AI ANALYSIS COMPLETE
                  </div>
                  <h3 style={{
                    color: "#fff",
                    fontSize: 20,
                    margin: "6px 0 0",
                  }}>
                    Top Picks
                  </h3>
                </div>

                <span style={{
                  padding: "7px 10px",
                  borderRadius: 8,
                  background: "#12372f",
                  color: "#65d6a8",
                  fontSize: 10,
                  fontWeight: 900,
                }}>
                  {picks.length} PICKS
                </span>
              </div>

              {picks.length > 0 ? (
                <div style={{
                  display: "grid",
                  gap: 11,
                }}>
                  {picks.map((pick) => (
                    <div
                      key={pick.rank}
                      style={{
                        padding: "16px",
                        borderRadius: 14,
                        background: "linear-gradient(110deg,#142b43,#0e1c2e)",
                        border: "1px solid #294663",
                      }}
                    >
                      <div style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: 13,
                      }}>
                        <span style={{
                          color: "#8ba7c5",
                          fontSize: 10,
                          fontWeight: 900,
                          letterSpacing: 1,
                        }}>
                          PICK #{String(pick.rank).padStart(2, "0")}
                        </span>

                        <span style={{
                          color: "#67d7a9",
                          fontSize: 10,
                          fontWeight: 800,
                        }}>
                          ● AI SELECTION
                        </span>
                      </div>

                      <div style={{
                        color: "#fff",
                        fontSize: 17,
                        fontWeight: 900,
                        letterSpacing: ".2px",
                        marginBottom: 13,
                      }}>
                        {pick.match}
                      </div>

                      <div style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 10,
                        padding: "12px",
                        borderRadius: 10,
                        background: "#091a2b",
                        border: "1px solid #25405b",
                      }}>
                        <div style={{ minWidth: 0 }}>
                          <div style={{
                            color: "#829bb7",
                            fontSize: 9,
                            fontWeight: 800,
                            letterSpacing: 1,
                            marginBottom: 5,
                          }}>
                            PREDICTION
                          </div>

                          <strong style={{
                            color: "#70d9aa",
                            fontSize: 14,
                            overflowWrap: "anywhere",
                          }}>
                            {pick.prediction}
                          </strong>
                        </div>

                        {pick.odds && (
                          <div style={{
                            flexShrink: 0,
                            textAlign: "right",
                          }}>
                            <div style={{
                              color: "#829bb7",
                              fontSize: 9,
                              fontWeight: 800,
                              marginBottom: 5,
                            }}>
                              ODDS
                            </div>
                            <strong style={{
                              color: "#fff",
                              fontSize: 20,
                              fontWeight: 900,
                            }}>
                              {pick.odds}
                            </strong>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{
                  whiteSpace: "pre-wrap",
                  color: "#e3ecf8",
                  lineHeight: 1.8,
                  padding: 16,
                  borderRadius: 12,
                  background: "#10243b",
                }}>
                  {analysis}
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setAnalysis("");
                  setError("");
                  chooseFile();
                  if (inputRef.current) inputRef.current.value = "";
                }}
                style={{
                  width: "100%",
                  marginTop: 18,
                  padding: 14,
                  borderRadius: 11,
                  border: "1px solid #3a6086",
                  background: "#142c46",
                  color: "#9ed0ff",
                  fontSize: 12,
                  fontWeight: 900,
                  cursor: "pointer",
                }}
              >
                + ANALYSE ANOTHER SCREENSHOT
              </button>
            </div>
          )}
        </div>
      )}

      {error && (
        <p role="alert" style={{
          margin: "0 20px 18px",
          padding: 12,
          borderRadius: 9,
          background: "#351d29",
          color: "#ffaaaa",
          fontSize: 12,
        }}>
          {error}
        </p>
      )}

      <div style={{
        padding: "15px 20px",
        borderTop: "1px solid #203750",
        background: "#081321",
        color: "#7f96b1",
        fontSize: 10,
        lineHeight: 1.7,
      }}>
        🔒 Screenshots are processed for analysis and are not saved by this feature.
        AI predictions are estimates, not guaranteed outcomes.
      </div>
    </section>
  );
}
