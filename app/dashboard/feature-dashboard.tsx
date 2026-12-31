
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
    name: "AI Virtual Analyst",
    description:
      "Upload a picture of your betting slip. AI examines the visible fixtures, markets, selections and odds, then explains possible risks.",
    icon: "🧠",
    available: true,
  },
  {
    key: "betting_code_generator",
    number: "02",
    name: "Betting Code Generator",
    description:
      "Upload a screenshot of fixtures or selections. AI helps create a suggested betting combination from the information shown.",
    icon: "🎯",
    available: false,
  },
  {
    key: "bet_slip_checker",
    number: "03",
    name: "Bet Slip Checker",
    description:
      "Upload your betting slip picture to inspect its visible selections, markets, odds and possible inconsistencies.",
    icon: "🔍",
    available: false,
  },
  {
    key: "risk_analyzer",
    number: "04",
    name: "Bet Risk Analyzer",
    description:
      "Upload a betting slip picture and get an explanation of potentially risky selections and factors to consider.",
    icon: "📊",
    available: false,
  },
];

export default function FeatureDashboard({
  subscriptions,
}: {
  subscriptions: Subscription[];
}) {
  const [loading, setLoading] = useState("");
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
        throw new Error(
          data.error || "Unable to start payment."
        );
      }

      if (!data.url) {
        throw new Error("Payment link was not returned.");
      }

      window.location.href = data.url;
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
      setLoading("");
    }
  }

  function getSubscription(featureKey: string) {
    return subscriptions.find(
      (subscription) =>
        subscription.featureKey === featureKey
    );
  }

  return (
    <section className="feature-dashboard">
      <div className="feature-dashboard-heading">
        <div>
          <span className="dashboard-eyebrow">
            EXPLORE YOUR TOOLS
          </span>
          <h2>Your AI Features</h2>
          <p>
            Choose the tools you need. Each feature has its own
            independent seven-day subscription.
          </p>
        </div>

        <div className="feature-price-summary">
          <strong>GH₵200</strong>
          <span>per feature / 7 days</span>
        </div>
      </div>

      {error && (
        <div className="feature-error" role="alert">
          {error}
        </div>
      )}

      <div className="feature-grid">
        {FEATURES.map((feature) => {
          const subscription = getSubscription(feature.key);
          const isActive = Boolean(subscription);
          const isLoading = loading === feature.key;

          return (
            <article
              className="feature-card"
              key={feature.key}
            >
              <div className="feature-card-top">
                <span className="feature-number">
                  {feature.number}
                </span>

                <span
                  className={
                    isActive
                      ? "feature-status active"
                      : feature.available
                        ? "feature-status available"
                        : "feature-status coming-soon"
                  }
                >
                  {isActive
                    ? "ACTIVE"
                    : feature.available
                      ? "AVAILABLE"
                      : "COMING SOON"}
                </span>
              </div>

              <div className="feature-icon">
                {feature.icon}
              </div>

              <h3>{feature.name}</h3>

              <p className="feature-description">
                {feature.description}
              </p>

              <div className="feature-card-bottom">
                <div className="feature-price">
                  <strong>GH₵200</strong>
                  <span>/ 7 days</span>
                </div>

                {isActive && subscription ? (
                  <div className="feature-active-info">
                    <span>Subscription active</span>
                    <small>
                      Expires:{" "}
                      {new Date(
                        subscription.expiresAt
                      ).toLocaleString()}
                    </small>
                  </div>
                ) : feature.available ? (
                  <button
                    className="feature-action"
                    disabled={isLoading}
                    onClick={() => subscribe(feature.key)}
                  >
                    {isLoading
                      ? "Connecting to Berrapay..."
                      : "Subscribe with Berrapay"}
                  </button>
                ) : (
                  <button
                    className="feature-action disabled"
                    disabled
                  >
                    Coming soon
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <p className="feature-disclaimer">
        Each feature is billed separately. A subscription gives
        access for seven days. AI analysis is informational and
        cannot guarantee betting results.
      </p>
    </section>
  );
}
