import type { Metadata } from "next"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"

const URL = "https://www.quizliai.com/privacy"
const CONTACT_EMAIL = "ahmad@foodpic.app"

export const metadata: Metadata = {
  title: "Privacy Policy | QuizliAI",
  description:
    "What QuizliAI collects, why, who receives it, and your choices, including how to delete your account.",
  alternates: { canonical: URL },
}

const providers = [
  "Google Firebase (Authentication, Firestore database, App Check, Analytics): account data, stored content, usage events.",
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
    "Each profile you create stores a name you type and an age. Child profiles work the same way.",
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
    "We create a random device identifier stored on your device. We also collect app usage events (for example, screens viewed, quizzes started and finished, and paywall views), the app version, device model, operating system version, and an approximate location derived from your IP address. Usage events do not include names, email addresses, or text you type.",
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
      <main id="main" className="mx-auto w-full max-w-[45rem] px-4 pb-16 pt-8 md:px-6 lg:pt-12">
        <h1 className="font-serif text-large-title text-label">QuizliAI Privacy Policy</h1>
        <p className="mt-3 text-callout text-supporting">Effective date: December 1, 2026</p>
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
            through aggregated analytics. We do not use your data for advertising, we do not track you across other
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
            QuizliAI is built for families and students. Children under 13 may use the app only through a parent or
            guardian account, or through a school. Child profiles store a name and age chosen by the parent. We do not
            knowingly collect other personal information from children, and we do not show ads. Usage analytics run on
            child profiles but contain no names or typed text. A parent or guardian can review or delete a child&rsquo;s
            data in the app or by emailing us.
          </p>
        </Section>

        <Section title="5. Retention and deletion">
          <p>
            We keep account data and stored content until you delete it or delete your account. You can delete your
            account in the app under Settings, Delete Account, which removes your cloud profiles, notes, and quiz
            results and deletes your sign-in. You can also email us to request deletion. Subscriptions are managed
            through Apple (or Stripe on the web) and must be cancelled there. Backups and provider logs are removed on
            their normal schedules. Content you send to AI providers for processing is handled under those
            providers&rsquo; retention terms.
          </p>
        </Section>

        <Section title="6. Security">
          <p>
            We use encryption in transit, account-based access rules, and App Check. No online service is completely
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
            We may update this policy. We will change the effective date above and, for significant changes, tell you
            in the app.
          </p>
        </Section>

        <Section title="10. Contact">
          <p>
            Ahmad Rasheed,{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="underline underline-offset-4">{CONTACT_EMAIL}</a>
          </p>
        </Section>
      </main>
      <SiteFooter />
    </>
  )
}
