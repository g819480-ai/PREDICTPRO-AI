
"use client";

import { useState } from "react";

type Subscription = {
  featureKey: string;
  expiresAt: string;
};

const FEATURES = [
  {
    key: "virtual_analyst",
    number: "01",
    icon: "✦",
    name: "AI Virtual Analyst",
    description: "Upload a football screenshot and receive ranked AI match predictions.",
    available: true,
  },
  {
    key: "betting_code_generator",
    number: "02",
    icon: "⌘",
    name: "Betting Code Generator",
    description: "AI-suggested betting combinations based on your uploaded fixtures.",
    available: false,
  },
  {
    key: "bet_slip_checker",
    number: "03",
    icon: "✓",
    name: "Bet Slip Checker",
    description: "Inspect betting slip selections, odds and possible inconsistencies.",
    available: true,
  },
  {
    key: "risk_analyzer",
    number: "04",
    icon: "◈",
    name: "Risk Analyzer",
    description: "Identify potentially risky selections in an uploaded betting slip.",
    available: false,
  },
];

export default function FeatureDashboard({
  subscriptions,
  isAdmin = false,
}: {
  subscriptions: Subscription[];
  isAdmin?: boolean;
}) {
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function subscribe(featureKey: string) {
    setLoading(featureKey);
    setError("");

    try {
      const response = await fetch(
        "/api/payments/berrapay/feature-checkout",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ featureKey }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to start payment.");
      }

      if (!data.url) {
        throw new Error("Payment link was not returned.");
      }

      window.location.href = data.url;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
      setLoading(null);
    }
  }

  function getSubscription(key: string) {
    return subscriptions.find((item) => item.featureKey === key);
  }

  return (
    <section className="lux-features">
      <div className="lux-section-heading">
        <span className="lux-kicker">PREDICTPRO TOOL COLLECTION</span>
        <h2>Explore AI features</h2>
        <p>
          Your football intelligence tools, all in one place.
        </p>
      </div>

      {error && (
        <p role="alert" className="lux-payment-message">{error}</p>
      )}

      <div className="lux-feature-grid">
        {FEATURES.map((feature) => {
          const subscription = getSubscription(feature.key);
          const active = Boolean(subscription);
          const busy = loading === feature.key;

          const status = isAdmin
            ? "ADMIN ACCESS"
            : active
              ? "SUBSCRIBED"
              : feature.available
                ? "AVAILABLE"
                : "COMING SOON";

          return (
            <article className="lux-feature-card" key={feature.key}>
              <div className="lux-feature-top">
                <span className="lux-feature-icon">{feature.icon}</span>
                <span className={
                  isAdmin || active
                    ? "lux-feature-status green"
                    : feature.available
                      ? "lux-feature-status blue"
                      : "lux-feature-status muted"
                }>
                  {status}
                </span>
              </div>

              <span className="lux-feature-number">
                FEATURE {feature.number}
              </span>

              <h3>{feature.name}</h3>
              <p>{feature.description}</p>

              {isAdmin ? (
                <div className="lux-feature-active">
                  Unlimited administrator access
                </div>
              ) : active && subscription ? (
                <div className="lux-feature-active">
                  <strong>Subscription active</strong>
                  <small>
                    Expires: {new Date(subscription.expiresAt).toLocaleString()}
                  </small>
                </div>
              ) : feature.available ? (
                <button
                  type="button"
                  className="lux-feature-button"
                  disabled={busy}
                  onClick={() => subscribe(feature.key)}
                >
                  {busy ? "Opening payment..." : "Unlock · GH₵200 / 7 days"}
                </button>
              ) : (
                <button
                  type="button"
                  className="lux-feature-button disabled"
                  disabled
                >
                  Coming soon
                </button>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
