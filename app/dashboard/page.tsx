
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { ensureDatabase, pool } from "@/lib/db";
import SignOutButton from "./sign-out-button";
import MembershipPanel from "./membership-panel";
import ScreenshotAnalyzer from "./screenshot-analyzer";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (!user) redirect("/login");

  await ensureDatabase();

  const result = await pool.query(
    `SELECT has_lifetime_access
     FROM users
     WHERE id = $1`,
    [user.id]
  );

  const hasAccess =
    result.rows[0]?.has_lifetime_access === true;

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#080d1b",
        color: "white",
        padding: "40px 20px"
      }}
    >
      <div style={{ maxWidth: 900, margin: "0 auto" }}>
        <h1>
          PREDICTPRO{" "}
          <span style={{ color: "#3985ff" }}>AI</span>
        </h1>

        <p>Welcome to your dashboard.</p>
        <p>Signed in as: {user.email}</p>

        <MembershipPanel hasAccess={hasAccess} />

        <ScreenshotAnalyzer hasAccess={hasAccess} />

        <div style={{ marginTop: 25 }}>
          <SignOutButton />
        </div>
      </div>
    </main>
  );
}
