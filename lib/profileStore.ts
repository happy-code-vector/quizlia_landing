import type { Profile } from "@/lib/types";
import { deleteProfileFromFirebase, saveProfileToFirebase } from "@/lib/firebaseProfiles";

// Local profile list (localStorage "profiles") plus the current profile ("currentProfile").
// Shared by profile selection, create profile and settings so the three pages apply the
// same rules. Firestore stays a best-effort mirror for signed-in accounts.

export type ProfileKind = "student" | "parent";

/** Family plan: one parent plus up to four kids (same rule as iOS profileLimit). */
export const FAMILY_KID_LIMIT = 4;
export const GUEST_DEFAULT_NAME = "Student";

export const CHILD_UPGRADE_TITLE = "Ask a grown-up";
export const CHILD_UPGRADE_BODY =
  "Ask a parent or guardian to manage plans or add more study sets from their profile.";

export function isParent(p: { type?: string }): boolean {
  return p.type === "parent";
}

/** True when the active profile represents a child who must never see prices,
 *  upgrade prompts, billing controls, or /note/pricing links. */
export function isChildProfile(
  p: { type?: string; kind?: string; origin?: string; isGuestDefault?: boolean } | null | undefined,
  allProfiles?: ReadonlyArray<{ type?: string }>
): boolean {
  if (!p) return false;
  const t = (p.type ?? "").trim().toLowerCase();
  if (t === "child") return true;
  if (p.origin === "ios" && p.kind === "child") return true;
  if (t === "student" && !p.isGuestDefault && allProfiles && allProfiles.some(isParent)) {
    return true;
  }
  return false;
}

export function readProfiles(): Profile[] {
  try {
    const raw = localStorage.getItem("profiles");
    return raw ? (JSON.parse(raw) as Profile[]) : [];
  } catch {
    return [];
  }
}

export function writeProfiles(profiles: Profile[]): void {
  localStorage.setItem("profiles", JSON.stringify(profiles));
}

export function readCurrentProfile(): Profile | null {
  try {
    const raw = localStorage.getItem("currentProfile");
    return raw ? (JSON.parse(raw) as Profile) : null;
  } catch {
    return null;
  }
}

export function setCurrentProfile(profile: Profile): void {
  localStorage.setItem("currentProfile", JSON.stringify(profile));
}

export function isEmptyGuestProfile(profile: Profile): boolean {
  if (!profile.isGuestDefault) return false;
  try {
    const raw = localStorage.getItem(`content_${profile.id}`);
    if (!raw) return true;
    const parsed = JSON.parse(raw);
    return !Array.isArray(parsed) || parsed.length === 0;
  } catch {
    return true;
  }
}

/**
 * Ensures an active local profile exists so visitors entering /note land directly in the
 * workspace without being forced through a profile-creation detour first.
 */
export function ensureCurrentProfile(preferredName?: string | null): Profile {
  const current = readCurrentProfile();
  const list = readProfiles();
  if (current) {
    if (list.length === 0) writeProfiles([current]);
    return current;
  }
  if (list.length > 0) {
    setCurrentProfile(list[0]);
    return list[0];
  }
  const trimmed = preferredName?.trim().slice(0, 30);
  const created: Profile = {
    id: Date.now(),
    name: trimmed || GUEST_DEFAULT_NAME,
    type: "student",
    avatar: "avatar-1",
    createdAt: new Date().toISOString(),
    ...(trimmed ? {} : { isGuestDefault: true }),
  };
  writeProfiles([created]);
  setCurrentProfile(created);
  return created;
}

/** Same-name profiles are the same person (case-insensitive), as in the iOS name-based merge. */
export function nameTaken(name: string, profiles: Profile[], exceptId?: number): boolean {
  const n = name.trim().toLowerCase();
  return profiles.some((p) => p.id !== exceptId && (p.name ?? "").trim().toLowerCase() === n);
}

/** W-7.7 wording. Returns null when the name is fine. */
export function profileNameError(name: string, profiles: Profile[], exceptId?: number): string | null {
  if (!name.trim()) return "Enter a name for this profile";
  if (name.trim().length > 30) return "Name must be 30 characters or fewer";
  if (nameTaken(name, profiles, exceptId)) return `Choose a different name. ${name.trim()} already has a profile`;
  return null;
}

export async function updateProfile(updated: Profile, accountEmail?: string | null): Promise<void> {
  const clean: Profile = { ...updated };
  delete clean.isGuestDefault;
  writeProfiles(readProfiles().map((p) => (p.id === clean.id ? clean : p)));
  if (readCurrentProfile()?.id === clean.id) setCurrentProfile(clean);
  if (accountEmail) {
    await saveProfileToFirebase(accountEmail, {
      ...clean,
      createdAt: clean.createdAt ?? new Date().toISOString(),
    });
  }
}

/** Removes the profile, its cached notes and its subscription cache on this device, and the cloud copy when signed in. */
export async function deleteProfile(profile: Profile, accountEmail?: string | null): Promise<void> {
  const email = accountEmail || profile.email;
  if (email) await deleteProfileFromFirebase(email, profile.id);
  writeProfiles(readProfiles().filter((p) => p.id !== profile.id));
  localStorage.removeItem(`content_${profile.id}`);
  localStorage.removeItem(`subscription_${profile.id}`);
  if (readCurrentProfile()?.id === profile.id) localStorage.removeItem("currentProfile");
}

/** Initial letter for the paper monogram face. */
export function profileInitial(name: string): string {
  return name.trim().charAt(0).toUpperCase() || "?";
}

export function kindLabel(p: { type?: string }): string {
  return isParent(p) ? "Parent or guardian" : "Kid";
}
