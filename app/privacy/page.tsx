import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy — Facts&Maps",
  description:
    "How Facts&Maps handles player progress, family safety, and privacy across Web and iOS.",
};

export default function PrivacyPolicyPage() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-10 text-ink-900">
      <div className="rounded-3xl border border-parchment-300 bg-parchment-50 p-6 shadow-card sm:p-10">
        <p className="text-xs font-extrabold uppercase tracking-widest text-terracotta-600">
          Facts&amp;Maps • Web &amp; iOS
        </p>
        <h1 className="mt-2 font-serif text-3xl font-extrabold text-ink-900">
          Privacy Policy
        </h1>
        <p className="mt-2 text-xs text-ink-500">
          Last updated: December 2026
        </p>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-ink-700">
          <section>
            <h2 className="font-serif text-lg font-bold text-ink-900">
              1. Zero Account Requirement &amp; Local-First Storage
            </h2>
            <p className="mt-1.5">
              Facts&amp;Maps is designed for learners of all ages (5 through
              adult) without requiring registration or personal information.
              Your XP, daily streaks, passport stamps, mastered countries,
              preferred difficulty tier, and topic interests are stored locally
              on your device and can be reset at any time.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-lg font-bold text-ink-900">
              2. No Personal Data Collection or Cross-App Tracking
            </h2>
            <p className="mt-1.5">
              Facts&amp;Maps does not collect names, email addresses, precise
              device GPS locations, advertising identifiers (IDFA), or contacts.
              We do not run third-party advertising networks or sell data to
              third parties.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-lg font-bold text-ink-900">
              3. Content &amp; Narration Requests
            </h2>
            <p className="mt-1.5">
              When your device is online, Facts&amp;Maps sends non-personal
              gameplay parameters (such as the chosen difficulty tier, country
              name, or historical topic) to our backend to deliver fresh stories,
              country almanac facts, and voice narration. No personal
              identifiers are attached to these requests.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-lg font-bold text-ink-900">
              4. Children&apos;s Privacy
            </h2>
            <p className="mt-1.5">
              Because Facts&amp;Maps does not knowingly collect personal
              information from any user, it is safe for family and classroom
              use across all learning tiers, including Little Explorer (Ages
              5–7) and Young Adventurer (Ages 8–12).
            </p>
          </section>

          <section>
            <h2 className="font-serif text-lg font-bold text-ink-900">
              5. Contact
            </h2>
            <p className="mt-1.5">
              For privacy questions or support regarding the Facts&amp;Maps Web
              or iOS app, please contact the Facts&amp;Maps team through our
              App Store support listing.
            </p>
          </section>
        </div>

        <div className="mt-8 border-t border-parchment-200 pt-5">
          <Link
            href="/"
            className="inline-flex items-center rounded-2xl bg-ink-900 px-5 py-2.5 text-sm font-bold text-parchment-50 transition hover:bg-ink-700"
          >
            Back to Facts&amp;Maps
          </Link>
        </div>
      </div>
    </main>
  );
}
