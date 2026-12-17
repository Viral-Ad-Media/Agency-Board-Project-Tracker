import { ArrowRight, Check } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { MarketingShell } from "../../components/marketing/MarketingShell";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Agency Board is free during early access — full multi-tenant workspace included.",
};

const INCLUDED = [
  "Unlimited tasks, subtasks, and customizable kanban stages",
  "Client projects with feature/requirement checklists & costed budgets",
  "Agency-wide SaaS subscription & renewal burn ledger with CSV export",
  "Email-verified team invites with individual accounts & live Realtime sync",
  "Append-only workspace activity feed",
  "Private task file attachments up to 10 MB per file",
];

const FAQS = [
  {
    q: "Is early access really $0?",
    a: "Yes. Every feature in Agency Board is unlocked at no charge during early access, and we'll give clear advance notice before introducing paid tiers.",
  },
  {
    q: "Can we export our agency's data anytime?",
    a: "Yes — export your task board to JSON or download your subscriptions ledger as a spreadsheet-ready CSV in one click.",
  },
  {
    q: "How is client data isolated between agencies?",
    a: "Every table and private attachment bucket enforces Postgres Row Level Security keyed to your workspace ID.",
  },
];

export default function PricingPage() {
  return (
    <MarketingShell>
      <section className="mk-hero mk-hero-compact">
        <div className="mk-container">
          <p className="mk-eyebrow">Pricing</p>
          <h1 className="mk-h1">Free during early access</h1>
          <p className="mk-lede mk-lede-lg">
            Spin up your studio workspace with every feature unlocked — no credit card required, and
            ample notice before paid plans launch.
          </p>
        </div>
      </section>

      <section className="mk-section" style={{ paddingTop: 24 }}>
        <div className="mk-container mk-pricing-wrap">
          <article className="mk-card mk-pricing-card">
            <div className="mk-pricing-header">
              <div>
                <h2 className="mk-h3">Early Access Workspace</h2>
                <p className="mk-pricing-note">Full platform · No seat limits</p>
              </div>
              <div className="mk-price-tag">$0</div>
            </div>
            <ul className="mk-checklist">
              {INCLUDED.map((item) => (
                <li key={item}>
                  <Check size={15} aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <Link href="/signup" className="mk-btn mk-btn-primary mk-btn-block">
              Create your workspace
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </article>
        </div>

        <div className="mk-container mk-faq-grid">
          {FAQS.map((faq) => (
            <article className="mk-faq-item" key={faq.q}>
              <h3 className="mk-h3">{faq.q}</h3>
              <p>{faq.a}</p>
            </article>
          ))}
        </div>
      </section>
    </MarketingShell>
  );
}
