"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { auth } from "@/lib/firebase";
import { authFailure } from "@/components/app/people/SignInPanel";
import { LoginView } from "@/components/app/welcome/AuthViews";
import { resolvePostAuthDestination } from "@/lib/authRedirect";

export default function LoginPage() {
  const router = useRouter();
  const { user, loading, signIn, signInWithGoogle, isConfigured } = useAuth();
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
    <LoginView
      googleAvailable={isConfigured}
      onEmail={async (email, password) => {
        submittingRef.current = true;
        try {
          await signIn(email, password);
          const dest = await resolvePostAuthDestination(
            auth?.currentUser?.email ?? email,
            auth?.currentUser?.displayName,
          );
          router.push(dest);
          return null;
        } catch (error) {
          submittingRef.current = false;
          return authFailure((error as { code?: string }).code, "signin");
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
          return authFailure((error as { code?: string }).code, "signin");
        }
      }}
    />
  );
}
