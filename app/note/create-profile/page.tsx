"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/components/app/ToastContainer";
import { saveProfileToFirebase } from "@/lib/firebaseProfiles";
import { getMaxProfiles, resolveEffectivePlan } from "@/lib/subscription";
import { getFirebaseSubscription } from "@/lib/firebaseSubscription";
import { readCurrentProfile, readProfiles, setCurrentProfile, writeProfiles, type ProfileKind } from "@/lib/profileStore";
import type { Profile } from "@/lib/types";
import { PeopleFrame, PeopleLoading } from "@/components/app/people/PeopleFrame";
import { CreateProfileForm } from "@/components/app/people/CreateProfileForm";

export default function CreateProfilePage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { user, loading: authLoading } = useAuth();

  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [currentProfile, setCurrentProfileState] = useState<Profile | null>(null);
  const [maxProfiles, setMaxProfiles] = useState(1);
  const [initialKind, setInitialKind] = useState<ProfileKind>("student");

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams(window.location.search);
    const kindParam: ProfileKind = params.get("kind") === "parent" ? "parent" : "student";
    const list = readProfiles();
    const active = readCurrentProfile();
    let max = getMaxProfiles(active?.id ?? 0);

    (async () => {
      if (user?.email) {
        const sub = await getFirebaseSubscription(user.email).catch(() => null);
        if (sub) max = resolveEffectivePlan(sub.planId).maxProfiles;
      }
      if (cancelled) return;
      setInitialKind(kindParam);
      setProfiles(list);
      setCurrentProfileState(active);
      setMaxProfiles(max);
    })();
    return () => { cancelled = true; };
  }, [user]);

  if (authLoading) return <PeopleLoading label="Loading" />;

  const hasProfiles = profiles.length > 0;
  const fallbackHref = hasProfiles ? "/note/profile-selection" : "/note";

  return (
    <PeopleFrame backHref={fallbackHref} backLabel={hasProfiles ? "Profiles" : "Home"}>
      <CreateProfileForm
        profiles={profiles}
        maxProfiles={maxProfiles}
        initialKind={initialKind}
        accountEmail={user?.email ?? null}
        cancelHref={fallbackHref}
        currentProfile={currentProfile}
        onCreate={async ({ name, type, gradeLevel }) => {
          const newProfile: Profile = {
            id: Date.now(),
            name,
            type,
            // Faces are serif monograms now; avatar stays for the iOS and Firestore schema.
            avatar: "avatar-1",
            ...(gradeLevel ? { gradeLevel } : {}),
            createdAt: new Date().toISOString(),
          };
          writeProfiles([...readProfiles(), newProfile]);
          setCurrentProfile(newProfile);
          if (user?.email) await saveProfileToFirebase(user.email, { ...newProfile, createdAt: newProfile.createdAt! });
          showToast(`${name} is ready`, "success");
          router.push("/note");
        }}
      />
    </PeopleFrame>
  );
}
