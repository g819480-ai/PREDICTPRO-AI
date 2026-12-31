import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import SignOutButton from "./sign-out-button";

export default async function DashboardPage() {
  const supabase = await createClient();

  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims) {
    redirect("/login");
  }

  const email = data.claims.email as string | undefined;

  return (
    <main style={{
      minHeight: "100vh",
      background: "#080d1b",
      color: "white",
      padding: "40px 20px"
    }}>
      <div style={{ maxWidth: 900, margin: "0 auto" }}>
        <h1>PREDICTPRO <span style={{ color: "#3985ff" }}>AI</span></h1>

        <p>Welcome to your dashboard.</p>
        <p>Signed in as: {email ?? "User"}</p>

        <section style={{
          marginTop: 35,
          padding: 25,
          background: "#111b30",
          borderRadius: 16
        }}>
          <h2>Your membership</h2>
          <h3>GH₵50 — Lifetime access</h3>
          <p>
            Your account is ready. Payment verification will be connected
            before screenshot analysis is unlocked.
          </p>
        </section>

        <div style={{ marginTop: 25 }}>
          <SignOutButton />
        </div>
      </div>
    </main>
  );
}
