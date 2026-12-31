
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import SignOutButton from "./sign-out-button";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (!user) redirect("/login");

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#080d1b",
        color: "white",
        padding: "40px 20px",
      }}
    >
      <div style={{ maxWidth: 900, margin: "0 auto" }}>
        <h1>
          PREDICTPRO <span style={{ color: "#3985ff" }}>AI</span>
        </h1>

        <p>Welcome to your dashboard.</p>
        <p>Signed in as: {user.email}</p>

        <section
          style={{
            marginTop: 35,
            padding: 25,
            background: "#111b30",
            borderRadius: 16,
          }}
        >
          <h2>Your membership</h2>
          <h3>GH₵50 — Lifetime access</h3>
          <p>
            Complete your one-time payment to unlock membership.
            Your access will only activate after verified payment.
          </p>
        </section>

        <div style={{ marginTop: 25 }}>
          <SignOutButton />
        </div>
      </div>
    </main>
  );
}
