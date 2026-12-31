
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  hasAccess: boolean;
};

export default function MembershipPanel({ hasAccess }: Props) {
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
    <section
      style={{
        marginTop: 35,
        padding: 25,
        background: "#111b30",
        borderRadius: 16,
        border: "1px solid #263d5a",
      }}
    >
      <h2>Your membership</h2>

      {hasAccess ? (
        <>
          <h3 style={{ color: "#65c9a6" }}>
            Lifetime membership active
          </h3>

          <p>
            Your GH₵50 payment has been confirmed.
            You have lifetime access.
          </p>
        </>
      ) : (
        <>
          <h3>GH₵50 — Lifetime access</h3>

          <p>
            Pay once through Berrapay using Mobile Money
            or card. Your access activates after Berrapay
            confirms your payment.
          </p>

          <button
            onClick={startPayment}
            disabled={loading}
            style={{
              background: "#287df1",
              color: "white",
              border: 0,
              borderRadius: 9,
              padding: "13px 20px",
              cursor: loading ? "wait" : "pointer",
              fontWeight: 700,
            }}
          >
            {loading
              ? "Redirecting to Berrapay..."
              : "Pay GH₵50 with Berrapay"}
          </button>
        </>
      )}

      {message && (
        <p
          role="status"
          style={{
            color: "#a9c8ef",
            lineHeight: 1.6,
          }}
        >
          {message}
        </p>
      )}
    </section>
  );
}
