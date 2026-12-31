
"use client";

import { useState } from "react";

type Subscription = {
  featureKey: string;
  expiresAt: string;
};

const FEATURES = [
  {
    key: "virtual_analyst",
    name: "AI Virtual Analyst",
    description:
      "Upload a betting slip picture for detailed AI analysis of its visible selections.",
    available: true,
  },
  {
    key: "betting_code_generator",
    name: "Betting Code Generator",
    description:
      "Upload a picture of fixtures or selections to get an AI-suggested betting combination.",
    available: false,
  },
  {
    key: "bet_slip_checker",
    name: "Bet Slip Checker",
    description:
      "Upload a betting slip picture to inspect selections, odds and possible inconsistencies.",
    available: true,
  },
  {
    key: "risk_analyzer",
    name: "Risk Analyzer",
    description:
      "Upload a betting slip picture to identify potentially risky selections.",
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
          headers: {
            "Content-Type": "application/json",
          },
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

  function getSubscription(featureKey: string) {
    return subscriptions.find(
      (item) => item.featureKey === featureKey
    );
  }

  return (
    <section className="feature-dashboard">
      <div className="feature-dashboard-heading">
        <div>
          <span className="dashboard-eyebrow">
            PREMIUM AI TOOLS
          </span>
          <h2>Explore your AI features</h2>
          <p>
            {isAdmin
              ? "Administrator account: complimentary access."
              : "Each available feature has its own weekly subscription. Choose the tools you want to use."}
          </p>
        </div>
      </div>

      {error && (
        <p role="alert" className="feature-payment-error">
          {error}
        </p>
      )}

      <div className="feature-grid">
        {FEATURES.map((feature) => {
          const subscription = getSubscription(feature.key);
          const active = Boolean(subscription);
          const busy = loading === feature.key;

          return (
            <article className="feature-card" key={feature.key}>
              <div className="feature-card-top">
                <span className="feature-card-status">
                  {isAdmin
                    ? "ADMIN ACCESS"
                    : active
                      ? "ACTIVE"
                      : feature.available
                        ? "AVAILABLE"
                        : "COMING SOON"}
                </span>

                {!isAdmin && (
                  <span className="feature-card-price">
                    GH₵200
                    <small>/ 7 days</small>
                  </span>
                )}
              </div>

              <h3>{feature.name}</h3>
              <p>{feature.description}</p>

              {isAdmin ? (
                <div className="feature-active">
                  <strong>Complimentary access</strong>
                  <small>No membership or weekly payment required.</small>
                </div>
              ) : active && subscription ? (
                <div className="feature-active">
                  <strong>Subscription active</strong>
                  <small>
                    Expires:{" "}
                    {new Date(subscription.expiresAt).toLocaleString()}
                  </small>
                </div>
              ) : feature.available ? (
                <button
                  type="button"
                  className="feature-subscribe-button"
                  disabled={busy}
                  onClick={() => subscribe(feature.key)}
                >
                  {busy ? "Opening payment..." : "Subscribe for GH₵200"}
                </button>
              ) : (
                <button
                  type="button"
                  className="feature-subscribe-button"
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
