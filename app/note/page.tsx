"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { HomeView } from "@/components/app/home/HomeView";
import { loadProfileContent } from "@/lib/notesSync";
import { readStudyPositions, type StudyPositions } from "@/lib/studyPosition";
import { syncSubscriptionFromFirebase, createOrUpdateFirebaseUser } from "@/lib/firebaseSubscription";
import { ensureCurrentProfile, readCurrentProfile } from "@/lib/profileStore";
import { resolvePostAuthDestination } from "@/lib/authRedirect";
import { Topic, migrateContentToTopics, ContentItem, Profile } from "@/lib/types";
import { useAuth } from "@/lib/auth";

export default function NotePage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [positions, setPositions] = useState<StudyPositions>({});

  useEffect(() => {
    if (typeof window === "undefined") return;
    const profileData = ensureCurrentProfile();
    setProfile(profileData);
    setPositions(readStudyPositions(profileData.id));

    const storedContent = localStorage.getItem(`content_${profileData.id}`);
    if (!storedContent) {
      // First visit on this device: pull content synced from other
      // devices / the iOS app, cache it, and reload once to display.
      loadProfileContent(profileData).then((cloud) => {
        if (cloud) window.location.reload();
      });
    } else {
      setTopics(migrateContentToTopics(JSON.parse(storedContent)));
    }
  }, []);

  // Reconcile cloud profile & subscription when signed in; signed-out visitors stay local.
  useEffect(() => {
    if (!user?.email || !profile) return;
    let cancelled = false;

    if (profile.isGuestDefault) {
      resolvePostAuthDestination(user.email, user.displayName)
        .then((dest) => {
          if (cancelled) return;
          if (dest !== "/note") {
            router.replace(dest);
            return;
          }
          const updated = readCurrentProfile();
          if (updated) {
            setProfile(updated);
            loadProfileContent(updated).then((cloud) => {
              if (cloud && !cancelled) window.location.reload();
            });
          }
        })
        .catch(() => {});
      return () => {
        cancelled = true;
      };
    }

    const email = profile.email || user.email;
    createOrUpdateFirebaseUser(email)
      .then(() => syncSubscriptionFromFirebase(email, profile.id))
      .catch((error) => console.log("Firebase sync skipped:", error));
  }, [user, profile, router]);

  if (!profile) return null;

  return (
    <HomeView
      profile={profile}
      topics={topics}
      positions={positions}
      signInHref={!authLoading && !user ? "/auth/login" : undefined}
      onGenerated={(updatedContent: ContentItem[]) => setTopics(migrateContentToTopics(updatedContent))}
    />
  );
}
