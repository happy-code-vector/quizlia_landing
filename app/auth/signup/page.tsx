"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { auth } from "@/lib/firebase";
import { authFailure } from "@/components/app/people/SignInPanel";
import { SignupView, signupFailure } from "@/components/app/welcome/AuthViews";
import { resolvePostAuthDestination } from "@/lib/authRedirect";

export default function SignupPage() {
  const router = useRouter();
  const { user, loading, signUp, signInWithGoogle, isConfigured } = useAuth();
  const submittingRef = useRef(false);

  useEffect(() => {
    if (loading || !user || submittingRef.current) return;
    let cancelled = false;
    resolvePostAuthDestination(user.email, user.displayName)
      .then((dest) => {
        if (!cancelled) router.replace(dest);
      })
      .catch(() => {
        if (!cancelled) router.replace("/note");
      });
    return () => {
      cancelled = true;
    };
  }, [user, loading, router]);

  return (
    <SignupView
      googleAvailable={isConfigured}
      onEmail={async (name, email, password) => {
        submittingRef.current = true;
        try {
          await signUp(email, password, name);
          const dest = await resolvePostAuthDestination(
            auth?.currentUser?.email ?? email,
            name,
          );
          router.push(dest);
          return null;
        } catch (error) {
          submittingRef.current = false;
          return signupFailure((error as { code?: string }).code);
        }
      }}
      onGoogle={async () => {
        submittingRef.current = true;
        try {
          await signInWithGoogle();
          const dest = await resolvePostAuthDestination(
            auth?.currentUser?.email,
            auth?.currentUser?.displayName,
          );
          router.push(dest);
          return null;
        } catch (error) {
          submittingRef.current = false;
          return authFailure((error as { code?: string }).code, "signup");
        }
      }}
    />
  );
}
