"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarClock, CircleCheck, ChevronDown, Unlock, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InlineBanner } from "@/components/app/people/FormKit";
import type { SubscriptionPlan } from "@/lib/subscription";
import { WelcomeFrame } from "./WelcomeFrame";
import { PlanFeatures, PlanOption, capsuleLabel, money, per, priceSentence } from "./planParts";

// Pricing on the welcome family. Below 1024 px it is the approved iOS paywall port (one default plan,
// the rest behind "See more plans", one rust capsule). At 1024+ it is the split layout AR picked
// from two mockups (2026-11-06): story left, plans and the capsule right.

const FAQ: { q: string; a: string }[] = [
  { q: "Can I cancel any time?", a: "Yes. Cancel whenever you like and you keep access until the end of the billing period." },
  { q: "What payment methods do you accept?", a: "All major credit cards, through our payment processor, Stripe." },
  { q: "Do web and app plans match?", a: "Yes. Weekly, Individual Annual and Family Annual are the same products and prices as in the QuizliAI iPhone app. Subscriptions are billed separately on each platform." },
  { q: "What happens to my notes if I downgrade?", a: "Everything you made stays available. You are limited to the free plan's allowance for new notes." },
];

export interface PricingViewProps {
  plans: SubscriptionPlan[];
  freePlan: SubscriptionPlan;
  currentPlan: string;
  /** Plan id while a checkout request is in flight. */
  loadingPlan: string | null;
  /** Returns an error message to show in a banner, or null when checkout started. */
  onChoose: (plan: SubscriptionPlan) => Promise<string | null>;
  closeHref?: string;
}

