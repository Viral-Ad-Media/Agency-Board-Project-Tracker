import { ArrowRight, Calendar, CheckSquare, FolderKanban, Paperclip, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { MarketingCta, MarketingShell } from "./MarketingShell";
import { MARKETING_FEATURES } from "./marketingContent";

const STEPS = [
  {
    title: "Spin up your workspace",
    body: "Sign up in seconds and get a dedicated agency board pre-seeded with editable production stages.",
  },
  {
    title: "Invite producers & creatives",
    body: "Generate shareable email-verified invite links so every teammate works from their own login.",
  },
  {
    title: "Run client work & studio spend",
    body: "Move deliverables across stages, track contractor budgets per project, and audit recurring SaaS renewals.",
  },
];

export function MarketingHome() {
  return (
    <MarketingShell>
      <section className="mk-hero">
        <div className="mk-container">
          <p className="mk-eyebrow">Built for studio &amp; agency operations</p>
          <h1 className="mk-h1">
            Client deliverables, project budgets, and tool spend in one calm board.
          </h1>
          <p className="mk-lede mk-lede-lg">
            Stop stitching together kanban boards, scope spreadsheets, and SaaS renewal trackers.
            Agency Board keeps what you&apos;re shipping, who owns it, and what it costs in sync.
          </p>
          <div className="mk-actions">
            <Link href="/signup" className="mk-btn mk-btn-primary mk-btn-lg">
              Create your workspace
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
            <Link href="/features" className="mk-btn mk-btn-ghost mk-btn-lg">
              Explore features
            </Link>
          </div>

          <div className="mk-preview-frame" aria-label="Agency Board workspace preview">
            <div className="mk-preview-topbar">
              <div className="mk-preview-dots" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
              <span className="mk-preview-workspace">Northstar Studio · Production Board</span>
              <div className="mk-preview-telemetry">
                <span className="mk-telemetry-pill">12 Active Tasks</span>
                <span className="mk-telemetry-pill emerald">$18,400 Scoped</span>
                <span className="mk-telemetry-pill amber">$1,180/mo SaaS</span>
              </div>
            </div>

            <div className="mk-preview-cols">
              <div className="mk-preview-col">
                <div className="mk-preview-col-head">
                  <span className="mk-col-dot indigo" />
                  <span>Briefing</span>
                  <span className="mk-col-num">2</span>
                </div>
                <div className="mk-preview-card">
                  <div className="mk-preview-card-top">
                    <span className="mk-preview-client">KINETIC LABS</span>
                    <span className="priority-badge medium">Medium</span>
                  </div>
                  <p className="mk-preview-title">Design system token audit &amp; motion spec</p>
                  <div className="mk-preview-foot">
                    <span className="mk-preview-chip">
                      <FolderKanban size={10} /> Brand 2.0
                    </span>
                    <span className="mk-preview-chip">
                      <Calendar size={10} /> 18 Dec
                    </span>
                  </div>
                </div>
              </div>

              <div className="mk-preview-col">
                <div className="mk-preview-col-head">
                  <span className="mk-col-dot amber" />
                  <span>In Production</span>
                  <span className="mk-col-num">4</span>
                </div>
                <div className="mk-preview-card featured">
                  <div className="mk-preview-card-top">
                    <span className="mk-preview-client">VELO COMMERCE</span>
                    <span className="priority-badge high">High</span>
                  </div>
                  <p className="mk-preview-title">Checkout flow interactive prototype &amp; copy</p>
                  <div className="mk-preview-foot">
                    <span className="mk-preview-chip">
                      <CheckSquare size={10} /> 4/5
                    </span>
                    <span className="mk-preview-chip">
                      <Paperclip size={10} /> 3
                    </span>
                    <span className="mk-preview-chip due">Tomorrow</span>
                  </div>
                </div>
              </div>

              <div className="mk-preview-col">
                <div className="mk-preview-col-head">
                  <span className="mk-col-dot emerald" />
                  <span>Live</span>
                  <span className="mk-col-num">6</span>
                </div>
                <div className="mk-preview-card">
                  <div className="mk-preview-card-top">
                    <span className="mk-preview-client">SOLACE HEALTH</span>
                    <span className="priority-badge low">Low</span>
                  </div>
                  <p className="mk-preview-title">Launch campaign landing page &amp; analytics QA</p>
                  <div className="mk-preview-foot">
                    <span className="mk-preview-chip shipped">Shipped · 6/6 stages</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mk-section" aria-labelledby="mk-features-title">
        <div className="mk-container">
          <h2 className="mk-h2" id="mk-features-title">
            Everything an agency tracks, under one roof
          </h2>
          <div className="mk-grid">
            {MARKETING_FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <article className="mk-card" key={feature.id}>
                  <span className="mk-card-icon" aria-hidden="true">
                    <Icon size={18} />
                  </span>
                  <h3 className="mk-h3">{feature.title}</h3>
                  <p>{feature.summary}</p>
                </article>
              );
            })}
          </div>
          <p className="mk-more">
            <Link href="/features">Inspect every workflow capability &rarr;</Link>
          </p>
        </div>
      </section>

      <section className="mk-section mk-section-alt" aria-labelledby="mk-steps-title">
        <div className="mk-container">
          <h2 className="mk-h2" id="mk-steps-title">
            Operational in under three minutes
          </h2>
          <ol className="mk-steps">
            {STEPS.map((step, index) => (
              <li className="mk-step" key={step.title}>
                <span className="mk-step-number">{index + 1}</span>
                <h3 className="mk-h3">{step.title}</h3>
                <p>{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mk-section" aria-labelledby="mk-isolation-title">
        <div className="mk-container mk-callout">
          <span className="mk-card-icon" aria-hidden="true">
            <ShieldCheck size={18} />
          </span>
          <div>
            <h2 className="mk-h3" id="mk-isolation-title">
              Database-enforced tenant isolation &amp; private storage
            </h2>
            <p>
              Every workspace is isolated with Postgres Row Level Security, composite tenant foreign
              keys, email-bound invitations, and short-lived signed URLs for private task
              attachments.
            </p>
          </div>
        </div>
      </section>

      <MarketingCta
        title="Bring your studio into one workspace"
        body="Create a workspace in a minute and invite your team when you're ready."
      />
    </MarketingShell>
  );
}
