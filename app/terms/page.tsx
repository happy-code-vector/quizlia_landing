import type { Metadata } from "next"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { DesktopQrRail } from "@/components/app-qr"
import { SUPPORT_EMAIL } from "@/lib/support"

// Replaces the Google Site at sites.google.com/view/quizliai-terms (effective
// 2025-08-30). Every promise here must match what the iOS app and this site
// actually do; change the code first, then this page.
const URL = "https://www.quizliai.com/terms"
const CONTACT_EMAIL = SUPPORT_EMAIL
// Rename to GradeBestie: set this to the day the new name goes live.
const EFFECTIVE_DATE = "December 6, 2026"

export const metadata: Metadata = {
  title: "Terms of Service | QuizliAI",
  description: "The terms for using QuizliAI, including accounts, child profiles, subscriptions, and AI-generated study material.",
  alternates: { canonical: URL },
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mt-10 text-title2 font-semibold text-label">{title}</h2>
      <div className="mt-3 space-y-3 text-body text-label">{children}</div>
    </section>
  )
}

export default function TermsPage() {
  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <div aria-hidden="true" className="family-surface family-welcome" />
      <SiteHeader />
      <main id="main" className="mx-auto w-full max-w-[45rem] pl-4 pr-4 pb-16 pt-8 min-[500px]:pr-28 md:pl-6 min-[940px]:pr-6 lg:pt-12">
        <h1 className="font-serif text-large-title text-label">QuizliAI Terms of Service</h1>
        <p className="mt-3 text-callout text-supporting">Effective date: {EFFECTIVE_DATE}</p>
        <p className="mt-4 text-body text-label">
          These terms govern your use of the QuizliAI app and quizliai.com (together, &ldquo;QuizliAI&rdquo;), operated
          by Ahmad Rasheed (&ldquo;we&rdquo;). By using QuizliAI you agree to them. If you do not agree, do not use
          QuizliAI.
        </p>

        <Section title="1. Who can use QuizliAI">
          <p>
            Accounts and subscriptions are for adults (18 or older). A teenager may use QuizliAI with a parent&rsquo;s
            or guardian&rsquo;s permission.
          </p>
          <p>
            Children under 13 may use QuizliAI only through a child profile that a parent or guardian creates inside
            the parent&rsquo;s own account, on a device the parent sets up and supervises. Children do not create
            accounts or sign in. By creating a child profile, you confirm you are that child&rsquo;s parent or legal
            guardian and that you have read our{" "}
            <a href="/privacy" className="underline underline-offset-4">Privacy Policy</a>, including section 4 on
            children.
          </p>
        </Section>

        <Section title="2. Accounts and profiles">
          <p>
            You can use QuizliAI without an account, in which case your notes stay on your device. To sync across
            devices you can sign in with Apple, Google, or email and password. You are responsible for activity on your
            account and on the profiles in it, including child profiles.
          </p>
          <p>
            You can edit or delete any profile, and you can delete your account in the app under Settings, Delete
            Account. Deleting a profile or account deletes its notes and quiz results from our servers as described in
            the Privacy Policy.
          </p>
        </Section>

        <Section title="3. Plans and payments">
          <p>
            The free plan has limits on what you can create, shown in the app. Paid plans (weekly and annual, including
            a Family plan that covers one adult profile and up to four child profiles in one account) are sold through
            the Apple App Store, or through Stripe on our website. The price, billing period, and any free trial are
            shown before you buy.
          </p>
          <p>
            Subscriptions renew automatically until you cancel. Purchases made through Apple are billed, renewed,
            cancelled, and refunded under Apple&rsquo;s terms, and you manage them in your Apple account settings. We
            do not receive your card number. Some features, such as Exam Lens scans, also have daily limits shown in the
            app.
          </p>
        </Section>

        <Section title="4. Your content">
          <p>
            You keep the rights to the notes, files, photos, and text you add. You give us permission to store and
            process that content, and to send it to the service providers named in the Privacy Policy, only to provide
            QuizliAI to you. Only add material you have the right to use.
          </p>
        </Section>

        <Section title="5. AI-generated study material">
          <p>
            Quizzes, flashcards, study guides, Exam Lens highlights, and tutor answers are generated by AI and can be
            wrong or incomplete. Check important facts against your course materials. Parents and teachers should review
            material before relying on it for a child. You may use what QuizliAI generates for your own and your
            family&rsquo;s study.
          </p>
        </Section>

        <Section title="6. Acceptable use">
          <p>Do not:</p>
          <ul className="list-disc space-y-2 pl-6">
            <li>use QuizliAI for anything unlawful or to upload content that is harmful or that you have no right to share;</li>
            <li>try to get around plan limits, access other people&rsquo;s data, or break our security;</li>
            <li>reverse-engineer QuizliAI or use it to build a competing product.</li>
          </ul>
          <p>We may suspend or close access that breaks these terms.</p>
        </Section>

        <Section title="7. Our property">
          <p>
            The QuizliAI app, website, name, logo, mascot, and design belong to Ahmad Rasheed or his licensors. These
            terms do not give you rights to them beyond using QuizliAI.
          </p>
        </Section>

        <Section title="8. Privacy">
          <p>
            Our <a href="/privacy" className="underline underline-offset-4">Privacy Policy</a> explains what we collect,
            including from child profiles, who receives it, how long we keep it, and how parents can review or delete
            it.
          </p>
        </Section>

        <Section title="9. Disclaimers and liability">
          <p>
            QuizliAI is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo; without warranties of any kind. To the
            fullest extent the law allows, we are not liable for indirect, incidental, or consequential damages arising
            from your use of QuizliAI, including reliance on AI-generated material.
          </p>
        </Section>

        <Section title="10. Changes">
          <p>
            We may update these terms. We will post the new version on this page with a new effective date. Continuing
            to use QuizliAI after that date means you accept the updated terms.
          </p>
        </Section>

        <Section title="11. Contact">
          <p>
            Ahmad Rasheed,{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="underline underline-offset-4">{CONTACT_EMAIL}</a>
          </p>
        </Section>
      </main>
      <DesktopQrRail />
      <SiteFooter />
    </>
  )
}
