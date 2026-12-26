// Kid-mode web pricing/paywall gate tests.
import { createRequire } from "node:module";
import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

const load = createRequire(__filename);
// Stub Next.js client hooks/components BEFORE loading any component module.
const stubModule = (specifier: string, exports: Record<string, unknown>) => {
  const filename = load.resolve(specifier);
  load.cache[filename] = { id: filename, filename, loaded: true, exports } as any;
};

stubModule("next/navigation", {
  usePathname: () => "/note",
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {}, prefetch: () => {} }),
  useSearchParams: () => new URLSearchParams(),
});
stubModule("next/image", {
  __esModule: true,
  default: (props: Record<string, unknown>) => {
    const { unoptimized: _u, priority: _p, fill: _f, ...rest } = props;
    return React.createElement("img", rest);
  },
});

const { isChildProfile } = load("./profileStore") as typeof import("./profileStore");
const { UsageIndicator } = load("@/components/app/UsageIndicator") as typeof import("@/components/app/UsageIndicator");
const { SettingsView } = load("@/components/app/people/SettingsView") as typeof import("@/components/app/people/SettingsView");
const { GenerateContentForm } = load("@/components/app/GenerateContentForm") as typeof import("@/components/app/GenerateContentForm");
const { CreateProfileForm } = load("@/components/app/people/CreateProfileForm") as typeof import("@/components/app/people/CreateProfileForm");
const { ProfilePickerView } = load("@/components/app/people/ProfilePickerView") as typeof import("@/components/app/people/ProfilePickerView");
const { ToastProvider } = load("@/components/app/ToastContainer") as typeof import("@/components/app/ToastContainer");
import type { Profile } from "./types";

function assertChildSafe(html: string, label: string) {
  assert.ok(!html.includes("$"), `${label}: must not contain '$'`);
  assert.ok(!html.includes("/note/pricing"), `${label}: must not contain '/note/pricing'`);
  assert.ok(!/See Family plan|See plans|\bUpgrade\b/i.test(html), `${label}: must not contain upgrade CTA`);
}

const parentProfile: Profile = { id: 1, name: "Sam", type: "parent", kind: "adult", avatar: "avatar-1" };
const childProfile: Profile = { id: 2, name: "Maya", type: "child", kind: "child", avatar: "avatar-1" };
const studentInFamily: Profile = { id: 3, name: "Noah", type: "student", kind: "child", avatar: "avatar-1" };
const iosChild: Profile = { id: 4, name: "Leo", type: "student", kind: "child", origin: "ios", avatar: "avatar-1" };
const soloGuest: Profile = { id: 5, name: "Student", type: "student", isGuestDefault: true, avatar: "avatar-1" };
const soloStudent: Profile = { id: 6, name: "Alex", type: "student", avatar: "avatar-1" };

test("isChildProfile identifies child profiles across web and iOS-synced shapes", () => {
  assert.equal(isChildProfile(childProfile), true);
  assert.equal(isChildProfile({ type: "Child" }), true);
  assert.equal(isChildProfile(iosChild), true);
  assert.equal(isChildProfile(studentInFamily, [parentProfile, studentInFamily]), true);
  assert.equal(isChildProfile(soloGuest, [parentProfile, soloGuest]), false);
  assert.equal(isChildProfile(soloStudent, [soloStudent]), false);
  assert.equal(isChildProfile(parentProfile, [parentProfile, childProfile]), false);
  assert.equal(isChildProfile(null), false);
});

test("UsageIndicator hides Upgrade and pricing link for child profiles", () => {
  const childHtml = renderToStaticMarkup(
    React.createElement(UsageIndicator, { profileId: childProfile.id, profile: childProfile })
  );
  assertChildSafe(childHtml, "UsageIndicator(child)");

  const adultHtml = renderToStaticMarkup(
    React.createElement(UsageIndicator, { profileId: parentProfile.id, profile: parentProfile })
  );
  assert.ok(adultHtml.includes("/note/pricing"), "UsageIndicator(adult) should still link to pricing");
});

test("SettingsView omits Plan section and Add a profile for child profiles", () => {
  const html = renderToStaticMarkup(
    React.createElement(SettingsView, {
      profile: childProfile,
      profiles: [parentProfile, childProfile],
      family: true,
      plan: {
        name: "Family Annual",
        paid: true,
        renewsOn: "2027-01-01T00:00:00.000Z",
        features: ["15 notes a day"],
        usage: { kind: "daily", used: 1, limit: 15 },
      },
      account: { email: "parent@example.com" },
      onSaveProfile: async () => {},
      onDeleteProfile: async () => {},
      onSignOut: async () => {},
      promo: React.createElement("div", null, "PROMO_SLOT"),
      folders: [],
      hideUsage: false,
    })
  );
  assertChildSafe(html, "SettingsView(child)");
  assert.ok(!html.includes("PROMO_SLOT"), "SettingsView(child) must omit promo input");
  assert.ok(!html.includes("Add a profile"), "SettingsView(child) must omit Add a profile link");
  assert.ok(html.includes("Switch profile"), "SettingsView(child) must keep Switch profile link");
});

test("GenerateContentForm renders no pricing or paywall copy for child profiles", () => {
  const html = renderToStaticMarkup(
    React.createElement(
      ToastProvider,
      null,
      React.createElement(GenerateContentForm, { profile: childProfile })
    )
  );
  assertChildSafe(html, "GenerateContentForm(child)");
});

test("CreateProfileForm hides Family plan pricing link for child profiles on single-plan block", () => {
  const childHtml = renderToStaticMarkup(
    React.createElement(CreateProfileForm, {
      profiles: [parentProfile, studentInFamily],
      maxProfiles: 1,
      currentProfile: studentInFamily,
      initialBlock: "single",
      accountEmail: "parent@example.com",
      onCreate: async () => {},
    })
  );
  assertChildSafe(childHtml, "CreateProfileForm(child, single block)");
  assert.ok(childHtml.includes("Ask a parent or guardian"), "child banner should direct to parent");

  const adultHtml = renderToStaticMarkup(
    React.createElement(CreateProfileForm, {
      profiles: [parentProfile],
      maxProfiles: 1,
      currentProfile: parentProfile,
      initialBlock: "single",
      accountEmail: "parent@example.com",
      onCreate: async () => {},
    })
  );
  assert.ok(adultHtml.includes("/note/pricing"), "adult banner should keep pricing link");
});

test("ProfilePickerView hides Family Plan copy and pricing links for child profiles", () => {
  const childHtml = renderToStaticMarkup(
    React.createElement(ProfilePickerView, {
      profiles: [parentProfile, childProfile],
      currentId: childProfile.id,
      family: false,
      accountEmail: "parent@example.com",
      canGoBack: true,
      onSelect: () => {},
      onSave: async () => {},
      onDelete: async () => {},
    })
  );
  assertChildSafe(childHtml, "ProfilePickerView(child)");
  assert.ok(!childHtml.includes("With Family Plan"), "child picker must hide With Family Plan");

  const adultHtml = renderToStaticMarkup(
    React.createElement(ProfilePickerView, {
      profiles: [parentProfile],
      currentId: parentProfile.id,
      family: false,
      accountEmail: "parent@example.com",
      canGoBack: true,
      onSelect: () => {},
      onSave: async () => {},
      onDelete: async () => {},
    })
  );
  assert.ok(adultHtml.includes("With Family Plan"), "adult picker keeps With Family Plan");
});
