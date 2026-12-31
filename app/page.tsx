
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BrainCircuit,
  ShieldCheck,
  Upload,
  ScanSearch,
  Sparkles,
  CheckCircle2,
  Activity,
  LockKeyhole,
  Zap,
} from "lucide-react";

const features = [
  {
    number: "01",
    icon: BrainCircuit,
    title: "AI Virtual Analyst",
    description:
      "Upload a football screenshot and receive ranked AI predictions across suitable betting markets.",
    status: "AVAILABLE",
  },
  {
    number: "02",
    icon: BarChart3,
    title: "Betting Code Generator",
    description:
      "Get AI-suggested betting combinations from your uploaded fixtures.",
    status: "COMING SOON",
  },
  {
    number: "03",
    icon: ScanSearch,
    title: "Bet Slip Checker",
    description:
      "Inspect your betting slip selections, odds and possible inconsistencies.",
    status: "AVAILABLE",
  },
  {
    number: "04",
    icon: ShieldCheck,
    title: "Risk Analyzer",
    description:
      "Review potentially risky selections in your uploaded betting slip.",
    status: "COMING SOON",
  },
];

export default function Home() {
  return (
    <main className="pp-home">
      <header className="pp-navbar">
        <Link href="/" className="pp-logo">
          <span className="pp-logo-mark">P</span>
          <span>PREDICT<span className="pp-blue">PRO</span><small>AI</small></span>
        </Link>

        <nav className="pp-nav-links">
          <a href="#features">AI Features</a>
          <a href="#how">How it works</a>
          <a href="#pricing">Pricing</a>
        </nav>

        <div className="pp-nav-actions">
          <Link href="/login" className="pp-login">Log in</Link>
          <Link href="/signup" className="pp-nav-signup">
            Create account <ArrowRight size={15} />
          </Link>
        </div>
      </header>

      <section className="pp-hero">
        <div className="pp-hero-image" />
        <div className="pp-hero-overlay" />

        <div className="pp-hero-content">
          <div className="pp-live-label">
            <span className="pp-live-dot" />
            <Sparkles size={14} />
            AI FOOTBALL INTELLIGENCE
          </div>

          <h1>
            SEE THE GAME.
            <br />
            <span>THINK AHEAD.</span>
          </h1>

          <p>
            Bring your football screenshots. Let AI study the
            fixtures, evaluate betting markets and deliver its
            strongest predictions.
          </p>

          <div className="pp-hero-buttons">
            <Link href="/signup" className="pp-primary-button">
              Start with PredictPro <ArrowRight size={18} />
            </Link>
            <Link href="/login" className="pp-outline-button">
              I already have an account
            </Link>
          </div>

          <div className="pp-trust-line">
            <span><ShieldCheck size={15} /> Secure account</span>
            <span><Activity size={15} /> AI-powered analysis</span>
          </div>
        </div>

        <div className="pp-hero-floating">
          <div className="pp-floating-top">
            <span className="pp-floating-icon"><BrainCircuit size={18} /></span>
            <span>AI MATCH INTELLIGENCE</span>
            <span className="pp-floating-live">LIVE UI</span>
          </div>
          <div className="pp-floating-main">
            <span className="pp-floating-caption">YOUR FOOTBALL WORKSPACE</span>
            <strong>Smarter match insights.</strong>
            <p>Upload a screenshot to get started.</p>
          </div>
          <div className="pp-floating-bottom">
            <span><CheckCircle2 size={14} /> Screenshot analysis</span>
            <span><Zap size={14} /> AI powered</span>
          </div>
          <Link href="/signup" className="pp-floating-link">
            Open your dashboard <ArrowRight size={15} />
          </Link>
        </div>

        <div className="pp-hero-bottom">
          <span>BUILT FOR FOOTBALL FANS</span>
          <span>GHANA · AFRICA · EVERYWHERE</span>
        </div>
      </section>

      <section className="pp-stats">
        <div>
          <strong>4</strong>
          <span>AI tools in the platform</span>
        </div>
        <div>
          <strong>GH₵50</strong>
          <span>One-time dashboard access</span>
        </div>
        <div>
          <strong>7 DAYS</strong>
          <span>Individual feature access</span>
        </div>
      </section>

      <section className="pp-section" id="features">
        <div className="pp-section-heading">
          <span className="pp-eyebrow">THE PREDICTPRO EXPERIENCE</span>
          <h2>Your football analysis starts here.</h2>
          <p>
            Explore the tools designed to help you understand your
            betting screenshots and football selections.
          </p>
        </div>

        <div className="pp-feature-grid">
          {features.map((feature) => {
            const Icon = feature.icon;

            return (
              <article className="pp-feature-card" key={feature.number}>
                <div className="pp-feature-top">
                  <span className="pp-feature-icon"><Icon size={22} /></span>
                  <span className={
                    feature.status === "AVAILABLE"
                      ? "pp-feature-status available"
                      : "pp-feature-status soon"
                  }>
                    {feature.status}
                  </span>
                </div>
                <span className="pp-feature-number">TOOL {feature.number}</span>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
                <Link href="/signup" className="pp-feature-link">
                  {feature.status === "AVAILABLE" ? "Get started" : "Join the platform"}
                  <ArrowRight size={15} />
                </Link>
              </article>
            );
          })}
        </div>
      </section>

      <section className="pp-how" id="how">
        <div className="pp-section-heading">
          <span className="pp-eyebrow">SIMPLE TO GET STARTED</span>
          <h2>From screenshot to insight.</h2>
          <p>Your journey with PredictPro AI takes just a few steps.</p>
        </div>

        <div className="pp-steps">
          <article>
            <span>01</span>
            <LockKeyhole size={23} />
            <h3>Create your account</h3>
            <p>Register with Google or your email address.</p>
          </article>
          <article>
            <span>02</span>
            <CheckCircle2 size={23} />
            <h3>Unlock the dashboard</h3>
            <p>Pay GH₵50 once for lifetime dashboard access.</p>
          </article>
          <article>
            <span>03</span>
            <Upload size={23} />
            <h3>Choose an AI feature</h3>
            <p>Subscribe to an available tool for GH₵200 per 7 days.</p>
          </article>
          <article>
            <span>04</span>
            <BrainCircuit size={23} />
            <h3>Upload and analyse</h3>
            <p>Upload your screenshot and receive your AI results.</p>
          </article>
        </div>
      </section>

      <section className="pp-pricing" id="pricing">
        <div className="pp-pricing-content">
          <span className="pp-eyebrow">STRAIGHTFORWARD PRICING</span>
          <h2>Get access to the intelligence.</h2>
          <p>
            See the complete dashboard with one lifetime payment.
            Subscribe separately to the AI features you want to use.
          </p>

          <div className="pp-price-options">
            <div>
              <span>DASHBOARD ACCESS</span>
              <strong>GH₵50</strong>
              <small>One-time payment · Lifetime</small>
            </div>
            <div>
              <span>AVAILABLE AI FEATURES</span>
              <strong>GH₵200</strong>
              <small>Per feature · 7 days</small>
            </div>
          </div>

          <Link href="/signup" className="pp-primary-button">
            Create your account <ArrowRight size={18} />
          </Link>
          <span className="pp-payment-note">
            Secure payments powered by Berrapay.
          </span>
        </div>
      </section>

      <section className="pp-final-cta">
        <span className="pp-eyebrow">YOUR NEXT MOVE STARTS HERE</span>
        <h2>Ready to experience PredictPro AI?</h2>
        <p>Create your account and explore your football intelligence workspace.</p>
        <Link href="/signup" className="pp-primary-button">
          Join PredictPro AI <ArrowRight size={18} />
        </Link>
      </section>

      <footer className="pp-footer">
        <Link href="/" className="pp-logo">
          <span className="pp-logo-mark">P</span>
          <span>PREDICT<span className="pp-blue">PRO</span><small>AI</small></span>
        </Link>
        <p>
          AI predictions are estimates, not guaranteed outcomes.
          Please bet responsibly.
        </p>
        <span>© 2026 PREDICTPRO AI</span>
      </footer>
    </main>
  );
}
