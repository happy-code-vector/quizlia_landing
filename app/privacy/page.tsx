import type { Metadata } from "next"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { DesktopQrRail } from "@/components/app-qr"
import { SUPPORT_EMAIL } from "@/lib/support"

const URL = "https://www.quizliai.com/privacy"
const CONTACT_EMAIL = SUPPORT_EMAIL
// Rename to GradeBestie: set this to the day the new name goes live.
const EFFECTIVE_DATE = "December 6, 2026"
// COPPA (16 CFR 312.4(d)(1)) requires the operator's mailing address and
// phone number in this notice. AR fills these in before this page merges;
// the contact lines below render only once they are set.
const OPERATOR_ADDRESS = ""
const OPERATOR_PHONE = ""

export const metadata: Metadata = {
  title: "Privacy Policy | QuizliAI",
  description:
    "What QuizliAI collects, why, who receives it, and your choices, including how to delete your account.",
  alternates: { canonical: URL },
}

const providers = [
  "Google Firebase (Authentication, Firestore database, App Check, Analytics): account data, stored content, and usage events from adult profiles.",
  "Google Gemini API: the content you upload or paste, and your requests, to generate study material.",
  "Anthropic (Claude): transcript text from YouTube videos you submit, to generate study material.",
  "Supadata and TranscriptAPI: the YouTube link you submit, to fetch its transcript.",
  "RevenueCat: purchase and subscription information.",
  "Apple: sign-in, App Store billing, StoreKit.",
  "Stripe: payments on our website, if you subscribe there. Stripe receives the payment details; we do not.",
  "Our hosting provider for quizliai.com, which processes requests from the app.",
]

const collected: [string, string][] = [
  [
    "Account information.",
    "If you create an account, we collect your email address and a user ID. You can sign in with Apple, Google, or email and password. We never see your password; Firebase Authentication handles it.",
  ],
  [
    "Profiles.",
    "Each profile stores what the account holder enters when creating it: a name, an age, an avatar, a grade or education level, and favorite topics. A parent creates and edits every child profile.",
  ],
  [
    "Your study content.",
    "Notes, PDFs, photos, camera images, pasted text, and YouTube links you add. We also store the quizzes, flashcards, study guides, and chat history the app generates from them, along with your quiz results and study progress. If you do not create an account, this content stays on your device and is sent to our servers only to be processed when you ask for something.",
  ],
  [
    "Photos and camera.",
    "The app asks for camera and photo library access only when you choose to scan or upload study material. Images you choose are sent to our servers for processing.",
  ],
  [
    "Voice dictation.",
    "Dictation is turned into text on your device by Apple speech recognition. Your voice is not recorded or sent to us.",
  ],
  [
    "Purchases.",
    "We receive subscription status and purchase history (product, dates, renewal status). We never receive your card number or Apple ID password.",
  ],
  [
    "Device and usage information.",
    "We create a random device identifier stored on your device and send it with each request to our servers, to enforce plan limits and protect the service. While an adult profile is active, or before any profile is chosen, we also collect app usage events through Google Firebase Analytics (for example, screens viewed, quizzes started and finished, and paywall views), the app version, device model, operating system version, and an approximate location derived from your IP address. Usage events do not include names, email addresses, or text you type. No usage events are collected while a child profile is active.",
  ],
]

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mt-10 text-title2 font-semibold text-label">{title}</h2>
      <div className="mt-3 space-y-3 text-body text-label">{children}</div>
    </section>
  )
}

