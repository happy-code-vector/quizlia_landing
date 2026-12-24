import type { Metadata } from "next"
import { ChevronDown } from "lucide-react"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { DesktopQrRail } from "@/components/app-qr"
import { Button } from "@/components/ui/button"
import { GENERATION_LIMITS } from "@/lib/quota"
import { SUPPORT_EMAIL } from "@/lib/support"

// The App Store Support URL points here, so the contact address must stay on
// this page. Every answer must match what the iOS app and this site actually
// do; change the code first, then this page.
const URL = "https://www.quizliai.com/support"

export const metadata: Metadata = {
  title: "Support | QuizliAI",
  description: "Get help with QuizliAI: contact us, restore a purchase, cancel a subscription, or delete your account.",
  alternates: { canonical: URL },
}

const link = "font-semibold text-rust underline underline-offset-4"

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mt-10 text-title2 font-semibold text-label">{title}</h2>
      <div className="mt-3 divide-y divide-divider rounded-2xl border border-card-stroke bg-card px-5 shadow-card">
        {children}
      </div>
    </section>
  )
}

function Question({ q, children }: { q: string; children: React.ReactNode }) {
  return (
    <details className="group">
      <summary className="flex min-h-12 list-none items-center justify-between gap-4 py-3.5 text-left text-headline text-label transition-colors duration-150 hover:text-rust [&::-webkit-details-marker]:hidden">
        <span>{q}</span>
        <ChevronDown
          aria-hidden="true"
          strokeWidth={1.75}
          className="size-5 shrink-0 text-supporting transition-transform duration-200 ease-[cubic-bezier(0.2,0,0,1)] group-open:rotate-180 motion-reduce:transition-none"
        />
      </summary>
      <div className="space-y-3 pb-4 text-callout text-supporting">{children}</div>
    </details>
  )
}

export default function SupportPage() {
  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <div aria-hidden="true" className="family-surface family-welcome" />
      <SiteHeader />
      <main id="main" className="mx-auto w-full max-w-[45rem] pl-4 pr-4 pb-16 pt-8 min-[500px]:pr-28 md:pl-6 min-[940px]:pr-6 lg:pt-12">
        <h1 className="font-serif text-large-title text-label">How can we help?</h1>
        <p className="mt-3 text-body text-supporting">Email us, or find a quick answer below.</p>

        <div className="mt-6 rounded-2xl border border-card-stroke bg-card p-5 shadow-card">
          <p className="text-body text-label">
            Tell us what happened, which device you use, and the email on your QuizliAI account if you have one. A
            screenshot helps. Please don&rsquo;t send your password.
          </p>
          <Button asChild className="mt-4">
            <a href={`mailto:${SUPPORT_EMAIL}?subject=QuizliAI%20support`}>Email support</a>
          </Button>
          <p className="mt-4 text-body text-label">
            Address: <a href={`mailto:${SUPPORT_EMAIL}`} className={link}>{SUPPORT_EMAIL}</a>
          </p>
        </div>

        <Group title="Subscriptions and billing">
          <Question q="I paid, but the app still says I’m on the free plan">
            <ol className="list-decimal space-y-1 pl-5">
              <li>Check that your iPhone uses the Apple Account that made the purchase.</li>
              <li>In QuizliAI, open Settings from a parent profile.</li>
              <li>Under Get More Pro Features, tap the button. Then tap Restore at the bottom of the next screen.</li>
            </ol>
            <p>If that doesn&rsquo;t work, email us with a screenshot of your Apple receipt.</p>
          </Question>
          <Question q="How do I cancel?">
            <p>
              On iPhone, open Settings, tap your name, then Subscriptions. Choose QuizliAI and tap Cancel. You can also
              use Manage Subscription in the QuizliAI settings. To avoid the next charge, cancel at least 24 hours
              before the renewal date.
            </p>
            <p>If you subscribed on our website, email us from your account address.</p>
          </Question>
          <Question q="How do I get a refund?">
            <p>
              Apple handles refunds for App Store purchases. Go to{" "}
              <a href="https://reportaproblem.apple.com" className={link}>reportaproblem.apple.com</a>, sign in, and
              choose the purchase.
            </p>
          </Question>
          <Question q="What does the free version include?">
            <p>
              One study set, plus three Exam Lens scans a day in the iPhone app. A study set is the notes, flashcards
              and quiz made from one source.
            </p>
          </Question>
          <Question q="How many study sets can I make with a plan?">
            <p>
              Weekly and Individual plans make up to {GENERATION_LIMITS.individual} a day. The Family plan makes up to{" "}
              {GENERATION_LIMITS.family} a day, shared across the account, with up to four child profiles.
            </p>
          </Question>
        </Group>

        <Group title="Using QuizliAI">
          <Question q="What can I turn into a study set?">
            <p>YouTube videos, PDFs, web pages, and photos of printed pages.</p>
          </Question>
          <Question q="My link or PDF didn’t work">
            <p>
              Check that the link opens in your browser without a sign-in. For a large PDF, try a shorter section. If it
              still fails, email us the link or the name of the file.
            </p>
          </Question>
          <Question q="A quiz answer looks wrong">
            <p>
              QuizliAI uses AI, and AI makes mistakes. Compare the answer with your source, and send us a screenshot so
              we can look at it.
            </p>
          </Question>
        </Group>

        <Group title="Account and privacy">
          <Question q="How do I delete my account?">
            <p>
              Open Settings and choose Delete Account. You may need to sign in again first. This deletes your profiles,
              notes, folders and quiz results, and it can&rsquo;t be undone. Study guides you made public stay online.
              Email us if you want one removed.
            </p>
            <p>Deleting your account does not cancel an App Store subscription. Cancel that first.</p>
          </Question>
          <Question q="I’m a parent with a question about my child’s data">
            <p>
              Email us from the parent account address. Our <a href="/privacy" className={link}>Privacy Policy</a>{" "}
              explains what we collect and the choices you have.
            </p>
          </Question>
        </Group>
      </main>
      <DesktopQrRail />
      <SiteFooter />
    </>
  )
}
