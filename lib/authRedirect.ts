import { auth } from "@/lib/firebase";
import { getProfilesFromFirebase, saveProfileToFirebase, syncProfilesToFirebase } from "@/lib/firebaseProfiles";
import {
  ensureCurrentProfile,
  GUEST_DEFAULT_NAME,
  isEmptyGuestProfile,
  readCurrentProfile,
  readProfiles,
  setCurrentProfile,
  writeProfiles,
} from "@/lib/profileStore";
import type { Profile } from "@/lib/types";

/**
 * Where to send a user after auth: straight into `/note` unless multiple profiles exist to pick from.
 */
export function postAuthPath(): string {
  if (typeof window === "undefined") return "/note";
  try {
    const profiles = localStorage.getItem("profiles");
    if (profiles && JSON.parse(profiles).length > 1) return "/note/profile-selection";
  } catch {
    // Unreadable storage lands in /note where ensureCurrentProfile creates a local workspace.
  }
  return "/note";
}

/**
 * Reconciles cloud and local profiles after sign-in or sign-up so users land directly in `/note`
 * (or `/note/profile-selection` only when they have multiple profiles), without empty guest
 * placeholders polluting existing accounts or losing locally generated notes.
 */
export async function resolvePostAuthDestination(
  email?: string | null,
  preferredName?: string | null,
): Promise<string> {
  if (typeof window === "undefined") return "/note";
  if (!email) {
    ensureCurrentProfile(preferredName);
    return "/note";
  }

  const cloud = (await getProfilesFromFirebase(email).catch(() => [])) as Profile[];
  const local = readProfiles();
  const nonEmptyLocal = local.filter((p) => !isEmptyGuestProfile(p));

  if (cloud.length > 0) {
    const cloudNames = new Set(cloud.map((p) => (p.name ?? "").trim().toLowerCase()).filter(Boolean));
    const unsyncedLocal = nonEmptyLocal.filter((p) => {
      const key = (p.name ?? "").trim().toLowerCase();
      return !key || !cloudNames.has(key);
    });

    for (const p of unsyncedLocal) {
      await saveProfileToFirebase(email, {
        ...p,
        createdAt: p.createdAt || new Date().toISOString(),
      });
    }

    const merged: Profile[] = [...cloud, ...unsyncedLocal];
    writeProfiles(merged);

    if (merged.length === 1) {
      setCurrentProfile(merged[0]);
      return "/note";
    }

    const current = readCurrentProfile();
    if (!current || !merged.some((p) => p.id === current.id)) {
      localStorage.removeItem("currentProfile");
    }
    return "/note/profile-selection";
  }

  const derivedName = (
    preferredName?.trim() ||
    auth?.currentUser?.displayName?.trim() ||
    email.split("@")[0] ||
    GUEST_DEFAULT_NAME
  ).slice(0, 30);

  if (local.length === 1 && local[0].isGuestDefault) {
    const upgraded: Profile = { ...local[0], name: derivedName };
    delete upgraded.isGuestDefault;
    writeProfiles([upgraded]);
    setCurrentProfile(upgraded);
    await saveProfileToFirebase(email, {
      ...upgraded,
      createdAt: upgraded.createdAt || new Date().toISOString(),
    });
    return "/note";
  }

  if (nonEmptyLocal.length > 0) {
    writeProfiles(nonEmptyLocal);
    await syncProfilesToFirebase(email);
    if (nonEmptyLocal.length === 1) {
      setCurrentProfile(nonEmptyLocal[0]);
      return "/note";
    }
    return "/note/profile-selection";
  }

  const first: Profile = {
    id: Date.now(),
    name: derivedName,
    type: "student",
    avatar: "avatar-1",
    createdAt: new Date().toISOString(),
  };
  writeProfiles([first]);
  setCurrentProfile(first);
  await saveProfileToFirebase(email, { ...first, createdAt: first.createdAt! });
  return "/note";
}