export function PricingView({ plans, freePlan, currentPlan, loadingPlan, onChoose, closeHref = "/note" }: PricingViewProps) {
  const [selectedId, setSelectedId] = useState(plans.find((p) => p.id === "family_yearly")?.id ?? plans[0].id);
  const [more, setMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const selected = plans.find((p) => p.id === selectedId)!;
  const isCurrent = currentPlan === selected.id;
  const busy = loadingPlan === selected.id;

  const choose = async () => {
    setError(null);
    const message = await onChoose(selected);
    if (message) setError(message);
  };

  const close = (
    <Link href={closeHref} aria-label="Close" className="inline-flex size-11 items-center justify-center rounded-full text-supporting hover:text-label">
      <X aria-hidden="true" strokeWidth={1.75} className="size-5" />
    </Link>
  );

  const rows = (
    <fieldset className="flex flex-col gap-3">
      <legend className="sr-only">Choose a plan</legend>
      {plans.map((p) => (
        <PlanOption
          key={p.id}
          plan={p}
          checked={p.id === selectedId}
          onSelect={() => setSelectedId(p.id)}
          isCurrent={currentPlan === p.id}
          className={`${p.id !== selectedId && !more ? "hidden lg:flex" : "flex"} mb-3 last:mb-0`}
        />
      ))}
    </fieldset>
  );

  const seeMore = !more && plans.length > 1 && (
    <button
      type="button"
      aria-expanded={more}
      onClick={() => setMore(true)}
      className="inline-flex min-h-11 items-center justify-center gap-1 self-center rounded-full px-3 text-subheadline font-semibold text-rust-on-tint underline-offset-4 hover:underline lg:hidden"
    >
      See more plans
      <ChevronDown aria-hidden="true" strokeWidth={1.75} className="size-4" />
    </button>
  );

  const purchase = (
    <div className="flex flex-col gap-3">
      {error && <InlineBanner>{error}</InlineBanner>}
      <Button size="lg" className="w-full" onClick={choose} disabled={busy || isCurrent}>
        {isCurrent ? (
          <>
            <CircleCheck aria-hidden="true" strokeWidth={1.75} className="size-5" /> Current plan
          </>
        ) : busy ? (
          "Opening checkout"
        ) : (
          capsuleLabel(selected)
        )}
      </Button>
      <p className="text-center text-subheadline text-supporting">{priceSentence(selected)}</p>
    </div>
  );

  const features = <PlanFeatures plan={selected} headingId="includes" />;

  const faq = (
    <section aria-labelledby="faq" className="section-rule pt-8 lg:pt-10">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.65fr)] lg:gap-12">
        <div>
          <h2 id="faq" className="text-title2 font-semibold text-label">Questions</h2>
          <p className="mt-1 text-subheadline text-supporting">Billing, trials and switching plans.</p>
        </div>
        <div className="divide-y divide-divider border-y border-divider">
          {FAQ.map((f) => (
            <details key={f.q} className="group">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-3.5 text-left text-headline text-label transition-colors duration-150 hover:text-rust-on-tint [&::-webkit-details-marker]:hidden">
                <span>{f.q}</span>
                <ChevronDown aria-hidden="true" strokeWidth={1.75} className="size-5 shrink-0 text-supporting transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-open:rotate-180 motion-reduce:transition-none" />
              </summary>
              <p className="pb-4 pr-8 text-subheadline text-supporting">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );

  const free = (
    <p className="text-center text-subheadline text-supporting">
      Not ready? The {freePlan.name} plan includes {freePlan.freeGenerationsTotal} free note with a quiz and flashcards.
      {currentPlan === "free" && " It is your current plan."}
    </p>
  );

  const footer = (
    <p className="text-center text-subheadline text-supporting">
      <a href="https://www.quizliai.com/terms" target="_blank" rel="noopener noreferrer" className="relative underline underline-offset-4 after:absolute after:-inset-x-1 after:-inset-y-3 after:content-['']">Terms<span className="sr-only"> (opens in a new tab)</span></a>
      {" · "}
      <a href="/privacy" target="_blank" rel="noopener noreferrer" className="relative underline underline-offset-4 after:absolute after:-inset-x-1 after:-inset-y-3 after:content-['']">Privacy<span className="sr-only"> (opens in a new tab)</span></a>
    </p>
  );

  const heading = (
    <div className="flex flex-col gap-1">
      <h1 tabIndex={-1} className="font-serif text-title font-semibold lg:text-large-title">Try QuizliAI free.</h1>
      <p className="text-subheadline text-supporting">The same plans as the QuizliAI iPhone app. Pick the one that fits.</p>
    </div>
  );

  return (
    <WelcomeFrame width="wide" headerEnd={close}>
      <title>Plans | QuizliAI</title>
      <div className="flex flex-col gap-10">
        <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[5fr_7fr] lg:items-start lg:gap-12">
          <div className="mx-auto flex w-full max-w-[30rem] flex-col gap-6 lg:mx-0 lg:max-w-none lg:pt-6">
            {heading}
            <section
              aria-label="Example question"
              className="relative hidden overflow-hidden rounded-[1.375rem] border border-divider bg-paper p-6 pl-7 text-on-paper shadow-card lg:block"
            >
              <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-primary" />
              <p className="text-footnote font-semibold text-rust-on-paper">Example from a quiz</p>
              <p className="mt-2 text-title3 font-semibold text-on-paper">What gas do plants take in from the air?</p>
              <p className="mt-2.5 text-subheadline text-on-paper-supporting">
                Carbon dioxide. Plants take it in through small pores in their leaves and use it, with light and water, to make sugar.
              </p>
            </section>
            {selected.trialDays > 0 && (
              <ol aria-label="How the free trial works" className="hidden flex-col gap-4 lg:flex">
                <li className="flex items-start gap-3">
                  <Unlock aria-hidden="true" strokeWidth={1.75} className="mt-0.5 size-5 shrink-0 text-rust-on-tint" />
                  <span className="flex flex-col">
                    <span className="text-headline text-label">Today</span>
                    <span className="text-subheadline text-supporting">Start the trial and use everything in {selected.name}.</span>
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <CalendarClock aria-hidden="true" strokeWidth={1.75} className="mt-0.5 size-5 shrink-0 text-rust-on-tint" />
                  <span className="flex flex-col">
                    <span className="text-headline text-label">Day {selected.trialDays}</span>
                    <span className="text-subheadline text-supporting">Your plan begins and {money(selected.price)} is charged. Cancel before then to pay nothing.</span>
                  </span>
                </li>
              </ol>
            )}
          </div>
          <div className="mx-auto flex w-full max-w-[30rem] flex-col gap-6 lg:mx-0 lg:max-w-none">
            {rows}
            {seeMore}
            {features}
            {purchase}
            {free}
          </div>
        </div>
        {faq}
        {footer}
      </div>
    </WelcomeFrame>
  );
}
