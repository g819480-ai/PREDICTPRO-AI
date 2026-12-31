
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  hasAccess: boolean;
  isAdmin?: boolean;
};

export default function MembershipPanel({
  hasAccess,
  isAdmin = false,
}: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      window.location.search.includes("payment=returned") &&
      !hasAccess
    ) {
      setMessage(
        "We are waiting for Berrapay to confirm your payment."
      );

      const interval = window.setInterval(() => {
        router.refresh();
      }, 5000);

      const timeout = window.setTimeout(() => {
        window.clearInterval(interval);
      }, 60000);

      return () => {
        window.clearInterval(interval);
        window.clearTimeout(timeout);
      };
    }
  }, [hasAccess, router]);

  async function startPayment() {
    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(
        "/api/payments/berrapay/checkout",
        { method: "POST" }
      );

      const data = await response.json();

      if (!response.ok || typeof data.url !== "string") {
        throw new Error(
          data.error || "Unable to start payment."
        );
      }

      window.location.assign(data.url);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Payment could not be started."
      );

      setLoading(false);
    }
  }

  return (
    <section className="membership-panel">
      <div className="membership-panel-heading">
        <span className="dashboard-eyebrow">
          ACCOUNT MEMBERSHIP
        </span>
        <h2>Your membership</h2>
      </div>

      {isAdmin ? (
        <div className="admin-access-panel">
          <strong>Administrator access</strong>
          <p>
            You have complimentary lifetime dashboard access
            and unlimited access to all AI features.
          </p>
          <span>ADMIN · NO PAYMENT REQUIRED</span>
        </div>
      ) : hasAccess ? (
        <div className="membership-active">
          <strong>Lifetime membership active</strong>
          <p>
            Your GH₵50 payment has been confirmed.
            You have lifetime dashboard access.
          </p>
        </div>
      ) : (
        <>
          <div className="membership-price">
            <strong>GH₵50</strong>
            <span>One-time payment · Lifetime dashboard access</span>
          </div>

          <p className="membership-description">
            Unlock the full dashboard and see all AI tools.
            Each available feature has its own weekly subscription.
          </p>

          <button
            className="membership-pay-button"
            onClick={startPayment}
            disabled={loading}
          >
            {loading
              ? "Redirecting to Berrapay..."
              : "Pay GH₵50 with Berrapay"}
          </button>
        </>
      )}

      {message && (
        <p role="status" className="membership-message">
          {message}
        </p>
      )}
    </section>
  );
}
