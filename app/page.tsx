
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BrainCircuit,
  ShieldCheck,
  Upload,
  ScanSearch,
  Sparkles,
} from "lucide-react";

export default function Home() {
  return (
    <main>
      <header className="navbar">
        <Link href="/" className="logo">
          PREDICT<span>PRO</span><small> AI</small>
        </Link>

        <nav>
          <a href="#how">Features</a>
          <a href="#how">How it works</a>
          <a href="#membership">Membership</a>
        </nav>

        <div className="auth-buttons">
          <Link href="/login" className="signin">
            Sign In
          </Link>
          <Link href="/signup" className="signup">
            Sign Up <ArrowRight size={15} />
          </Link>
        </div>
      </header>

      <section className="hero">
        <div className="hero-content">
          <span className="eyebrow">
            <Sparkles size={15} /> AI SPORTS ANALYSIS
          </span>

          <h1>
            Predict Smarter.
            <br />
            <span>Choose Better.</span>
          </h1>

          <p>
            Upload your SportyBet screenshot and let
            PredictPro AI analyse the matches, identify
            betting markets and explain potential risks.
          </p>

          <div className="hero-actions">
            <Link href="/signup" className="primary-button">
              Get Started <ArrowRight size={17} />
            </Link>

            <a href="#how" className="secondary-button">
              Learn More
            </a>
          </div>

          <div className="security">
            <ShieldCheck size={17} />
            AI analysis with transparent risk estimates.
          </div>
        </div>

        <div className="preview-card">
          <div className="preview-header">
            <span><BrainCircuit size={18} /> PREDICTPRO AI</span>
            <span className="demo">PREVIEW</span>
          </div>

          <div className="upload-area">
            <div className="upload-icon">
              <Upload size={28} />
            </div>
            <h3>Screenshot Analysis</h3>
            <p>Upload your betting screenshot from your dashboard</p>
            <span>PNG, JPG or JPEG</span>
          </div>

          <div className="analysis">
            <span className="analysis-label">WHAT THE ANALYSIS COVERS</span>
            <div className="analysis-row">
              <span>Match identification</span>
              <strong>AI vision</strong>
            </div>
            <div className="analysis-row">
              <span>Market evaluation</span>
              <strong>AI review</strong>
            </div>
            <div className="analysis-row">
              <span>Risk assessment</span>
              <strong>Included</strong>
            </div>
          </div>

          <p className="demo-note">
            Sign up to access your dashboard. Analysis is available after verified membership.
          </p>
        </div>
      </section>

      <section className="stats">
        <div><strong>GH₵50</strong><span>One-time payment</span></div>
        <div><strong>Lifetime</strong><span>Membership access</span></div>
        <div><strong>AI Vision</strong><span>Screenshot analysis</span></div>
      </section>

      <section className="section" id="how">
        <span className="eyebrow">HOW IT WORKS</span>
        <h2>Four simple steps.</h2>

        <div className="feature-grid">
          <article>
            <ShieldCheck />
            <h3>Create Account</h3>
            <p>Register using Google or your email address.</p>
          </article>

          <article>
            <BarChart3 />
            <h3>Unlock Access</h3>
            <p>Pay GH₵50 once through Berrapay.</p>
          </article>

          <article>
            <Upload />
            <h3>Upload Screenshot</h3>
            <p>Submit your SportyBet betting screenshot.</p>
          </article>

          <article>
            <ScanSearch />
            <h3>Get Analysis</h3>
            <p>Receive AI analysis and risk explanations.</p>
          </article>
        </div>
      </section>

      <section className="membership" id="membership">
        <span className="eyebrow">LIFETIME MEMBERSHIP</span>
        <h2>Unlock PredictPro AI.</h2>
        <p>One payment. No monthly subscription.</p>
        <div className="price">GH₵50</div>
        <Link href="/signup" className="primary-button">
          Create Account <ArrowRight size={17} />
        </Link>
      </section>

      <footer>
        <Link href="/" className="logo">
          PREDICT<span>PRO</span><small> AI</small>
        </Link>
        <p>
          Predictions are estimates, not guaranteed winnings.
          Please bet responsibly.
        </p>
        <span>© 2026 PredictPro AI</span>
      </footer>
    </main>
  );
}
