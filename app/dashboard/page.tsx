
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { isAdminEmail } from "@/lib/access";
import { ensureDatabase, pool } from "@/lib/db";
import SignOutButton from "./sign-out-button";
import MembershipPanel from "./membership-panel";
import FeatureDashboard from "./feature-dashboard";
import ScreenshotAnalyzer from "./screenshot-analyzer";
import FeatureTool from "./feature-tool";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (!user) redirect("/login");

  const isAdmin = isAdminEmail(user.email);

  await ensureDatabase();

  const userResult = await pool.query(
    `SELECT has_lifetime_access FROM users WHERE id = $1`,
    [user.id]
  );

  const hasAccess =
    isAdmin || userResult.rows[0]?.has_lifetime_access === true;

  const subscriptionsResult = await pool.query(
    `SELECT feature_key, expires_at
     FROM feature_subscriptions
     WHERE user_id = $1 AND expires_at > NOW()`,
    [user.id]
  );

  const subscriptions = subscriptionsResult.rows.map((row) => ({
    featureKey: row.feature_key as string,
    expiresAt: new Date(row.expires_at).toISOString(),
  }));

  const hasAnalystSubscription =
    isAdmin ||
    subscriptions.some(
      (item) => item.featureKey === "virtual_analyst"
    );

  const hasSlipCheckerSubscription =
    isAdmin ||
    subscriptions.some(
      (item) => item.featureKey === "bet_slip_checker"
    );

  return (
    <main className="dashboard-page">
      <div className="dashboard-container">
        <header className="dashboard-header">
          <div>
            <h1>
              PREDICTPRO <span>AI</span>
            </h1>
            <p>
              {isAdmin
                ? "Administrator workspace"
                : "Your personal AI betting analysis workspace."}
            </p>
          </div>

          <SignOutButton />
        </header>

        <section className="dashboard-welcome">
          <div>
            <span className="dashboard-eyebrow">
              {isAdmin ? "ADMIN WORKSPACE" : "YOUR AI WORKSPACE"}
            </span>

            <h2>
              Welcome {isAdmin ? "Admin" : "to PREDICTPRO AI"}
            </h2>

            <p>
              Upload betting slip screenshots and use AI-powered
              tools to examine selections, understand risks and
              make more informed decisions.
            </p>

            <small>Signed in as {user.email}</small>
          </div>
        </section>

        <MembershipPanel
          hasAccess={hasAccess}
          isAdmin={isAdmin}
        />

        {hasAccess ? (
          <>
            <FeatureDashboard
              subscriptions={subscriptions}
              isAdmin={isAdmin}
            />

            <ScreenshotAnalyzer
              hasAccess={hasAccess}
              hasSubscription={hasAnalystSubscription}
            />

            <FeatureTool
              featureKey="bet_slip_checker"
              title="Bet Slip Checker"
              description="Upload a picture of your betting slip. AI will inspect the visible fixtures, markets, selections, odds and possible inconsistencies."
              hasSubscription={hasSlipCheckerSubscription}
            />
          </>
        ) : (
          <section className="dashboard-locked">
            <h2>Your AI tools are waiting</h2>
            <p>
              Activate your GH₵50 lifetime dashboard access to
              see all available features and subscription options.
            </p>
          </section>
        )}

        <footer className="dashboard-footer">
          PREDICTPRO AI · AI analysis is not a guarantee of
          betting outcomes. Always bet responsibly.
        </footer>
      </div>
    </main>
  );
}