export default function PrivacyPage() {
  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <div aria-hidden="true" className="family-surface family-welcome" />
      <SiteHeader />
      <main id="main" className="mx-auto w-full max-w-[45rem] pl-4 pr-4 pb-16 pt-8 min-[500px]:pr-28 md:pl-6 min-[940px]:pr-6 lg:pt-12">
        <h1 className="font-serif text-large-title text-label">QuizliAI Privacy Policy</h1>
        <p className="mt-3 text-callout text-supporting">Effective date: {EFFECTIVE_DATE}</p>
        <p className="mt-4 text-body text-label">
          QuizliAI (&ldquo;the app&rdquo;) is operated by Ahmad Rasheed (&ldquo;we&rdquo;). This policy explains what the
          app collects, why, who receives it, and your choices. Contact:{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} className="underline underline-offset-4">{CONTACT_EMAIL}</a>
        </p>

        <Section title="1. What we collect">
          {collected.map(([t, d]) => (
            <p key={t}>
              <strong className="font-semibold">{t}</strong> {d}
            </p>
          ))}
        </Section>

        <Section title="2. How we use it">
          <p>
            To provide the app: create your account, generate quizzes, flashcards, and study guides, sync your notes
            across devices, enforce free-plan limits, and manage subscriptions. To understand and improve the app
            through aggregated analytics on adult profiles. We do not use your data for advertising, we do not track you across other
            companies&rsquo; apps or websites, and we do not sell your personal information.
          </p>
        </Section>

        <Section title="3. Who receives your data (service providers)">
          <ul className="list-disc space-y-2 pl-6">
            {providers.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <p>
            These providers process data on our behalf under their own terms and privacy policies. We may also
            disclose information if the law requires it or in a merger or sale of the business.
          </p>
        </Section>

        <Section title="4. Children">
          <p>
            QuizliAI is built for families. Children use the app through a child profile inside a parent&rsquo;s
            account, on a device the parent has set up. Children do not have their own accounts, passwords, or
            sign-in, and a child cannot create a profile. The parent creates each child profile and enters its name,
            age, avatar, grade or education level, and favorite topics.
          </p>
          <p>While a child profile is active:</p>
          <ul className="list-disc space-y-2 pl-6">
            <li>
              Study material the child adds (notes, photos, camera scans, PDFs, pasted text, and YouTube links) is sent
              to our servers and to the AI providers listed in section 3 to generate study material. If the parent has
              an account, the material and the notes, quizzes, flashcards, and quiz results made from it are stored in
              the parent&rsquo;s account under that child profile.
            </li>
            <li>
              Questions the child asks the tutor are sent to our servers and an AI provider to produce an answer. We
              do not save a child&rsquo;s chat history, in the app or on the website, and the tutor is instructed to
              use simple language and stay on the study material.
            </li>
            <li>
              Exam Lens sends the text of the page being scanned to our servers to pick key points. The result is
              cached for up to 7 days under a fingerprint of the page, not linked to an account or profile.
            </li>
            <li>
              No Firebase Analytics usage events are collected. The random device identifier described in section 1
              is still sent with requests so plan limits and security checks work.
            </li>
            <li>There are no ads, no tracking across other companies&rsquo; apps or websites, and no sale of data.</li>
          </ul>
          <p>
            We share a child&rsquo;s information only with the service providers in section 3, and only to run the
            app. They may not use it for their own advertising.
          </p>
          <p>
            <strong className="font-semibold">Parents&rsquo; choices.</strong> A parent can review a child&rsquo;s
            notes and results in the app at any time, edit the child profile, delete the child profile (which deletes
            that profile&rsquo;s notes and quiz results from our servers), or delete the whole account. A parent can
            also email us to review what we hold about their child, have it deleted, or stop any further collection.
            We will verify that the request comes from the account holder before acting on it.
          </p>
          <p>
            Contact for children&rsquo;s data requests: Ahmad Rasheed,{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="underline underline-offset-4">{CONTACT_EMAIL}</a>
            {OPERATOR_ADDRESS ? <>, {OPERATOR_ADDRESS}</> : null}
            {OPERATOR_PHONE ? <>, {OPERATOR_PHONE}</> : null}.
          </p>
        </Section>

        <Section title="5. Retention and deletion">
          <p>We keep each kind of data only as long as it is needed for the purpose we collected it for:</p>
          <ul className="list-disc space-y-2 pl-6">
            <li>
              Account data, profiles, notes, and quiz results: until you delete them or delete your account. Deleting a
              profile in the app deletes that profile&rsquo;s notes and quiz results from our servers.
            </li>
            <li>
              Tutor chats: not stored in our database. On the website, chats on adult profiles stay in your browser;
              chats on child profiles are not kept.
            </li>
            <li>
              Device records (the random device identifier with plan-limit counters, no name, email, or content): kept
              so free-plan limits keep working. Deleting your account removes the link between the account and the
              device.
            </li>
            <li>Generated study packs and Exam Lens results cached on our servers: up to 7 days.</li>
            <li>
              Purchase and subscription records: as long as the subscription exists and as required for tax and
              accounting.
            </li>
          </ul>
          <p>
            You can delete your account in the app under Settings, Delete Account, which removes your cloud profiles,
            notes, folders, and quiz results and deletes your sign-in. You can also email us to request deletion.
            Subscriptions are managed through Apple (or Stripe on the web) and must be cancelled there. Backups and
            provider logs are removed on their normal schedules. Content you send to AI providers for processing is
            handled under those providers&rsquo; retention terms.
          </p>
        </Section>

        <Section title="6. Security">
          <p>
            We use encryption in transit, account-based access rules so each account can read only its own data, and
            App Check. No online service is completely
            secure, so we cannot guarantee absolute security.
          </p>
        </Section>

        <Section title="7. Your rights">
          <p>
            Depending on where you live, you may access, correct, or delete your personal data, or object to certain
            processing. Email us and we will respond.
          </p>
        </Section>

        <Section title="8. International transfers">
          <p>Our providers may process data in the United States and other countries.</p>
        </Section>

        <Section title="9. Changes">
          <p>
            We may update this policy. We will post the new version on this page and change the effective date above.
          </p>
        </Section>

        <Section title="10. Contact">
          <p>
            Ahmad Rasheed,{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="underline underline-offset-4">{CONTACT_EMAIL}</a>
            {OPERATOR_ADDRESS ? <>, {OPERATOR_ADDRESS}</> : null}
            {OPERATOR_PHONE ? <>, {OPERATOR_PHONE}</> : null}
          </p>
        </Section>
      </main>
      <DesktopQrRail />
      <SiteFooter />
    </>
  )
}
