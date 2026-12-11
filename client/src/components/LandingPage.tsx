import React from "react";
import { Link } from "wouter";
import {
  ArrowRight,
  BarChart3,
  Bell,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import "../styles/landing-page.css";

const LandingPage: React.FC = () => {
  return (
    <div className="civicfix-page">
      <header className="civicfix-nav">
        <div className="civicfix-nav-inner">
          <Link href="/" className="civicfix-brand" aria-label="CivicFix home">
            <span className="civicfix-brand-mark"><MapPin size={20} /></span>
            <span>CivicFix</span>
          </Link>

          <nav className="civicfix-links" aria-label="Main navigation">
            <a href="#how-it-works">How it works</a>
            <a href="#features">Features</a>
            <Link href="/authority-login">For authorities</Link>
          </nav>

          <div className="civicfix-actions">
            <Link href="/auth?mode=login" className="civicfix-login">Log in</Link>
            <Link href="/auth?mode=signup" className="civicfix-signup">Get started</Link>
          </div>
        </div>
      </header>

      <main>
        <section className="civicfix-hero">
          <div className="civicfix-hero-copy">
            <div className="civicfix-eyebrow">
              <Sparkles size={15} />
              Urban issue tracking platform
            </div>
            <h1>Better cities start with <span>better reports.</span></h1>
            <p>
              Report potholes, garbage, streetlight failures and other civic issues.
              Track every update from submission to resolution.
            </p>
            <div className="civicfix-hero-actions">
              <Link href="/auth?mode=signup&role=citizen" className="civicfix-primary">
                Report an issue <ArrowRight size={18} />
              </Link>
              <a href="#how-it-works" className="civicfix-secondary">See how it works</a>
            </div>
            <div className="civicfix-proof">
              <div className="civicfix-proof-avatars" aria-hidden="true">
                <span>AM</span><span>RK</span><span>SP</span>
              </div>
              <div>
                <strong>Trusted by 5,000+ citizens</strong>
                <small>Making neighborhoods safer together</small>
              </div>
            </div>
          </div>

          <div className="civicfix-dashboard" aria-label="Civic issue dashboard preview">
            <div className="civicfix-dashboard-top">
              <div>
                <span className="civicfix-live-dot" />
                Live city updates
              </div>
              <Bell size={18} />
            </div>
            <div className="civicfix-map">
              <div className="civicfix-map-road road-one" />
              <div className="civicfix-map-road road-two" />
              <div className="civicfix-map-road road-three" />
              <div className="civicfix-map-pin pin-one"><span /></div>
              <div className="civicfix-map-pin pin-two"><span /></div>
              <div className="civicfix-map-pin pin-three"><span /></div>
              <div className="civicfix-map-card">
                <div className="civicfix-map-card-icon"><CheckCircle2 size={18} /></div>
                <div>
                  <strong>Issue resolved</strong>
                  <small>Streetlight repair · 8 min ago</small>
                </div>
              </div>
            </div>
            <div className="civicfix-dashboard-stats">
              <div><span>Reported</span><strong>128</strong></div>
              <div><span>In progress</span><strong>46</strong></div>
              <div><span>Resolved</span><strong>82</strong></div>
            </div>
          </div>
        </section>

        <section className="civicfix-trust" aria-label="Platform benefits">
          <div><TrendingUp size={20} /><span><strong>24 hrs</strong> average response</span></div>
          <div><ShieldCheck size={20} /><span><strong>Verified</strong> authority updates</span></div>
          <div><Users size={20} /><span><strong>Community</strong> powered</span></div>
          <div><BarChart3 size={20} /><span><strong>90%</strong> resolution rate</span></div>
        </section>

        <section className="civicfix-how" id="how-it-works">
          <div className="civicfix-section-heading">
            <span>Simple and transparent</span>
            <h2>From report to resolution</h2>
          </div>
          <div className="civicfix-step-grid" id="features">
            <article>
              <div className="civicfix-step-number">01</div>
              <div className="civicfix-step-icon"><MapPin size={24} /></div>
              <h3>Report an issue</h3>
              <p>Share the location, category and a photo so the right team can act quickly.</p>
            </article>
            <article>
              <div className="civicfix-step-number">02</div>
              <div className="civicfix-step-icon"><Bell size={24} /></div>
              <h3>Follow the progress</h3>
              <p>Receive real-time updates as your report is reviewed, assigned and repaired.</p>
            </article>
            <article>
              <div className="civicfix-step-number">03</div>
              <div className="civicfix-step-icon"><CheckCircle2 size={24} /></div>
              <h3>See the difference</h3>
              <p>View resolution details and completion updates from verified city authorities.</p>
            </article>
          </div>
        </section>

        <section className="civicfix-authority">
          <div>
            <span>For city authorities</span>
            <h2>Manage civic work in one place.</h2>
          </div>
          <Link href="/authority-login" className="civicfix-primary">
            Open authority portal <ArrowRight size={18} />
          </Link>
        </section>
      </main>
    </div>
  );
};

export default LandingPage;