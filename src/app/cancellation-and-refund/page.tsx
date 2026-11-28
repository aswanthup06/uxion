import type { Metadata } from "next";
import { Mail, RefreshCcw, ShieldCheck } from "lucide-react";
import SiteFooter from "@/app/components/home/SiteFooter";

export const metadata: Metadata = {
  title: "Cancellation & Refund Policy | Zenoway",
  description:
    "Review Zenoway's Cancellation and Refund Policy regarding recruiter email unlock payments and digital service delivery.",
  alternates: {
    canonical: "https://www.zenoway.online/cancellation-and-refund",
  },
};

const sections = [
  {
    title: "1. Digital Service Delivery",
    body: "Zenoway operates an online job discovery and recruiter contact unlock platform. All paid purchases on Zenoway (such as the ₹5 recruiter email unlock fee) are digital services delivered instantly online upon successful payment confirmation. No physical shipping is involved.",
  },
  {
    title: "2. Cancellation Policy",
    body: "Because recruiter contact details and direct employer application emails are instant digital products revealed immediately upon successful payment verification, cancellations are not permitted once the contact details have been unlocked and displayed on your screen.",
  },
  {
    title: "3. Refund Eligibility & Scenarios",
    body: "We are committed to fair customer treatment. Refunds are granted under the following circumstances: (a) Technical failure: If your payment was deducted from your bank or UPI account but the recruiter email was not revealed due to a system error. (b) Duplicate billing: If you were charged more than once for the same job unlock. In such cases, all duplicate charges will be refunded in full.",
  },
  {
    title: "4. Refund Timeline & Processing",
    body: "Approved refunds are processed automatically back to the original payment source (UPI ID, bank account, debit/credit card, or net banking) via our payment gateway partner, Razorpay. The refund typically reflects in your account within 5 to 7 working days, depending on your bank's processing cycles.",
  },
  {
    title: "5. How to Request Assistance",
    body: "If you experience any payment issues or believe you have been incorrectly billed, please reach out to our support team at support@zenoway.online with your registered email, Razorpay payment ID, and the relevant Job ID. We will investigate and resolve your request within 24 to 48 hours.",
  },
];

export default function CancellationRefundPage() {
  return (
    <div className="min-h-dvh bg-surface-page text-text-primary">
      <div className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-8 sm:py-12 lg:px-10 lg:py-16">

        {/* Header */}
        <header className="mb-12 max-w-2xl sm:mb-16">
          <div className="mb-5 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-brand">
            <RefreshCcw size={14} strokeWidth={1.8} />
            Policy &amp; Compliance
          </div>

          <h1 className="text-3xl font-semibold tracking-tight text-text-primary sm:text-4xl md:text-5xl">
            Cancellation &amp; Refund Policy
          </h1>

          <p className="mt-5 max-w-xl text-sm leading-7 text-text-secondary sm:text-base">
            This policy outlines how Zenoway handles payment processing, digital delivery,
            cancellations, and refund requests for employer contact unlocks.
          </p>
        </header>

        {/* Policy Sections */}
        <section aria-label="Cancellation and refund policy sections">
          <div className="divide-y divide-border-default">
            {sections.map((section, index) => (
              <article
                key={section.title}
                className="flex gap-4 py-6 sm:gap-6 sm:py-7"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-brand-soft text-sm font-semibold text-brand">
                  {String(index + 1).padStart(2, "0")}
                </span>

                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-text-primary">
                    {section.title}
                  </h2>
                  <p className="mt-2 text-sm leading-7 text-text-secondary">
                    {section.body}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Contact */}
        <section className="mt-10 border-t border-border-default pt-8 sm:mt-12 sm:pt-10">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control bg-brand-soft text-brand">
              <Mail size={19} strokeWidth={1.7} />
            </div>

            <div>
              <h2 className="text-sm font-semibold text-text-primary">
                Need help with a payment or refund?
              </h2>
              <p className="mt-1 text-sm leading-6 text-text-secondary">
                Our team is here to help. Reach out with your payment details or transaction reference.
              </p>
              <a
                href="mailto:support@zenoway.online"
                className="mt-2 inline-block text-sm font-medium text-brand transition-colors hover:text-brand-hover"
              >
                support@zenoway.online
              </a>
            </div>
          </div>
        </section>
      </div>

      <SiteFooter />
    </div>
  );
}
