"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { auth } from "@/lib/firebase";
import { SUBSCRIPTION_PLANS, getSubscription, type SubscriptionPlan } from "@/lib/subscription";
import {
  CHILD_UPGRADE_BODY,
  CHILD_UPGRADE_TITLE,
  ensureCurrentProfile,
  isChildProfile,
  readProfiles,
} from "@/lib/profileStore";
import { PricingView } from "@/components/app/welcome/PricingView";
import { PeopleFrame } from "@/components/app/people/PeopleFrame";
import { Button } from "@/components/ui/button";

export default function PricingPage() {
  const [profileId, setProfileId] = useState<number | null>(null);
  const [currentPlan, setCurrentPlan] = useState<string>("free");
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [isChild, setIsChild] = useState(false);

  useEffect(() => {
    const parsed = ensureCurrentProfile();
    setProfileId(parsed.id);
    setCurrentPlan(getSubscription(parsed.id).planId);
    setIsChild(isChildProfile(parsed, readProfiles()));
  }, []);

  const handleChoose = async (plan: SubscriptionPlan): Promise<string | null> => {
    const activeProfileId = profileId ?? ensureCurrentProfile().id;
    setLoadingPlan(plan.id);
    try {
      const idToken = auth?.currentUser ? await auth.currentUser.getIdToken() : null;
      const response = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
        },
        body: JSON.stringify({ priceId: plan.stripePriceId, profileId: activeProfileId, planId: plan.id }),
      });
      const data = await response.json().catch(() => ({}));
      if (data.url) {
        window.location.href = data.url;
        return null;
      }
      // Surface the server's reason (e.g. the 409 duplicate-subscription
      // guard) instead of a generic retry line.
      return typeof data.error === "string" && data.error
        ? data.error
        : "Checkout did not open. Try again in a minute.";
    } catch (error) {
      console.error("Checkout error:", error);
      return "QuizliAI can't be reached. Check your connection, then try again.";
    } finally {
      setLoadingPlan(null);
    }
  };

  if (isChild) {
    return (
      <PeopleFrame backHref="/note" backLabel="Home">
        <div className="ds-card flex flex-col gap-4 p-6">
          <h1 className="font-serif text-title font-semibold">{CHILD_UPGRADE_TITLE}</h1>
          <p className="text-subheadline text-supporting">{CHILD_UPGRADE_BODY}</p>
          <Button asChild className="self-start">
            <Link href="/note">Back to Home</Link>
          </Button>
        </div>
      </PeopleFrame>
    );
  }

  return (
    <PricingView
      plans={SUBSCRIPTION_PLANS.filter((p) => p.id !== "free")}
      freePlan={SUBSCRIPTION_PLANS[0]}
      currentPlan={currentPlan}
      loadingPlan={loadingPlan}
      onChoose={handleChoose}
    />
  );
}
