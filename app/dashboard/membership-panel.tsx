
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
      setMessage("Waiting for Berrapay to confirm your payment.");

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
        throw new Error(data.error || "Unable to start payment.");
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
    <section className="lux-membership">
      <div className="lux-membership-left">
        <span className="lux-kicker">MEMBERSHIP & ACCESS</span>
        <h2>Your account membership</h2>
        <p>
          One-time dashboard access. Individual AI tools
          have separate weekly subscriptions.
        </p>

        {isAdmin ? (
          <div className="lux-membership-status">
            <span className="lux-status-dot active" />
            Administrator · Unlimited complimentary access
          </div>
        ) : hasAccess ? (
          <div className="lux-membership-status">
            <span className="lux-status-dot active" />
            Lifetime dashboard membership active
          </div>
        ) : (
          <div className="lux-membership-status">
            <span className="lux-status-dot" />
            Dashboard membership not activated
          </div>
        )}
      </div>

      <div className="lux-membership-right">
        {isAdmin ? (
          <>
            <strong className="lux-price">FREE</strong>
            <span>Administrator privileges</span>
          </>
        ) : hasAccess ? (
          <>
            <strong className="lux-price lux-price-active">ACTIVE</strong>
            <span>Lifetime dashboard access</span>
          </>
        ) : (
          <>
            <strong className="lux-price">GH₵50</strong>
            <span>One-time payment · Lifetime access</span>
            <button
              className="lux-pay-button"
              onClick={startPayment}
              disabled={loading}
            >
              {loading ? "Connecting to Berrapay..." : "Unlock dashboard →"}
            </button>
          </>
        )}
      </div>

      {message && (
        <p role="status" className="lux-payment-message">
          {message}
        </p>
      )}
    </section>
  );
}
