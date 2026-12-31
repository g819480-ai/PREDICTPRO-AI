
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
    subscriptions.some((item) => item.featureKey === "virtual_analyst");

  const hasSlipCheckerSubscription =
    isAdmin ||
    subscriptions.some((item) => item.featureKey === "bet_slip_checker");

  return (
    <main className="lux-dashboard">
      <div className="lux-container">

        <header className="lux-header">
          <a href="/dashboard" className="lux-brand">
            <span className="lux-brand-icon">P</span>
            <span>
              PREDICTPRO
              <strong>AI</strong>
            </span>
          </a>

          <div className="lux-header-right">
            <div className="lux-account">
              <span className="lux-account-dot" />
              {isAdmin ? "ADMIN" : "MEMBER"}
            </div>
            <SignOutButton />
          </div>
        </header>

        <section className="lux-hero">
          <div className="lux-hero-content">
            <span className="lux-kicker">YOUR PERSONAL SPORTS INTELLIGENCE</span>
            <h1>
              Welcome to
              <span> PREDICTPRO AI</span>
            </h1>
            <p>
              Your football analysis workspace. Explore AI-powered
              predictions, inspect betting slips and access your tools
              in one place.
            </p>

            <div className="lux-hero-meta">
              <span><i /> AI PLATFORM ONLINE</span>
              <span>SECURE ACCOUNT</span>
            </div>
          </div>

          <div className="lux-hero-art">
            <div className="lux-orbit lux-orbit-one" />
            <div className="lux-orbit lux-orbit-two" />
            <div className="lux-hero-ball">⚽</div>
            <div className="lux-hero-tag">
              <span>AI</span>
              FOOTBALL INTELLIGENCE
            </div>
          </div>
        </section>

        <section className="lux-account-strip">
          <div>
            <span className="lux-muted-label">SIGNED IN AS</span>
            <strong className="lux-email">{user.email}</strong>
          </div>
          <div className="lux-account-status">
            <span className={hasAccess ? "lux-status-dot active" : "lux-status-dot"} />
            {hasAccess ? "Dashboard access active" : "Membership required"}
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

            <div className="lux-tool-section">
              <div className="lux-section-heading">
                <span className="lux-kicker">YOUR ANALYSIS STUDIO</span>
                <h2>AI tools workspace</h2>
                <p>Choose a tool and upload a screenshot to get started.</p>
              </div>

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
            </div>
          </>
        ) : (
          <section className="lux-locked">
            <div className="lux-lock-icon">✦</div>
            <h2>Your AI tools are waiting</h2>
            <p>
              Activate your lifetime dashboard membership to
              unlock the full feature catalogue.
            </p>
          </section>
        )}

        <footer className="lux-footer">
          <div className="lux-brand lux-footer-brand">
            <span className="lux-brand-icon">P</span>
            <span>PREDICTPRO<strong> AI</strong></span>
          </div>
          <p>
            AI-powered football insights. Predictions are estimates,
            not guaranteed betting outcomes.
          </p>
          <span>© 2026 PREDICTPRO AI</span>
        </footer>

      </div>
    </main>
  );
}
